// Draw below both fighters. q reaches one at contact, then the backdrop clears.
function specialBackdrop(id,dir,age,impact){
 const q=clamp(age/SPECIAL_CONTACT),fade=1-smooth((age-SPECIAL_CONTACT)/(SPECIAL_SCENE-SPECIAL_CONTACT));
 const a=smooth(age/.23)*fade,base=dir>0?282:728;
 const tone=['#ff7139','#fac768','#ffc585','#73c9ff','#ffce56','#80ceff','#839dff','#d8aa7b','#ffac46'][id];
 const gray=id===2?a*(1-smooth((q-.4)/.51)):0;
 if(!ko||age<SPECIAL_CONTACT)$('back').style.filter='grayscale('+gray+') brightness('+(1-(id===2?.56:.84)*a)+')';
 fx=c;fx.save();fx.translate(base,0);fx.scale(dir,1);fx.globalAlpha*=a;
 halo(18,444,310,tone,.47*(1-smooth(q/.69)));
 const x=Math.abs(impact-base);
 if(id===2)street(q);
 else if(id===0){
  for(let j=0;j<5;j++){
   const u=smooth((q-.06*j)/.25);
   const points=[];
   for(let i=0;i<=38;i++)points.push([mix(-125,x+167,u*i/38),560+j*16-43*Math.sin(i*.18+j*.36)]);
   line(points,['#6fbac7','#95ddbd','#ffe081','#ff894c','#f34e37'][j],3);
  }
  const red=smooth((q-.37)/.56);
  halo(x,633-300*red,251,'#ff6725',.92*red);
  for(let i=0;i<22;i++){
   const u=clamp((q-.65-(i%6)*.025)*4);
   if(u>0)line([[x+(i-11)*u*11,398-201*u+(i%5)*13],[x+(i-11)*u*10,415-201*u+(i%5)*13]],i%2?'#ff7625':'#ffdc61',4);
  }
 }else if(id===1){
  // The folded atlas opens before the individual leaves launch.
  for(let j=0;j<11;j++){
   const u=smooth((q-.028*j)/.24)*(1-smooth((q-.57-.019*j)/.26));
   const angle=(j-5)*.20*u;
   sprite(4,109+216*Math.sin(angle),474-216*Math.cos(angle),87,angle,u);
  }
 }else if(id===4){
  for(let k=0;k<3;k++)for(let j=0;j<6;j++){
   const r=65+k*65,angle=j*TAU/6;
   district(215+r*Math.cos(angle),339+r*Math.sin(angle),37,smooth((q-.08*k-.018*j)/.19)*(1-smooth((q-.42)/.41))*.79,false);
  }
 }else if(id===6){
  for(let i=0;i<36;i++){
   const xx=(i*157)%899-213,yy=221+(i*101+944*q)%396;
   line([[xx+15,yy-28],[xx,yy]],'#9accf97d',2);
  }
 }else if(id===7){
  for(let j=0;j<6;j++)rise(15,x+151-j*115,611,218,(q-j*.07)*2.36,.49);
  for(let j=0;j<4;j++){
   const points=[];for(let i=0;i<17;i++)points.push([mix(-107,x+218,i/16),615+12*j-Math.abs(Math.sin(i*.63))*46*smooth(2*q)]);
   line(points,j%2?'#ecc587':'#815735',4);
  }
 }else if(id===8){
  fleetChart(q,x);
 }
 fx.restore();
}
function street(q){
 const warm=smooth((q-.39)/.36);
 fxAt(0,0,()=>{
  for(let j=0;j<9;j++){
   const xx=-240+j*113,h=[235,302,261,322][j%4];
   line([[xx,584],[xx,584-h],[xx+20,584-h],[xx+20,567-h],[xx+88,567-h],[xx+88,584-h],[xx+113,584-h],[xx+113,584]],'#dddeda',2);
   for(let k=0;k<3;k++)for(let r=1;r<4;r++){
    fx.strokeStyle='#e3e6df88';fx.strokeRect(xx+k*32+13,579-h+53*r,18,31);
   }
  }
 },1,0,smooth(q/.18)*(1-warm));
 // A street of repeated facades changes gradually from an outline to a lived-in place.
 for(let j=0;j<3;j++){
  const u=smooth((q-.16-j*.071)/.32);
  fx.save();fx.globalAlpha*=.85*u;
  if(warm<.98)fx.filter='grayscale('+(1-warm)+')';
  sprite(21,-145+j*370,431,372);fx.restore();
 }
 for(let i=0;i<3;i++)sprite(20,-155+i*326,423,306,0,.95*smooth((q-.26-.065*i)/.33));
 sprite(19,229,485,206,0,smooth((q-.33)/.24));
 halo(261,393,150,'#ffc34d',warm);halo(256,594,155,'#ffce74',warm*.54);
 for(let j=0;j<4;j++){
  const d=j%2?1:-1,step=Math.sin(q*27+j*5);
  const xx=(j%2?-15:480)+j*17+d*191*q;
  fxAt(xx,592-8*(j%2)-2*Math.abs(step),()=>{
   for(const s of [-1,1])line([[0,-29],[s*step*6,-15],[s*step*10,0]],'#302c30',5);
   path([[-6,-53],[6,-53],[10,-24],[-9,-24]],j%2?'#643a29':'#30303b','#2a2423',2);
   line([[0,-47],[-step*9,-30]],'#2a2423',5);ellipse(0,-60,6,8,'#302626');
  },1+j*.10,0,.85*smooth((q-.47)/.28),d);
 }
}
function solarMeasure(q){
 const u=smooth(q/.39),r=122,xx=217,yy=368;
 fxAt(xx,yy,()=>{
  halo(0,0,214,'#60bdf9',.74);sprite(7,0,0,r*2,.36*(1-u));
  ring(0,0,r+2,'#fff1c7',.87,2);
  sprite(14,0,-216,72,.32*q);
  const raysOn=smooth((q-.15)/.31);
  for(let i=-2;i<=2;i++){
   const dx=i*48,b=-Math.sqrt(r*r-dx*dx);
   line([[dx,-183],[dx,mix(-183,b,raysOn)]],'#ffdb7d',2);
  }
  // Exaggerated angle for legibility. Two verticals on the sphere, parallel sunlight.
  const angle=.53,turn=smooth((q-.24)/.27);
  for(const a of [0,angle]){
   const dx=Math.sin(a)*r,b=-Math.cos(a)*r;
   line([[0,0],[dx,b]],'#ffde7a',2);
   line([[dx,b],[dx+35*Math.sin(a)*turn,b-35*Math.cos(a)*turn]],'#fff6c5',5);
   ellipse(dx,b,4,4,'#ffb041');
   const tip=dx+35*Math.sin(a)*turn,shadow=-Math.sqrt(r*r-tip*tip);
   line([[tip,-185],[tip,mix(-185,shadow,turn)]],'#fff2ac',2);
   if(a)line([[dx,b],[tip,shadow]],'#42291b',5);
  }
  fx.beginPath();fx.arc(0,0,38,-Math.PI/2,-Math.PI/2+angle*turn);fx.strokeStyle='#ffdf67';fx.lineWidth=4;fx.stroke();
 },1,0,u*(1-.55*smooth((q-.68)/.32)));
}
// The chart opens behind the fighters. Each ship fires toward the same contact time.
function fleetChart(q,x){
 const open=smooth(q/.38),cx=x*.45;
 halo(cx,348,495,'#145879',.94);
 fxAt(cx,348,()=>mercatorGrid(1050,635,q),1,0,.39);
 fxAt(cx,348,()=>{
  for(let j=0;j<16;j++){
   const r=j%2?136:j%4?198:248;
   fxAt(0,0,()=>{
    line([[0,0],[630,0]],'#f5c77866',1.5);
    path([[0,0],[r,0],[43,-16]],'#ffeeb1','#b26c26',1);
    path([[0,0],[r,0],[43,16]],'#975328','#ffd580',1);
   },1,j*TAU/16);
  }
  for(const r of [57,164,207,214,228])ring(0,0,r,'#ffd486',.96,r===214?5:2);
  for(let j=0;j<72;j++)fxAt(0,0,()=>line([[j%3?217:209,0],[226,0]],'#fff5c5',2),1,j*TAU/72);
 },.45+.65*open,-.7*(1-open)+q*.18,.9);
 for(const [dx,dy,w,delay] of [[-235,252,205,.28],[226,217,172,.34],[0,345,416,.16]]){
  const a=smooth((q-delay)/.36);
  sprite(8,cx+dx-82*(1-a)+42*q,dy+162*(1-a)-44*q,w,-.12+.08*q,a);
 }
}
function broadside(x,y,q){
 for(let j=0;j<7;j++){
  const u=clamp((q-.53-.029*j)/(.47-.029*j));if(!u)continue;
  const sx=x*.45+[-188,186,-84,116,-35,62,15][j],sy=[251,200,345,341,353,352,354][j];
  const point=b=>[mix(sx,x,b),mix(sy,y,b)-(84+j*14)*4*b*(1-b)];
  halo(sx,sy,81,'#ffbd40',1-smooth(u/.38));
  const points=Array.from({length:12},(_,i)=>point(Math.max(0,u-.023*(11-i))));
  for(const [color,w] of [['#f0521540',17],['#ff901f',7],['#fffbd0',3]])line(points,color,w);
  const [xx,yy]=point(u);halo(xx,yy,48,'#ff9c26');ellipse(xx,yy,8,8,'#fffad1','#fead3d',3);
 }
}
