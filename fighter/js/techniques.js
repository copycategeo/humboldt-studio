// V054. All dimensions are in stage units. Only effects travel independently.
function halo(x,y,r,color,a=1){
 const g=fx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
 fx.save();fx.globalAlpha*=clamp(a);fx.fillStyle=g;fx.fillRect(x-r,y-r,2*r,2*r);fx.restore();
}
function bookGuard(y,dir,alpha){
 // Project from the book in his hands. A last-moment guard is open on contact.
 const remaining=first+move.time-t;
 const open=remaining>0?smooth(Math.max((t-guardAt)/.205,1-remaining/.19)):smooth(alpha);
 const frame=open<.18?0:open<.51?1:open<.86?2:3;
 const im=attackArt[tuanBook+frame];
 if(!spriteReady(im))return;
 const h=mix(58,128,open);
 fxAt(mix(72,157,open),mix(401,y,open),()=>{
  halo(0,0,h*1.06,'#ffd990',.46*open);
  sprite(tuanBook+frame,0,0,h*im.naturalWidth/im.naturalHeight);
 },1,mix(.21,-.045,open),1,dir);
}
function pulse(x,y,q,warm){
 const tint=warm?'#ffa74d':'#a5d4df',r=71+61*q;
 fxAt(x-10,y,()=>{
  halo(0,0,r,tint,.74);
  for(let i=0;i<4;i++){
   const k=1-i*.13;
   fxAt(-i*11,0,()=>{
    fx.fillStyle=i===0?'#fffbe8':tint;
    fx.beginPath();fx.moveTo(-92,-r);
    fx.bezierCurveTo(39,-r*.53,57,r*.39,-65,r);
    fx.bezierCurveTo(12,r*.38,24,-r*.44,-92,-r);fx.fill();
   },k,.045*i,1-i*.2);
  }
  for(let i=0;i<12;i++){
   const h=(i*43)%147-76;
   streak(8-0.009*h*h,h,40+i*39%101,1.7,i%2?tint:'#fff4d8',-h*.22);
  }
 },1,.11);
}
function senseOfPlace({p,n,x,y,v,behind,end,dt}){
 if(n===1&&behind){
  const q=p.progress;
  rise(20,x-1,634,225,(q-.2)*2.0);
  rise(19,Math.min(x-80,239),642,167,(q-.36)*2.3);
  halo(Math.min(x-53,266),438,116,'#ffb339',smooth((q-.66)*4));
 }
 if(behind||!v)return;
 fx.globalAlpha*=smooth(v/.15);
 if(n===2){
  for(let j=2;j>=0;j--){
   const q=clamp(v*1.23-.115*j);
   const xx=mix(-25,x-156,q);
   fxAt(xx,642,()=>drawHero(fx,2,[4,6,3][j]),1,0,[.69,.41,.25][j]*smooth(q/.18));
  }
 }else if(n===3){
  const r=smooth((v-.18)/.82),xx=mix(21,x-38,r),yy=mix(432,y,r)-96*Math.sin(r*Math.PI);
  for(let j=0;j<12;j++){
   const q=clamp(r-j*.026);
   ellipse(mix(22,x-38,q),mix(432,y,q)-96*Math.sin(q*Math.PI)+4*Math.sin(j*3),5-j*.31,4-j*.22,'#ffe0b3');
  }
  halo(xx,yy,83,'#ff264e',.84);
  fxAt(xx,yy,()=>{for(let j=-4;j<5;j++)streak(0,j*5,125-13*Math.abs(j),3,j%2?'#ff1139':'#fea478',9*j);},1,-.36*Math.cos(r*Math.PI),r);
  sprite(5,xx,yy,23+67*smooth(v/.38),-.24*Math.sin(r*Math.PI));
 }else{
  const q=n===4?smooth((v-.53)/.47):n===1?smooth((v-.61)/.39):v;
  if(n===4){
   const u=smooth((p.progress-.35)/.65),cx=mix(91,x-26,u),cy=mix(421,y,u)-127*Math.sin(Math.PI*u);
   const power=smooth((p.progress-.26)/.34);
   halo(cx,cy,191,'#ff184e',power*.84);
   for(let i=0;i<8;i++){
    const a=TAU*i/8+u*4,r=161*(1-u)+18;
    sprite(5,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.72,34,-.2*Math.sin(a),power*(1-u));
   }
   sprite(5,cx,cy,155*power,0,power);
  }
  if(q<=0)return;
  const xx=mix(n===1?x-74:152,x-22,q),yy=mix(n===1?435:419,y,q);
  fxAt(0,0,()=>{if(n===4)halo(xx,yy,165,'#ffce73',.82);pulse(xx,yy,q,n!==0);},1,0,smooth(q/.18));
 }
}
// An engraved, south-up game illustration. Keep the continents facing the
// same way even when a right-hand fighter projects the medallion.
let reliefPlate;
function atlas(x,y,w,turn){
 const dir=fx.getTransform().a<0?-1:1;
 if(!reliefPlate){
  const scene=fx;
  reliefPlate=document.createElement('canvas');
  reliefPlate.width=reliefPlate.height=420;
  fx=reliefPlate.getContext('2d');
  fx.translate(210,210);fx.scale(2,2);
  sprite(6,0,0,202);
  ellipse(0,0,81,81,'#123974','#d6d2c6',1.5);
  for(let j=0;j<7;j++)ring(0,0,11+j*10,'#67b6d4',.26,.6);
  // Africa and the Nile above the Mediterranean, Arabia and Asia to the left.
  const land=[
   [[-67,-35],[-39,-55],[-20,-66],[4,-73],[27,-67],[42,-58],[58,-43],[62,-24],[71,-14],[65,-3],[47,-6],[37,-12],[25,-9],[16,-16],[5,-16],[-6,-25],[-17,-44],[-31,-44],[-47,-38]],
   [[-20,-37],[-6,-21],[1,-13],[-5,-5],[11,4],[17,1],[29,4],[35,12],[42,14],[39,4],[48,7],[53,14],[62,12],[72,4],[73,20],[63,30],[55,35],[55,48],[39,46],[36,55],[23,65],[0,71],[-30,64],[-51,52],[-61,35],[-70,20],[-70,0],[-62,-12],[-56,5],[-46,7],[-38,-21],[-34,-10],[-22,0],[-15,-6],[-28,-16],[-32,-29]]
  ];
  // Cache an irregular chased edge and a shallow bevel at a fixed resolution.
  const silver=fx.createLinearGradient(-53,-56,48,52);
  ['#a99b89','#eae0ce','#ac9c88','#ded3c2','#a69789','#f7edd7'].forEach((ink,k)=>silver.addColorStop(k/5,ink));
  let seed=7123;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const pts of land){
   const coast=[];
   for(let k=0;k<pts.length;k++){
    const [x0,y0]=pts[k],[x1,y1]=pts[(k+1)%pts.length],steps=Math.ceil(Math.hypot(x1-x0,y1-y0)/1.35);
    for(let i=0;i<steps;i++)coast.push([mix(x0,x1,i/steps)+rand()*2.6-1.3,mix(y0,y1,i/steps)+rand()*2.6-1.3]);
   }
   path(coast.map(([a,b])=>[a+1.5,b+2.2]),'#051434','#041932',1);
   path(coast,silver,'#fdf1d7',.84);
   fx.save();fx.clip();
   for(let i=0;i<1130;i++){
    const x=rand()*155-78,y=rand()*155-78;
    fx.fillStyle=i%2?'#fdf1ddae':'#56473777';fx.fillRect(x,y,.85,.65);
   }
   for(let j=0;j<66;j++){
    const x=rand()*144-72,y=rand()*140-70;
    ellipse(x,y,1.03,1.03,'#75472d','#ffeece',.55);
    line([[x+2,y],[x+3+rand()*4,y-.35]],'#745943',.48);
   }
   fx.restore();
  }
  line([[8,-16],[6,-29],[14,-43],[10,-52]],'#31547d',2);
  line([[6,-29],[0,-42],[-5,-50]],'#31547d',1);
  line([[15,6],[20,16],[11,24],[-8,26]],'#31547d',2);
  for(const [u,b,k] of [[-24,29,8],[21,-38,5],[5,46,6],[37,-28,3],[-54,18,3]]){
   for(let j=0;j<k;j++){let l=u+6*j,m=b+Math.sin(j*1.4)*3;
    path([[l-4,m],[l,m-6],[l+4,m]],'#f1e1bc','#836b55',.8);}
  }
  for(const [u,b] of [[55,42],[65,35],[-42,-27],[-56,-19],[34,-1],[49,1],[-70,-24]])ellipse(u,b,2,3,'#f3e1ba');
  ring(0,0,83,'#fff5d3',.73,1);
  fx.save();fx.beginPath();fx.arc(0,0,81,0,TAU);fx.clip();
  fx.globalCompositeOperation='soft-light';sprite(6,0,0,202,0,.83);
  fx.restore();fx=scene;
 }
 fxAt(x,y,()=>{
  fx.imageSmoothingEnabled=true;
  fx.drawImage(reliefPlate,-105,-105,210,210);
 },w/200,turn,1,dir);
}
function sandFront(x,y,v,r){
 for(let j=0;j<10;j++){
  const a=TAU*(v*1.7+j/10),yy=y+r*(.88-j*.20);
  const pts=[];
  for(let i=0;i<=12;i++)pts.push([x+Math.cos(a+i*.22)*r*(.18+j*.052),yy+i*2.5+12*Math.sin(a+i*.22)]);
  line(pts,j%3?'#ebb45dce':'#ffecabbc',3+j%4);
  for(let i=0;i<4;i++)ellipse(x+r*Math.cos(a+i*.3)*.76,yy+Math.sin(a*3+i)*26,2,2,'#fee4a0');
 }
}
function silverWorld({p,n,x,y,v,behind,end,dt}){
 const q=p.progress;
 if(n===4){
  if(behind){
   const xx=mix(70,222,smooth(q/.6)),yy=mix(375,302,smooth(q/.6));
   const w=74+313*smooth(q/.58);
   halo(xx,yy,291,'#93d7ff',.58);atlas(xx,yy,w,.52*(1-smooth(q/.66)));
   ring(xx,yy,w*.54,'#c5e5ff',.86,2);
   for(let i=0;i<4;i++)rise(15,x-143+78*i,644,137+i*14,(q-.42-i*.07)*3.7);
  }else if(q>.54){
   const u=smooth((q-.54)/.46);
   fx.globalAlpha*=smooth(u*5);
   atlas(mix(163,x-56,u),mix(342,y,u),184,TAU*u);
   sandFront(mix(171,x,u),mix(270,y-39,u),u,110);
  }
  return;
 }
 if(behind||v<=0)return;
 fx.globalAlpha*=smooth(v/.19);
 if(n===0){
  const u=end?1-smooth(dt/.32):v,xx=mix(160,x-56,u),yy=mix(391,y,u)+(end?64:-59)*Math.sin(u*Math.PI);
  halo(xx,yy,108,'#5fc6ff',.63);ring(xx,yy,67,'#9bdbff',.8,2);
  travelMark(xx,yy,end?Math.PI:0,.83,93,'#8cceff');
  atlas(xx,yy,127,TAU*(v+(end?dt/.32:0)));
 }else if(n===1){
  const xx=mix(100,x-49,v);
  const yy=mix(443,y,v);
  sandFront(xx-35,yy,v,87);
  atlas(xx,yy,159,-TAU*v);
 }else if(n===2){
  sandFront(mix(98,x-13,v),mix(464,y,v),v,55+v*89);
 }else{
  const u=smooth((v-.28)/.72),xx=mix(86,x,v),yy=mix(265,y-74,u);
  travelMark(xx,yy-44,Math.PI/2,u,127,'#8ac7ff');atlas(xx,yy,102+149*smooth(v/.55),.4*(1-v));
 }
}
function soldier(key,x,floor,h,a){
 const im=attackArt[key],w=h*im.naturalWidth/im.naturalHeight;
 sprite(key,x,floor-h*.5,w,0,a);
}
function phalanx(x,q,count,wall){
 for(let j=count-1;j>=0;j--){
  const a=smooth(q*7-j*.27),run=clamp((q-.03*j)/(.98-j*.03)),u=smooth(run);
  if(!a)continue;
  const key=wall||run<.24?16:run<.77?17:18;
  const h=(wall?261:key===16?232:key===17?203:183)-j*9;
  const reach=h*attackArt[key].naturalWidth/attackArt[key].naturalHeight;
  const finish=x-(wall?56:reach*.5)+4-j*(wall?59:37);
  const xx=mix(62-38*j,finish,u),floor=642-j*14-7*Math.abs(Math.sin(12*run))*Math.sin(Math.PI*run);
  fxAt(0,0,()=>{
   ellipse(xx-20,floor,h*.28,8,'#22192477');
   if(run>.27)travelMark(xx-h*.25,floor-h*.36,0,.66,83,'#ffd587');
   soldier(key,xx,floor,h,1);
  },1,0,a*(1-j*.042));
 }
}
function geodesy({n,p,x,y,v,behind}){
 if(behind){
  if(n===4)solarMeasure(p.progress);
  return;
 }
 if(n===4){phalanx(x,clamp((p.progress-.48)/.52),5,false);return;}
 if(n>=2){if(v>0)phalanx(x,v,3,n===3);return;}
 if(n===0){
  const q=smooth(p.progress/.48);
  const xx=mix(109,166,q)+(x-218)*v,yy=mix(333,426,q)+(y-426)*v-88*Math.sin(Math.PI*v);
  if(v)travelMark(xx-26,yy,.03,1,94,'#82deff');
  sprite(7,xx,yy,73+38*q,TAU*v);
 }else{
  const xx=mix(91,x-48,v)-65*Math.sin(TAU*v),yy=mix(302,y,v)-134*Math.sin(Math.PI*v);
  const ax=p.f===6?273:p.f===5?135:80,ay=p.f===6?404:p.f===5?282:442;
  for(let i=0;i<18;i++){
   const u=i/18;
   ellipse(mix(ax,xx,u),mix(ay,yy,u)+33*Math.sin(Math.PI*u),7,i%2?2:4,'#574029','#ffc96e',2);
  }
  sprite(7,xx,yy,99,TAU*v);
 }
}
techniques[2]=senseOfPlace;
techniques[3]=silverWorld;
techniques[5]=geodesy;
