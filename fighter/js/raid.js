const RaidUI=(()=>{
 function open(s,hero,watch,back){
  const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/RAID00?class='+s.code+'&role='+(watch?'watch':'join')+'&hero='+hero)
  const ui=mount(s,m=>{if(ws.readyState===1)ws.send(JSON.stringify(m))},()=>{ws.onclose=null;ws.close();back()})
  ws.onopen=()=>ws.send(JSON.stringify({ticket:s.ticket}))
  ws.onmessage=e=>ui.receive(JSON.parse(e.data))
  ws.onclose=()=>ui.error('교실 연결이 종료됐어요.')
 }
 function mount(s,send,exit){
  const root=document.createElement('dialog');root.id='raid';
  root.innerHTML=`<div class="rtop"><strong>GEO <i>FIGHTER</i></strong><b>선생님을 이겨라</b><span id="rid"></span><button id="rleave">← 돌아가기</button></div>
  <div class="rbody"><div class="rquestion"><div class="rline">표시된 나라는 어디일까요?<b id="rsecs"></b></div>
  <canvas id="rmap"></canvas><div id="rguide"><em>협동 대전</em><h2>선생님을 이겨라</h2><p>학생들이 힘을 합쳐 선생님에게 도전하는 협동 대전입니다.</p><p>학생의 공격은 한 명씩 합산됩니다. 선생님이 맞히면 아직 못 맞힌 학생 모두를 공격합니다.</p><p>공격이 닿기 전 1초 안에 맞히면 피해가 없습니다. <b>양쪽 모두 필살기도 방어할 수 있습니다.</b></p><small>일반 공격 15　·　필살기 40<br>기력 100에서 필살기 자동 발동</small></div>
  <form id="rform"><input id="rans" maxlength="40" aria-label="국가명" autocomplete="off" placeholder="국가명을 입력하세요"><button>제출</button></form><div id="rmsg"></div></div>
  <div class="rfield"><div class="rhud"><div class="rline"><b id="rbname"></b><strong id="rtime"></strong><span id="rhp"></span></div><div class="rbar"><div></div></div><div class="renergy"><div></div></div></div>
  <div id="rscene"><img id="rhero" alt=""><img id="rboss" alt=""><div id="rcall"></div><div id="rsetup"><small>교실 코드</small><strong>${s.code}</strong><span>${levelNames[s.level]} · 초성 ${s.initials[0]?'ON':'OFF'} · 120초</span><button id="rstart" hidden>경기 시작</button></div></div>
  <div class="rbase"><b id="ralive"></b><span id="rme"></span></div></div>
  <div class="rranks"><div class="rline"><b>공격 기여도</b><small>누적 피해</small></div><div id="rlist"></div></div></div>`
  document.body.append(root);root.showModal()
  const el=id=>root.querySelector('#r'+id),img=(id,i)=>GEOGRAPHER_ART[id].frames[i]
  const name=id=>'PLAYER '+String(id).padStart(2,'0')
  let me=-1,m,offset=0,bad=0,closed=false
  el('bname').textContent='선생님 · '+ROSTER[s.teacher].name
  el('scene').style.backgroundImage='linear-gradient(#07142c44,#07142c11),url("'+(globalThis.raidBackdrop||'assets/stage/courtyard.webp')+'")'
  const clock=()=>Date.now()+offset
  function tick(){
   if(!m||closed)return
   const now=clock(),left=Math.max(0,(m.until-now)/1000)
   el('time').textContent=m.phase==='wait'||m.phase==='ready'?'120':m.phase==='end'?'종료':Math.max(0,Math.ceil((m.end-now)/1000))
   el('secs').textContent=['ask','wave'].includes(m.phase)?left.toFixed(1)+'초':''
   if(m.phase==='ready')el('call').textContent='READY  '+Math.ceil(left)
   const row=GEO_QUIZ.duelCountries[m.q]
   el('msg').textContent=m.phase==='result'?'정답　'+row[1].split('/')[0]:m.phase==='end'?'최종 순위':me<0?'관전 중':now<bad?'오답! 다시 입력하세요.':m.phase==='ask'&&s.initials[0]&&now-m.asked>=(s.level===0?3000:5000)?initialText(row[1]):''
  }
  const interval=setInterval(tick,100)
  function paint(){if(m?.q!=null&&!el('map').hidden)drawQuizMap(GEO_QUIZ.duelCountries[m.q],el('map'),true)}
  const resize=new ResizeObserver(paint);resize.observe(el('map'))
  function receive(v){
   if(closed)return
   if('you'in v){me=v.you;return}
   if(v.wrong){bad=clock()+600;return}
   const prev=m;m=v;offset=m.now-Date.now()
   const mine=me===0?m.boss:m.team.find(p=>p.id===me),wait=m.phase==='wait',end=m.phase==='end',fresh=m.seq!==prev?.seq
   const act=mine&&mine.hp&&!mine.at&&(m.phase==='ask'||m.phase==='wave')
   el('id').textContent=me===0?'교사':me<0?'관전':name(me)
   el('setup').hidden=!wait;el('guide').hidden=!wait;el('map').hidden=wait
   el('start').hidden=me!==0;el('start').disabled=!m.team.length
   el('form').hidden=wait||end||!mine||!mine.hp
   el('ans').readOnly=!act;el('form').querySelector('button').disabled=!act
   if(fresh){bad=0;el('ans').value='';paint();if(act)el('ans').focus({preventScroll:true})}
   el('hp').textContent=m.boss.hp+' / '+s.boss
   root.querySelector('.rbar div').style.width=m.boss.hp/s.boss*100+'%'
   root.querySelector('.renergy div').style.width=m.boss.energy+'%'
   const own=me>0&&mine
   el('hero').hidden=!own;el('scene').classList.toggle('rsolo',!own)
   const hit=prev&&prev.boss.hp>m.boss.hp
   el('boss').src=img(s.teacher,!m.boss.hp?11:m.phase==='wave'?4:hit?9:0)
   if(own)el('hero').src=img(mine.hero,!mine.hp?11:mine.pending?4:mine.outcome==='방어 성공'?8:mine.outcome.startsWith('피격')?9:0)
   if(hit)el('boss').animate([{filter:'brightness(3)'},{filter:'brightness(1)'}],280)
   el('call').textContent=end?m.result:wait?'':own&&!mine.hp?'KO · 관전 중':m.phase==='wave'?(m.boss.special?'필살기!':'광역 공격!'):own?mine.outcome:hit?'−'+(prev.boss.hp-m.boss.hp):m.phase==='result'?'다음 문제 준비':''
   el('alive').textContent=(wait?'참가 ':'생존 ')+m.team.filter(p=>p.hp&&p.online).length+' / '+(wait?s.limit:m.team.length)+'명'
   el('me').textContent=own?'내 체력 '+mine.hp+' · 기력 '+mine.energy:wait?'학생 입장 대기 중':'선생님 기력 '+m.boss.energy
   const list=el('list'),pos=list.scrollTop
   list.innerHTML=[...m.team].sort((a,b)=>b.damage-a.damage||a.id-b.id).map((p,i)=>`<div class="rrow ${p.id===me?'mine':''}"><span>${i+1}</span><div>${name(p.id)}<small>${!p.online?'접속 종료':!p.hp?'KO':end?p.hits+'회 적중':'HP '+p.hp}</small><div style="width:${p.hp}%"></div></div><b>${p.damage}</b></div>`).join('')
   list.scrollTop=pos;tick()
  }
  el('start').onclick=()=>send({start:true})
  el('form').onsubmit=e=>{e.preventDefault();const a=el('ans');if(!a.readOnly&&a.value.trim()){send({answer:a.value,seq:m.seq});a.value='';a.focus()}}
  root.onkeydown=e=>{e.stopPropagation();if(e.isComposing&&e.key==='Enter')e.preventDefault()}
  function destroy(){closed=true;clearInterval(interval);resize.disconnect();root.close();root.remove()}
  el('leave').onclick=()=>{
   if(!closed&&me===0&&m&&!['wait','end'].includes(m.phase)&&!confirm('퇴장하면 경기가 중단됩니다. 나갈까요?'))return
   destroy();exit()
  }
  root.oncancel=e=>{e.preventDefault();el('leave').click()}
  return {receive,destroy,error(text){closed=true;el('setup').hidden=true;el('call').textContent=text;el('form').hidden=true}}
 }
 return {open,mount}
})();
