import '../data/cup-rules.js';
import {Room} from './room.mjs';
import {randomInt} from 'node:crypto';
const send=(p,m)=>{if(p.c.readyState===1)p.c.send(JSON.stringify(m))};
export class Cup{
 constructor(size=10,format=0,level=1,initials=[],kr=false,concept=false,pre=null){this.pre=pre;this.kr=kr;this.concept=kr&&concept;this.stages=GEO_CUP_RULES.stages(size,format).map((stage,i)=>({...stage,initials:!!initials[i],level:Array.isArray(level)?level[i]:level}));this.format=format;this.size=size;this.capacity=size;this.originalStages=this.stages;this.members=new Set();this.entrants=[];this.rounds=[];this.current=[];this.done=false}
 join(c,role,hero,label,admin=false,available=()=>true,token){
  if(this.closed)return c.close(4010);
  const prior=token&&this.entrants.find(p=>p.token===token&&p.grace);
  if(prior){
   clearTimeout(prior.grace);prior.grace=null;prior.c=c;this.members.add(prior);
   this.listen(prior,available);
   if(prior.game&&!prior.game.settled){
    const g=prior.game;g.room.clients.add(c);send(prior,{seat:g.pair.indexOf(prior),label,game:g.id});
    g.room.sync(c);this.resume(g)
   }
   return this.board()
  }
  const watch=role==='watch'||this.rounds.length>0||(admin&&!available())||this.entrants.length>=this.capacity;
  if(!watch&&(this.rounds.length||this.entrants.some(p=>p.label===label)))return c.close(4005);
  const p={c,label,hero,watch,admin,token};this.members.add(p);
  if(!watch)this.entrants.push(p);
  this.listen(p,available);this.board()
 }
 listen(p,available){
  const {c,admin}=p;
  c.addEventListener('close',()=>{if(p.c===c&&this.members.has(p))this.leave(p)});

  c.addEventListener('message',({data:raw})=>{
   if(this.closed||p.c!==c||!this.members.has(p))return;
   const text=raw.toString();if(text==='ping')return send(p,{pong:1});
   let m;try{m=JSON.parse(text)}catch{return}
   if(!m||typeof m!=='object')return;
   if(admin&&!this.rounds.length){
    if(typeof m.kick==='string'){
     const q=this.entrants.find(v=>v.label===m.kick&&!v.admin);
     if(q){this.leave(q);q.c.removePlayer?.();q.c.close(4006,'removed')}return
    }
    if(typeof m.play==='boolean'){
     if(m.play&&p.watch&&available()&&this.entrants.length<this.capacity){
      if(Number.isInteger(m.hero)&&m.hero>=0&&m.hero<=8)p.hero=m.hero;
      p.watch=false;this.entrants.push(p)
     }else if(!m.play&&!p.watch){p.watch=true;this.entrants=this.entrants.filter(v=>v!==p)}
     return this.board()
    }
   }
   if(admin&&m.stop===true&&this.rounds.length)return this.resetLobby();
   if(admin&&m.start===true&&!this.rounds.length)return this.start();
   if(p.game){
    if(!p.game.paused&&typeof m.answer==='string'&&m.game===p.game.id&&!p.game.settled)p.game.room.answer(p.game.pair.indexOf(p),m);
    return
   }
   if(m.view===-1)return this.detach(p);
   if(Number.isInteger(m.view)){
    const g=this.current.find(g=>g.id===m.view&&!g.settled);
    if(g){this.detach(p);p.view=g;g.room.clients.add(c);send(p,{seat:-1,label:'관전',game:g.id});g.room.sync(c)}
   }
  });

 }
 start(){
  if(this.rounds.length||this.entrants.length<2||this.entrants.some(p=>p.c.readyState!==1))return false
  const previous=this.stages;
  this.size=this.entrants.length;this.series=(this.series||0)+1;
  this.stages=GEO_CUP_RULES.stages(this.size,this.format).map((s,i,list)=>{
   const old=(s.name==='예선'&&this.pre)||previous.find(v=>v.name===s.name)||previous[previous.length-list.length+i]
   return {...s,level:old.level,initials:old.initials}
  })
  {
   const a=this.entrants.slice();
   for(let i=a.length-1;i>0;i--){
    const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]
   }
   // Spread the first-round games across the bracket. All remaining slots get one bye.
   const slots=2**(Math.ceil(Math.log2(a.length))-1),games=a.length-slots;
   const pairs=Array.from({length:slots},(_,i)=>
    a.splice(0,1+Math.ceil((i+1)*games/slots)-Math.ceil(i*games/slots))
   );
   this.stage(pairs)
  }return true
 }
 detach(p){if(p.view){p.view.room.clients.delete(p.c);p.view=null;send(p,{returnBoard:true})}}
 board(){
  const rounds=this.rounds.map(games=>games.map(g=>({id:g.id,names:g.pair.map(p=>p?.label||'기권'),winner:g.winner?.label||'',status:g.status})));
  const data={bracket:true,stages:this.stages,size:this.size,lineup:this.entrants.map(p=>p.hero),players:this.entrants.map(p=>p.label),rounds,done:this.done};
  for(const p of this.members)send(p,{...data,me:p.watch?'':p.label,playing:!!p.game})
 }
 stage(pairs){
  const prior=this.rounds.length;
  this.current=pairs.map((pair,index)=>({pair,id:1000*(this.series-1)+100*prior+index,status:'진행 중'}));
  this.rounds.push(this.current);
  for(const g of this.current){
   const live=g.pair.filter(p=>this.members.has(p));
   if(live.length<2){g.settled=true;g.winner=live[0];g.status=g.pair.length===1&&live.length?'부전승':'기권';continue}
   const r=g.room=new Room();r.kr=this.kr;r.concept=this.concept;r.players=g.pair;r.levels.fill(this.stages[prior].level);r.goal=this.stages[prior].goal;r.initials=this.stages[prior].initials;r.fixed=true;
   g.pair.forEach((p,i)=>{
    this.detach(p);p.game=g;r.clients.add(p.c);send(p,{seat:i,label:p.label,game:g.id})
   });
   const update=r.update.bind(r);
   r.update=(phase,until)=>{
    update(phase,until);
    if(phase!=='over'||g.settled)return;
    const [a,b]=r.s.wins;
    if(a===b){g.status='무승부 · 재경기';this.board();g.timer=setTimeout(()=>{g.status='진행 중';r.begin();this.board()},3000)}
    else this.settle(g,g.pair[a>b?0:1],'승리')
   };
   r.begin();if(g.pair.some(p=>p.grace))this.pause(g)
  }
  this.board();this.progress()
 }
 settle(g,winner,status){
  if(g.settled)return;
  g.settled=true;g.winner=winner;g.status=status;
  clearTimeout(g.timer);clearTimeout(g.room.timer);
  const release=()=>{
   for(const p of this.members){
    if(p.game===g){p.game=null;send(p,{returnBoard:true})}
    if(p.view===g)this.detach(p)
   }
   g.room.clients.clear();this.board();this.progress()
  };
  g.timer=setTimeout(release,status==='승리'?2500:100)
 }
 progress(){
  if(this.done||this.pending||!this.current.length||this.current.some(g=>!g.settled||g.room?.clients.size))return;
  if(this.current.length===1){
   this.done=true;this.board();
   this.pending=setTimeout(()=>this.resetLobby(),3000);return
  }
  this.pending=setTimeout(()=>{
   this.pending=null;
   const pairs=[];for(let i=0;i<this.current.length;i+=2)pairs.push([this.current[i].winner,this.current[i+1].winner]);
   this.stage(pairs)
  },3500)
 }
 resetLobby(){
  clearTimeout(this.pending);this.pending=null;
  for(const g of this.current){clearTimeout(g.timer);clearTimeout(g.room?.timer)}
  for(const p of this.members){
   clearTimeout(p.grace);p.grace=null;
   if(p.c.readyState!==1){this.members.delete(p);continue}
   this.detach(p);
   if(p.game){p.game=null;send(p,{returnBoard:true})}
  }
  this.entrants=this.entrants.filter(p=>this.members.has(p)&&!p.watch);
  this.current=[];this.rounds=[];this.done=false;this.size=this.capacity;this.stages=this.originalStages;
  this.board()
 }
 pause(g){
  if(g.paused||g.room.s.phase==='over')return;
  g.paused=Date.now();clearTimeout(g.room.timer);g.room.broadcast({reconnecting:true})
 }
 resume(g){
  if(!g.paused||g.pair.some(p=>p.grace))return;
  const missing=g.pair.find(p=>!this.members.has(p));if(missing)return this.settle(g,g.pair.find(p=>p!==missing),'기권승');
  const delay=Date.now()-g.paused,s=g.room.s;g.paused=0;
  for(const k of ['end','until','askedAt','first','guardAt','hit'])if(s[k])s[k]+=delay;
  g.room.broadcast({reconnecting:false});g.room.update(s.phase,s.until)
 }
 close(){
  this.closed=true;clearTimeout(this.pending);
  for(const p of this.members)clearTimeout(p.grace);
  for(const g of this.current){clearTimeout(g.timer);clearTimeout(g.room?.timer)}
 }
 leave(p){
  this.members.delete(p);this.detach(p);if(this.closed)return;
  if(p.game)p.game.room.clients.delete(p.c);
  if(this.rounds.length&&!this.done&&!p.watch&&p.token){
   this.members.add(p);
   if(p.game&&!p.game.settled)this.pause(p.game);
   p.grace=setTimeout(()=>{
    p.grace=null;this.members.delete(p);
    if(p.game&&!p.game.settled){
     const g=p.game,other=g.pair.find(v=>v!==p);
     if(!other.grace)this.settle(g,this.members.has(other)?other:null,this.members.has(other)?'기권승':'양측 기권')
    }
    this.board()
   },15000);return
  }
  if(!this.rounds.length)this.entrants=this.entrants.filter(q=>q!==p);
  if(p.game&&!p.game.settled)this.settle(p.game,p.game.pair.find(q=>q!==p),'기권승');
  if(!this.entrants.some(q=>this.members.has(q))){
   clearTimeout(this.pending);this.pending=null;
   for(const g of this.current){clearTimeout(g.timer);if(g.room)clearTimeout(g.room.timer)}
   this.entrants=[];this.current=[];this.rounds=[];this.done=false;this.size=this.capacity;this.stages=this.originalStages;
   for(const q of this.members)this.detach(q)
  }
  this.board()
 }
}
