const classroom=(()=>{
 const el=id=>document.getElementById(id),panel=el('class-panel'),status=el('class-note'),code=el('class-code');
 let expiryTimer,current=null,owner=null,busy=false,onEnter;
 try{owner=JSON.parse(sessionStorage.getItem('my-class'))}catch{}
 function remember(){
  try{if(owner)sessionStorage.setItem('my-class',JSON.stringify(owner));else sessionStorage.removeItem('my-class')}catch{}
 }
 async function post(path,data={},headers={}){
  const r=await fetch('/duel/'+path,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
  if(!r.ok){
   if(r.status===429){
    const {retry}=await r.json().catch(()=>({}));
    if(retry)throw Error('같은 IP에서 10분에 5개까지 만들 수 있어요. '+Math.ceil(retry/60)+'분 후 다시 시도하세요.');
    throw Error('잠시 후 다시 시도하세요.')
   }
   if(r.status===404||r.status===403){
    if(path.startsWith('end?')&&r.status===404)return {};
    if(path==='join')throw Error('교실 코드를 확인하세요. 종료된 교실은 다시 열 수 없습니다.');
    throw Error('교실이 종료되었거나 권한이 없습니다.')
   }
   throw Error('교실 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.')
  }
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('교실 서버에 접속할 수 없습니다.');
  return r.json()
 }
 function schedule(){
  clearTimeout(expiryTimer);
  if(!owner)return;
  const saved=owner;
  expiryTimer=setTimeout(async()=>{
   if(owner!==saved)return;
   try{
    const r=await fetch('/duel/status?class='+saved.code,{method:'POST',headers:{'X-Owner':saved.owner},cache:'no-store'});
    if(owner!==saved)return;
    if(r.status===404||r.status===403){
     owner=null;remember();
     if(!panel.hidden){show();status.textContent='교실이 종료되었습니다.'}
     return
    }
    if(!r.ok)throw Error();
    const state=await r.json();
    if(owner!==saved)return;
    saved.unusedUntil=state.unusedUntil;remember();schedule()
   }catch{if(owner===saved)expiryTimer=setTimeout(schedule,15000)}
  },Math.max(500,(saved.unusedUntil||saved.expires)-Date.now()+500))
 }
 let selectedMode='duel';
 function rules(s){
  const prefix=s.kr?'한국지도 · 개념 '+(s.concept?'ON':'OFF')+' · ':'세계지도 · ';
  if(s.mode==='raid')return prefix+'선생님을 이겨라 · 체력 '+s.boss+' · '+levelNames[s.level];
  const levels=s.levels??[s.level];
  const name=s.mode==='duel'?'1P 난이도 선택':new Set(levels).size>1?'단계별 난이도':levelNames[levels[0]];
  const match=s.mode==='cup'?'토너먼트 · '+['준결승부터 3판 2선승제','전체 단판제','전체 3판 2선승제'][s.format]:'1대1 대전 · '+(s.goal===2?'3판 2선승제':'단판제');
  return s.mode?prefix+match+' · '+name:'기존 교실'
 }
 const customLevels=new Map(),customHints=new Map();
 function renderLevels(){
  const cup=selectedMode==='cup',fixed=el('cup-plan').value==='fixed';
  el('cup-plan-label').hidden=!cup;
  el('class-level-label').hidden=!cup||!fixed;
  el('duel-explain').hidden=cup;el('class-hints-label').hidden=cup&&!fixed;
  const list=el('stage-levels');
  list.replaceChildren();list.hidden=!cup||fixed;
  if(list.hidden)return;
  const stages=[{name:'예선',level:0},...GEO_CUP_RULES.stages(64)];
  for(const stage of stages){
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=stage.name;select.dataset.stage=stage.name;
   select.setAttribute('aria-label',stage.name+' 난이도');
   for(const option of el('class-level').options)select.add(new Option(option.text,option.value));
   select.value=String(customLevels.get(stage.name)??stage.level);
   select.onchange=()=>customLevels.set(stage.name,+select.value);
   const group=document.createElement('div'),toggle=document.createElement('button');
   toggle.type='button';toggle.dataset.hints=stage.name;
   const update=()=>{
    const on=customHints.get(stage.name)??(stage.level<2);
    toggle.textContent='초성 '+(on?'켜짐':'꺼짐');toggle.setAttribute('aria-pressed',String(on));toggle.setAttribute('aria-label',stage.name+' 초성 힌트')
   };
   toggle.onclick=()=>{customHints.set(stage.name,toggle.getAttribute('aria-pressed')!=='true');update()};update();
   label.htmlFor=select.id='difficulty-'+list.children.length;
   group.append(label,toggle,select);list.append(group)
  }
 }
 el('class-map').onchange=()=>{
  el('class-concept-row').hidden=el('class-map').value!=='kr'
  levelOptions(el('class-level'),el('class-map').value==='kr')
  if(selectedMode==='cup')renderLevels()
 }
 el('cup-plan').onchange=renderLevels;
 function configure(mode){
  selectedMode=mode;renderLevels();
  el('capacity').parentElement.hidden=el('capacity-note').hidden=mode!=='duel';
  const raid=mode==='raid';
  for(const id of ['boss-hp-row','boss-avatar-row','raid-explain'])el(id).hidden=!raid;
  if(raid){el('class-level-label').hidden=false;el('duel-explain').hidden=true}
  el('class-settings').classList.toggle('raid-mode',raid);
  el('cup-role-label').hidden=el('cup-goal-label').hidden=mode!=='cup';
  el('duel-goal-label').hidden=mode!=='duel';
  el('create-class').textContent=(raid?'협동 대전':mode==='cup'?'토너먼트':'1대1')+' 교실 만들기';
  classMode('create')
 }
 function classMode(mode){
  for(const id of ['options','join','modes','create'])el('class-'+id).hidden=id!==mode;
  panel.querySelector('h2').textContent={options:'교실 대전',join:'교실 대전 · 방 입장',modes:'대전 방식 선택',create:selectedMode==='raid'?'선생님을 이겨라':selectedMode==='cup'?'토너먼트 설정':'1대1 대전 설정'}[mode];
  status.textContent='';
  if(mode==='join')code.focus();
  if(mode==='create')el('capacity').focus()
 }
 el('choose-create').onclick=()=>classMode('modes');
 el('choose-duel').onclick=()=>configure('duel');
 ROSTER.forEach((r,i)=>el('boss-avatar').add(new Option(r.name,i)));
 el('choose-raid').onclick=()=>configure('raid');
 el('choose-cup').onclick=()=>configure('cup');
 el('choose-join').onclick=()=>classMode('join');
 function show(){
  leave();
  el('remote').hidden=true;panel.hidden=false;status.textContent='';
  if(owner&&Date.now()>=owner.expires){owner=null;remember()}
  schedule();
  classMode('options');
  el('class-forms').hidden=!!owner;el('class-share').hidden=!owner;
  if(!owner)return;
  el('share-code').textContent=owner.code;
  el('class-expiry').textContent='종료 예정 '+new Date(owner.expires).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
  displayCount();
  refreshCount().catch(()=>{})
 }
 function displayCount(){
  const cup=owner.mode==='cup',duel=owner.mode==='duel';
  el('play-class').hidden=!duel;
  el('view-class').textContent=owner.mode==='raid'?'선생님 입장':cup?(owner.started?'대진표 보기':'대기실 입장'):'관전하기';
  el('attendance').textContent=(duel?'입장 '+(owner.count??0)+' / '+owner.limit+'명':'현재 참가 '+(owner.entered||0)+'명')+' · '+rules(owner)
 }
 async function refreshCount(){
  const saved=owner;if(!saved)return;
  const result=await post('status?class='+saved.code,{}, {'X-Owner':saved.owner});
  if(owner!==saved)return;
  Object.assign(owner,result);remember();displayCount()
 }
 el('refresh-count').onclick=()=>run(refreshCount);
 let line=null,roomListener=null;
 function watchRooms(fn){
  if(!fn&&!roomListener)return;
  roomListener=fn;
  if(line?.readyState===1)line.send(fn?'rooms':'away')
 }
 function leave(){
  const c=line;roomListener=null;line=null;current=null;if(c){if(c.readyState===1)c.send('leave');c.close()}
 }
 function restore(session,until){
  if(current!==session)return;
  if(Date.now()>until)return location.reload();
  const c=line=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/presence?class='+session.code);
  c.onopen=()=>c.send((session.owner?'observe:':'resume:')+session.ticket);
  c.onmessage=()=>{until=0};
  c.onclose=e=>{
   if(line!==c)return;
   if(e.code===4010||e.code===4006)return location.reload();
   setTimeout(()=>restore(session,until||Date.now()+14500),500)
  }
 }
 // Retry the same ticket only, so a late arrival cannot take another player's seat.
 function transport(url){
  const session=current;let ws,until=0,stopped=false;
  const handle={
   get readyState(){return stopped?3:ws.readyState},
   send(data){if(ws.readyState===1)ws.send(data)},
   close(){stopped=true;ws.close()}
  };
  function dial(){
   if(stopped||current!==session)return;
   if(until&&Date.now()>until)return handle.onclose?.({code:4003});
   if(until&&line?.readyState!==1)return setTimeout(dial,350);
   ws=new WebSocket(url);
   ws.onopen=()=>handle.onopen?.();
   ws.onmessage=e=>{until=0;handle.onmessage?.(e)};
   ws.onclose=e=>{
    if(stopped)return;
    if([1001,1005,1006,1011,1012,1013,4011].includes(e.code)||until&&e.code===4001){
     until||=Date.now()+14500;setTimeout(dial,500)
    }else handle.onclose?.(e)
   }
  }
  dial();return handle
 }
 function admit(value,observer=null){
  leave();
  return new Promise((resolve,reject)=>{
   const c=line=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/presence?class='+value);
   let entered=false;
   const timer=setTimeout(()=>{if(!entered)c.close()},12000);
   c.onopen=()=>c.send(observer?'observe:'+observer.ticket:'enter');
   c.onmessage=e=>{
    clearTimeout(timer);
    if(line!==c)return;
    const msg=JSON.parse(e.data);
    if(msg.rooms){roomListener?.(msg.rooms,msg.ranks);return}
    entered=true;resolve(msg)
   };
   c.onclose=e=>{
    clearTimeout(timer);
    if(!entered)return reject(Error(e.code===4020?'교실 정원이 찼습니다.':'교실 코드와 연결 상태를 확인하세요.'));
    if(line!==c)return;
    if(current&&current.mode!=='duel'&&![4010,4006].includes(e.code))return restore(current,Date.now()+14500);
    line=null;
    if(e.code===4010){owner=null;remember()}
    location.reload()
   }
  })
 }
 async function run(fn){
  if(busy)return;
  busy=true;status.textContent='연결 중…';
  try{await fn();status.textContent=''}catch(e){status.textContent=e instanceof TypeError?'교실 서버 연결을 확인하세요.':e.message}
  finally{busy=false}
 }
 function join(watch=false){
  if(!/^\d{6}$/.test(code.value)){status.textContent='교실 코드 6자리를 입력하세요.';return}
  run(async()=>{current=await admit(code.value);panel.hidden=true;onEnter(watch||current.started)})
 }
 el('create-class').onclick=()=>run(async()=>{
  const mode=selectedMode,level=+el('class-level').value,limit=mode==='duel'?el('capacity').valueAsNumber:64;
  if(!Number.isInteger(limit)||limit<2||limit>100)throw Error('교실 정원은 2~100명으로 입력하세요.');
  const uniform=el('class-hints').value==='1',options={initials:[uniform]};
  if(mode==='duel')options.goal=+el('duel-goal').value;
  if(mode==='cup'){
   const fixed=el('cup-plan').value==='fixed';
   options.format=+el('cup-goal').value;
   options.levels=GEO_CUP_RULES.stages(64).map(stage=>fixed?level:(customLevels.get(stage.name)??stage.level));
   options.initials=GEO_CUP_RULES.stages(64).map(s=>fixed?uniform:(customHints.get(s.name)??(s.level<2)));
   options.preLevel=fixed?level:(customLevels.get('예선')??0);
   options.preHint=fixed?uniform:(customHints.get('예선')??true)
  }
  if(mode==='raid')Object.assign(options,{boss:+el('boss-hp').value,teacher:+el('boss-avatar').value,level,initials:[uniform]});
  owner=await post('create',{mode,limit,kr:el('class-map').value==='kr',concept:el('class-map').value==='kr'&&el('class-concept').value==='1',...options});owner.participate=mode==='cup'&&el('cup-role').value==='join';remember();show()
 });
 el('play-class').onclick=()=>run(async()=>{
  current=await admit(owner.code);
  delete owner.unusedUntil;remember();schedule();panel.hidden=true;onEnter()
 });
 el('join-class').onclick=()=>join();el('watch-class').onclick=()=>join(true);
 el('view-class').onclick=()=>run(async()=>{
  await admit(owner.code,owner);current=owner;panel.hidden=true;onEnter(owner.started||!owner.participate)
 });
 el('close-class').onclick=()=>{
  if(!confirm('교실을 닫으면 진행 중인 대전도 종료됩니다. 닫을까요?'))return;
  run(async()=>{if(owner.expires>Date.now())await post('end?class='+owner.code,{}, {'X-Owner':owner.owner});owner=current=null;remember();code.value='';show()})
 };
 el('class-back').onclick=()=>{if(!busy){if(!owner&&!el('class-create').hidden)return classMode('modes');if(!owner&&el('class-options').hidden)return classMode('options');panel.hidden=true;code.value='';el('remote').hidden=false;el('menu-local').focus()}};
 panel.onkeydown=e=>{
  if(e.key==='Escape')el('class-back').click();
  if(e.key==='Enter'&&e.target===code)join();

 };
 return {show,rules,remember,transport,terminate(){
  if(owner&&confirm('대회를 종료하고 교실을 닫을까요?'))run(async()=>{
   await post('end?class='+owner.code,{}, {'X-Owner':owner.owner});owner=null;remember();location.reload()
  })
 },get session(){return current},watchRooms,
 init(fn){
  onEnter=fn;
 }}
})();
