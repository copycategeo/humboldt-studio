const ROSTER = [
 {name:'훔볼트',style:'자연지리학 · 해류와 식생 및 등온선',height:350,period:.92,color:'#ef626f'},
 {name:'김정호',style:'대동여지도 · 조선의 지도 제작자',height:337,period:.92,color:'#e7c080'},
 {name:'이푸 투안',style:'장소감 · 공간에 쌓이는 기억',height:320,period:1.2,color:'#ff79b3'},
 {name:'알 이드리시',style:'지도학 · 은제 세계지도와 지중해',height:368,period:1.42,color:'#c5dded'},
 {name:'크리스탈러',style:'중심지 이론 · 육각형 배후지',height:342,period:1.0,color:'#ffcf66'},
 {name:'에라토스테네스',style:'지구 둘레 측정 · 그리스 중장보병',height:354,period:1.28,color:'#68c4e8'},
 {name:'쾨펜',style:'기후 구분 · 날씨를 조종하는 우산',height:335,period:1.35,color:'#a9d9ff'},
 {name:'데이비스',style:'침식 윤회설 · 산과 하천',height:346,period:1.12,color:'#cfb08d'},
 {name:'메르카토르',style:'지도 투영법 · 공중에 떠다니는 지도',height:344,period:1.5,color:'#ffdf93'},
];
let fighterIDs=[0,1];
// V054. All fighters use the same 12 slots with their own drawings.
// 0/1 rest, 2..7 technique, 8 guard, 9 recoil, 10 landing, 11 down.
function loadSprite(src){const im=new Image();im.src=src;return im;}
const heroFrames=GEOGRAPHER_ART.map(a=>a.frames.map(loadSprite));
const attackArt=PROP_PATHS.map(path=>path?loadSprite(path):null);
const spriteReady=im=>im.complete&&im.naturalWidth>0;
const artReady=()=>fighterIDs.every(id=>heroFrames[id].every(spriteReady))&&attackArt.every(im=>!im||spriteReady(im));
function motionOf(id){return GEOGRAPHER_ART[id].motion;}
function celScale(id,f){
 const a=GEOGRAPHER_ART[id];
 return a.motion?ROSTER[id].height/a.sizes[f]:f<12?heroScale(id):ROSTER[id].height/attackData[id].height[f-12];
}
function fallenFrame(id){return motionOf(id)?.fall.at(-1)??11;}
function fallenExtent(id){const f=fallenFrame(id);return heroFrames[id][f].naturalWidth*celScale(id,f)*.5;}
function heroScale(id){return ROSTER[id].height/GEOGRAPHER_ART[id].height;}
function frameReach(id,f){return (heroFrames[id][f].naturalWidth-GEOGRAPHER_ART[id].anchors[f])*heroScale(id);}
function artSampling(ctx){ctx.imageSmoothingEnabled=false;}
// Cache the same pixel pitch at battle scale, independent of each source's canvas size.
const inkCache=new WeakMap(),pixelPitch=1.36;
const eyes=[[144,24,17,2],[137,42,10,0],[96,26,15,2],[137,28,8,0],[90,24,44,1],[109,23,31,1],[148,23,6,1],[140,24,17,-1],[118,26,23,1]];
function battleCell(im,id,f,scale){
 if(inkCache.has(im))return inkCache.get(im);
 const cv=document.createElement('canvas');
 cv.width=Math.round(im.naturalWidth*scale/pixelPitch);
 cv.height=Math.round(im.naturalHeight*scale/pixelPitch);
 const g=cv.getContext('2d');g.imageSmoothingQuality='high';
 g.drawImage(im,0,0,cv.width,cv.height);
 if(f===1&&!motionOf(id)){
  // Keep the original gaze on the second hand-drawn breathing cell.
  const [x,y,dx,dy]=eyes[id],ref=battleCell(heroFrames[id][0],id,0,scale);
  const unit=scale/pixelPitch,w=Math.round(23*unit),h=Math.round(13*unit);
  const u=Math.round((x-15)*unit),v=Math.round((y-6)*unit);
  g.drawImage(ref,u,v,w,h,u+Math.round(dx*unit),v+Math.round(dy*unit),w,h);
 }
 inkCache.set(im,cv);return cv;
}
function drawHero(ctx,id,f){
 const im=heroFrames[id][f],s=celScale(id,f);
 if(!spriteReady(im))return;
 const cell=battleCell(im,id,f,s);
 artSampling(ctx);
 ctx.drawImage(cell,Math.round(-GEOGRAPHER_ART[id].anchors[f]*s),-cell.height*pixelPitch,cell.width*pixelPitch,cell.height*pixelPitch);
}
