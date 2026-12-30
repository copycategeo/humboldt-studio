// Match presentation. The server owns the ready state and the first question.
const versus=(()=>{
 const panel=$('vs-room'),canvas=$('vs-screen'),g=canvas.getContext('2d'),cue=$('vs-cue');

 let data,player,room,stamp,anim=0,intro=false;
 const side=i=>i?'#ff8262':'#67eaff';
 function label(s,x,y,size,fill='#fff',max=680,face='sans-serif'){
  g.font='900 '+size+'px '+face;g.textAlign='center';g.textBaseline='middle';
  g.lineJoin='round';g.lineWidth=Math.max(3,size*.075);g.strokeStyle='#050c20';g.strokeText(s,x,y,max);g.fillStyle=fill;g.fillText(s,x,y,max)
 }
 function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function emblem(scale){
  if(scale<=0)return;
  g.save();g.translate(800,414);g.scale(scale,scale);g.transform(1,0,-.19,1,0,0);
  const gold=g.createLinearGradient(0,-73,0,72);
  for(const [v,color] of [[0,'#fff9da'],[.46,'#ffd350'],[.49,'#a64a18'],[.8,'#ffe88c'],[1,'#ed802b']])gold.addColorStop(v,color);
  g.shadowColor='#ff7925';g.shadowBlur=27;
  label('VS',0,10,192,'#631d16',300);label('VS',0,0,192,gold,300);g.restore()
 }
 function fighter(id,i,time,arrive,ghost){
  const idle=motionOf(id)?.idle,poses=stanceArt[id];
  const [f]=stepPhase(id,time+i*.15),frame=idle?idle[f]:-1;
  const im=idle?heroFrames[id][frame]:poses[f];
  if(!spriteReady(im)||(!idle&&!spriteReady(poses[0])))return;
  const h=ROSTER[id].height,rest=idle?1:h/poses[0].naturalHeight;
  const k=idle?celScale(id,frame):(h-[0,4,9][f])/im.naturalHeight;
  const heel=[101,95,79,0,76,84,0,103,76][id];
  const pivot=idle?GEOGRAPHER_ART[id].anchors[frame]*k:(stancePivots[id][f]-heel/rest)*k+heel;
  const cell=battleCell(im,id,frame,k);
  g.save();g.translate(i?1190+arrive:410,630);g.scale(i?-1.36:1.36,1.36);
  g.fillStyle='#040716ac';g.beginPath();g.ellipse(0,0,120,10,0,0,Math.PI*2);g.fill();
  artSampling(g);if(ghost){g.filter='brightness(0.07)';g.globalAlpha=.8}
  g.drawImage(cell,-pivot,-cell.height*pixelPitch,cell.width*pixelPitch,cell.height*pixelPitch);
  if(id===5&&!ghost&&spriteReady(attackArt[7])){
   const orb=attackArt[7],w=73;g.drawImage(orb,106-w/2,-322+[0,4,9][f]-w/2,w,w*orb.height/orb.width)
  }
  g.restore()
 }
 function lobby(time){
  box(0,0,1600,900,'#253958');
  box(0,0,1600,900,'#07132d66');
  box(0,0,1600,98,'#06142aea');box(0,96,1600,3,'#ffca50');
  label(room+(data.levelFixed?'   ·   교실 설정   ·   '+['쉬움','보통','어려움','아주 어려움'][data.levels[0]]+'   ·   '+(data.goal===2?'3판 2선승제':'단판제'):data.fixed?'   ·   1P가 문제 난이도를 정합니다':'   ·   1P가 지도와 문제 난이도, 경기 방식을 정합니다'),800,51,36,'#ffdb6a',1450);
  const joined=data.heroes.length===2,ms=time*1000+data.now-data.arrived;
  for(let i=0;i<2;i++){
   const x=i?1190:410,id=data.heroes[i],ghost=id==null;
   const q=!i||ghost?1:clamp(ms/850);
   const step=(smooth(q*2)+smooth(q*2-1))*.5;
   fighter(ghost?0:id,i,q<1?q*1.2:time,490*(1-step),ghost);
   box(x-339,646,678,125,'#081631f2');box(x-339,646,678,5,side(i));
   label(ghost?'상대방 기다리는 중':(i+1)+'P   '+data.labels[i],x,692,32,'#fff',636);
   label(ghost?'· · ·':ROSTER[id].name+'   /   '+['쉬움','보통','어려움','아주 어려움'][data.levels?.[i]??1]+'   /   '+(data.ready[i]?'준비 완료':'대기 중'),x,740,28,data.ready[i]?'#ffdc55':side(i))
  }
  if(joined)emblem(.9*smooth((ms-480)/270))
 }
 function clash(t){
  const zoom=smooth(t/.8),shock=clamp(1-(t-.8)/.36)*(t>=.8?1:0);
  g.save();g.translate(9*shock*Math.sin(t*151),6*shock*Math.cos(t*126));
  for(let i=0;i<2;i++){
   const id=data.heroes[i],im=portrait(id);
   g.save();if(i){g.translate(1600,0);g.scale(-1,1)}
   g.beginPath();g.moveTo(-20,-20);g.lineTo(i?699:900,-20);g.lineTo(i?899:700,920);g.lineTo(-20,920);g.closePath();g.clip();
   const grad=g.createLinearGradient(0,0,820,550);grad.addColorStop(0,i?'#611e2a':'#102a66');grad.addColorStop(1,i?'#ff6935':'#1abbea');
   g.fillStyle=grad;g.fillRect(-20,-20,960,950);
   for(let j=0;j<35;j++)box((j*187+t*1250)%1360-480,j*27,360,3,'#ffffff23');
   if(spriteReady(im)){const h=900+105*zoom,w=h*im.naturalWidth/im.naturalHeight;
    g.drawImage(im,350-w/2-430*(1-smooth(t/.46)),900-h,w,h)}
   g.restore()
  }
  g.strokeStyle='#fff2b5';g.lineWidth=6;g.beginPath();g.moveTo(900,0);g.lineTo(700,900);g.stroke();
  for(let i=0;i<2;i++)label(ROSTER[data.heroes[i]].name,i?1200:400,771,84,'#ffdc67',630);
  const burst=clamp((t-.79)/.65);
  if(burst>0&&burst<1){
   g.save();g.translate(800,414);g.rotate(t*.25);g.globalAlpha=1-burst;
   for(let j=0;j<42;j++){g.rotate(2.4);box(75+burst*(300+j%7*48),-3,110*(1-burst),6,'#fff4a0')}g.restore()
  }
  if(t>.62)emblem(1.28+1.4*(1-smooth((t-.62)/.2)));
  g.restore();if(shock>0)box(0,0,1600,900,'rgba(255,245,207,'+shock*.75+')');
  panel.style.opacity=1-smooth((t-1.5)/1);
 }
 function paint(now){
  anim=0;const time=Math.max(0,(now-stamp)/1000);
  if(intro&&time>=2.5){
   panel.hidden=true;cue.hidden=false;cue.textContent=time<3?'ROUND 1':time<3.5?'READY':'FIGHT';
   const phase=time<3?time-2.5:time<3.5?time-3:time-3.5;
   cue.style.transform='scale('+(1+.65*(1-smooth(phase/.18)))+')';
   cue.style.opacity=1-smooth((phase-.36)/.16)
  }else{
   g.clearRect(0,0,1600,900);if(intro)clash(time);else lobby(time)
  }
  if(!intro||time<4)anim=requestAnimationFrame(paint)
 }
 function hide(){cancelAnimationFrame(anim);anim=0;panel.hidden=cue.hidden=true}
 function show(m,seat,name){
  for(const id of m.heroes){portrait(id);warmGroup(id)}
  if(m.heroes.length===2)warmGroup(-1);
  else stanceArt[0].forEach(im=>{if(!im.src)im.src=spritePaths.get(im)});
  const next=m.phase==='ready',keep=!next&&!intro&&data&&data.arrived===m.arrived&&!panel.hidden;
  hide();data=m;player=seat;room=name;intro=next;
  if(!keep)stamp=performance.now()-(next?4000-m.until+m.now:0);
  panel.style.opacity=1;panel.hidden=false;$('vs-actions').hidden=next;
  $('vs-kick').hidden=next||player!==0||m.heroes.length!==2;
  $('vs-pick').hidden=$('vs-ready').hidden=player<0;
  if(!next){
   $('vs-pick').disabled=m.ready[player]===true;
   const hints=$('vs-hints');
   hints.textContent=m.initials?'초성 ON':'초성 OFF';hints.disabled=m.fixed||player!==0||!!m.ready[0];
   hints.title=m.fixed?'교실 개설자 설정':'1P 설정';
   const concept=$('vs-concept');
   concept.hidden=!m.kr;concept.disabled=hints.disabled;concept.title=hints.title;
   concept.textContent=m.concept?'개념 ON':'개념 OFF';
   concept.setAttribute('aria-pressed',String(!!m.concept));
   const goal=$('vs-goal');
   goal.value=m.goal||1;goal.disabled=m.fixed||player!==0||!!m.ready[0];
   goal.title=m.fixed?'교실 개설자 설정':player===0?'경기 방식 선택':'방장 설정';
   const level=$('vs-level'),mapType=$('vs-map');
   mapType.value=m.kr?'kr':'world';mapType.disabled=m.fixed||player!==0||!!m.ready[0];mapType.hidden=player<0;
   levelOptions(level,m.kr);
   level.hidden=player<0||!m.levels;
   level.value=String(m.levels?.[0]??1);
   level.disabled=!!m.levelFixed||player!==0||!!m.ready[0];
   $('vs-ready').disabled=m.heroes.length<2||m.levels?.[0]!==m.levels?.[1];
   const readyButton=$('vs-ready');
   readyButton.textContent=m.ready[player]?'준비 취소':'준비 완료';
   if(player>=0&&!m.ready[player]&&!readyButton.disabled){
    readyButton.disabled=true;readyButton.textContent='선수 준비 중';
    const prepare=()=>warmMatch(m.heroes).then(ok=>{
     if(m!==data||panel.hidden)return;
     readyButton.textContent=ok?'준비 완료':'불러오기 재시도';
     readyButton.disabled=false;
     readyButton.dataset.retry=ok?'':'yes'
    });
    readyButton.dataset.retry='';prepare()
   }
  }
  paint(performance.now())
 }
 return {show,hide}
})();
