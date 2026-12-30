// V053. Positions below are in battle coordinates from the attacker's start,
// positive toward the other fighter. All time comes from the original quiz clock.
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
let fx;
function fxAt(x,y,fn,scale=1,angle=0,alpha=1,dir=1){fx.save();fx.translate(x,y);fx.rotate(angle);fx.scale(scale*dir,scale);fx.globalAlpha*=clamp(alpha);fn();fx.restore();}
function path(points,fill,stroke='#17202c',w=3){fx.beginPath();points.forEach(([x,y],j)=>j?fx.lineTo(x,y):fx.moveTo(x,y));fx.closePath();if(fill){fx.fillStyle=fill;fx.fill();}if(stroke){fx.strokeStyle=stroke;fx.lineWidth=w;fx.lineJoin='round';fx.stroke();}}
function line(points,color,w=4){fx.beginPath();points.forEach(([x,y],j)=>j?fx.lineTo(x,y):fx.moveTo(x,y));fx.strokeStyle=color;fx.lineWidth=w;fx.lineCap='round';fx.lineJoin='round';fx.stroke();}
function ellipse(x,y,rx,ry,fill,stroke,w=3){fx.beginPath();fx.ellipse(x,y,rx,ry,0,0,TAU);if(fill){fx.fillStyle=fill;fx.fill();}if(stroke){fx.strokeStyle=stroke;fx.lineWidth=w;fx.stroke();}}
function ring(x,y,r,color,alpha=1,w=5){fxAt(x,y,()=>ellipse(0,0,r,r,null,color,w),1,0,alpha);}
function mercatorPortal(x,y,dir,h,open,alpha=1){
 const q=clamp(open);if(q<.005||alpha<=0)return;
 fx.save();fx.translate(x,y);fx.scale(dir,1);fx.globalAlpha*=alpha;
 const rx=h*.30*q,ry=h*.5*q;
 const g=fx.createRadialGradient(0,0,0,0,0,ry*1.35);g.addColorStop(0,'rgba(250,135,20,.08)');g.addColorStop(.65,'rgba(255,169,41,.22)');g.addColorStop(1,'rgba(255,180,40,0)');fx.fillStyle=g;fx.fillRect(-ry*1.4,-ry*1.4,ry*2.8,ry*2.8);
 ellipse(0,0,rx+6*q,ry+6*q,'#a85618',null);ellipse(0,0,rx,ry,'#302219','#ffc04b',3);ellipse(0,0,rx*.83,ry*.92,'#171820','#fff0b5',2);
 for(let j=0;j<12;j++){let a=j*TAU/12;let xx=Math.cos(a)*(rx+5),yy=Math.sin(a)*(ry+5);line([[xx,yy],[xx+Math.cos(a)*7*q,yy+Math.sin(a)*7*q]],j%2?'#f8ae35':'#fff7cb',2);}
 // Segmented concentric ripples, rather than a flat golden disk.
 for(let j=0;j<3;j++){fx.beginPath();fx.ellipse(0,0,rx+12*q,ry+10*q,0,j*TAU/3+.18,j*TAU/3+1.58);fx.strokeStyle='#ffca62';fx.lineWidth=2;fx.stroke();}
 fx.restore();
}
function mercatorGrid(w,h,phase){
 // Straight meridians and parallels of a projected map; bright crossing nodes.
 fx.save();fx.beginPath();fx.rect(-w/2,-h/2,w,h);fx.clip();fx.fillStyle='rgba(30,78,99,.20)';fx.fillRect(-w/2,-h/2,w,h);
 for(let j=0;j<=8;j++){let x=-w/2+j*w/8;line([[x,-h/2],[x,h/2]],j===4?'#fff3bc':'#65bfc8',j===4?3:1.8);}
 for(let j=0;j<=6;j++){let y=-h/2+j*h/6;line([[-w/2,y],[w/2,y]],j===3?'#fff3bc':'#65bfc8',j===3?3:1.8);}
 const sy=-h/2+h*phase;line([[-w/2,sy],[w/2,sy]],'#ffdc79',5);line([[-w/2,sy],[w/2,sy]],'#fff7d9',2);
 fx.restore();path([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],null,'#f4c56b',3);
}
function sprite(key,x,y,w,turn=0,alpha=1){
 if(alpha<=0||w<1)return;
 const im=attackArt[key],h=w*im.naturalHeight/im.naturalWidth;
 fxAt(x,y,()=>{fx.imageSmoothingEnabled=true;fx.drawImage(im,-w/2,-h/2,w,h);},1,turn,alpha);
}
function rise(key,x,floor,w,u,alpha=1){
 const im=attackArt[key],h=w*im.naturalHeight/im.naturalWidth;
 fx.save();fx.beginPath();fx.rect(x-w*.5-1,floor-h-1,w+2,h+1);fx.clip();
 sprite(key,x,floor+h*(.5-smooth(u)),w,0,alpha);fx.restore();
}
function rays(x,y,r,q,color){
 fxAt(x,y,()=>{for(let j=0;j<9;j++){
  fx.rotate(TAU/9);line([[r*.48,0],[r,0]],color,j%2?2:4);
 }},1,0,q);
}
function travelMark(x,y,ang,alpha,len=72,tint='#fff1c9'){
 fxAt(x,y,()=>{for(let j=-2;j<=2;j++)line([[-len+(j*j*6),j*9],[-12,j*8]],j%2?'#fff5df':tint,j?2:4);},1,ang,alpha*.64);
}
function naturalist({n,x,y,v,alpha,behind}){
 if(behind!==(n===4))return;
 if(n===0){
  const w=151,xx=mix(229,x-w*.43,v**1.5),yy=mix(388,y,v)-34*Math.sin(Math.PI*v);
  travelMark(xx-46,yy,.05,alpha,82,'#ec8870');sprite(0,xx,yy,w,-.17+.32*v,alpha);
 }else if(n===1){
  const xx=mix(104,x-54,v);sprite(1,xx,556,212,0,alpha);
  for(let j=0;j<12;j++)ellipse(xx-96+8*j,606-Math.abs(Math.sin(6*v+j*2))*52,3,4,'#bcefff');
 }else if(n===2){
  for(let j=-1;j<=1;j++)rise(2,x-28+j*58,643,j?116:178,v*1.24-Math.abs(j)*.22,.92);
 }else if(n===3){
  const end=mix(172,x,v);
  for(let j=-3;j<=3;j++){
   const points=[];for(let i=0;i<=23;i++){const t=i/23;points.push([mix(164,end,t),mix(405,y,t)+j*14+Math.sin(9*t+v*5+j*.38)*19*Math.sin(t*Math.PI)]);}
   line(points,'#192139',6);line(points,['#52bedf','#66e4ed','#fbdf86','#fff1b8','#ef985c','#eb6f4c','#dc4841'][j+3],3.5);
  }
 }else{
  rise(3,x,646,355,v,alpha);
  for(let j=0;j<13;j++){
   const p=clamp(v*2-.8-j%4*.07);
   ellipse(x+(j-6)*15*p,634-310*smooth(v)-105*Math.sin(Math.PI*p),3,6,'#ffb836');
  }
 }
}
function cartographer({n,x,y,v,alpha,end,dt}){
 const arc=Math.sin(Math.PI*v);
 if(n===0){
  const pos=mix(181,x-62,v),w=148;
  sprite(4,pos,mix(405,y,v)-arc*34,w,-.14+.18*v,alpha);
 }else if(n===1){
  const length=mix(213,x,v);
  for(let j=0;j<7;j++){
   const t=j/6;
   sprite(4,mix(214,length,t),401+(y-401)*t+37*Math.sin(6*t-6*v)*Math.sin(t*Math.PI),36,.23*Math.cos(6*t-6*v),alpha*smooth(v*8-j));
  }
 }else if(n===3){
  const xx=mix(135,x,v),cy=mix(494,y,v);
  for(let j=0;j<3;j++){
   const a=v*TAU+j*TAU/3;
   sprite(4,xx+58*Math.cos(a),cy+78*(j-1)*v+15*Math.sin(a),104,Math.sin(a)*.27,alpha);
  }
 }else{
  const count=n===4?22:5,interval=n===4?.021:.052;
  for(let j=count-1;j>=0;j--){
   const q=v+(end?dt/.34:0)-j*interval/.34;
   if(q<0||q>1.32)continue;
   const k=clamp(q),lane=[0,-1,1,-2,2][j%5]*25;
   const xx=mix(n===4?116:188,x-20,k**1.22),yy=mix(n===4?330:401,y+lane,k)-Math.sin(Math.PI*k)*(26+j%4*18);
   sprite(4,xx,yy,n===4?75:91,(1-k)*.35+(j%3-1)*.17,smooth(k/.16)*(1-smooth((q-1)/.32)));
  }
 }
}
function cellPath(x,y,r,aspect=1){
 return Array.from({length:6},(_,i)=>{const a=TAU*i/6;return [x+r*Math.cos(a),y+r*aspect*Math.sin(a)]});
}
function district(x,y,r,a=1,ground=true){
 fx.save();fx.globalAlpha*=clamp(a);
 const h=ground?.49:1;
 path(cellPath(x,y,r,h),'#f8af343e','#e5a63a',2.6);
 path(cellPath(x,y,r*.91,h),null,'#ffefa1',1.2);
 ellipse(x,y,4,4*h,'#fff2bc','#bf812b',1);fx.restore();
}
function centralPlace({n,x,y,v,alpha,behind,end,dt}){
 const floor=622,arc=Math.sin(Math.PI*v);
 if(behind){
  if(n===1){
   for(let i=0;i<7;i++){
    const q=clamp(v*7-i),xx=mix(105,x,i/6);
    district(xx,floor+(i%2)*15,39,q);
    if(q>0)rise(10,xx,floor+8,51,q*(.65+i*.055));
   }
  }else if(n===4){
   // Projected hexagonal lattice. Six satellites feed each regional centre.
   for(let i=-6;i<=6;i++)for(let j=-3;j<=3;j++){
    const xx=x+62*i,yy=floor-44+35*j+Math.abs(i%2)*17.5;
    if(xx< -235||xx>685||yy>688)continue;
    const q=smooth((v-.034*Math.abs(i)-.04*Math.abs(j))/.32);
    district(xx,yy,41,q*.83);
   }
   for(let i=0;i<6;i++){const a=TAU*(i+.5)/6;
    const xx=x+179*Math.cos(a),yy=floor-44+79*Math.sin(a),q=smooth(v/.48);
    district(xx,yy,54,q);line([[xx,yy],[mix(xx,x,v),mix(yy,floor-44,v)]],'#ffde88',2);
    rise(10,xx,yy,51,q*.78);
   }
   rise(10,x,633,145,(v-.38)/.62);
  }else{
   district(x,floor,87,smooth(v/.42));district(x,floor,55,smooth(v/.51));
   
  }
 }else if(n===2){
  for(let j=2;j>=0;j--){const q=clamp(v*1.2-j*.10);
   const xx=x+(j===0?0:j===1?-85:85),size=[99,69,49][j];
   sprite(10,xx,166+q*q*(y-166)+j*22,size,0,smooth(q/.25));
  }
 }else if(n===3){
  for(let j=0;j<6;j++){
   const a=TAU*j/6,r=140-106*smooth(v);
   district(x+Math.cos(a)*r,y+Math.sin(a)*r,42,smooth(v/.22),false);
  }
 }else if(n===4||n===0){
  if(n===0)rise(10,x-31,631,96,(v-.2)/.8,.96);
  if(n===4)for(let j=0;j<6;j++){const a=j*TAU/6;const r=172*(1-v);ellipse(x+Math.cos(a)*r,y+Math.sin(a)*r*.46+113*(1-v),6,6,'#fffac6','#e2a436',2);}
  if(v>.82)rays(x,y,(end?90+dt*222:72*v),smooth((v-.82)/.18),'#fff19e');
 }
}
function climate({n,x,y,v,alpha}){
 const all=n===4,arc=Math.sin(v*Math.PI);
 if(all){
  for(const dir of [-1,1]){
   const xx=x+dir*136;
   sprite(12,xx,220,221,0,.83);
   const branch=[[xx,225],[xx-dir*24,288],[xx+dir*7,275],[xx-dir*70,360],[xx-dir*51,353],[x,y]];
   fxAt(0,0,()=>{
    line(branch,'#474fff80',23);line(branch,'#6cc6ff',9);line(branch,'#f5ffff',4);
   },1,0,smooth((v-.54)/.33));
  }
  halo(x,320,226,'#409dff',.57*arc);
 }
 if(n===0||n===2||all)sprite(12,x,257,all?274:185,0,.96);
 if(n===0||all){
  const j= Math.floor(12*v);
  const bolt= [[x,290],[x-17,311],[x+6,308],[x-21+Math.cos(j)*7,349],[x+3,346],[x,y]];
  fx.save();fx.beginPath();fx.rect(x-100,276,200,Math.max(0,(y-275)*smooth((v-.41)/.59)));fx.clip();
  line(bolt,'#6aa3ff',14);line(bolt,'#bbebff',8);line(bolt,'#fffdf0',4);
  line([bolt[3],[x-44,363],[x-40,356],[x-62,393]],'#f3fdff',3);fx.restore();
 }
 if(n===1||all){
  for(let j=0;j<12;j++){
   const t=clamp(v-j*.039),xx=mix(all?153:Math.min(290,x-66),x-14,t);
   const yy=mix(all?350:408,y,t)+Math.sin(j*4.6)*46;
   sprite(13,xx,yy,36+j%3*8,-.18+.08*(j%5),smooth(t/.22));
  }
 }
 if(n===2||all){
  for(let i=0;i<35;i++){
   const xx=x+(i*71%160)-73, yy=291+(i*38+v*385)%282;
   if(yy<308+v*370)line([[xx+9,yy-24],[xx,yy]],i%2?'#a4ddff':'#5da6de',2);
  }
 }
 if(n===3||all){
  const xx=mix(179,x-40,v),yy=mix(340,y,v)-arc*34;
  sprite(14,xx,yy,all?94:122,v*1.25);
 }
}
function terrain({n,x,y,v,behind}){
 if(n===0){
  const xx=mix(230,x-32,v**1.28),yy=mix(391,y,v)-Math.sin(v*Math.PI)*31;
  travelMark(xx-18,yy,0,.72,54);sprite(11,xx,yy,75,v*3.2);
 }else if(n===1||n===4){
  const count=n===4?6:3;
  for(let i=0;i<count;i++){
   const t=i/(count-1),size=n===4?122+139*t:88+68*t;
   const xx=mix(137,x,t);
   rise(15,xx,643,size,v*1.95-t*.95);
   if(v>t*.45)for(let j=0;j<3;j++){
    const q=clamp(v*1.8-t*.8);sprite(11,xx+(j-1)*32,636-(68+j*21)*Math.sin(q*Math.PI),13,-v*5,1-q);
   }
  }
 }else if(n===2){
  for(let j=0;j<4;j++){const q=clamp(v-j*.124);sprite(1,mix(132,x-38,q),587+j*8,124-j*13,.04,smooth(q/.18));}
 }else{
  for(let j=0;j<9;j++){
   const q=clamp(v-j*.032),xx=mix(171-j*10,x+Math.sin(j*3)*46,q);
   sprite(11,xx,mix(236+j%3*29,y+j%4*36,q*q),68-j*3,q*4+j,smooth(q/.14));
  }
 }
}
function navigator({n,x,y,v,p,end,dt}){
 function summon(key,sy,ey,w,delay){
  const q=clamp((v-delay)/(1-delay)),start=Math.min(x-w*.55-18,n===1?198:181);
  const open=smooth((p.progress-.21-delay)/.28)*(1-smooth((q-.74)/.26));
  mercatorPortal(start,sy,1,key===8?w*.96:key===9?w*.90:200,open);
  if(!q)return;
  const xx=mix(start,x-(key===-1?0:w*.41),q**1.26),yy=mix(sy,ey,q);
  fx.save();fx.beginPath();fx.rect(start-3,0,1000,752);fx.clip();
  if(key===-1)fxAt(xx,yy,()=>mercatorGrid(167,203,q),1,0,smooth(q/.25));
  else{
   travelMark(xx-w*.32,yy+w*.21,0,.7,w*.55,'#f4bb59');
   sprite(key,xx,yy,w,key===9?.24*q-.13:0,smooth(q/.19));
  }
  fx.restore();
 }
 if(n===0)summon(9,407,y,139,0);
 if(n===1)summon(8,474,y,203,0);
 if(n===2)summon(-1,394,y,152,0);
 if(n===3){for(let j=0;j<3;j++)summon(9,324+j*96,y+(j-1)*76,102,j*.11);}
 if(n===4)broadside(x,y,p.progress);
}
const techniques=[naturalist,cartographer,null,null,centralPlace,null,climate,terrain,navigator];
function paintTechnique(state,behind){
 const {p,profile,dt,end,impact,height}=state,{id,n}=profile;
 if(id===3||id===6)return duoEffect(state,behind);
 const v=p.flight;
 if(profile.rush){if(!behind)rushEdge(state);return;}
 const custom=id===2||id===3||id===5;
 if(!custom&&!v&&id!==8)return;
 if(!custom&&id!==4&&id!==0&&behind!==(id===7&&(n===1||n===4)))return;
 const fade=n===4?.54:id===1&&n===2?.33:id===3&&n===0?.38:.24;
 const alpha=end?1-smooth((dt-(id===3&&n===0?.22:0))/(id===3&&n===0?.16:fade)):custom||id===8?1:smooth(v/.16);
 if(alpha<=0)return;
 fx=state.context||c;fx.save();fx.translate(p.base,0);fx.scale(p.dir,1);fx.globalAlpha*=alpha;
 techniques[id]({...state,n,x:Math.abs(impact-p.base),y:height,v,behind,alpha:1});
 fx.restore();
}
function drawGuard(p,height,alpha){
 fx=c;fx.save();fx.translate(p.x,p.y-642);fx.scale(p.dir,1);fx.globalAlpha*=alpha;
 const y=Math.max(381,Math.min(523,height));
 if(p.id===2){
  bookGuard(y,p.dir,alpha);
 }else if(p.id===3){
  ring(138,y,77,'#a2eeff',.61,3);
 }else if(p.id===6){
  ring(133,y,69,'#c4e3ff',.7,3);
 }else if(p.id===5){
  soldier(16,102,629,253,.76);soldier(16,150,649,268,1);
 }else if(p.id===4){
  for(let j=0;j<6;j++){const a=TAU*j/6+Math.PI/6;district(148+Math.cos(a)*54,y+Math.sin(a)*54,31,.94,false);}
  district(148,y,31,1,false);
 }else{
  const key=[0,4,null,null,10,null,12,11,9][p.id];
  sprite(key,146,y,p.id===7?63:92,0,.91);ring(146,y,58,'#a6eeff',.7,3);
 }
 fx.restore();
}
