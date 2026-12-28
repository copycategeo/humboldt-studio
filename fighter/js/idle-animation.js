function drawShadow(base,width=100,lift=0,p=null){
 const opacity=1-Math.min(.68,Math.max(0,lift)/165);
 c.save();c.translate(base,643);c.globalAlpha=opacity;
 c.scale(width*.96,10);const g=c.createRadialGradient(0,0,.18,0,0,1);
 g.addColorStop(0,'rgba(18,17,16,.65)');g.addColorStop(.62,'rgba(18,17,16,.32)');g.addColorStop(1,'rgba(18,17,16,0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}

// V059. Each cell is an independently drawn whole fighter.
const stanceArt=[
 ["assets/characters/humboldt/step-00.webp","assets/characters/humboldt/step-01.webp","assets/characters/humboldt/step-02.webp"],
 ["assets/characters/kim-jeong-ho/step-00.webp","assets/characters/kim-jeong-ho/step-01.webp","assets/characters/kim-jeong-ho/step-02.webp"],
 ["assets/characters/yi-fu-tuan/step-00.webp","assets/characters/yi-fu-tuan/step-01.webp","assets/characters/yi-fu-tuan/step-02.webp"],
 [],
 ["assets/characters/christaller/step-00.webp","assets/characters/christaller/step-01.webp","assets/characters/christaller/step-02.webp"],
 ["assets/characters/eratosthenes/step-00.webp","assets/characters/eratosthenes/step-01.webp","assets/characters/eratosthenes/step-02.webp"],
 [],
 ["assets/characters/davis/step-00.webp","assets/characters/davis/step-01.webp","assets/characters/davis/step-02.webp"],
 ["assets/characters/mercator/step-00.webp","assets/characters/mercator/step-01.webp","assets/characters/mercator/step-02.webp"]
].map(row=>row.map(loadSprite));
// Keep the supporting foot registered throughout the shallow step.
// The two lower stances remain in the source package, outside the idle loop.
const stancePivots=[
 [105,105,107], [106,106,106], [99,99,99],
 [100,100,100], [85,85,85], [106,106,106],
 [126,127,128], [110,110,110], [100,102,107]
];
// Hold on the planted feet, keep the lift brief. Durations in 60 Hz units.
const stanceBeats=[
 [0,24],[1,8],[2,15],[1,7],
 [0,35],[1,8],[2,18],[1,7]
];
const stanceLength=stanceBeats.reduce((n,p)=>n+p[1],0);
const stanceClock=[null,null];
function releaseStance(i){stanceClock[i]=null;}
function stepPhase(id,elapsed){
 const speed=60/(.6+.4*ROSTER[id].period);
 let frame=(Math.max(0,elapsed)*speed)%stanceLength;
 for(let k=0;k<stanceBeats.length;k++){
  const [pose,length]=stanceBeats[k];
  if(frame<length)return [pose,stanceBeats[(k+1)%stanceBeats.length][0],frame/length];
  frame-=length;
 }
 return [0,1,0];
}
function drawIdle(i,base,time){
 const id=fighterIDs[i],dir=i?-1:1,row=stanceArt[id];
 let clock=stanceClock[i];
 if(!clock||clock.id!==id||time<clock.start){
  clock=stanceClock[i]={id,start:time,delay:i?.143:0};
 }
 const [f,next,fraction]=stepPhase(id,time-clock.start-clock.delay);
 const idle=motionOf(id)?.idle;
 if(idle){
  // Same beat as the original seven. Three whole-body cels share a planted stance.
  combatSprite(id,idle[f],base,642,dir);return;
 }
 const ready=row.every(spriteReady);
 if(ready){
  // Match the shallow dip of the duo. Use one uniform scale for the entire cel.
  const H=ROSTER[id].height,rest=H/row[0].naturalHeight;
  const s=(H-[0,4,9][f])/row[f].naturalHeight;
  const cell=battleCell(row[f],id,-1,s);
  const heel=[101,95,79,0,76,84,0,103,76][id];
  const x=Math.round((stancePivots[id][f]-heel/rest)*s+heel);
  c.save();artSampling(c);c.translate(base,642);c.scale(dir,1);
  c.drawImage(cell,-x,-cell.height*pixelPitch,cell.width*pixelPitch,cell.height*pixelPitch);
  c.restore();
 }else combatSprite(id,0,base,642,dir);
 if(id===5){
  // The globe moves independently, following the height of the open palm.
  const palm=[320,324,329];
  const y=ready?mix(palm[f],palm[next],smooth(fraction)):319;
  fx=c;sprite(7,base+dir*106,y+4*Math.sin(4*time),73,.12*Math.sin(time*2));
 }
}
