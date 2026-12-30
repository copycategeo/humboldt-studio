// V065. Match the tip of the fully extended weapon.
function duoEffect({p,profile,dt,end,height,impact,context=c},behind){
 const {id,n}=profile,q=p.progress,x=Math.abs(impact-p.base),v=p.flight;
 const u=n===2?smooth((q-.65)/.35):smooth((q-.39)/.61),a=end?1-smooth(dt/(n===4?.48:n===3?.34:.2)):1;
 if(!a)return;
 fx=context;fx.save();fx.translate(p.base,0);fx.scale(p.dir,1);fx.globalAlpha*=a;
 if(n===0&&!behind&&v>0&&p.f===motionOf(id).moves[0].wind.at(-1)){
  const tip=(p.x-p.base)*p.dir+profile.rush[1];
  fxAt(tip,height,()=>{
   if(id===3){
    for(let i=0;i<3;i++){
     const pts=Array.from({length:19},(_,k)=>[ -182+Math.sin(k*.079)*185-i*10,166-k*12+i*4 ]);
     line(pts,['#ff861855','#ffc639','#fffde0'][i],[24,11,4][i]);
    }
   }else{
    for(const d of [-1,1])for(let j=0;j<3;j++)
     line([[-82-j*15,d*89],[-22-j*9,d*44],[18-j*8,0]],['#637bff66','#8ae8ff','#ffffff'][j],[16,7,3][j]);
    line([[-186,0],[42,0]],'#ecfcff',4);
   }
   halo(0,0,75,id===3?'#ffc240':'#9ddcff');
  },1,0,smooth(v*3)*(1-smooth(dt/.13)));
 }else if(id===3){
  if(n===1&&!behind){
   for(let j=0;j<3;j++){
    const b=clamp((q-.38-.095*j)/(.62-.095*j)),xx=mix(135,x-132+j*66,b),yy=431-33*j+40*b;
    halo(xx,yy,106,'#ffb629',b*.8);
    sprite(25,xx,yy,(76+48*j)*smooth(2*b),b*1.7);
   }
  }else if(n===2&&!behind&&u){
   const xx=mix(117,x,u),w=246*smooth(2*u);
   sprite(27,xx,628-w*.51,w,.07*Math.sin(21*u));
   for(let i=0;i<24;i++){
    const h=(u*2+i*.137)%1;
    ellipse(xx+(39+h*106)*Math.cos(23*h+i),628-h*295,5,3,i%2?'#b87738':'#ffcf7d');
   }
  }else if(n===3&&u){
   for(let j=2;j>=0;j--){
    if(behind!==(j>0))continue;
    const xx=mix(-255,x-24,u)-j*156+smooth(dt/.36)*295;
    const im=attackArt[22+((Math.floor((q+dt)*16)+j)%3)],w=(138-j*9)*im.naturalWidth/im.naturalHeight;
    const floor=636-j*24-7*Math.abs(Math.sin(28*(q+dt)+j));
    sprite(attackArt.indexOf(im),xx,floor-w*im.naturalHeight/im.naturalWidth/2,w,0,smooth(u*4));
    for(let k=0;k<11;k++)ellipse(xx-55-k*11,floor-4-k*2,7+k,5+k*.5,'#ffbd6438');
   }
  }else if(n===4&&behind){
   const lift=smooth((q-.49)/.2),fall=clamp((q-.7)/.3)**2;
   const xx=mix(124,x,lift),yy=278-51*lift+191*fall;
   const w=93+353*lift;
   halo(xx,yy,w*.92,'#15c7c7',.75*lift);
   ring(xx,yy,w*.54,'#ffe097',lift,4);
   sprite(26,xx,yy,w,-.9+lift*1.18+fall*.39,smooth((q-.49)*9));
   for(let j=0;j<17;j++){
    const b=clamp((q-.84)*5+dt*2);
    line([[xx+(j-8)*26,yy-156],[xx+(j-8)*26,yy-156-b*146]],'#9cffff77',3);
   }
  }
 }else if(id===6){
  if(n===1&&!behind&&u){
   for(let j=0;j<7;j++){
    const pts=[];
    for(let k=0;k<18;k++){
     const b=k/17,theta=b*3.2+q*10+j*.63;
     pts.push([222+b*(x-125)*u,415+Math.sin(theta)*(45+89*b)]);
    }
    line(pts,j%3?'#9bddff9a':'#f6ffff',2+j%3);
    for(let k=0;k<3;k++){const [xx,yy]=pts[(k*5+j+Math.floor(q*25))%18];ellipse(xx,yy,6,2,'#e6b059');}
   }
  }else if(n===2&&!behind){
   for(let j=0;j<3;j++){
    const b=smooth((q-.625-.089*j)/.197),w=(125+61*j)*b;
    sprite(28,mix(117,x,j/2),641-w*attackArt[28].naturalHeight/attackArt[28].naturalWidth/2,w);
   }
  }else if(n===3&&!behind&&u){
   for(let j=0;j<8;j++){
    const b=clamp((q-.4-j*.047)/(.6-j*.047)),xx=x+((j*67)%151)-71;
    const sy=98+j%3*32,yy=mix(sy,432+(j%3)*32,b*b);
    const w=j===7?108:42+(j%4)*11;
    if(b>0){
     line([[xx+31,yy-124],[xx,yy]],'#aee9ff9a',w*.22);
     sprite(13,xx,yy,w,b*2+j,smooth(b/.17));
    }
   }
  }else if(n===4&&behind){
   halo(x,223,489,'#4525cc',.87);
   sprite(29,x-86,142,658+126*q,0,smooth(q/.31));
   for(let j=0;j<5;j++)ellipse(x-63,170,67+j*67,18+j*17,null,'#6ccaff77',2);
  }else if(n===4&&!behind){
   const ice=smooth((q-.37)/.38)*(1-smooth(dt/.17));
   for(let j=-1;j<=1;j++){
    const w=(j?137:225)*ice;
    sprite(28,x+40+j*64,635-w*.39,w,0,.9);
   }
   const b=smooth((q-.76)/.24);
   for(let j=-2;j<=2;j++){
    const pts=[];
    for(let k=0;k<=20;k++){
     const h=b*k/20;
     pts.push([x+(-75+j*52)*(1-h)+Math.sin(h*Math.PI)*(j*23+22*Math.sin(k*k*17+j*6.73+Math.floor(q*16))),267+h*342]);
    }
    if(b>0)for(const [col,w] of [['#8046ff70',32],['#c58bff',11],['#ffffff',5]])line(pts,col,j?w*.34:w*1.45);
   }
   halo(x,570,252,'#ceb2ff',b*.82);
  }
 }
 fx.restore();
}
