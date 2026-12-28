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
 function classMode(mode){
  for(const id of ['options','join','create'])el('class-'+id).hidden=id!==mode;
  panel.querySelector('h2').textContent={options:'교실 대전',join:'교실 대전 · 방 입장',create:'교실 대전 · 방 만들기'}[mode];
  status.textContent='';
  if(mode==='join')code.focus();
  if(mode==='create')el('capacity').focus()
 }
 el('choose-create').onclick=()=>classMode('create');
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
  el('attendance').textContent='입장 '+(owner.count??0)+' / '+owner.limit+'명　·　토너먼트 '+owner.size+'명 · '+['준결승부터 3판 2선승제','전체 단판제','전체 3판 2선승제'][owner.format||0]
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
  const c=line;roomListener=null;line=null;current=null;if(c)c.close()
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
 function join(){
  if(!/^\d{6}$/.test(code.value)){status.textContent='교실 코드 6자리를 입력하세요.';return}
  run(async()=>{current=await admit(code.value);panel.hidden=true;onEnter()})
 }
 el('create-class').onclick=()=>run(async()=>{
  const limit=el('capacity').valueAsNumber,size=el('cup-size').valueAsNumber;
  if(!Number.isInteger(limit)||limit<2||limit>100)throw Error('교실 정원은 2~100명으로 입력하세요.');
  if(!Number.isInteger(size)||size<2||size>Math.min(limit,64))throw Error('토너먼트 인원은 2~'+Math.min(limit,64)+'명으로 입력하세요.');
  owner=await post('create',{limit,size,goal:+el('duel-goal').value,format:+el('cup-goal').value});remember();show()
 });
 el('play-class').onclick=()=>run(async()=>{
  current=await admit(owner.code);
  delete owner.unusedUntil;remember();schedule();panel.hidden=true;onEnter()
 });
 el('join-class').onclick=join;
 el('view-class').onclick=()=>run(async()=>{
  await admit(owner.code,owner);current=owner;panel.hidden=true;onEnter(true)
 });
 el('close-class').onclick=()=>{
  if(!confirm('교실을 닫으면 진행 중인 대전도 종료됩니다. 닫을까요?'))return;
  run(async()=>{if(owner.expires>Date.now())await post('end?class='+owner.code,{}, {'X-Owner':owner.owner});owner=current=null;remember();code.value='';show()})
 };
 el('class-back').onclick=()=>{if(!busy){if(!owner&&el('class-options').hidden)return classMode('options');panel.hidden=true;code.value='';el('remote').hidden=false;el('menu-local').focus()}};
 panel.onkeydown=e=>{
  if(e.key==='Escape')el('class-back').click();
  if(e.key==='Enter'&&e.target===code)join();

 };
 return {show,get session(){return current},watchRooms,
 init(fn){
  onEnter=fn;
 }}
})();
