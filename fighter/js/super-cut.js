// Character-specific stage lighting, with a moving portrait cropped from the original sprite.
const showColors=[
 ['#ff5636','#ffbe66'],['#2da5b3','#fff0b3'],['#bd3954','#ffc688'],
 ['#3284c6','#b2faff'],['#e09724','#ffed92'],['#3e80db','#ffda74'],
 ['#5253e2','#8ff6fd'],['#c4582b','#ffd597'],['#9b48a6','#ffcf66']
];
function streak(x,y,length,thickness,tint,slope=0){
 path([[x,y],[x-length*.18,y+thickness],[x-length,y+slope],[x-length*.28,y-thickness*.36]],tint,null);
}
function superCut(id,dir,age){
 const enter=easeOut(age/.15),exit=smooth((age-.485)/.15),power=enter*(1-exit);
 if(power<.001)return;
 const [accent,light]=showColors[id],side=dir===1?0:1010;
 const eye=GEOGRAPHER_ART[id].eye||eyes[id],im=heroFrames[id][0];
 fx=c;fx.save();
 fx.fillStyle='rgba(4,6,15,'+(.83*power)+')';fx.fillRect(0,0,1010,752);
 fx.translate(side,0);fx.scale(dir,1);
 const skew=110,mid=422,h=186*power;
 const corners=[[-2,mid+skew*.5-h],[1012,mid-skew*.5-h],[1012,mid-skew*.5+h],[-2,mid+skew*.5+h]];
 path(corners,'#0b1020',accent,13);fx.save();fx.clip();
 const grad=fx.createLinearGradient(0,0,920,0);
 grad.addColorStop(0,accent);grad.addColorStop(.31,'#141426');grad.addColorStop(.67,'#0a1121');grad.addColorStop(1,accent+'66');
 fx.fillStyle=grad;fx.fillRect(0,0,1010,752);
 halo(225,411,350,accent,.97);
 for(let j=0;j<74;j++){
  const x=(j*179+age*(710+(j%5)*242))%1580,y=212+(j*103)%450-x*.105;
  streak(x,y,90+j*63%533,j%6===0?5:1,j%4?accent+'63':light+'8c',27);
 }
 const scale=(5.45+.55*age)*(motionOf(id)?310/GEOGRAPHER_ART[id].height:1);
 const px=472-355*(1-enter)+190*exit+age*51,py=377-age*15;
 fx.imageSmoothingEnabled=false;
 fx.save();fx.translate(px,py);
 fx.drawImage(im,-eye[0]*scale,-eye[1]*scale,im.naturalWidth*scale,im.naturalHeight*scale);
 fx.restore();
 const gleam=smooth((age-.12)/.12)*(1-smooth((age-.24)/.19));
 fxAt(px+18,py,()=>{
  halo(0,0,57,light,.88);
  path([[-91,1],[-6,-3],[0,-12],[4,-3],[176,-7],[6,3],[0,13],[-4,3]],'#fffbe1',null);
 },1,-.052,gleam*.83);
 for(let j=0;j<13;j++){
  const u=(j*.618+age*1.93)%1;
  streak(1030*u+200,506+j*7-97*u,186+j*13,1+j%3,j%4===0?light:accent+'a8',32);
 }
 fx.restore();
 path(corners,null,light,3);
 for(let i=0;i<2;i++){
  const u=mid+(i?1:-1)*h;
  streak(1050,u-59,1030,4,'#fff9e8',111);
  streak(870,u-37+(i?14:-14),618,2,accent,67);
 }
 fx.restore();
}
function cinemaLighting(id,dir,age,x,y){
 const [accent,light]=showColors[id],u=clamp(age/SPECIAL_CONTACT);
 const fade=1-smooth((age-SPECIAL_CONTACT)/(SPECIAL_SCENE-SPECIAL_CONTACT));
 const force=fade*smooth(age/.1),release=smooth((u-.67)/.33);
 fx=c;fx.save();fx.translate(dir>0?0:1010,0);fx.scale(dir,1);fx.globalAlpha=force;
 const border=fx.createRadialGradient(504,433,182,504,433,559);
 border.addColorStop(0,'#06091700');border.addColorStop(1,'#020413de');
 fx.fillStyle=border;fx.fillRect(0,0,1010,752);
 const height=60*force;
 fx.fillStyle='#060816';fx.fillRect(0,0,1010,height);fx.fillRect(0,752-height,1010,height);
 const cx=dir===1?x:1010-x;
 halo(cx,y,205,accent,.48*release);
 for(let j=0;j<39;j++){
  const a=j*2.39996,sx=Math.cos(a),sy=Math.sin(a)*.75;
  const r=218+(j*73)%531-(age*540%121)*release;
  if(j%2===0&&u<.71)continue;
  fxAt(cx,y,()=>{
   streak(r+120,0,57+(j*19)%141,j%4?1.5:3,j%3?accent:light);
  },1,Math.atan2(sy,sx),.15+.53*release);
 }
 for(let j=0;j<22;j++){
  const xx=(j*97+age*168)%1040,yy=655-((j*53+age*160)%352);
  streak(xx,yy,10+j%4*4,1.8,j%4===0?light:accent,10);
 }
 fx.restore();
}
function closingFocus(x,y,dir,v){
 fx=c;fx.save();
 const g=fx.createRadialGradient(x-dir*70,y,69,x-dir*70,y,501);
 g.addColorStop(0,'#08041400');g.addColorStop(1,'#030411df');
 fx.fillStyle=g;fx.globalAlpha=v;fx.fillRect(0,0,1010,752);
 for(let i=0;i<44;i++){
  const r=143+((i*91+Math.round(v*233))%288);
  fxAt(x,y,()=>streak(r+315,0,331,i%3?1:4,i%5?'#e5d9b1':'#f88141'),1,i*2.4,.55);
 }
 fx.restore();
}
