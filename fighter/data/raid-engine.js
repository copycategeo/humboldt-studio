// One clock and one shared boss per classroom. Only the server accepts hits.
globalThis.GeoRaid=class {
 constructor(s,emit){this.s=s;this.emit=emit;this.phase='wait';this.team=[];this.boss=this.player(0,s.teacher);this.boss.hp=s.boss;this.deck=[];this.seq=0}
 player(id,hero){return {id,hero,hp:100,energy:0,damage:0,hits:0,online:true,outcome:''}}
 alive(){return this.team.filter(p=>p.online&&p.hp>0)}
 join(id,hero){
  if(this.phase!=='wait'||!id||this.team.some(p=>p.id===id))return false
  this.team.push(this.player(id,hero));this.push();return true
 }
 leave(id){
  if(!id){if(this.phase!=='wait'&&this.phase!=='end')this.finish('선생님 연결 종료 · 경기 중단');return}
  if(this.phase==='wait')this.team=this.team.filter(p=>p.id!==id)
  else if(this.phase!=='end'){
   const p=this.team.find(p=>p.id===id);if(!p)return
   p.online=false;p.hp=0
   if(!this.alive().length)return this.finish('선생님 승리')
  }
  this.push()
 }
 pause(){
  if(this.paused||this.phase==='end')return
  clearTimeout(this.timer);this.paused=Date.now();this.push()
 }
 resume(){
  if(!this.paused||this.phase==='end')return
  const delay=Date.now()-this.paused;this.paused=0
  this.end+=delay;this.until+=delay;if(this.asked)this.asked+=delay
  for(const p of [this.boss,...this.team])if(p.at)p.at+=delay
  if(['ready','result'].includes(this.phase))this.schedule(this.until,this.ask)
  else this.plan()
  this.push()
 }
 push(event){this.emit({paused:!!this.paused,phase:this.phase,now:Date.now(),until:this.until,end:this.end,seq:this.seq,q:this.q,asked:this.asked,boss:this.boss,team:this.team,event,result:this.result})}
 schedule(at,fn){clearTimeout(this.timer);this.timer=setTimeout(()=>fn.call(this),Math.max(0,at-Date.now()))}
 start(){
  if(this.phase!=='wait'||!this.alive().length)return
  this.phase='ready';this.until=Date.now()+3000;this.end=this.until+120000;this.push();this.schedule(this.until,this.ask)
 }
 ask(){
  if(Date.now()>=this.end)return this.timeout()
  this.phase='ask';this.asked=Date.now();this.seq++;
  if(!this.deck.length)this.deck=(this.s.kr?KoreaQuiz.deal:GEO_QUIZ.shuffledQuiz)(this.s.level,this.q)
  this.q=this.deck.pop();this.until=Math.min(this.end,this.asked+GEO_QUIZ.quizSeconds[this.s.level]*1000)
  for(const p of [this.boss,...this.team]){p.at=0;p.pending=false;p.special=false;p.outcome=''}
  this.push();this.plan()
 }
 plan(){
  const deadlines=this.team.filter(p=>p.pending).map(p=>p.at+1000)
  this.schedule(Math.min(this.until,...deadlines),this.advance)
 }
 power(p){return p.special?GEO_DAMAGE.special:GEO_DAMAGE.normal}
 charge(p,x){p.energy=Math.min(100,p.energy+x)}
 advance(){
  if(!['ask','wave','drain'].includes(this.phase))return
  const now=Date.now(),landed=[]
  for(const p of this.team){
   if(!p.pending||p.at+1000>Math.min(now,this.end))continue
   p.pending=false
   const hit=Math.min(this.boss.hp,this.power(p))
   if(hit){this.boss.hp-=hit;p.hits++;p.damage+=hit;p.outcome='적중 −'+hit;landed.push(p.id);this.charge(p,20);this.charge(this.boss,10)}
  }
  if(!this.boss.hp)return this.finish('학생 팀 승리')
  if(now>=this.until){
   if(this.phase==='ask'&&now<this.end&&this.team.some(p=>p.pending)){this.phase='drain';this.until=Math.min(this.end,Math.max(...this.team.filter(p=>p.pending).map(p=>p.at+1000)));this.push();this.plan();return}
   if(this.phase==='wave'&&this.boss.at+1000<=this.end){
    for(const p of this.alive())if(!p.at){p.hp=Math.max(0,p.hp-this.power(this.boss));p.outcome='피격 −'+this.power(this.boss);this.charge(p,10)}
    this.charge(this.boss,20)
   }
   if(!this.alive().length)return this.finish('선생님 승리')
   if(now>=this.end)return this.timeout()
   this.phase='result';this.until=Math.min(this.end,now+1800);this.push();this.schedule(this.until,this.ask);return
  }
  if(landed.length)this.push('hit')
  this.plan()
 }
 answer(id,num,raw){
  if(this.paused||num!==this.seq||!['ask','wave'].includes(this.phase)||typeof raw!=='string'||raw.length>40)return
  this.advance()
  if(!['ask','wave'].includes(this.phase))return
  const p=id===0?this.boss:this.alive().find(v=>v.id===id)
  if(!p||p.at)return
  const now=Date.now()
  if(now>=this.until)return
  if(!(this.s.kr?KoreaQuiz.rows:GEO_QUIZ.duelCountries)[this.q][1].split('/').includes(raw.replace(/\s/g,'').toUpperCase()))return false
  p.at=now
  if(this.phase==='wave'){
   p.outcome='방어 성공';this.charge(p,15)
  }else{
   p.special=p.energy>=100;if(p.special)p.energy=0
   if(id){p.pending=true;p.outcome=p.special?'필살기!':'공격!'}
   else{
    for(const x of this.team)if(x.pending){x.pending=false;x.outcome='선생님 방어';this.charge(x,15)}
    this.phase='wave';this.until=Math.min(this.end,now+1000)
   }
  }
  this.push(id?'student':'teacher');this.plan();return true
 }
 timeout(){
  const delta=this.boss.hp*100*this.team.length-this.team.reduce((a,p)=>a+p.hp,0)*this.s.boss
  this.finish('시간 종료 · '+(delta>0?'선생님 승리':delta<0?'학생 팀 승리':'무승부'))
 }
 finish(result){this.paused=0;clearTimeout(this.timer);this.result=result;this.phase='end';this.push()}
}
