import '../data/damage.js';
import '../data/korea.js';
import '../data/arenas.js';
import answers,{quizSeconds as seconds,shuffledQuiz} from './answers.mjs';
const lengths=[920,1020,1120,1020];
export const compact=new WeakSet();
// Only anonymous numbers and match totals leave the lobby.
export function standings(members){
 return Array.from(members,m=>[m.serial,m.victories||0]).sort((a,b)=>b[1]-a[1]||a[0]-b[0])
}
export class Room {
 constructor(empty=()=>{}){this.initials=false;this.goal=1;this.fixed=false;this.empty=empty;this.clients=new Set();this.players=[];this.ready=new Set();this.levels=[1,1];this.closed=false;this.rosterVersion=0}
 send(c,msg){if(c.readyState===1)c.send(JSON.stringify(msg))}
 broadcast(msg){
  const text=JSON.stringify(msg);
  for(const c of this.clients)if(c.readyState===1)c.send(text)
 }
 sync(c){this.send(c,{...this.s,now:Date.now()})}
 update(phase,until){
  clearTimeout(this.timer);Object.assign(this.s,{phase,until});
  // WebSockets preserve order. Spectators get a full snapshot on entry and every new match.
  const frame={...this.s,now:Date.now()},text=JSON.stringify(frame);
  let delta;
  for(const c of this.clients){
   if(c.readyState!==1)continue;
   if(!this.lastFrame||phase==='ready'||!compact.has(c)||this.players.some(p=>p.c===c)){c.send(text);continue}
   if(!delta){
    const changes={phase,now:frame.now,until};
    for(const [key,value] of Object.entries(frame)){
     if(JSON.stringify(value)!==JSON.stringify(this.lastFrame[key]))changes[key]=value??null
    }
    delta=JSON.stringify({delta:changes})
   }
   c.send(delta)
  }
  this.lastFrame=JSON.parse(text);
  if(phase==='over'&&this.isDuel)this.timer=setTimeout(()=>this.waiting(),3000);
  else if(until)this.timer=setTimeout(()=>this.advance(),Math.max(1,until-Date.now()))
 }
 staging(single){
  const msg={staging:true,rosterVersion:this.rosterVersion,kr:!!this.kr,concept:!!(this.kr&&this.concept),goal:this.goal,initials:this.initials,fixed:this.fixed,levelFixed:!!this.levelFixed,levels:this.levels,heroes:this.players.map(p=>p.hero),labels:this.players.map(p=>p.label),ready:this.players.map((p,i)=>this.ready.has(i)),now:Date.now(),arrived:this.arrived};
  if(single)this.send(single,msg);else this.broadcast(msg)
 }
 join(c,role,hero,label,onWin){
  if(this.closed||role==='watch'&&this.players.length!==2||role==='host'&&this.clients.size||role!=='host'&&!this.players.length||role!=='watch'&&this.players.length>=2||this.clients.size>=(this.maxClients??22)){
   c.close(4001,'unavailable');return
  }
  this.clients.add(c);
  this.isDuel=true;
  const seat=role==='watch'?-1:this.players.length;
  if(seat>=0){this.rosterVersion++;this.players.push({c,hero,label,onWin});this.onRoster?.()}
  this.send(c,{seat,label});
  if(this.s)this.sync(c);
  else{
   if(seat===1)this.arrived=Date.now();
   if(seat>=0){clearTimeout(this.timer);this.timer=setTimeout(()=>this.close(4003),600000)}
   this.staging(seat<0?c:null)
  }
  c.addEventListener('message',e=>{
   if(this.closed||typeof e.data!=='string'||e.data.length>250)return;
   if(e.data==='ping'){this.send(c,{pong:1});return}
   const seat=this.players.findIndex(p=>p.c===c);
   if(seat<0)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(!this.s){
    if(m?.kick===true){
     if(seat===0&&this.players.length===2&&m.version===this.rosterVersion){
      const target=this.players[1].c;
      this.depart(target);target.close(4006,'removed')
     }
     return
    }
    if(typeof m?.kr==='boolean'&&!this.fixed&&seat===0&&!this.ready.has(0)){
     if(!!this.kr!==m.kr){this.kr=m.kr;this.concept=false;this.ready.clear();this.staging()}
    }else if(typeof m?.concept==='boolean'&&this.kr&&!this.fixed&&seat===0&&!this.ready.has(0)){
     if(m.concept!==this.concept){this.concept=m.concept;this.ready.clear();this.staging()}
    }else if(typeof m?.initials==='boolean'&&!this.fixed&&seat===0&&!this.ready.has(0)){
     if(m.initials!==this.initials){this.initials=m.initials;this.ready.clear();this.staging()}
    }else if([1,2].includes(m?.goal)&&!this.fixed&&seat===0&&!this.ready.has(0)){
     if(this.goal!==m.goal){this.goal=m.goal;this.ready.clear();this.staging()}
    }else if(!this.levelFixed&&Number.isInteger(m?.level)&&m.level>=0&&m.level<seconds.length&&seat===0&&!this.ready.has(0)){
     if(this.levels[seat]!==m.level){
      this.levels.fill(m.level);this.ready.clear();this.staging()
     }
    }else if(Number.isInteger(m?.hero)&&m.hero>=0&&m.hero<9&&!this.ready.has(seat)){
     if(this.players[seat].hero===m.hero)return;
     this.players[seat].hero=m.hero;this.onRoster?.();this.staging()
    }else if(typeof m?.ready==='boolean'&&this.players.length===2&&this.levels[0]===this.levels[1]){
     if(m.ready)this.ready.add(seat);else this.ready.delete(seat);
     if(this.ready.size===2)this.begin();else this.staging()
    }
    return
   }

   if(typeof m?.answer==='string')this.answer(seat,m)
  });
  c.addEventListener('close',()=>this.depart(c));
  c.addEventListener('error',()=>this.depart(c))
 }
 depart(c){
  if(!this.clients.delete(c)||this.closed)return;
  const i=this.players.findIndex(p=>p.c===c);
  if(i<0)return;
  if(this.s&&this.s.phase!=='over'&&!this.s.wins.includes(this.goal))return this.close(4002);
  this.players.splice(i,1);
  if(!this.players.length)return this.close(4002);
  this.waiting()
 }
 waiting(){
  if(this.closed)return;
  clearTimeout(this.timer);
  if(this.s?.wins.indexOf(this.goal)===1&&this.players.length===2)this.players.reverse();
  this.s=null;this.lastFrame=null;this.ready.clear();this.rosterVersion++;
  this.arrived=Date.now();
  for(const c of [...this.clients]){
   const seat=this.players.findIndex(p=>p.c===c);
   if(seat<0){this.clients.delete(c);if(c.readyState===1)c.close(4007,'lobby');continue}
   this.send(c,{seat,label:this.players[seat].label})
  }
  this.onRoster?.();this.staging();
  this.timer=setTimeout(()=>this.close(4003),600000)
 }
 close(code){
  if(this.closed)return;this.closed=true;clearTimeout(this.timer);this.empty();
  for(const c of this.clients)if(c.readyState===1)c.close(code,'ended')
 }
 begin(){
  this.ready.clear();this.deck=[];this.moves=[];
  this.arena=globalThis.GEO_ARENAS.pick(this.players.map(p=>p.hero),this.arena);
  this.s={kr:!!this.kr,concept:!!(this.kr&&this.concept),arena:this.arena,goal:this.goal,initials:this.initials,wins:[0,0],roundNo:1,level:this.levels[0],questionSeconds:seconds[this.levels[0]],labels:this.players.map(p=>p.label),heroes:this.players.map(p=>p.hero),hp:[100,100],energy:[0,0],num:0,end:Date.now()+64000};
  this.update('ready',this.s.end-60000)
 }
 pick(a,size){
  if(!a.length)for(let i=0;i<size;i++)a.push(i);
  return a.splice(Math.floor(Math.random()*a.length),1)[0]
 }
 nextQuestion(){
  if(!this.deck.length){
   this.deck=(this.kr?KoreaQuiz.deal:shuffledQuiz)(this.s.level,this.previousCountry,this.s.num===0?this.opener:-1);
   if(this.s.num===0)this.opener=this.deck.at(-1)
  }
  return this.previousCountry=this.deck.pop()
 }
 ask(){
  const s=this.s;
  Object.assign(s,{askedAt:Date.now(),num:s.num+1,q:this.nextQuestion(),who:-1,blocked:false,special:false,decisive:false,first:0,guardAt:0,hit:0,move:0});
  this.update('ask',Math.min(s.end,Date.now()+s.questionSeconds*1000))
 }
 answer(i,m){
  const s=this.s,now=Date.now();
  if(m.num!==s.num||now>=s.until||!(s.phase==='ask'||s.phase==='wind'&&!s.special&&i!==s.who&&!s.blocked))return;
  if(!(s.kr?KoreaQuiz.rows[s.q][1].split("/"):answers[s.q]).includes(m.answer.replace(/\s/g,'').toUpperCase())){
   this.send(this.players[i].c,{wrong:true});return
  }
  if(s.phase==='ask'){
   Object.assign(s,{who:i,special:s.energy[i]>=100,first:now,move:this.pick(this.moves,4)});
   this.update('wind',now+lengths[s.move])
  }else{s.blocked=true;s.guardAt=now;this.update('wind',s.until)}
 }
 finishRound(){
  const s=this.s;
  const win=s.hp[0]===s.hp[1]?-1:Number(s.hp[1]>s.hp[0]);
  s.roundWinner=win;
  s.expired=!s.hp.includes(0);
  if(win>=0 && ++s.wins[win]===this.goal && !this.closed && this.players.every(p=>p.c.readyState===1)){
   this.players[win].onWin?.()
  }
  if(!s.expired&&s.wins.includes(this.goal))return this.update('over',0);
  this.update('intermission',Date.now()+(s.expired?2850:1650))
 }
 advance(){
  const s=this.s,i=s.who,j=1-i;
  if(this.closed)return;
  if(s.phase==='intermission'){
   if(s.wins.includes(this.goal))return this.update('over',0);
   const until=Date.now()+2300;
   Object.assign(s,{hp:[100,100],energy:[0,0],roundNo:1+s.wins[0]+s.wins[1],end:until+60000,q:undefined,who:-1,special:false,decisive:false,blocked:false});
   return this.update('roundIntro',until)
  }
  if(s.phase==='roundIntro'){
   s.end=Date.now()+60000;return this.ask()
  }
  if(s.phase==='ready')return this.ask();
  if(s.phase==='result'||s.phase==='ask'&&Date.now()>=s.end){
   if(s.hp.includes(0)||Date.now()>=s.end)return this.finishRound();
   return this.ask()
  }
  if(s.phase==='wind'){
   const after=s.hp[j]-(s.special ? GEO_DAMAGE.special : GEO_DAMAGE.normal);
   s.decisive=!s.blocked&&(after<=0||s.until+(s.special?1650:1280)>=s.end&&s.hp[i]>after);
   const delay=s.special?1650:s.decisive?390:0;
   if(delay){s.end+=delay;return this.update(s.special?'cinema':'closing',s.until+delay)}
  }
  if(i>=0){
   if(s.special)s.energy[i]=0;
   if(!s.blocked)s.hp[j]=Math.max(0,s.hp[j]-(s.special ? GEO_DAMAGE.special : GEO_DAMAGE.normal));
   s.energy=s.energy.map((v,k)=>Math.min(100,v+(s.blocked?15:k===i?20:10)))
  }
  s.hit=Date.now();this.update('result',s.hit+(s.hp.includes(0)?2350:s.special&&!s.blocked?1650:1280))
 }
}
export function params(url){
 if(!url.startsWith("/duel/")&&!url.startsWith("https://")&&!url.startsWith("http://"))return;
 let parsed;try{parsed=new URL(url,'http://localhost')}catch{return}
 const {pathname,searchParams:q}=parsed;
 const role=q.get('role'),hero=Number(q.get('hero')),code=pathname.slice(6);
 if(!pathname.startsWith('/duel/')||!(/^[A-Z0-9]{6}$/.test(code))||!['host','join','watch'].includes(role)||!Number.isInteger(hero)||hero<0||hero>8)return;
 return {role,hero,code}
}
