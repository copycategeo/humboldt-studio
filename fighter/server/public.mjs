import {Room,params,compact,standings} from './room.mjs';

// Public players never join a classroom object or supply a player name.
export class PublicPlay {
 constructor(ctx){
  this.ctx=ctx;
  this.guests=new Map();
  this.rooms=new Map();
  this.serial=0;
  for(const lobby of ctx.getWebSockets()){
   const a=lobby.deserializeAttachment();
   if(!a||a.until<=Date.now()||lobby.readyState!==1){lobby.close(4003,'expired');continue}
   this.serial=Math.max(this.serial,a.serial);
   this.guests.set(a.id,{...a,lobby,game:null})
  }
 }
 async alarm(){
  let next=Infinity;
  for(const [id,g] of this.guests){
   if(g.until<=Date.now()){this.guests.delete(id);this.refresh();g.lobby.close(4003,'expired')}
   else next=Math.min(next,g.until)
  }
  if(Number.isFinite(next))await this.ctx.storage.setAlarm(next)
 }
 webSocketMessage(c,data){
  const g=this.guests.get(c.deserializeAttachment()?.id);
  if(g&&data==='refresh'&&c.readyState===1){
   g.last=JSON.stringify({rooms:this.snapshot(),ranks:standings(this.guests.values())});c.send(g.last)
  }
 }
 webSocketClose(c){
  if(this.guests.delete(c.deserializeAttachment()?.id))this.refresh();
  if(c.readyState===2)try{c.close(1000,'closed')}catch{}
 }
 webSocketError(c){this.webSocketClose(c)}
 snapshot(){
  return Array.from({length:50},(_,i)=>this.rooms.get('LAN'+String(i+1).padStart(3,'0'))?.players.map(p=>p.hero)||[])
 }
 refresh(){
  if(this.pending)return;
  this.pending=setTimeout(()=>{
   this.pending=null;
   const update=JSON.stringify({rooms:this.snapshot(),ranks:standings(this.guests.values())});
   for(const g of this.guests.values())if(!g.game&&g.lobby.readyState===1&&g.last!==update){
    g.lobby.send(update);g.last=update
   }
  },100)
 }
 async fetch(req){
  const u=new URL(req.url);
  const lobby=u.pathname==='/duel/public/lobby';
  u.pathname=u.pathname.replace('/duel/public/','/duel/');
  const args=params(u.href);
  if(!lobby&&(!args||!/^LAN0(0[1-9]|[1-4]\d|50)$/.test(args.code)))return new Response(null,{status:400});
  const [client,c]=Object.values(new WebSocketPair());
  if(lobby){
   this.ctx.acceptWebSocket(c);
   const id=crypto.randomUUID(),label='PLAYER '+String(++this.serial).padStart(2,'0');
   const record={id,label,victories:0,serial:this.serial,until:Date.now()+7200000};
   c.serializeAttachment(record);
   this.guests.set(id,{...record,lobby:c,game:null});this.refresh();
   if(this.guests.size===1)await this.ctx.storage.setAlarm(record.until);
   if(c.readyState===1)c.send(JSON.stringify({id,label,serial:record.serial,rooms:this.snapshot(),ranks:standings(this.guests.values())}))
  }else{
   c.accept();
   if(u.searchParams.get('stream')==='1')compact.add(c);
   const timer=setTimeout(()=>c.close(4003,'timeout'),8000);
   c.addEventListener('close',()=>clearTimeout(timer));
   c.addEventListener('message',e=>{
    clearTimeout(timer);
    const g=typeof e.data==='string'&&this.guests.get(e.data);
    if(!g||g.game||g.lobby.readyState!==1)return c.close(4001,'invalid');
    const {code,hero,role}=args;
    if(!this.rooms.has(code)&&role==='host'){
     const r=new Room(()=>{if(this.rooms.get(code)===r)this.rooms.delete(code);this.refresh()});
     r.onRoster=()=>this.refresh();this.rooms.set(code,r)
    }
    const room=this.rooms.get(code);
    if(!room)return c.close(4001,'missing');
    g.game=c;
    const exit=()=>{if(g.game===c){g.game=null;g.last=null;}this.refresh()};
    c.addEventListener('close',exit);c.addEventListener('error',exit);
    room.join(c,role,hero,g.label,()=>{
     if(g.lobby.readyState!==1||g.game!==c)return;
     g.victories=(g.victories||0)+1;
     g.lobby.serializeAttachment({...g.lobby.deserializeAttachment(),victories:g.victories});
     this.refresh()
    });this.refresh()
   },{once:true})
  }
  return new Response(null,{status:101,webSocket:client})
 }
}
