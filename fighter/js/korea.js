let aiKorea=false
function showConcept(enabled,row,out=$('concept')){
 const value=enabled&&row?KoreaQuiz.concepts[row[0]]||'':''
 if(out.textContent===value)return
 out.classList.toggle("long-hint",value.length>24)
 out.textContent=value

}
function quizRows(kr){return kr?KoreaQuiz.rows:duelCountries}
function poolSize(i,kr){return kr?KoreaQuiz.counts[i]+'개 지역':(i+1)*30+'개국'}
function levelOptions(box,kr){
 Array.from(box.options).forEach((o,i)=>{o.text=levelNames[i]+' · '+poolSize(i,kr)})
}
function setQuizLabels(kr,concept){
 // Reserve the row for the entire match. Reveals only clear its text.
 const slot=$('concept'),hide=!(kr&&concept)
 if(slot.hidden!==hide){
  slot.hidden=hide
  showConcept(false)
  if(mobileLayout)scheduleResize()
 }
 document.querySelector('article .label').firstChild.textContent=kr?'표시된 지역은 어디일까요?':'표시된 나라는 어디일까요?'
 const input=document.getElementById('entry')
 input.placeholder=kr?'시·군 이름을 입력하세요':'국가명을 입력하세요'
 input.setAttribute('aria-label',kr?'시·군 이름':'국가명')
}
// Dokdo (Dongdo), National Atlas of Korea, page_415. The simplified rings omit it.
const krDokdo=[131+52/60+10.4/3600,37+14/60+26.8/3600]
function drawEastIslands(c,X,Y,color,scale){
 // Keep the original map projection. A minimum point size keeps tiny islands visible.
 c.save()
 for(const [i,[lon,lat]] of [KR_SHAPES.pins['37울릉군'],krDokdo].entries()){
  if(!i&&scale>72)continue
  c.beginPath();c.arc(X(lon),Y(lat),i?2.25:2.9,0,Math.PI*2)
  c.strokeStyle='#09182a';c.lineWidth=1.4;c.stroke()
  c.fillStyle=color;c.fill()
 }
 c.restore()
}
const koreaMap=(()=>{
 const {shapes,pins}=KR_SHAPES,provs=Object.keys(KoreaQuiz.provinces),ids=KoreaQuiz.rows.map(r=>r[0])
 const paths={},bounds={}
 for(const [id,rings] of Object.entries(shapes)){
  const p=paths[id]=new Path2D()
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
  for(const ring of rings){
   for(let i=0;i<ring.length;i+=2){
    const x=127+ring[i]/1000,y=36+ring[i+1]/1000
    l=Math.min(x,l);r=Math.max(x,r);b=Math.min(y,b);t=Math.max(y,t)
    if(i)p.lineTo(x,-y);else p.moveTo(x,-y)
   }
   p.closePath()
  }
  bounds[id]=[l,b,r,t]
 }
 function view(id){
  const pr=id.slice(0,2)
  let [l,b,r,t]=bounds[pr]
  if(id.length===2)return [...pins[id],1.33]
  if(pr==='37')r=krDokdo[0]+.12
  if(pr==='31')l=126.3
  if(pr==='36'){l=125.65;b=33.96}
  
  return [(l+r)/2,(b+t)/2,Math.max(1.25,t-b,(r-l)*.49)*1.13]
 }
 function paint(canvas,id,mobile,preview=false){
  const w=preview?340:mobile?Math.max(canvas.clientWidth,1):512,h=preview?155:mobile?Math.max(canvas.clientHeight,1):526
  if(canvas.width!==w*2)canvas.width=w*2
  if(canvas.height!==h*2)canvas.height=h*2
  const c=canvas.getContext('2d'),pr=id.slice(0,2),coral='#ff9380'
  c.setTransform(2,0,0,2,0,0);c.fillStyle='#405670';c.fillRect(0,0,w,h)
  function panel(x,y,W,H,detail){
   c.save();c.translate(x,y);c.beginPath();c.rect(0,0,W,H);c.clip()
   c.fillStyle='#0b233c';c.fillRect(0,0,W,H);c.strokeStyle='#173654';c.lineWidth=.8
   for(let i=0;i<W;i+=32)c.strokeRect(i,0,32,H)
   for(let i=0;i<H;i+=32)c.strokeRect(0,i,W,32)
   const [cx,cy,span]=detail?view(id):[128.24,35.93,5.89]
   let k=Math.min(H/span,W/(detail?span*1.38:8.5)*1.22)
   if(detail){
    const [l,b,r,t]=pr==='37'?[bounds[pr][0],bounds[pr][1],krDokdo[0]+.12,bounds[pr][3]]:bounds[id]
    k=Math.min(k,W*.46/(.81*Math.max(r-cx,cx-l)),H*.45/Math.max(t-cy,cy-b))
   }
   const X=x=>W/2+(x-cx)*k*.81,Y=y=>H/2-(y-cy)*k
   const fs=Math.max(9,Math.min(15,W/22,H/9))
   c.save();c.translate(X(0),Y(0));c.scale(.81*k,k);c.lineJoin='round'
   function land(key,fill,line,width){
    const [a,b,d,e]=bounds[key]
    if(X(d)<0||X(a)>W||Y(e)>H||Y(b)<0)return
    if(fill){c.fillStyle=fill;c.fill(paths[key],'evenodd')}
    if(line){c.strokeStyle=line;c.lineWidth=width/k;c.stroke(paths[key])}
   }
   if(!detail){
    for(const key of provs)land(key,'#a6cbd6',preview?null:'#14364e',.95)
    if(!preview)land(pr,coral,coral,1)
   }else{
    for(const key of ids)land(key,key.startsWith(pr)?'#add4de':'#688b9f','#254b62',.94)
    land(id,'#ff5945','#203348',1)
    for(const key of provs)land(key,null,'#000',mobile?1.65:2)
   }
   c.restore()
   const islandColor=detail?(id==='37울릉군'?'#ff5945':pr==='37'?'#add4de':'#688b9f'):(!preview&&pr==='37'?coral:'#a6cbd6')
   drawEastIslands(c,X,Y,islandColor,k)
   if(!preview){
    c.font='bold '+fs+'px sans-serif';c.textBaseline='middle'
    const badge=(txt,l,t,col)=>{
     const len=c.measureText(txt).width+fs*1.4
     c.fillStyle='#071729ee';c.fillRect(l,t,len,fs*1.9)
     c.fillStyle=col;c.fillText(txt,l+fs*.7,t+fs*.95)
    }
    if(!detail&&id.length>2){
     const label=KoreaQuiz.provinces[pr]
     const [px,py]=({'31':[127.45,37.34],'37':[128.85,36.37],'36':[126.92,34.85],'34':[126.78,36.52],'33':[127.8,36.93],'38':[128.2,35.38]})[pr]||view(id)
     const xx=X(px),yy=Y(py),len=c.measureText(label).width+fs*1.4
     const side=xx>=W/2,tx=side?fs*.6:W-len-fs*.6
     const ty=Math.max(fs*2.7,Math.min(H-fs*2.3,yy-fs*.5))
     if(Math.abs((side?tx+len:tx)-xx)>6&&W>H*1.42){
      c.strokeStyle=coral;c.lineWidth=1.6;c.beginPath();c.moveTo(xx,yy);c.lineTo(side?tx+len:tx,ty+fs*.95);c.stroke()
      badge(label,tx,ty,coral)
     }else badge(label,fs*.4,H-2.15*fs,coral)
    }
    badge(detail?'확대 지도':'전국 지도',fs*.55,fs*.45,'white')
   }
   c.restore()
  }
  if(preview)panel(0,0,w,h,false)
  else if(w/h>1.35){let split=Math.round(w*.42);panel(0,0,split,h,false);panel(split+2,0,w-split-2,h,true)}
  else{let split=Math.round(h*.447);panel(0,0,w,split,false);panel(0,split+2,w,h-split-2,true)}
 }
 return {paint,paths,ids,provs,bounds,view}
})()
function chooseMap(study=false){
 const pick=$('pick'),buttons=Array.from(pick.querySelectorAll('button'))
 pick.hidden=false
 const [world,ko]=pick.querySelectorAll('canvas')
 koreaMap.paint(ko,'35전주시',false,true)
 const ctx=world.getContext('2d');ctx.setTransform(2,0,0,2,0,0)
 ctx.fillStyle='#0b233c';ctx.fillRect(0,0,340,155)
 ctx.strokeStyle='#173654';ctx.lineWidth=.8
 for(let i=0;i<340;i+=32)ctx.strokeRect(i,0,32,155)
 for(let i=0;i<155;i+=32)ctx.strokeRect(0,i,340,32)
 ctx.translate(170,90);ctx.scale(.89,.89);ctx.fillStyle='#97c5d1'
 for(const [,path] of lands)ctx.fill(path,'evenodd')
 buttons.slice(0,2).forEach((b,i)=>{
  b.querySelector('small').textContent=(i?'시·군':'국가')+(study?' 학습':' 맞히기')
  b.onclick=()=>{
   pick.hidden=true
   if(study)return study(!!i)
   aiKorea=!!i
   document.querySelectorAll('[data-ai] small').forEach((node,j)=>node.textContent=poolSize(j,aiKorea))
   $('ai-choice').hidden=false;formatStep(0)
  }
 })
 buttons[2].onclick=()=>{pick.hidden=true;if(study){$('title-menu').hidden=false;$('menu-study').focus()}else openRoster(true)}
 pick.onkeydown=e=>{
  if(e.key==='Escape'){e.stopPropagation();buttons[2].click();return}
  if(e.key.startsWith('Arrow')){
   e.preventDefault();e.stopPropagation()
   buttons[(buttons.indexOf(e.target)+(['ArrowLeft','ArrowUp'].includes(e.key)?2:1))%3].focus()
  }
 }
 buttons[0].focus()
}

