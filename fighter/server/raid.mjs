import '../data/damage.js';
import '../data/korea.js';
import '../data/countries.js';
import '../data/raid-engine.js';
export class Raid{
 constructor(s){this.grace=new Map();this.clients=new Map();this.game=new GeoRaid(s,m=>this.broadcast(m))}
 resetLobby(){
  this.returnTimer=null
  const old=this.game
  if(old.phase!=='end')return
  const live=new Set(this.clients.values())
  for(const p of this.grace.values())clearTimeout(p.timer)
  this.grace.clear()
  const next=this.game=new GeoRaid(old.s,m=>this.broadcast(m))
  next.seq=old.seq+1
  for(const p of old.team)if(live.has(p.id))next.join(p.id,p.hero)
  next.push()
 }
 broadcast(m){
  if(m.phase==='end'&&!this.returnTimer)this.returnTimer=setTimeout(()=>this.resetLobby(),3000)
  // Batch simultaneous responses, sending one snapshot to all clients.
  this.frame=m
  if(this.flush)return
  this.flush=setTimeout(()=>{
   this.flush=null;const text=JSON.stringify(this.frame)
   for(const c of this.clients.keys())if(c.readyState===1)c.send(text)
  },60)
 }
 join(c,owner,seat,hero,watch){
  if(owner&&this.teacher?.readyState===1)return c.close(4001,'busy')
  if(owner)this.teacher=c
  const who=owner?0:seat.serial
  const pending=this.grace.get(who)
  const id=owner?0:pending&&pending.token===seat.token?who:!watch&&this.game.join(who,hero)?who:-1
  if(id>=0&&pending){
   clearTimeout(pending.timer);this.grace.delete(id)
   if(owner)this.game.resume()
  }
  this.clients.set(c,id);c.send(JSON.stringify({you:id}));this.game.push()
  c.addEventListener('message',e=>{
   if(!this.clients.has(c)||id<0)return
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(owner&&m?.stop&&this.game.phase!=='end'&&this.game.phase!=='wait')return this.game.finish('선생님이 경기를 종료했습니다.')
   if(owner&&m?.kick&&this.game.phase==='wait'){
    for(const [client,n] of this.clients)if(n===m.kick&&n>0){
     this.clients.delete(client);this.game.leave(n);client.removePlayer?.();client.close(4006,'removed');break
    }
    return
   }
   if(owner&&m?.start===true)return this.game.start()
   if(this.game.answer(id,m?.seq,m?.answer)===false&&c.readyState===1)c.send('{"wrong":true}')
  })
  c.addEventListener('close',()=>{
   if(!this.clients.delete(c))return
   if(id<0)return
   if(['wait','end'].includes(this.game.phase))return this.game.leave(id)
   if(owner)this.game.pause()
   const timer=setTimeout(()=>{this.grace.delete(id);this.game.leave(id)},15000)
   this.grace.set(id,{timer,token:seat?.token})
  })
 }
 close(){clearTimeout(this.returnTimer);for(const p of this.grace.values())clearTimeout(p.timer);this.grace.clear();clearTimeout(this.game.timer);clearTimeout(this.flush);this.clients.clear()}
}
