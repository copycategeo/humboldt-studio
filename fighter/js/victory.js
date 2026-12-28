const winningArt=[
 "assets/characters/humboldt/victory.webp",
 "assets/characters/kim-jeong-ho/victory.webp",
 "assets/characters/yi-fu-tuan/victory.webp",
 null,
 "assets/characters/christaller/victory.webp",
 "assets/characters/eratosthenes/victory.webp",
 null,
 "assets/characters/davis/victory.webp",
 "assets/characters/mercator/victory.webp"
].map(src=>src?loadSprite(src):null);
function victoryStage(){
 const winner=hp[0]===hp[1]?-1:hp[0]>hp[1]?0:1,side=winner===1?-1:1;
 const q=smooth(winAge/.66),stage=$('scene');
 stage.style.transformOrigin=(side>0?'32%':'68%')+' 62%';
 stage.style.transform='none';
 $('back').style.filter=winner<0?'':'brightness('+(1-.42*q)+')';
 if(winner<0){
  for(let i=0;i<2;i++){const x=i?728:282;drawShadow(x);drawIdle(i,x,t+winAge);}
  return;
 }
 const id=fighterIDs[winner],other=fighterIDs[1-winner];
 const x=winner?728:282,dir=side,down=hp[1-winner]===0;
 const extent=fallenExtent(other);
 const back=1010-x+dir*(down?Math.min(58,258-extent):0);
 const outer=728+(down?Math.min(58,258-extent)+extent:141);
 const zoom=Math.max(0,Math.min(.117,(1001-outer)/(outer-323)));
 stage.style.transform='scale('+(1+zoom*q)+')';
 const [accent,light]=showColors[id];
 fx=c;
 fxAt(x,0,()=>{
  halo(0,452,272,accent,.62);
  halo(0,589,156,light,.45);
  for(let j=0;j<18;j++){
   const u=(winAge*.38+j*.618)%1;
   const xx=(j*89)%318-159+Math.sin(9*u+j)*25;
   fxAt(xx,634-386*u,()=>path([[-2,0],[1,-6],[2,0],[0,4]],light,null),1,.4,Math.sin(Math.PI*u)*.73);
  }
 },1,0,q);
 drawShadow(back,down?extent:103);
 combatSprite(other,down?fallenFrame(other):(motionOf(other)?.fall[1]??10),back,642,-dir);
 drawShadow(x,109);
 const victory=motionOf(id)?.win;
 if(victory){combatSprite(id,winAge<.09?0:victory[Math.min(victory.length-1,Math.floor((winAge-.09)/.15))],x,642,dir);return;}
 const im=winningArt[id];
 if(winAge<.11||!spriteReady(im)){combatSprite(id,0,x,642,dir);return;}
 // Full, independent victory cell with a constant aspect ratio.
 const h=(1+(.123-zoom)*q)*ROSTER[id].height*[1.106,1.003,1.017,1.129,1.035,1.087,1.04,1.054,.944][id];
 const w=im.naturalWidth*h/im.naturalHeight;
 c.save();c.translate(x,642);c.scale(dir,1);artSampling(c);
 c.drawImage(im,-w*[.60,.49,.49,.49,.49,.54,.56,.48,.47][id],-h,w,h);
 c.restore();
}
