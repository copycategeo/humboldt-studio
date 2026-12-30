import '../data/damage.js';
import '../data/korea.js';
import '../data/countries.js';
import '../data/raid-engine.js';
export class Raid{
 constructor(s){this.clients=new Map();this.game=new GeoRaid(s,m=>this.broadcast(m))}
 broadcast(m){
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
  const id=owner?0:!watch&&this.game.join(seat.serial,hero)?seat.serial:-1
  this.clients.set(c,id);c.send(JSON.stringify({you:id}));this.game.push()
  c.addEventListener('message',e=>{
   if(!this.clients.has(c)||id<0)return
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(owner&&m?.start===true)return this.game.start()
   if(this.game.answer(id,m?.seq,m?.answer)===false&&c.readyState===1)c.send('{"wrong":true}')
  })
  c.addEventListener('close',()=>{
   if(!this.clients.delete(c))return
   if(id>=0)this.game.leave(id)
  })
 }
 close(){clearTimeout(this.game.timer);clearTimeout(this.flush);this.clients.clear()}
}