// Interactive study atlas. It uses exactly the same merged districts as the quiz.
function openKoreaStudy(){
 const dlg=document.createElement('dialog')
 dlg.id='kr-study'
 dlg.innerHTML='<div class="ka-tools"><strong>한국지도 학습</strong><select aria-label="도 선택"></select><button id="ka-prev">뒤로가기</button><button id="ka-exit">돌아가기</button></div><div class="ka-body"><canvas></canvas><div class="ka-side"><b></b><div></div></div></div>'
 dlg.append(document.querySelector('#st-info .map-division-note').cloneNode(true))
 document.body.append(dlg);dlg.showModal()
 const {provs,ids,paths,bounds}=koreaMap,canvas=dlg.querySelector('canvas'),c=canvas.getContext('2d'),box=dlg.querySelector('.ka-side div'),menu=dlg.querySelector('select'),caption=dlg.querySelector('.ka-side b')
 const parts=['north','south']
 const north=new Set('고양시 남양주시 파주시 의정부시 양주시 구리시 포천시 동두천시 가평군 연천군'.split(' '))
 const groups=parts.map((_,i)=>ids.filter(k=>k.startsWith('31')&&north.has(k.slice(2))===(i===0)))
 const members=k=>groups[parts.indexOf(k)]||[k]
 const name=k=>({north:'경기 북부',south:'경기 남부'})[k]||KoreaQuiz.provinces[k]||k.slice(2)
 const tabs=document.createElement('nav')
 tabs.setAttribute('aria-label','경기도 권역')
 caption.before(tabs)
 for(const k of parts){
  const btn=document.createElement('button')
  btn.textContent=name(k);btn.onclick=()=>open(k);tabs.append(btn)
 }
 const extent=k=>{
  if(!parts.includes(k))return bounds[k]
  const boxes=members(k).map(id=>bounds[id])
  return [0,1,2,3].map(i=>(i<2?Math.min:Math.max)(...boxes.map(b=>b[i])))
 }
 menu.add(new Option('전국',''))
 const provinces=provs.filter(p=>p>='31')
 // These city labels provide orientation only. They are never zoom targets.
 const contextCities={'31':['11','23'],'33':['29','25'],'34':['29','25'],'36':['24'],'37':['22'],'38':['21','26']}
 const anchors={north:[127.12,37.95],south:[127.21,37.24],'31':[127.35,37.35],'32':[128.24,37.8],'33':[127.76,36.8],'34':[126.75,36.49],'35':[127.13,35.72],'36':[126.9,34.84],'37':[128.82,36.45],'38':[128.28,35.34],'39':[126.53,33.38]}
 for(const p of provinces)menu.add(new Option(name(p),p))
 let region='',selected='',transform,labels=[],items=[]
 function choose(k){
  if(k&&!items.includes(k))return
  if(!region||region==='31')open(k)
  else{selected=k;draw()}
 }
 function open(p){
  region=p;selected=''
  const detail=parts.includes(p)
  menu.value=detail?'31':p
  tabs.hidden=!detail
  Array.from(tabs.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(p===parts[i])))
  $('ka-prev').disabled=!p
  items=detail?members(p):p==="31"?parts:region?ids.filter(k=>k.startsWith(p)):provinces
  if(p!=='31')items=items.slice().sort((a,b)=>name(a).localeCompare(name(b),'ko'))
  box.replaceChildren()
  for(const key of items){
   const button=document.createElement('button');button.textContent=name(key);button.onclick=()=>choose(key);box.append(button)
  }
  fitList()
  draw()
 }
 function fitList(){
  const w=box.clientWidth,h=box.clientHeight
  if(!w||!h)return
  const gap=Math.min(7,Math.max(3,Math.round(h/95)))
  const wide=w>h
  const preferred=wide?Math.min(6,Math.max(3,Math.floor(w/99))):2
  const need=Math.ceil(items.length/Math.max(1,Math.floor((h+gap)/(36+gap))))
  const cols=Math.min(items.length,Math.max(preferred,need),Math.max(1,Math.floor(w/54)))
  const rows=Math.ceil(items.length/cols)
  const cellW=(w+gap)/cols-gap,cellH=Math.min(60,(h+gap)/rows-gap)
  const chars=Math.max(...items.map(k=>name(k).length))
  const font=Math.min(22,Math.max(13,canvas.clientWidth*.018),cellH*.56,(cellW-6)/Math.min(5,chars))
  box.style.cssText='gap:'+gap+'px;grid-template-columns:repeat('+cols+',minmax(0,1fr));grid-auto-rows:'+cellH+'px;font-size:'+font+'px'
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  canvas.width=w*2;canvas.height=h*2;c.setTransform(2,0,0,2,0,0)
  const area=region
  let [l,b,r,t]=area?extent(area):[124.58,33.06,131.92,38.65]
  if(area==='37')r=krDokdo[0]+.12
  const detail=parts.includes(area)
  const cities=contextCities[detail?'31':area]||[]
  for(const city of cities){
   const [x,y]=KR_SHAPES.pins[city]
   if(detail)continue
   l=Math.min(l,x-.12);r=Math.max(r,x+.12);b=Math.min(b,y-.08);t=Math.max(t,y+.08)
  }
  const scale=Math.min(w/((r-l)*.81+.001),h/(t-b+.001))*(detail ? .94 : .85)
  const cx=(l+r)/2,cy=(b+t)/2,X=x=>w/2+(x-cx)*.81*scale,Y=y=>h/2+(cy-y)*scale
  transform=(x,y)=>[cx+(x-w/2)/(.81*scale),-cy+(y-h/2)/scale]
  c.save();c.translate(X(0),Y(0));c.scale(.81*scale,scale);c.lineJoin='round'
  const fill=(k,col,stroke,width)=>{
   if(col){c.fillStyle=col;c.fill(paths[k],'evenodd')}
   c.strokeStyle=stroke;c.lineWidth=width/scale;c.stroke(paths[k])
  }
  for(const p of provs)fill(p,region?'#516d85':'#99bdce','#09182a',1.7)
  if(region==='31'){
   for(const k of items)for(const id of members(k))fill(id,k==='north'?'#79ced2':'#b3d9ef','#496d85',.7)
  }else if(region)for(const k of items)fill(k,'#aed5df','#1a3952',1)
  if(selected)fill(selected,'#ff705a','#111b30',1.5)
  c.restore()
  drawEastIslands(c,X,Y,selected==='37울릉군'?'#ff705a':area==='37'?'#aed5df':region?'#516d85':'#99bdce',scale)
  labels=[]
  const fs=region==="31"?Math.max(13,Math.min(23,w/28,h/20)):Math.max(11,Math.min(18,h/34,w/45))
  c.font='700 '+fs+'px sans-serif';c.textBaseline='middle';c.textAlign='center'
  if(!region||region==='37'){
   const [lon,lat]=krDokdo
   const x=X(lon),y=Y(lat),dx=c.measureText('독도').width/2+3
   labels.push({k:'37울릉군',x,y,u:Math.min(w-dx,x),v:y+fs*1.25,dx,dy:fs*.7,str:'독도',city:true})
  }
  // Keep short, non-crossing callouts around the dense Seoul suburbs.
  const southLabels={
   '31김포시':[126.59,37.69], '23':[126.55,37.45], '11':[127.02,37.58],
   '31부천시':[126.66,37.55], '31광명시':[126.81,37.455], '31과천시':[127.075,37.466],
   '31시흥시':[126.585,37.36], '31안양시':[126.87,37.37], '31성남시':[127.345,37.39],
   '31의왕시':[127.11,37.315], '31군포시':[126.853,37.28], '31안산시':[126.61,37.24],
   '31수원시':[127.09,37.226], '31화성시':[126.82,37.138], '31오산시':[127.08,37.136],
   '31용인시':[127.35,37.203], '31하남시':[127.34,37.53], '31광주시':[127.575,37.34],
   '31양평군':[127.65,37.51], '31여주시':[127.74,37.24], '31이천시':[127.553,37.15],
   '31평택시':[126.965,37.032], '31안성시':[127.32,37.02]
  }
  const order=selected?[selected,...items.filter(x=>x!==selected)]:items
  for(const k of [...cities,...order]){
   const city=cities.includes(k)
   const [a,d,e,f]=extent(k)
   const [lon,lat]=anchors[k]||KR_SHAPES.pins[k]||[k==='37'?128.83:(a+e)/2,(d+f)/2]
   const x=X(lon),y=Y(lat)
   if(x<0||y<0||x>w||y>h)continue
   const str=name(k),dx=c.measureText(str).width/2+(city?2:6),dy=fs*.76
   const anchor=area==='south'&&scale<565?southLabels[k]:null
   const ax=anchor?X(anchor[0]):x,ay=k==='37울릉군'?y-fs*1.75:anchor?Y(anchor[1]):y
   for(let j=0;j<(detail?320:80);j++){
    const theta=j*2.4,rad=fs*.92*Math.sqrt(j)
    const u=Math.max(dx,Math.min(w-dx,ax+Math.cos(theta)*rad)),v=Math.max(dy,Math.min(h-dy,ay+Math.sin(theta)*rad))
    if(labels.some(a=>Math.abs(a.u-u)<dx+a.dx+3&&Math.abs(a.v-v)<dy*2+3))continue
    labels.push({k,x,y,u,v,dx,dy,str,city});break
   }
  }
  for(const p of labels){if(p.city)continue;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.u,p.v);c.strokeStyle='#1b4364';c.lineWidth=1.5;c.stroke()}
  for(const {k,x,y,u,v,dx,dy,str,city} of labels){
   if(area==='south'&&!city&&(Math.abs(x-u)>dx||Math.abs(y-v)>dy)){
    c.fillStyle='#152b46';c.beginPath();c.arc(x,y,2.1,0,2*Math.PI);c.fill()
   }
   if(city){
    c.save();c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#233e56';c.strokeText(str,u,v)
    c.fillStyle='#f3fbff';c.fillText(str,u,v);c.restore();continue
   }
   c.fillStyle=k===selected?'#ffe082':'#081932e8';c.fillRect(u-dx,v-dy,dx*2,dy*2)
   c.fillStyle=k===selected?'#0c1925':'white';c.fillText(str,u,v)
  }
  caption.textContent=selected?name(selected):region?name(region):'전국 9개 도'
  Array.from(box.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(items[i]===selected)))
 }
 canvas.onclick=e=>{
  const x=e.offsetX,y=e.offsetY,label=labels.find(a=>Math.abs(a.u-x)<=a.dx&&Math.abs(a.v-y)<=a.dy)
  if(label?.city)return
  c.save();c.resetTransform()
  const key=label?.k||items.find(k=>members(k).some(id=>c.isPointInPath(paths[id],...transform(x,y),'evenodd')))
  c.restore();if(key)choose(key)
 }
 const observer=new ResizeObserver(()=>{fitList();draw()});observer.observe(canvas);observer.observe(box)
 menu.onchange=()=>open(menu.value)
 $('ka-prev').onclick=()=>selected?choose(''):open(parts.includes(region)?'31':'')
 $('ka-exit').onclick=()=>dlg.close()
 dlg.onclose=()=>{observer.disconnect();dlg.remove();$('title-menu').hidden=false;$('menu-study').focus()}
 open('')
}
