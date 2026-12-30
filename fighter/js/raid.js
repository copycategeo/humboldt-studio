const RaidUI=(()=>{
 function open(s,hero,watch,back){
  const ws=classroom.transport((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/RAID00?class='+s.code+'&role='+(watch?'watch':'join')+'&hero='+hero)
  const ui=mount(s,m=>{if(ws.readyState===1)ws.send(JSON.stringify(m))},()=>{ws.onclose=null;ws.close();back()})
  ws.onopen=()=>ws.send(JSON.stringify({ticket:s.ticket}))
  ws.onmessage=e=>ui.receive(JSON.parse(e.data))
  ws.onclose=()=>ui.error('교실 연결이 종료됐어요.')
 }
 function mount(s,send,exit){
  const root=document.createElement('dialog');root.id='raid';root.className='iswait';
  root.innerHTML=`<div class="rtop"><strong>GEO <i>FIGHTER</i></strong><b>선생님을 이겨라</b><span id="rid"></span><button id="rstop" hidden>경기 종료</button><button id="rleave">← 돌아가기</button></div>
  <div id="rsetup">
   <div id="rstage">
    <div id="rguide"><em>협동 대전</em><h2>선생님을 <b>이겨라</b></h2>
    <p>학생들이 힘을 합쳐 선생님에게 도전하는 협동 대전입니다.<br>이 모드에서 필살기는 <b>피해 40</b>을 주며 <b>방어할 수 있습니다.</b></p>
    <div id="rcode"><span>교실 코드</span><strong>${s.code}</strong></div>
    <div id="roptions">${s.kr?"한국지도":"세계지도"} · ${levelNames[s.level]}　·　초성 ${s.initials[0]?'ON':'OFF'} ${s.kr?'· 개념 '+(s.concept?'ON':'OFF'):''} · 120초</div>
    <button id="rstart" hidden>경기 시작　▶</button><div id="rwaiting">선생님의 시작을 기다리는 중</div></div>
    <div id="rduo"><div id="rself"><img alt=""><span></span></div><div class="rteacher"><img alt=""><span>선생님　${ROSTER[s.teacher].name}　<b>HP ${s.boss}</b></span></div></div>
   </div>
   <div id="rbench"><div>현재 참가 <b id="rcount"></b></div><div id="rplayers"></div></div>
  </div>
  <div class="rbody"><div class="rquestion"><div class="rline">${s.kr?'표시된 지역은':'표시된 나라는'} 어디일까요?<b id="rsecs"></b></div>
  <canvas id="rmap"></canvas>  <div class="geo-concept" id="rconcept" hidden></div><div id="rmsg"></div><form id="rform"><input id="rans" type="text" inputmode="text" enterkeyhint="send" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" aria-label="${s.kr?'시·군 이름':'국가명'}" autocomplete="off" placeholder="${s.kr?'시·군 이름을':'국가명을'} 입력하세요"><button>제출</button></form></div>
  <div class="rfield"><div class="rhud"><div class="rline"><b id="rbname"></b><strong id="rtime"></strong><span id="rhp"></span></div><div class="rbar"><div></div></div><div class="renergy"><div></div></div></div>
  <div id="rscene"><img id="rhero" alt=""><img id="rboss" alt=""><span id="rbtag">선생님</span><span id="rhtag"></span><div id="rcall"></div></div>
  <div class="rbase"><b id="ralive"></b><span id="rme"></span></div></div>
  <div class="rranks"><div class="rline"><b>공격 기여도</b><small>누적 피해</small></div><div id="rlist"></div></div></div>`
  document.body.append(root);root.showModal()
  function displayPose(node,path){
   if(node.getAttribute('src')!==path)node.src=path
  }
  const el=id=>root.querySelector('#r'+id),img=(id,i)=>GEOGRAPHER_ART[id].frames[i]
  el('concept').hidden=!(s.kr&&s.concept)
  const name=id=>'PLAYER '+String(id).padStart(2,'0')
  let me=-1,m,offset=0,bad=0,closed=false
  el('bname').textContent='선생님 · '+ROSTER[s.teacher].name
  el('scene').style.backgroundImage='linear-gradient(#07142c44,#07142c11),url("'+(globalThis.raidBackdrop||'assets/stage/courtyard.webp')+'")'
  el('stage').style.backgroundImage='url("assets/stage/courtyard.webp")'
  root.querySelector('.rteacher img').src=img(s.teacher,0)
  function lobby(mine){
   const self=el('self')
   self.hidden=me<=0||!mine
   if(!self.hidden){self.querySelector('img').src=img(mine.hero,0);self.querySelector('span').textContent='나　'+ROSTER[mine.hero].name}
   el('waiting').hidden=me===0
   el('count').textContent=m.team.length+'명'
   el('players').innerHTML=m.team.map(p=>`<span class="${p.id===me?'mine':''}"><img src="${img(p.hero,0)}" alt="">${name(p.id)}${p.id===me?' (나)':''}${me===0?'<button data-remove="'+p.id+'">강퇴</button>':''}</span>`).join('')||'학생 입장 대기 중'
  }
  el('players').onclick=e=>{
   const id=Number(e.target.dataset.remove)
   if(me===0&&id)confirmKick(name(id),()=>!closed&&me===0&&m.phase==='wait'&&m.team.some(p=>p.id===id),()=>send({kick:id}))
  }
  el('stop').onclick=()=>{if(me===0)confirmKick('',()=>!closed&&!['wait','end'].includes(m.phase),()=>send({stop:true}),'경기 종료','경기를 종료하고 대기실로 돌아갈까요?','종료')}
  const clock=()=>Date.now()+offset
  function tick(){
   if(!m||closed)return
   if(m.paused){el('call').textContent='선생님 재접속 대기 중';return}
   const now=clock(),left=Math.max(0,(m.until-now)/1000)
   el('time').textContent=m.phase==='wait'||m.phase==='ready'?'120':m.phase==='end'?'종료':Math.max(0,Math.ceil((m.end-now)/1000))
   el('secs').textContent=['ask','wave'].includes(m.phase)?left.toFixed(1)+'초':''
   if(m.phase==='ready')el('call').textContent='READY  '+Math.ceil(left)
   const row=quizRows(s.kr)[m.q]
   el('msg').textContent=m.phase==='result'?'정답　'+row[1].split('/')[0]:m.phase==='end'?'최종 순위 · 잠시 후 대기실로 이동합니다.':me<0?'관전 중':now<bad?'오답! 다시 입력하세요.':m.phase==='ask'&&s.initials[0]&&now-m.asked>=(s.level===0?3000:5000)?initialText(row[1]):''
  }
  const interval=setInterval(tick,100)
  function paint(){if(m?.q!=null&&!el('map').hidden)drawQuizMap(quizRows(s.kr)[m.q],el('map'),true)}
  const resize=new ResizeObserver(paint);resize.observe(el('map'))
  // Only confirmed damage changes trigger an entrance. Server snapshots can merge multiple hits.
  const scene=el('scene'),queue=[],preloaded=new Map()
  let side=0,animationTimer,amount=0,lastHit=-Infinity
  // Reuse the duel poses and effect painters, with one clock per attacker.
  const actions=new Map()
  function prepare(id){
   if(!preloaded.has(id))preloaded.set(id,warmGroup(id))
  }
  warmGroup(-1);prepare(s.teacher)
  function attack(p,target,dir,ms,guest=false){
   const id=p.hero,profile=attackProfile(id,(m.seq+p.id)%4,p.special)
   const layer=document.createElement('canvas'),g=layer.getContext('2d')
   layer.className='raidMotion';scene.insertBefore(layer,el('rbtag'))
   const start=performance.now(),contact=guest ? .62 : .72
   let raf
   function stop(){
    cancelAnimationFrame(raf);layer.remove();target.style.visibility=''
    actions.delete(target)
   }
   actions.get(target)?.();actions.set(target,stop)
   function frame(now){
    const u=Math.max(0,(now-start)/ms)
    if(u>=1||closed||!target.isConnected)return stop()
    raf=requestAnimationFrame(frame)
    const w=scene.clientWidth,h=scene.clientHeight
    if(!w||!h||!readyArt.has(id))return
    const scale=Math.min(devicePixelRatio||1,1.5,1200/w)
    if(layer.width!==Math.round(w*scale)||layer.height!==Math.round(h*scale)){
     layer.width=Math.round(w*scale);layer.height=Math.round(h*scale)
    }
    const solo=scene.classList.contains('rsolo')
    const base=guest ? (dir>0 ? .22 : .81) : solo ? .5 : dir>0 ? .245 : .755
    const floor=h*(solo&&!guest?.89:.9)
    const size=Math.min(h*(guest?.35:solo?.65:.57)/ROSTER[id].height,w*(guest?.28:.39)/270)
    const center=guest?.5:solo?(dir>0?.91:.09):dir>0?.755:.245
    const impact=(center-base)*w/size-dir*45
    const end=u>=contact,dt=Math.max(0,(u-contact)/(1-contact))*(p.special?.8:.49)
    const left=profile.wind*clamp(1-u/contact)
    const pose={id,base:0,dir,atk:true,...attackPose(profile,0,dir,impact,left,end,dt)}
    if(!spriteReady(heroFrames[id][pose.f]))return
    const state={p:pose,profile,left,end,dt,impact,height:profile.y,blocked:false,context:g}
    const slide=guest?dir*w*.31*(smooth(u/.24)-smooth((u-.78)/.22)-1):0
    g.resetTransform();g.clearRect(0,0,layer.width,layer.height)
    g.setTransform(scale*size,0,0,scale*size,(w*base+slide)*scale,(floor-642*size)*scale)
    const previousFx=fx
    try{
     if(readyArt.has(-1))paintTechnique(state,true)
     g.save();g.translate(pose.x,pose.y);g.scale(dir,1);drawHero(g,id,pose.f);g.restore()
     if(readyArt.has(-1))paintTechnique(state,false)
     target.style.visibility='hidden'
    }finally{fx=previousFx}
   }
   raf=requestAnimationFrame(frame)
  }
  function element(cls,parent=scene){
   const node=document.createElement('div');node.className=cls;parent.append(node);return node
  }
  function resetHits(){
   for(const cancel of actions.values())cancel()
   clearTimeout(animationTimer);animationTimer=null;queue.length=0;amount=0;lastHit=-Infinity
   scene.querySelectorAll('.transient').forEach(n=>n.remove())
  }
  function temporary(cls,ms){
   const node=element('transient '+cls)
   node.style.setProperty('--duration',ms+'ms')
   const anim=node.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.76},{opacity:0}],ms)
   anim.onfinish=()=>node.remove()
   return node
  }
  function volley(){
   animationTimer=null
   if(!queue.length||closed)return
   const ms=Math.max(265,Math.min(930,Math.floor(1700/Math.ceil(queue.length/2))))
   let total=0
   for(const {player:p,damage,own} of queue.splice(0,2)){
    const right=!own&&side++%2
    const which=right?'righty':'lefty'
    total+=damage
    if(!own){
     const actor=temporary('raidActor '+which,ms)
     const sprite=new Image();sprite.src=img(p.hero,0);sprite.alt=''
     const tag=document.createElement('span');tag.textContent=name(p.id);actor.append(sprite,tag);attack(p,sprite,right?-1:1,ms,true)
    }
    temporary('raidFlash '+(own?'personal':which)+(p.special?' special':''),ms)
   }
   const now=performance.now()
   amount=now-lastHit<420?amount+total:total;lastHit=now
   scene.querySelector('.raidPower')?.remove()
   temporary('raidPower',950).textContent='−'+amount
   el('boss').animate([{filter:'brightness(1)'},{filter:'brightness(2.4)',offset:.4},{filter:'brightness(1)'}],Math.min(ms,460))
   animationTimer=setTimeout(volley,ms)
  }
  function showHits(prev,own){
   if(!prev||prev.seq!==m.seq)return
   const before=new Map(prev.team.map(p=>[p.id,p.damage]))
   for(const p of m.team){
    if(own&&p.id!==me)continue
    const damage=p.damage-before.get(p.id)
    if(damage>0)queue.push({player:p,damage,own:!!own})
   }
   if(queue.length&&!animationTimer)animationTimer=setTimeout(volley,85)
  }
  function status(p){
   if(!p.online)return '접속 종료'
   if(!p.hp)return 'KO'
   if(p.outcome==='방어 성공')return '방어 성공!'
   if(p.outcome?.startsWith('적중'))return p.special?'필살기 성공!':'공격 성공!'
   return ''
  }
  const rows=new Map()
  function ranking(){
   const list=el('list'),pos=list.scrollTop
   const players=[...m.team].sort((a,b)=>b.damage-a.damage||a.id-b.id)
   players.forEach((p,i)=>{
    let row=rows.get(p.id)
    if(!row){
     row=document.createElement('div');row.className='entry'
     row.innerHTML='<i></i><img alt=""><div><div class="who"></div><div class="mini"><div></div></div><span></span></div><strong></strong>'
     rows.set(p.id,row)
    }
    if(row.dataset.hero!==String(p.hero)){row.dataset.hero=p.hero;row.querySelector('img').src=portrait(p.hero).src}
    row.querySelector('i').textContent=i+1
    row.querySelector('.who').textContent=name(p.id)+(p.id===me?' 나':'')
    row.querySelector('.mini div').style.width=p.hp+'%'
    row.querySelector('span').textContent=status(p)
    row.querySelector('strong').textContent=p.damage
    if(list.children[i]!==row)list.insertBefore(row,list.children[i]||null)
   })
   while(list.children.length>players.length)list.lastChild.remove()
   list.scrollTop=pos
  }
  function receive(v){
   if(closed)return
   if('you'in v){me=v.you;return}
   if(v.wrong){bad=clock()+600;return}
   const prev=m;m=v;offset=m.now-Date.now()
   showConcept(s.kr&&s.concept&&['ask','wave'].includes(m.phase),quizRows(s.kr)[m.q],el('concept'))
   const mine=me===0?m.boss:m.team.find(p=>p.id===me),wait=m.phase==='wait',end=m.phase==='end',fresh=m.seq!==prev?.seq
   if(wait&&prev?.phase==='end'){rows.clear();el('list').replaceChildren();resetHits();input.value=''}
   el('stop').hidden=me!==0||wait||end
   const act=!m.paused&&mine&&mine.hp&&!mine.at&&(m.phase==='ask'||m.phase==='wave')
   el('id').textContent=me===0?'교사':me<0?'관전':name(me)
   el('setup').hidden=!wait;root.classList.toggle('iswait',wait);if(wait)lobby(mine);el('map').hidden=wait
   el('start').hidden=me!==0;el('start').disabled=!m.team.length
   el('form').hidden=wait||end||!mine||!mine.hp
   canAnswer=!!act
   input.readOnly=!act&&!touchInput()
   submitButton.disabled=!act
   if(!act)input.value=''
   if(el('form').hidden&&document.activeElement===input)input.blur()
   if(fresh){resetHits();bad=0;el('ans').value='';paint();if(act&&!touchInput())input.focus({preventScroll:true})}
   el('hp').textContent=m.boss.hp+' / '+s.boss
   root.querySelector('.rbar div').style.width=m.boss.hp/s.boss*100+'%'
   root.querySelector('.renergy div').style.width=m.boss.energy+'%'
   const own=me>0&&mine
   el('hero').hidden=!own;el('scene').classList.toggle('rsolo',!own)
   if(own)prepare(mine.hero);else for(const p of m.team)prepare(p.hero)
   el('htag').hidden=!own
   el('htag').textContent=own?name(me)+'　나':''
   displayPose(el('boss'),img(s.teacher,!m.boss.hp?fallenFrame(s.teacher):0))
   if(own)displayPose(el('hero'),img(mine.hero,!mine.hp?fallenFrame(mine.hero):mine.outcome==='방어 성공'?(motionOf(mine.hero)?.guard[1]??8):mine.outcome?.startsWith('피격')?(motionOf(mine.hero)?.hit[0]??9):0))
   if(own&&mine.pending&&!prev?.team.find(p=>p.id===me)?.pending)attack(mine,el('hero'),1,1320)
   if(m.phase==='wave'&&prev?.phase!=='wave'){
    if(own&&mine.outcome==='선생님 방어')actions.get(el('hero'))?.()
    attack(m.boss,el('boss'),-1,1320)
   }
   showHits(prev,own)
   el('call').textContent=end?m.result:wait?'':own&&!mine.hp?'KO · 관전 중':m.phase==='wave'?(m.boss.special?'필살기!':'광역 공격!'):own&&mine.outcome?.startsWith('피격')?mine.outcome:''
   el('alive').textContent=wait?'현재 참가 '+m.team.length+'명':'생존 '+m.team.filter(p=>p.hp&&p.online).length+' / '+m.team.length+'명'
   el('me').textContent=own?'내 체력 '+mine.hp+' · 기력 '+mine.energy:wait?'학생 입장 대기 중':'선생님 기력 '+m.boss.energy
   if(!wait)ranking()
   tick()
  }
  el('start').onclick=()=>send({start:true})
  const form=el('form'),input=el('ans'),submitButton=form.querySelector('button')
  if(touchInput())input.placeholder=s.kr?'터치하여 시·군 입력':'터치하여 국가명 입력'
  let canAnswer=false,composing=false,compositionSeq
  // Mobile IMEs need a direct user gesture. Keep the editable node mounted across questions.
  function activate(){
   if(!touchInput()||form.hidden)return
   input.focus({preventScroll:true})
   try{navigator.virtualKeyboard?.show()}catch{}
  }
  input.addEventListener('click',activate)
  form.addEventListener('click',e=>{if(e.target===form)activate()})
  input.oncompositionstart=()=>{composing=true;compositionSeq=m.seq}
  input.oncompositionend=()=>{composing=false;if(compositionSeq!==m.seq||!canAnswer)input.value=''}
  input.onbeforeinput=e=>{if(!canAnswer&&e.cancelable)e.preventDefault()}
  input.oninput=()=>{if(!canAnswer)input.value='';bad=0}
  submitButton.onpointerdown=e=>{if(document.activeElement===input)e.preventDefault()}
  function submitRaid(){
   if(!canAnswer||!input.value.trim()||closed)return
   const answer=input.value
   input.value='';send({answer,seq:m.seq})
   input.focus({preventScroll:true})
  }
  form.onsubmit=e=>{e.preventDefault();if(!composing)submitRaid()}
  submitButton.onclick=e=>{
   if(!composing||!e.detail)return
   e.preventDefault();input.blur();composing=false;submitRaid()
  }
  root.onkeydown=e=>{
   e.stopPropagation()
   if(e.target===input&&e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229){
    e.preventDefault();if(!e.repeat)submitRaid()
   }
  }
  const viewport=window.visualViewport
  function fitKeyboard(){
   const typing=touchInput()&&document.activeElement===input&&viewport
   const small=typing&&(viewport.height<window.innerHeight-85||viewport.height<350)
   root.classList.toggle('ime',!!small)
   root.classList.toggle('ime-small',!!small&&viewport.height<245)
   root.style.height=small?viewport.height+'px':''
   root.style.top=small?viewport.offsetTop+'px':''
  }
  input.addEventListener('focus',fitKeyboard)
  input.addEventListener('blur',()=>{composing=false})
  input.addEventListener('blur',()=>requestAnimationFrame(fitKeyboard))
  viewport?.addEventListener('resize',fitKeyboard)
  viewport?.addEventListener('scroll',fitKeyboard)
  function dispose(){
   viewport?.removeEventListener('resize',fitKeyboard)
   viewport?.removeEventListener('scroll',fitKeyboard)
   clearInterval(interval);resize.disconnect();resetHits()
  }
  function destroy(){closed=true;dispose();root.close();root.remove()}
  el('leave').onclick=()=>{
   if(!closed&&me===0&&m&&!['wait','end'].includes(m.phase)&&!confirm('퇴장하면 경기가 중단됩니다. 나갈까요?'))return
   if(me===0&&!closed&&m&&!['wait','end'].includes(m.phase))send({stop:true})
   destroy();exit()
  }
  root.oncancel=e=>{e.preventDefault();el('leave').click()}
  return {receive,destroy,error(text){closed=true;dispose();root.classList.remove('iswait');el('setup').hidden=true;el('call').textContent=text;el('form').hidden=true}}
 }
 return {open,mount}
})();
