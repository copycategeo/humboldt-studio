import {Raid} from './raid.mjs';
import {visits} from './visits.mjs';
export {PlayCounts} from './visits.mjs';
export {PublicPlay} from './public.mjs';
import {Room,params,compact,standings} from './room.mjs';
import '../data/cup-rules.js';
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
  if(path==='/duel/visits')return visits(req,env,url);
  if(!path.startsWith('/duel/'))return env.ASSETS.fetch(req);
  if(req.headers.get('Origin')!==url.origin)return fail(403);
  if(path.startsWith('/duel/public/')){
   if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail(400);
   if(!(await env.SCHOOL_GATE.limit({key:(path==='/duel/public/lobby'?'public-entry:':'public-game:')+req.headers.get('CF-Connecting-IP')})).success)return fail(429);
   return env.PUBLIC_PLAY.get(env.PUBLIC_PLAY.idFromName('public-1')).fetch(req)
  }
  const get=code=>env.CHANNEL.get(env.CHANNEL.idFromName('class-'+code));
  if(path==='/duel/create'){
   if(req.method!=='POST'||Number(req.headers.get('content-length')||9999)>512)return fail(400);
   if(!(await env.GATE.limit({key:path+':'+req.headers.get('CF-Connecting-IP')})).success)return fail(429);
   const data=await req.json().catch(()=>null);
   {
    if(!data||typeof data!=='object'||Array.isArray(data))return fail(400);
    const {mode}=data,limit=mode==='duel'?(data.limit??30):64;
    if(mode==='cup'&&(![0,1,2,3].includes(data.preLevel??0)||typeof (data.preHint??true)!=='boolean'))return fail(400);
    if(!['duel','cup','raid'].includes(mode))return fail(400);
    if(mode==='raid'&&(![100,200,300,500,700,1000,1500,2000].includes(data.boss)||!Number.isInteger(data.teacher)||data.teacher<0||data.teacher>8||![0,1,2,3].includes(data.level)))return fail(400);
    const size=mode==='cup'?64:2,goal=mode==='duel'?data.goal:1,format=mode==='cup'?data.format:0;
    if(![1,2].includes(goal)||![0,1,2].includes(format))return fail(400);
    if(!Number.isInteger(limit)||limit<2||limit>100||!Number.isInteger(size)||size<2||size>Math.min(limit,64))return fail(400);
    const initials=data.initials??Array(mode==='cup'?Math.ceil(Math.log2(size)):1).fill(false);
    if(!Array.isArray(initials)||initials.length!==(mode==='cup'?Math.ceil(Math.log2(size)):1)||!initials.every(v=>typeof v==='boolean'))return fail(400);
    const levels=mode==='duel'?null:(data.levels??Array(Math.ceil(Math.log2(size))).fill(data.level));
    if(mode==='cup'&&!GEO_CUP_RULES.valid(size,levels))return fail(400);
    const ip=req.headers.get('CF-Connecting-IP')||'local';
    const guard=env.CREATION_LIMIT;
    const allowed=await guard.get(guard.idFromName(ip)).fetch('https://limit/create');
    if(!allowed.ok)return allowed;
    for(let i=0;i<8;i++){
     const code=String(randomInt(100000,1000000));
     const r=await get(code).fetch('https://class/allocate?code='+code+'&limit='+limit+'&preLevel='+(mode==='cup'?data.preLevel??0:0)+'&preHint='+(data.preHint===false?0:1)+'&size='+size+'&goal='+goal+'&format='+format+'&kr='+(data.kr===true?1:0)+'&concept='+(data.kr===true&&data.concept===true?1:0)+'&mode='+mode+(mode==='raid'?'&boss='+data.boss+'&teacher='+data.teacher+'&level='+data.level:'')+'&initials='+initials.map(Number).join('')+'&levels='+(levels||[]).join(''));
     if(r.status!==409)return r
    }
    return fail(503)
   }

  }
  const code=url.searchParams.get('class');
  if(!/^\d{6}$/.test(code))return fail(400);
  if(path==='/duel/presence'&&!(await env.SCHOOL_GATE.limit({key:'entry:'+req.headers.get('CF-Connecting-IP')})).success)return fail(429);
  return get(code).fetch(req)
 }
};
export class Channel{
 constructor(ctx){
  this.ctx=ctx;this.listeners=new Map();this.pending=new Map();
  this.db=ctx.storage;this.connections=new Set();this.rooms=new Map();this.cup=new Cup();
  this.seats=new Map();
  ctx.blockConcurrencyWhile(async()=>{
   this.session=await this.db.get('class');
   if(this.session){this.session.limit??=30;this.session.size??=10;this.cup=new Cup(this.session.size,this.session.format,this.session.levels??this.session.level,this.session.initials,!!this.session.kr,!!this.session.concept,this.session.pre)}
   if(this.session)for(const c of ctx.getWebSockets()){
    const a=c.deserializeAttachment();
    if(c.readyState!==1||!a||a.epoch!==this.session.expires){c.close(4010,'expired');continue}
    this.connections.add(c);
    const seat={...a,c,game:null};
    this.listeners.set(c,seat);
    if(!a.owner)this.seats.set(a.token,seat)
   }
  })
 }
 snapshot(){
  return Array.from({length:50},(_,i)=>this.rooms.get('LAN'+String(i+1).padStart(3,'0'))?.players.map(p=>p.hero)||[])
 }
 pushRooms(force=null){
  const text=JSON.stringify({rooms:this.snapshot(),ranks:standings(this.seats.values())});
  for(const seat of force?[force]:this.listeners.values()){
   if(!seat.listening||seat.c.readyState!==1||seat.game&&!force)continue;
   if(!force&&seat.last===text)continue;
   seat.c.send(text);seat.last=text
  }
 }
 changed(){
  if(this.flush)return;
  this.flush=setTimeout(()=>{this.flush=null;this.pushRooms()},100)
 }
 remember(seat){
  const {owner,token,listening,epoch,serial,victories}=seat;
  seat.c.serializeAttachment({owner,token,listening,epoch,serial,victories})
 }
 allocateNumber(){
  // Reserve active seats and identifiers still shown on tournament brackets.
  const used=new Set(Array.from(this.seats.values(),seat=>seat.serial));
  for(const p of this.raid?.game.team||[])used.add(p.id);
  for(const p of this.cup.entrants)used.add(Number(p.label.slice(6)));
  const free=Array.from({length:100},(_,i)=>i+1).filter(n=>!used.has(n));
  if(free.length)return free[randomInt(free.length)];
  let n=101;while(used.has(n))n++;
  return n
 }
 async webSocketMessage(c,data){
  const s=this.session;
  if(!s||Date.now()>=this.deadline()||typeof data!=='string'||data.length>100)return c.close(4010,'expired');
  const existing=this.listeners.get(c);
  if(existing){
   if(data==='leave'){existing.exiting=true;return}
   if(data!=='rooms'&&data!=='away')return;
   existing.listening=data==='rooms'&&s.mode!=='cup';this.remember(existing);
   if(existing.listening)this.pushRooms(existing);
   return
  }
  if(!this.pending.has(c))return c.close(4010,'expired');
  clearTimeout(this.pending.get(c));this.pending.delete(c);
  if(data.startsWith('resume:')&&s.mode!=='duel'){
   const seat=this.seats.get(data.slice(7));
   if(!seat||!seat.hold)return c.close(4001,'expired');
   clearTimeout(seat.hold);seat.hold=null;seat.c=c;
   this.listeners.set(c,seat);this.remember(seat);return c.send('{"resumed":true}')
  }
  const owner=data==='observe:'+s.ticket;
  if(!owner&&data!=='enter')return c.close(4001,'invalid');
  if(!owner&&this.seats.size+Number(this.cup.entrants.some(p=>p.admin))>=s.limit)return c.close(4020,'full');
  const token=owner?s.ticket:crypto.randomUUID();
  const seat={owner,token,c,serial:owner?null:this.allocateNumber(),victories:0,epoch:s.expires,game:null,listening:false};
  this.listeners.set(c,seat);this.remember(seat);
  if(!owner){this.seats.set(token,seat);this.changed()}
  if(!owner&&s.unusedUntil){
   delete s.unusedUntil;
   await Promise.all([this.db.put('class',s),this.db.setAlarm(s.expires)])
  }
  if(c.readyState===1)c.send(JSON.stringify({code:s.code,ticket:token,serial:seat.serial,started:s.mode==='cup'?!!this.cup.rounds.length:s.mode==='raid'&&!!this.raid&&this.raid.game.phase!=='wait',expires:s.expires,mode:s.mode,kr:!!s.kr,concept:!!s.concept,boss:s.boss,teacher:s.teacher,initials:s.initials,levels:s.levels,level:s.level,goal:s.goal,format:s.format,size:s.size,limit:s.limit}))
 }
 webSocketClose(c){
  clearTimeout(this.pending.get(c));this.pending.delete(c);this.connections.delete(c);
  const seat=this.listeners.get(c);this.listeners.delete(c);
  const keep=seat&&this.session&&this.session.mode!=='duel'&&!seat.removed&&!seat.exiting;
  if(seat&&!seat.owner){
   if(keep)seat.hold=setTimeout(()=>{if(seat.c===c&&this.seats.delete(seat.token))this.changed()},15000);
   else if(this.seats.delete(seat.token))this.changed()
  }
  if(seat?.game?.readyState===1)seat.game.close(keep?4011:4010,'left');
  if(c.readyState===2)try{c.close(1000,'closed')}catch{}
 }
 webSocketError(c){this.webSocketClose(c)}
 async end(){
  this.cup.close();this.raid?.close();this.raid=null;this.session=null;
  for(const c of this.connections)try{c.close(4010,'ended')}catch{}
  clearTimeout(this.flush);this.flush=null;
  for(const timer of this.pending.values())clearTimeout(timer);
  this.pending.clear();this.listeners.clear();
  for(const seat of this.seats.values())clearTimeout(seat.hold);
  this.seats.clear();this.connections.clear();this.rooms.clear();this.cup=new Cup();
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
   const size=Number(url.searchParams.get('size')),limit=Number(url.searchParams.get('limit'));
   const goal=Number(url.searchParams.get('goal')),format=Number(url.searchParams.get('format'));
   const mode=url.searchParams.get('mode'),levels=mode==='cup'?Array.from(url.searchParams.get('levels')||'',Number):null;
   if(!['duel','cup','raid'].includes(mode))return fail(400);
   if(mode==='cup'&&!GEO_CUP_RULES.valid(size,levels))return fail(400);
   const initials=Array.from(url.searchParams.get('initials')||'',v=>v==='1');
   const kr=url.searchParams.get('kr')==='1';
   const concept=kr&&url.searchParams.get('concept')==='1';
   const pre={level:+url.searchParams.get('preLevel'),initials:url.searchParams.get('preHint')==='1'};
   this.cup=new Cup(size,format,levels??1,initials,kr,concept,pre);
   const extra=mode==='raid'?{boss:+url.searchParams.get('boss'),teacher:+url.searchParams.get('teacher'),level:+url.searchParams.get('level')}:{};
   const session=this.session={...extra,pre,mode,kr,concept,levels,initials,goal,format,size,limit,code:url.searchParams.get('code'),ticket:crypto.randomUUID(),owner:crypto.randomUUID(),unusedUntil:Date.now()+windowMs,expires:Date.now()+duration};
   await Promise.all([this.db.put('class',session),this.db.setAlarm(session.unusedUntil)]);
   return reply(session)
  }
  const s=this.session;
  if(!s)return fail(404);
  if(path==='/duel/presence'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   const [client,c]=Object.values(new WebSocketPair());
   this.ctx.acceptWebSocket(c);this.connections.add(c);
   this.pending.set(c,setTimeout(()=>c.close(4003,'timeout'),8000));
   return new Response(null,{status:101,webSocket:client})
  }
  if(path==='/duel/start'&&req.method==='POST'){
   if(req.headers.get('X-Owner')!==s.owner||s.mode!=='cup')return fail(403)
   return this.cup.start()?reply({ok:true}):fail(409)
  }
  if(path==='/duel/status'&&req.method==='POST'){
   if(req.headers.get('X-Owner')!==s.owner)return fail(403);
   return reply({expires:s.expires,unusedUntil:s.unusedUntil,count:this.seats.size,entered:s.mode==='raid'?this.raid?.game.team.length??0:this.cup.entrants.length,started:!!this.cup.rounds.length,mode:s.mode,kr:!!s.kr,concept:!!s.concept,boss:s.boss,teacher:s.teacher,initials:s.initials,levels:s.levels,level:s.level,goal:s.goal,format:s.format,limit:s.limit,size:s.size})
  }
  if(path==='/duel/end'&&req.method==='POST'){
   if(req.headers.get('X-Owner')!==s.owner)return fail(403);
   await this.end();return reply({ok:true})
  }
  if(path==='/duel/rooms'&&req.method==='POST'){
   if(s.mode==='cup')return fail(403);
   const token=req.headers.get('X-Class');if(token!==s.ticket&&!this.seats.has(token))return fail(403);
   return reply(this.snapshot())
  }
  const a=params(req.url);
  if(a&&((s.mode==='raid')!==(a.code==='RAID00')))return fail(403);
  if(s.mode&&a&&((s.mode==='cup')!==(a.code==='TOUR00')))return fail(403);
  if(!a||!/^LAN0(0[1-9]|[1-4]\d|50)$|^TOUR00$|^RAID00$/.test(a.code)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return fail(400);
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
   const seat=this.seats.get(d?.ticket);
   if(!seat&&!(d?.ticket===s.ticket&&a.role==='watch'))return c.close(4001,'invalid');
   if(seat){
    if(seat.hold||seat.removed)return c.close(4001,'offline');
    if(s.mode!=='duel')c.removePlayer=()=>{seat.removed=true;this.seats.delete(seat.token);if(seat.c.readyState===1)seat.c.close(4006,'removed')};
    if(seat.game?.readyState===1)return c.close(4001,'busy');
    seat.game=c;
    c.addEventListener('close',()=>{if(seat.game===c){seat.game=null;this.changed()}})
   }
   const {role,code,hero}=a;
   if(!seat&&code==='TOUR00'){
    const parent=[...this.listeners.values()].find(v=>v.owner&&v.c.readyState===1);
    if(!parent||parent.game?.readyState===1)return c.close(4001,'owner');
    parent.game=c
   }
   if(code==='RAID00'){
    joined=true
    if(!seat){const parent=[...this.listeners.values()].find(v=>v.owner&&v.c.readyState===1);if(!parent)return c.close(4001,'owner');parent.game=c}
    return (this.raid??=new Raid(s)).join(c,!seat,seat,hero,role==='watch')
   }
   const label=role==='watch'?'관전자':'Player'+String(seat.serial).padStart(2,'0');
   joined=true;
   if(url.searchParams.get('stream')==='1')compact.add(c);
   if(code==='TOUR00')return this.cup.join(c,!seat&&d.participate?'join':role,hero,seat?label:'선생님',!seat,()=>this.seats.size<s.limit,d.ticket);
   if(!this.rooms.has(code)&&role==='host'){
    const r=new Room(()=>{if(this.rooms.get(code)===r){this.rooms.delete(code);this.changed()}});
    r.onRoster=()=>this.changed();r.kr=!!s.kr;r.concept=!!s.concept;r.initials=!!s.initials?.[0];r.goal=s.goal||1;r.fixed=true;r.maxClients=s.limit+1;this.rooms.set(code,r)
   }
   const room=this.rooms.get(code);
   if(!room)return c.close(4001,'missing');
   room.join(c,role,hero,label,()=>{
    if(!seat||seat.c.readyState!==1||seat.game!==c)return;
    seat.victories=(seat.victories||0)+1;
    this.remember(seat);this.changed()
   })
  });
  return new Response(null,{status:101,webSocket:client})
 }
}
