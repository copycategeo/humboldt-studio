export {PublicPlay} from './public.mjs';
import {Room,params} from './room.mjs';
import {Cup} from './cup.mjs';
import {randomInt} from 'node:crypto';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const fail=status=>reply({ok:false},status);
const duration=7200000;
const windowMs=600000;

// One object per shared public IP. Its private state contains timestamps only.
export class CreationLimit {
 constructor(ctx){
  this.db=ctx.storage;
  ctx.blockConcurrencyWhile(async()=>{this.times=await this.db.get('times')||[]});
 }
 async fetch(){
  const now=Date.now();
  this.times=this.times.filter(t=>t+windowMs>now);
  if(this.times.length>=5)return reply({retry:Math.ceil((this.times[0]+windowMs-now)/1000)},429);
  this.times.push(now);
  await Promise.all([this.db.put('times',this.times),this.db.setAlarm(now+windowMs)]);
  return reply({ok:true})
 }
 async alarm(){
  const deadline=this.times.at(-1)+windowMs;
  if(deadline>Date.now())return this.db.setAlarm(deadline);
  this.times=[];await this.db.deleteAll()
 }
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  if(!path.startsWith('/duel/'))return env.ASSETS.fetch(req);
  if(req.headers.get('Origin')!==url.origin)return fail(403);
  if(path.startsWith('/duel/public/')){
   if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail(400);
   if(!(await env.GATE.limit({key:'public:'+req.headers.get('CF-Connecting-IP')})).success)return fail(429);
   return env.PUBLIC_PLAY.get(env.PUBLIC_PLAY.idFromName('public-1')).fetch(req)
  }
  const get=code=>env.CHANNEL.get(env.CHANNEL.idFromName('class-'+code));
  if(path==='/duel/create'||path==='/duel/join'){
   if(req.method!=='POST'||Number(req.headers.get('content-length')||9999)>512)return fail(400);
   if(!(await env.GATE.limit({key:path+':'+req.headers.get('CF-Connecting-IP')})).success)return fail(429);
   const data=await req.json().catch(()=>null);
   if(path==='/duel/create'){
    if(!data||typeof data!=='object'||Array.isArray(data))return fail(400);
    const ip=req.headers.get('CF-Connecting-IP')||'local';
    const guard=env.CREATION_LIMIT;
    const allowed=await guard.get(guard.idFromName(ip)).fetch('https://limit/create');
    if(!allowed.ok)return allowed;
    for(let i=0;i<8;i++){
     const code=String(randomInt(100000,1000000));
     const r=await get(code).fetch('https://class/allocate?code='+code);
     if(r.status!==409)return r
    }
    return fail(503)
   }
   if(!/^\d{6}$/.test(data?.code))return fail(400);
   return get(data.code).fetch('https://class/redeem')
  }
  const code=url.searchParams.get('class');
  if(!/^\d{6}$/.test(code))return fail(400);
  return get(code).fetch(req)
 }
};
export class Channel{
 constructor(ctx){
  this.db=ctx.storage;this.connections=new Set();this.rooms=new Map();this.cup=new Cup();
  ctx.blockConcurrencyWhile(async()=>{this.session=await this.db.get('class')})
 }
 async end(){
  this.session=null;
  for(const c of this.connections)try{c.close(4010,'ended')}catch{}
  this.connections.clear();this.rooms.clear();this.cup=new Cup();
  await Promise.all([this.db.deleteAlarm(),this.db.deleteAll()])
 }
 deadline(){return this.session?.unusedUntil??this.session?.expires}
 async alarm(){
  if(!this.session||this.deadline()<=Date.now())await this.end();
  else await this.db.setAlarm(this.deadline())
 }
 async fetch(req){
  const url=new URL(req.url),path=url.pathname;
  if(this.session&&Date.now()>=this.deadline())await this.end();
  if(path==='/allocate'){
   if(this.session)return fail(409);
   const session=this.session={code:url.searchParams.get('code'),ticket:crypto.randomUUID(),owner:crypto.randomUUID(),unusedUntil:Date.now()+windowMs,expires:Date.now()+duration};
   await Promise.all([this.db.put('class',session),this.db.setAlarm(session.unusedUntil)]);
   return reply(session)
  }
  const s=this.session;
  if(!s)return fail(404);
  if(path==='/redeem'){
   if(s.unusedUntil){
    delete s.unusedUntil;
    await Promise.all([this.db.put('class',s),this.db.setAlarm(s.expires)])
   }
   return reply({code:s.code,ticket:s.ticket,expires:s.expires})
  }
  if(path==='/duel/status'&&req.method==='POST'){
   if(req.headers.get('X-Owner')!==s.owner)return fail(403);
   return reply({expires:s.expires,unusedUntil:s.unusedUntil})
  }
  if(path==='/duel/end'&&req.method==='POST'){
   if(req.headers.get('X-Owner')!==s.owner)return fail(403);
   await this.end();return reply({ok:true})
  }
  if(path==='/duel/rooms'&&req.method==='POST'){
   if(req.headers.get('X-Class')!==s.ticket)return fail(403);
   return reply(Array.from({length:50},(_,i)=>this.rooms.get('LAN'+String(i+1).padStart(3,'0'))?.players.map(p=>p.hero)||[]))
  }
  const a=params(req.url);
  if(!a||!/^LAN0(0[1-9]|[1-4]\d|50)$|^TOUR00$/.test(a.code)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail(400);
  const [client,c]=Object.values(new WebSocketPair());
  c.accept();this.connections.add(c);
  const timer=setTimeout(()=>c.close(4003,'timeout'),8000);
  c.addEventListener('close',()=>{clearTimeout(timer);this.connections.delete(c)});
  let joined=false;
  c.addEventListener('message',e=>{
   if(typeof e.data!=='string'||e.data.length>512||s!==this.session||Date.now()>=s.expires)return c.close(4010,'ended');
   if(joined)return;
   clearTimeout(timer);
   let d;try{d=JSON.parse(e.data)}catch{}
   if(d?.ticket!==s.ticket)return c.close(4001,'invalid');
   const {role,code,hero}=a;
   let label='관전자';
   if(role!=='watch'){
    const {grade,group,no,name}=d,valid=(v,n)=>typeof v==='string'&&/^\d+$/.test(v)&&v.length<=n&&+v>0;
    if(!valid(grade,1)||!valid(group,2)||!valid(no,3)||typeof name!=='string'||!/^\p{L}[\p{L}\p{M} .·'-]{0,15}$/u.test(name))return c.close(4004,'invalid');
    label=+grade+'학년 '+ +group+'반 '+ +no+'번 '+name
   }
   joined=true;
   if(code==='TOUR00')return this.cup.join(c,role,hero,label);
   if(!this.rooms.has(code)&&role==='host'){
    const r=new Room(()=>{if(this.rooms.get(code)===r)this.rooms.delete(code)});
    this.rooms.set(code,r)
   }
   const room=this.rooms.get(code);
   if(!room)return c.close(4001,'missing');
   room.join(c,role,hero,label)
  });
  return new Response(null,{status:101,webSocket:client})
 }
}
