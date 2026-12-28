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
 let area=-1,level=0,chosen=null,targets=[];
 const overview=['세계 전체',0,11,4,1,26,studyRegions.map(([name],i)=>[i,name,...markers[i]])];
 const data=()=>area<0?overview:studyRegions[area];
 function draw(){
  const [,lon,lat,k,r,fs,rows]=data(),world=area<0,g=ctx;
  g.setTransform(2,0,0,2,0,0);g.fillStyle='#0b223c';g.fillRect(0,0,1500,660);
  g.save();g.translate(750-lon*k*r,330+lat*k);g.scale(k*r,k);
  const step=world?15:k>14?5:10;
  g.strokeStyle='#173851';g.lineWidth=1/k;g.beginPath();
  for(let i=-360;i<=360;i+=step){g.moveTo(i,-90);g.lineTo(i,90)}
  for(let j=-90;j<=90;j+=step){g.moveTo(-360,j);g.lineTo(360,j)}
  g.stroke();
  for(const shift of (area===9?[0,360]:area===5?[-360,0]:[0])){
   g.save();g.translate(shift,0);
   for(const [id,p] of shapes){
    const zone=zones.get(id);
    g.fillStyle=world?(colors[zone]||'#375572'):zone===area?(chosen===id?'#ff8060':'#67bece'):'#34536e';
    g.strokeStyle='#0a243c';g.lineWidth=(world?.8:1.25)/k;g.fill(p,'evenodd');g.stroke(p);
   }
   g.restore();
  }
  g.restore();
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+fs+'px "Malgun Gothic",sans-serif';
  targets=rows.map(([id,name,u,v,x,y])=>({id,name,u,v,x,y,w:g.measureText(name).width+(world?38:14),h:fs+(world?22:10)}));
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
   if(world){g.strokeStyle=colors[id];g.lineWidth=2.5;g.stroke()}
   g.fillStyle=id===chosen?'#091c32':'#fff6de';g.fillText(name,x,y+1);
  }
  canvas.setAttribute('aria-label',data()[0]+'. '+targets.map(t=>t.name).join(', '));
 }
 function fit(reset=false){
  if(root.hidden)return;
  const cx=reset ? .5 : (box.scrollLeft+box.clientWidth/2)/box.scrollWidth,cy=reset ? .5 : (box.scrollTop+box.clientHeight/2)/box.scrollHeight;
  const width=Math.max(mobileLayout?(area<0?780:1050):0,Math.min(box.clientWidth,box.clientHeight*1500/660));
  canvas.style.width=Math.round(width*[1,1.35,1.8,2.4][level])+'px';
  box.scrollLeft=box.scrollWidth*cx-box.clientWidth/2;box.scrollTop=box.scrollHeight*cy-box.clientHeight/2;
  $('less').disabled=!level;$('more').disabled=level===3;
 }
 function info(){
  if(area<0){note.textContent='지도에서 권역을 선택하면 나라 이름이 표시됩니다.';return}
  const row=targets.find(t=>t.id===chosen);
  note.textContent=row?row.name+'  ·  '+data()[0]:area===5?'중앙아메리카와 카리브해 포함':area===9?'투발루는 위치점으로 표시됩니다.':'나라 이름을 누르면 위치가 강조됩니다.';
 }
 function open(i){
  area=i;chosen=null;level=0;select.value=i;$('whole').hidden=i<0;draw();fit(true);info();
 }
 select.onchange=()=>open(+select.value);
 $('whole').onclick=()=>{open(-1);select.focus({preventScroll:true})};
 $('more').onclick=()=>{if(level<3){level++;fit()}};
 $('less').onclick=()=>{if(level){level--;fit()}};
 canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*1500/b.width,y=(e.clientY-b.top)*660/b.height;
  const t=targets.find(t=>Math.abs(t.x-x)<=t.w/2&&Math.abs(t.y-y)<=t.h/2)||targets.find(t=>Math.hypot(t.u-x,t.v-y)<8);
  if(area<0){
   if(t){open(t.id);return}
   ctx.save();ctx.resetTransform();
   const hit=shapes.find(([id,path])=>zones.has(id)&&ctx.isPointInPath(path,(x-750)/4,(y-330)/4-11,'evenodd'));
   ctx.restore();if(hit)open(zones.get(hit[0]));return;
  }
  chosen=t&&t.id!==chosen?t.id:null;draw();info();
 };
 new ResizeObserver(()=>fit()).observe(root);
 $('menu-study').onclick=()=>{
  $('menu-status').textContent='';title.classList.add('studying');menu.hidden=true;root.hidden=false;open(-1);select.focus({preventScroll:true});
 };
 $('st-back').onclick=()=>{root.hidden=true;title.classList.remove('studying');menu.hidden=false;$('menu-study').focus()};
 root.onkeydown=e=>{
  if(e.key==='Escape'){if(area>=0)$('whole').click();else $('st-back').click()}
  if(e.target!==select&&['ArrowLeft','ArrowRight'].includes(e.key))box.scrollBy({left:e.key==='ArrowLeft'?-150:150});
 };
})();
