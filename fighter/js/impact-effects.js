function dust(x, u, dir, power) {
  if (u <= 0 || u >= 1) return;
  c.save();
  c.translate(x, 641);
  c.scale(dir, 1);
  for (let j = 0; j < 17; j++) {
    let r = (5 + (j % 6) * 2) * power * (0.65 + u);
    c.fillStyle = j % 2 ? "#f5d39d" : "#ffe8ce";
    c.globalAlpha = (1 - u) * 0.46;
    c.beginPath();
    c.ellipse(
      ((j % 3) - 1) * 42 + u * (40 + j * 6),
      -u * (12 + ((j * 31) % 57)),
      r * 1.6,
      r,
      0,
      0,
      7,
    );
    c.fill();
  }
  c.restore();
}
// Brief contact highlight limited to the defender silhouette.
const hitTintCanvas=document.createElement('canvas'),hitTint=hitTintCanvas.getContext('2d');
function hitSilhouette(id,f,x,y,dir,alpha){
 if(alpha<=0)return;
 const cell=battleCell(heroFrames[id][f],id,f,celScale(id,f));
 hitTintCanvas.width=cell.width;hitTintCanvas.height=cell.height;
 hitTint.drawImage(cell,0,0);hitTint.globalCompositeOperation='source-in';hitTint.fillStyle='#fff1c6';hitTint.fillRect(0,0,cell.width,cell.height);
 c.save();artSampling(c);c.translate(px(x),px(y));c.scale(dir,1);c.globalAlpha=alpha;
 c.drawImage(hitTintCanvas,Math.round(-GEOGRAPHER_ART[id].anchors[f]*celScale(id,f)),-cell.height*pixelPitch,cell.width*pixelPitch,cell.height*pixelPitch);c.restore();
}
// Move the stage, never the HUD. Overscan keeps the viewport covered during the impulse.
function impactCamera(dir,age,sa,end,scale,x,y,profile,focus){
 const big=heavy||ko||decisive,cinema=sa>=0&&sa<SPECIAL_SCENE;
 const charge=cinema?smooth((sa-.58)/.93)*(1-smooth((sa-SPECIAL_CONTACT)/.72)):0;
 const impulse=end?1-smooth(age/(big?.32:blocked?.135:.207)):0;
 const hitZoom=end?(big?.107:blocked?.022:profile.rush?.061:.046)*(1-smooth(age/(big?.48:.24))):0;
 const zoom=charge*.062+hitZoom+focus*.228;
 const power=impulse*(big?22:blocked?5:profile?.rush?15:10);
 const frame=Math.floor(age*60);
 const shift=dir*power*[1,.64,-.74,-.51,.3,.47,-.36,-.22][frame%8];
 const tx=shift-dir*zoom*121,ty=power*[.26,-.29,.18,-.13][frame%4]-zoom*(55+focus*44);
 const scene=$('scene');
 scene.style.transformOrigin='50% 50%';
 scene.style.transform='translate('+Math.round(tx*scale)+'px,'+Math.round(ty*scale)+'px) scale('+(1+zoom)+')';
}
function rushTrail(p,profile,dt,end){
 if(p.flight<=.02||dt>.07)return;
 const [accent,light]=showColors[p.id],v=p.flight;
 const a=smooth(v/.45)*(1-smooth((v-.77)/.26));
 const travel=p.x-p.base;
 if(a<=0)return;
 for(let j=2;j>=1;j--)combatSprite(p.id,p.f,p.x-travel*j*.34,p.y,p.dir,0,a*(j===2?.17:.35));
 fx=c;fx.save();fx.translate(p.x,0);fx.scale(p.dir,1);fx.globalAlpha=a*.78;
 for(let j=0;j<10;j++){
  const y=374+(j*43%235),x=-9-j*23%95;
  streak(x,y,40+(j*47)%111,1+j%3,j%3?accent:light,6);
 }
 fx.restore();dust(p.base-p.dir*49,v*.93,-p.dir,.85);
}
function rushEdge({p,profile,dt,end,height,context=c}){
 if(p.flight<.32||dt>.112)return;
 const id=p.id,v=p.flight,[accent,light]=showColors[id];
 fx=context;fx.save();fx.translate(p.x,0);fx.scale(p.dir,1);
 fx.globalAlpha=smooth((v-.32)/.23)*(1-smooth(dt/.106));
 const x=profile.rush[1],y=height;
 halo(x-24,y,92,accent,.69);
 for(let j=-2;j<=2;j++)streak(x-10-j*j*13,y+9*j,90+32*(j+2),2.7,j%2?light:accent,-8*j);
 if(id===0){
  // Squid follows the punch with the tentacles running ahead along the forearm.
  sprite(0,x-78,y-20,156,.05,.95);
 }else if(id===1){
  for(let j=4;j>=0;j--)sprite(4,x-18-j*33,y-4-21*Math.sin(j*.8+v*4),42,.29*Math.sin(j*1.4+v*4));
 }else if(id===2){
  for(let j=1;j<=2;j++)fxAt(x-j*14,y,()=>{
   path([[2,-105],[13,-48],[15,-11],[3,64],[-17,96],[4,29],[5,-29]],j===1?'#fff4d9':'#ff9b7f',null);
  },1,0,.89);
 }else if(id===3){
  atlas(x-88,y-9,174,(1-v)*1.81);
  for(let j=0;j<5;j++)streak(x-24-j*24,y-34,149,3,light,-158);
 }else if(id===4){
  for(let j=0;j<6;j++){
   const a=TAU*j/6,r=45+97*(1-v);district(x-21+r*Math.cos(a),y+r*Math.sin(a),25,.96,false);
  }
 }else if(id===5){
  for(let i=0;i<12;i++)ellipse(216+i*5,y-14*Math.sin(Math.PI*i/12),5,i%2?2:4,'#452612','#ffcf79',1.5);
  sprite(7,x-38,y,79,v*TAU);
 }else if(id===6){
  for(let i=0;i<7;i++)sprite(13,x-34-i*21,y+(i%2?-1:1)*(i*5+4),54-i*3,.09*(i-3));
 }else if(id===7){
  sprite(11,x-37,y,79,.46*v);
  for(let i=0;i<6;i++)sprite(11,x-69-i*14,y+(i%2?-1:1)*(i*5+12),21-i,v*4+i);
 }else{
  mercatorPortal(x-68,y,1,178,1,.94);sprite(9,x-38,y,91,-.21);
 }
 fx.restore();
}
function recoilEcho(p,dt,profile){
 const big=heavy||ko||decisive,duration=big?.255:.126;
 if(dt<=0||dt>=duration||p.f!==9)return;
 const a=Math.sin(dt/duration*Math.PI);
 for(let j=big?2:1;j>0;j--)combatSprite(p.id,motionOf(p.id)?p.f:9,mix(p.x,p.base,.34*j),mix(p.y,642,.27*j),p.dir,0,.27*a/j);
}
function impactShade(x,y,age,dir,profile){
 const big=heavy||ko||decisive,u=clamp(age/(big?.35:blocked?.11:.16));
 if(u>=1)return;
 fx=c;fx.save();fx.globalAlpha=1-smooth(u);
 fx.fillStyle=blocked?'#091b3b63':big?'#050410f5':'#10091681';fx.fillRect(0,0,1010,752);
 halo(x,y,big?387:208,blocked?'#61dbff':big?'#e34325':'#f9a735',.67);
 if(big)for(let i=0;i<35;i++){
  const r=155+(i*67%360),angle=i*2.4;
  fxAt(x,y,()=>streak(r+298,0,345,i%3?4:11,i%3?'#bd4833':'#fec058'),1,angle,.72);
 }
 fx.restore();
}
// Hold a dense contact core through hit-stop, then break it into directional fragments.
function combatImpact(x,y,age,dir,profile){
 const big=heavy||ko||decisive,life=blocked?.27:big?.59:.37;
 if(age>life)return;
 const q=clamp((age-freeze)/(life-freeze)),spark=easeOut(age/.049);
 const [edge,hot,shine]=blocked?['#2456c5','#40c5fa','#cdffff']:['#c92916','#ff9326','#ffe879'];
 const size=(big?1.44:blocked?.82:profile.rush?1.1:.94);
 fx=c;fx.save();fx.translate(x,y);fx.scale(dir*size,size);
 const a=1-smooth(q/.42);
 if(a>0){
  fxAt(0,0,()=>{
   if(blocked){
    for(let j=0;j<3;j++){
     const r=42+j*12;
     const arc=Array.from({length:16},(_,k)=>[-Math.cos((k-7.5)*.148)*r,Math.sin((k-7.5)*.148)*r*1.9]);
     line(arc,[shine,hot,edge][j],8-j*2);
    }
   }
   for(let j=0;j<14;j++){
    const ang=j*2.4+.22,len=53+j*73%79,width=6+j*7%12;
    fxAt(0,0,()=>{
     path([[0,-width],[len*.36,-width*.64],[len,-7],[len*.44,2],[len*.59,8],[len*.21,6],[0,width]],edge,null);
     path([[0,-width*.72],[len*.88,-6],[len*.32,3],[len*.44,6],[0,width*.6]],hot,null);
     path([[0,-5],[len*.64,-3],[0,8]],shine,null);
    },1,ang);
   }
   const slash=big?254:156;
   fxAt(0,0,()=>{
    path([[-slash,6],[-54,-14],[5,-10],[32,-19],[24,-8],[slash,0],[39,12],[-4,9],[-61,17],[-46,8]],hot,null);
    path([[-slash*.9,5],[-30,-6],[slash*.83,0],[53,7],[0,17],[-18,9]],'#fffee1',null);
   },1,blocked?1.5:profile.y>500?.76:-.47);
   path([[-56,-21],[-6,-18],[7,-57],[19,-19],[62,0],[17,16],[9,50],[-18,21],[-48,12],[-18,-6]],'#fffef3',null);
  },.54+.46*spark+.18*q,0,a);
 }
 const p=clamp(age/life);
 for(let i=0;i<(big?40:blocked?13:23);i++){
  const ang=i*2.4,range=64+i*67%174,dist=12+range*(1-(1-p)**2);
  const tx=dist*Math.cos(ang)+p*(blocked?-62:53),ty=dist*Math.sin(ang)+118*p*p;
  fxAt(tx,ty,()=>streak(0,0,(18+i*37%53)*(1-p),2+i%3,[hot,shine,'#fffde7'][i%3]),
   1,ang+.62*p,(1-p)**.76);
 }
 fx.restore();
}
