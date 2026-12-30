const RaidUI=(()=>{
 function open(s,hero,watch,back){
  const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/RAID00?class='+s.code+'&role='+(watch?'watch':'join')+'&hero='+hero)
  const ui=mount(s,m=>{if(ws.readyState===1)ws.send(JSON.stringify(m))},()=>{ws.onclose=null;ws.close();back()})
  ws.onopen=()=>ws.send(JSON.stringify({ticket:s.ticket}))
  ws.onmessage=e=>ui.receive(JSON.parse(e.data))
  ws.onclose=()=>ui.error('교실 연결이 종료됐어요.')
 }
 function mount(s,send,exit){
  const root=document.createElement('dialog');root.id='raid';root.className='iswait';
  root.innerHTML=`<div class="rtop"><strong>GEO <i>FIGHTER</i></strong><b>선생님을 이겨라</b><span id="rid"></span><button id="rleave">← 돌아가기</button></div>
  <div id="rsetup">
   <div id="rstage">
    <div id="rguide"><em>협동 대전</em><h2>선생님을 <b>이겨라</b></h2>
    <p>학생들이 힘을 합쳐 선생님에게 도전하는 협동 대전입니다.<br>이 모드에서 필살기는 <b>피해 40</b>을 주며 <b>방어할 수 있습니다.</b></p>
    <div id="rcode"><span>교실 코드</span><strong>${s.code}</strong></div>
    <div id="roptions">${s.kr?"한국지도":"세계지도"} · ${levelNames[s.level]}　·　초성 ${s.initials[0]?'ON':'OFF'} ${s.kr?'· 개념 '+(s.concept?'ON':'OFF'):''} · 120초</div>
    <button id="rstart" hidden>경기 시작　▶</button><div id="rwaiting">선생님의 시작을 기다리는 중</div></div>
    <div id="rduo"><div id="rself"><img alt=""><span></span></div><div class="rteacher"><img alt=""><span>선생님　${ROSTER[s.teacher].name}　<b>HP ${s.boss}</b></span></div></div>
   </div>
   <div id="rbench"><div>참가 학생 <b id="rcount"></b></div><div id="rplayers"></div></div>
  </div>
  <div class="rbody"><div class="rquestion"><div class="rline">${s.kr?'표시된 지역은':'표시된 나라는'} 어디일까요?<b id="rsecs"></b></div>
  <canvas id="rmap"></canvas>  <div class="geo-concept" id="rconcept" hidden></div><div id="rmsg"></div><form id="rform"><input id="rans" maxlength="40" aria-label="${s.kr?'시·군 이름':'국가명'}" autocomplete="off" placeholder="${s.kr?'시·군 이름을':'국가명을'} 입력하세요"><button>제출</button></form></div>
  <div class="rfield"><div class="rhud"><div class="rline"><b id="rbname"></b><strong id="rtime"></strong><span id="rhp"></span></div><div class="rbar"><div></div></div><div class="renergy"><div></div></div></div>
  <div id="rscene"><img id="rhero" alt=""><img id="rboss" alt=""><span id="rbtag">선생님</span><span id="rhtag"></span><div id="rcall"></div></div>
  <div class="rbase"><b id="ralive"></b><span id="rme"></span></div></div>
  <div class="rranks"><div class="rline"><b>공격 기여도</b><small>누적 피해</small></div><div id="rlist"></div></div></div>`
  document.body.append(root);root.showModal()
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
   el('count').textContent=m.team.length+' / '+s.limit
   el('players').innerHTML=m.team.map(p=>`<span class="${p.id===me?'mine':''}"><img src="${img(p.hero,0)}" alt="">${name(p.id)}${p.id===me?' (나)':''}</span>`).join('')||'학생 입장 대기 중'
  }
  const clock=()=>Date.now()+offset
  function tick(){
   if(!m||closed)return
   const now=clock(),left=Math.max(0,(m.until-now)/1000)
   el('time').textContent=m.phase==='wait'||m.phase==='ready'?'120':m.phase==='end'?'종료':Math.max(0,Math.ceil((m.end-now)/1000))
   el('secs').textContent=['ask','wave'].includes(m.phase)?left.toFixed(1)+'초':''
   if(m.phase==='ready')el('call').textContent='READY  '+Math.ceil(left)
   const row=quizRows(s.kr)[m.q]
   el('msg').textContent=m.phase==='result'?'정답　'+row[1].split('/')[0]:m.phase==='end'?'최종 순위':me<0?'관전 중':now<bad?'오답! 다시 입력하세요.':m.phase==='ask'&&s.initials[0]&&now-m.asked>=(s.level===0?3000:5000)?initialText(row[1]):''
  }
  const interval=setInterval(tick,100)
  function paint(){if(m?.q!=null&&!el('map').hidden)drawQuizMap(quizRows(s.kr)[m.q],el('map'),true)}
  const resize=new ResizeObserver(paint);resize.observe(el('map'))
  // Only confirmed damage changes trigger an entrance. Server snapshots can merge multiple hits.
  const scene=el('scene'),queue=[],preloaded=new Map()
  let side=0,animationTimer,amount=0,lastHit=-Infinity
  const strike=p=>p.special?[7,5,6,5,7,6,7,7,7][p.hero]:[4,6,4,4,4,3,5,4,4][p.hero]
  function prepare(hero){
   if(preloaded.has(hero))return
   const frames=[false,true].map(special=>{const im=new Image();im.src=img(hero,strike({hero,special}));return im})
   preloaded.set(hero,frames)
  }
  function element(cls,parent=scene){
   const node=document.createElement('div');node.className=cls;parent.append(node);return node
  }
  function resetHits(){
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
     const sprite=new Image();sprite.src=img(p.hero,strike(p));sprite.alt=''
     const tag=document.createElement('span');tag.textContent=name(p.id);actor.append(sprite,tag)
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
   const act=mine&&mine.hp&&!mine.at&&(m.phase==='ask'||m.phase==='wave')
   el('id').textContent=me===0?'교사':me<0?'관전':name(me)
   el('setup').hidden=!wait;root.classList.toggle('iswait',wait);if(wait)lobby(mine);el('map').hidden=wait
   el('start').hidden=me!==0;el('start').disabled=!m.team.length
   el('form').hidden=wait||end||!mine||!mine.hp
   el('ans').readOnly=!act;el('form').querySelector('button').disabled=!act
   if(fresh){resetHits();bad=0;el('ans').value='';paint();if(act)el('ans').focus({preventScroll:true})}
   el('hp').textContent=m.boss.hp+' / '+s.boss
   root.querySelector('.rbar div').style.width=m.boss.hp/s.boss*100+'%'
   root.querySelector('.renergy div').style.width=m.boss.energy+'%'
   const own=me>0&&mine
   el('hero').hidden=!own;el('scene').classList.toggle('rsolo',!own)
   if(!own)for(const p of m.team)prepare(p.hero)
   el('htag').hidden=!own
   el('htag').textContent=own?name(me)+'　나':''
   el('boss').src=img(s.teacher,!m.boss.hp?11:m.phase==='wave'?4:0)
   if(own)el('hero').src=img(mine.hero,!mine.hp?11:mine.pending||mine.outcome?.startsWith('적중')?strike(mine):mine.outcome==='방어 성공'?8:mine.outcome?.startsWith('피격')?9:0)
   showHits(prev,own)
   el('call').textContent=end?m.result:wait?'':own&&!mine.hp?'KO · 관전 중':m.phase==='wave'?(m.boss.special?'필살기!':'광역 공격!'):own&&mine.outcome?.startsWith('피격')?mine.outcome:''
   el('alive').textContent=(wait?'참가 ':'생존 ')+m.team.filter(p=>p.hp&&p.online).length+' / '+(wait?s.limit:m.team.length)+'명'
   el('me').textContent=own?'내 체력 '+mine.hp+' · 기력 '+mine.energy:wait?'학생 입장 대기 중':'선생님 기력 '+m.boss.energy
   if(!wait)ranking()
   tick()
  }
  el('start').onclick=()=>send({start:true})
  el('form').onsubmit=e=>{e.preventDefault();const a=el('ans');if(!a.readOnly&&a.value.trim()){send({answer:a.value,seq:m.seq});a.value='';a.focus()}}
  root.onkeydown=e=>{e.stopPropagation();if(e.isComposing&&e.key==='Enter')e.preventDefault()}
  function destroy(){closed=true;resetHits();clearInterval(interval);resize.disconnect();root.close();root.remove()}
  el('leave').onclick=()=>{
   if(!closed&&me===0&&m&&!['wait','end'].includes(m.phase)&&!confirm('퇴장하면 경기가 중단됩니다. 나갈까요?'))return
   destroy();exit()
  }
  root.oncancel=e=>{e.preventDefault();el('leave').click()}
  return {receive,destroy,error(text){closed=true;resetHits();root.classList.remove('iswait');el('setup').hidden=true;el('call').textContent=text;el('form').hidden=true}}
 }
 return {open,mount}
})();
