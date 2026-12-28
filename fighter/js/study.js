(()=>{
 const title=$('title-screen'),root=$('study'),menu=$('title-menu'),canvas=$('st-world'),box=$('study-scroll');
 const select=$('region'),note=$('region-note'),ctx=canvas.getContext('2d');
 const markers=[[850,264,880,260],[791,166,733,132],[1018,194,1018,165],[852,462,850,514],[506,435,505,452],[362,204,340,191],[1220,223,1262,204],[1140,313,1200,318],[775,355,755,377],[1334,473,1325,504]];
 const colors=['#f0ac62','#82b6e8','#cda5ef','#65c7a2','#ccb6f4','#8bd4bc','#e38d87','#e1c767','#87b9dc','#63c8cf'];
 const features=geo.objects.countries.geometries.filter(f=>f.id!='010');
 const shapes=lands.map(([id,p],i)=>[features[i].properties.name==='Kosovo'?999:id,p]);
 const zones=new Map();
 studyRegions.forEach(([name,,,,,,rows],i)=>{
  select.add(new Option(name,i));for(const [id] of rows)zones.set(id,i);
 });
 const sub=$('subregion'),steps=[1,1.35,1.8,2.4,3.2];
 let W=1500,H=660;
 let area=-1,part=-1,level=0,chosen=null,targets=[],detailMap=null;
 // Reproject the original anchors and outlines together, without resampling a bitmap.
 function detailOf(index){
  const [,lon,lat,k,r,,all]=studyRegions[area];
  const [name,ids,bounds]=index<0
   ? [studyRegions[area][0],null,studyMobileBounds[area]]
   : studyGroups[area][index];
  const rows=ids?all.filter(row=>ids.includes(row[0])):all;
  if(bounds){
   // Fit geographic extents instead of magnifying the gap between label anchors.
   const [west,south,east,north]=bounds;
   const cx=(west+east)/2,cy=(south+north)/2;
   const scale=Math.min((W-56)/((east-west)*r),(H-36)/(north-south));
   const font=rows.length>32?19:rows.length>15?23:rows.length>9?25:27;
   return [name,cx,cy,scale,r,font,rows.map(([id,n,x,y])=>[
    id,n,W/2+((x-750)/k+(lon-cx)*r)*scale,H/2+((y-330)/k+cy-lat)*scale
   ])]
  }
  // Retain the original framing of the four North American views.
  const xs=rows.map(t=>t[2]),ys=rows.map(t=>t[3]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const mx=(left+right)/2,my=(top+bottom)/2;
  const z=Math.min(18,(W-260)/Math.max(1,right-left),(H-240)/Math.max(1,bottom-top));
  return [name,lon+(mx-750)/(k*r),lat-(my-330)/k,k*z,r,W>1550?39:31,
   rows.map(([id,n,x,y])=>[id,n,W/2+(x-mx)*z,H/2+(y-my)*z])]
 }
 function placeLabels(rows){
  const placed=[];
  function overlaps(x,y,w,h,t){
   return Math.abs(x-t.x)<(w+t.w)/2+10&&Math.abs(y-t.y)<(h+t.h)/2+8
  }
  function crosses(a,b,c,d){
   const sign=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
   return sign(a,b,c)*sign(a,b,d)<0&&sign(c,d,a)*sign(c,d,b)<0
  }
  for(const t of [...rows].sort((a,b)=>b.w-a.w)){
   const {u,v,w,h}=t,origin={x:u,y:v};
   let best=Infinity;
   for(let radius=0;radius<480;radius+=24){
    if(radius>best)break;
    for(let i=0;i<24;i++){
     const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a);
     const length=Math.min((w/2+21)/Math.abs(dx),(h/2+20)/Math.abs(dy))+radius;
     const x=u+length*dx,y=v+length*dy;
     if(x-w/2<12||x+w/2>W-12||y-h/2<12||y+h/2>H-12)continue;
     if(placed.some(p=>overlaps(x,y,w,h,p)))continue;
     if(rows.some(p=>Math.abs(x-p.u)<w/2+13&&Math.abs(y-p.v)<h/2+13))continue;
     let cost=length+Math.abs(dx)*6+(dy>0?4:0);
     for(const p of placed){
      if(crosses(origin,{x,y},{x:p.u,y:p.v},p))cost+=500;
      for(let j=1;j<10;j++){
       const f=j/10;
       if(overlaps(u+(x-u)*f,v+(y-v)*f,0,0,p)||overlaps(x,y,w,h,{x:p.u+(p.x-p.u)*f,y:p.v+(p.y-p.v)*f,w:0,h:0})){cost+=200;break}
      }
     }
     if(cost<best){best=cost;t.x=x;t.y=y}
    }
   }
   placed.push(t)
  }
 }

 const overview=['세계 전체',0,11,4,1,26,studyRegions.map(([name],i)=>[i,name,...markers[i]])];
 const data=()=>detailMap||(area<0?overview:studyRegions[area]);
 function draw(){
  const [,lon,lat,k,r,fs,rows]=data(),world=area<0,g=ctx;
  const density=canvas.width/W;
  const visible=new Set(rows.map(t=>t[0]));
  g.setTransform(density,0,0,density,0,0);g.fillStyle='#0b223c';g.fillRect(0,0,W,H);
  g.save();g.translate(W/2-lon*k*r,H/2+lat*k);g.scale(k*r,k);
  const step=world?15:k>75?1:k>30?2:k>14?5:10;
  g.strokeStyle='#173851';g.lineWidth=1/k;g.beginPath();
  for(let i=-360;i<=360;i+=step){g.moveTo(i,-90);g.lineTo(i,90)}
  for(let j=-90;j<=90;j+=step){g.moveTo(-360,j);g.lineTo(360,j)}
  g.stroke();
  for(const shift of (area===9?[0,360]:area===5?[-360,0]:[0])){
   g.save();g.translate(shift,0);
   for(const [id,p] of shapes){
    const zone=zones.get(id);
    g.fillStyle=world?(colors[zone]||'#375572'):visible.has(id)?(chosen===id?'#ff8060':'#67bece'):'#34536e';
    g.strokeStyle='#0a243c';g.lineWidth=(world?.8:part>=0?2:1.25)/k;g.fill(p,'evenodd');g.stroke(p);
   }
   g.restore();
  }
  g.restore();
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+fs+'px "Malgun Gothic",sans-serif';
  targets=rows.map(([id,name,u,v,x,y])=>({id,name,u,v,x,y,w:g.measureText(name).width+(world?38:14),h:fs+(world?22:10)}));
  if(detailMap)placeLabels(targets);
  function line({u,v,x,y,id}){
   const active=chosen===id;
   g.beginPath();g.moveTo(u,v);g.lineTo(x,y);
   g.strokeStyle='#081c31';g.lineWidth=active?7:4;g.stroke();g.strokeStyle=active?'#fff284':'#ffe19a';g.lineWidth=active?4:1.8;g.stroke();
   g.beginPath();g.arc(u,v,active?7:4.2,0,Math.PI*2);g.fillStyle='#ffd357';g.fill();g.strokeStyle='#091e36';g.lineWidth=1.6;g.stroke();
  }
  for(const t of targets)if(t.id!==chosen)line(t);
  if(chosen!==null)line(targets.find(t=>t.id===chosen));
  for(const {name,x,y,w,h,id} of targets){
   g.fillStyle=id===chosen?'#ffda6a':'#081a31f5';g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,5);g.fill();
   if(world||part>=0){g.strokeStyle=world?colors[id]:id===chosen?"#fff":"#8fd1e2";g.lineWidth=2;g.stroke()}
   g.fillStyle=id===chosen?'#091c32':'#fff6de';g.fillText(name,x,y+1);
  }
  canvas.setAttribute('aria-label',data()[0]+'. '+targets.map(t=>t.name).join(', '));
 }
 function fit(reset=false,focus=false){
  if(root.hidden)return;
  const ratio=box.clientWidth/Math.max(1,box.clientHeight);
  W=1500;H=660;
  detailMap=null;
  if(part>=0 || (mobileLayout && studyMobileBounds[area])){
   if(mobileLayout&&ratio<1.16){W=710;H=Math.max(740,Math.min(1280,Math.round(W/ratio)))}
   if(mobileLayout&&ratio>2.4)W=Math.min(2020,Math.round(H*ratio));
   detailMap=detailOf(part)
  }
  canvas.style.aspectRatio=W+'/'+H;
  const point=focus?targets.find(t=>t.id===chosen):null;
  const cx=point?point.u/W:reset ? .5:(box.scrollLeft+box.clientWidth/2)/box.scrollWidth;
  const cy=point?point.v/H:reset ? .5:(box.scrollTop+box.clientHeight/2)/box.scrollHeight;
  const width=Math.max(mobileLayout?(area<0?780:!detailMap?1050:area===5?W*.35:0):0,Math.min(box.clientWidth,box.clientHeight*W/H));
  const pixels=Math.round(width*steps[level]);
  canvas.style.width=pixels+'px';
  // Limit the drawing buffer on small devices and render anew at higher zoom.
  const density=Math.min(mobileLayout?2.4:3.2,Math.max(1.5,Math.ceil(pixels*(window.devicePixelRatio||1)/W*4)/4));
  if(canvas.width!==Math.round(W*density)||canvas.height!==Math.round(H*density)){
   canvas.width=Math.round(W*density);canvas.height=Math.round(H*density);
  }
  draw();
  box.scrollLeft=box.scrollWidth*cx-box.clientWidth/2;box.scrollTop=box.scrollHeight*cy-box.clientHeight/2;
  $('less').disabled=!level;$('more').disabled=level===steps.length-1;
  $('zoom-value').textContent=Math.round(steps[level]*100)+'%';
 }
 function info(){
  const row=targets.find(t=>t.id===chosen);
  $('detail').hidden=area<0||part>=0||!row||sub.hidden;
  $('parent-area').hidden=part<0;
  if(area<0){note.textContent='지도에서 권역을 선택하세요.';return}
  note.textContent=row?row.name+'  ·  '+data()[0]:part>=0||sub.hidden?'나라 이름이나 위치를 누르면 강조됩니다.':'위에서 세부 권역을 고르거나 나라를 눌러 보세요.';
 }
 function open(i,j=-1,id=null){
  area=i;part=j;level=0;chosen=id;select.value=i;
  sub.hidden=i<0||!studyGroups[i].length;$('whole').hidden=i<0;
  sub.replaceChildren(new Option('세부 권역 선택',-1));
  if(i>=0)studyGroups[i].forEach(([name],n)=>sub.add(new Option(name,n)));
  sub.value=j;detailMap=null;
  $('parent-area').hidden=part<0;$('detail').hidden=true;fit(true,id!==null);info()
 }
 function zoom(delta){
  const next=Math.min(steps.length-1,Math.max(0,level+delta));
  if(next!==level){level=next;fit(false,true)}
 }
 function detail(){
  if(area<0||part>=0||chosen===null)return;
  const index=studyGroups[area].findIndex(([,ids])=>ids.includes(chosen));
  if(index>=0)open(area,index,chosen)
 }
 select.onchange=()=>open(+select.value);
 sub.onchange=()=>open(area,+sub.value);
 $('whole').onclick=()=>{open(-1);select.focus({preventScroll:true})};
 $('parent-area').onclick=()=>open(area,-1,chosen);
 $('detail').onclick=detail;
 $('more').onclick=()=>zoom(1);
 $('less').onclick=()=>zoom(-1);
 let drag=null,moved=false;
 canvas.onpointerdown=e=>{
  moved=false;
  if(e.pointerType!=='mouse'||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,l:box.scrollLeft,t:box.scrollTop};
  canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!moved&&Math.hypot(dx,dy)<5)return;
  moved=true;box.scrollLeft=drag.l-dx;box.scrollTop=drag.t-dy
 };
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
 canvas.onclick=e=>{
  if(moved)return;
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
  const t=targets.find(t=>Math.abs(t.x-x)<=t.w/2&&Math.abs(t.y-y)<=t.h/2)||
    targets.filter(t=>Math.hypot(t.u-x,t.v-y)<11).sort((a,b)=>Math.hypot(a.u-x,a.v-y)-Math.hypot(b.u-x,b.v-y))[0];
  let id=t?.id;
  if(id==null){
   const [,lon,lat,k,r]=data();
   ctx.save();ctx.resetTransform();
   for(const offset of (area===9?[0,360]:area===5?[-360,0]:[0])){
    const hit=shapes.find(([key,path])=>(area<0?zones.has(key):targets.some(t=>t.id===key))&&ctx.isPointInPath(path,(x-W/2)/(k*r)+lon-offset,(y-H/2)/k-lat,'evenodd'));
    if(hit){id=area<0?zones.get(hit[0]):hit[0];break}
   }
   ctx.restore()
  }
  if(area<0){if(id!=null)open(id);return}
  if(id!=null&&chosen===id&&part<0&&!sub.hidden)return detail();
  chosen=id!=null&&id!==chosen?id:null;draw();info()
 };
 new ResizeObserver(()=>fit()).observe(box);
 $('menu-study').onclick=()=>{
  $('menu-status').textContent='';title.classList.add('studying');menu.hidden=true;root.hidden=false;open(-1);select.focus({preventScroll:true});
 };
 $('st-back').onclick=()=>{root.hidden=true;title.classList.remove('studying');menu.hidden=false;canvas.width=canvas.height=1;$('menu-study').focus()};
 root.onkeydown=e=>{
  if(e.key==='Escape'){if(part>=0)$('parent-area').click();else if(area>=0)$('whole').click();else $('st-back').click();return}
  if(e.key==='+'||e.key==='=')zoom(1);
  if(e.key==='-')zoom(-1);
  if(e.target.tagName!=='SELECT'&&e.key.startsWith('Arrow')){
   e.preventDefault();box.scrollBy({left:({ArrowLeft:-150,ArrowRight:150})[e.key]||0,top:({ArrowUp:-120,ArrowDown:120})[e.key]||0})
  }
 };
})();
