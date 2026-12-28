import {Room,params} from './room.mjs';

// Public players never join a classroom object or supply a player name.
export class PublicPlay {
 constructor(){
  this.guests=new Map();
  this.rooms=new Map();
  this.serial=0;
 }
 snapshot(){
  return Array.from({length:50},(_,i)=>this.rooms.get('LAN'+String(i+1).padStart(3,'0'))?.players.map(p=>p.hero)||[])
 }
 refresh(){
  if(this.pending)return;
  this.pending=setTimeout(()=>{
   this.pending=null;
   const update=JSON.stringify({rooms:this.snapshot()});
   for(const {lobby,game} of this.guests.values())if(!game&&lobby.readyState===1)lobby.send(update)
  },100)
 }
 async fetch(req){
  const u=new URL(req.url);
  const lobby=u.pathname==='/duel/public/lobby';
  u.pathname=u.pathname.replace('/duel/public/','/duel/');
  const args=params(u.href);
  if(!lobby&&(!args||!/^LAN0(0[1-9]|[1-4]\d|50)$/.test(args.code)))return new Response(null,{status:400});
  const [client,c]=Object.values(new WebSocketPair());
  c.accept();
  if(lobby){
   const id=crypto.randomUUID(),label='PLAYER '+String(++this.serial).padStart(2,'0');
   const guest={lobby:c,label,game:null};
   this.guests.set(id,guest);
   c.send(JSON.stringify({id,label,rooms:this.snapshot()}));
   c.addEventListener('message',e=>{
    if(e.data==='refresh'&&!guest.game)this.refresh()
   });
   const expire=setTimeout(()=>c.close(4003,'expired'),7200000);
   const remove=()=>{clearTimeout(expire);this.guests.delete(id)};
   c.addEventListener('close',remove);c.addEventListener('error',remove);
  }else{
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
    const exit=()=>{if(g.game===c)g.game=null;this.refresh()};
    c.addEventListener('close',exit);c.addEventListener('error',exit);
    room.join(c,role,hero,g.label);this.refresh()
   },{once:true})
  }
  return new Response(null,{status:101,webSocket:client})
 }
}
