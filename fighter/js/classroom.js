const classroom=(()=>{
 const el=id=>document.getElementById(id),panel=el('class-panel'),status=el('class-note'),code=el('class-code'),key=el('teacher-key');
 let current=null,owner=null,busy=false,onEnter;
 try{owner=JSON.parse(sessionStorage.getItem('my-class'))}catch{}
 function remember(){
  try{if(owner)sessionStorage.setItem('my-class',JSON.stringify(owner));else sessionStorage.removeItem('my-class')}catch{}
 }
 async function post(path,data={},headers={}){
  const r=await fetch('/duel/'+path,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
  if(!r.ok)throw Error(r.status===429?'잠시 후 다시 시도하세요.':r.status===403?'교사용 비밀번호를 확인하세요.':r.status===503?'교사용 비밀번호 설정이 필요합니다.':'교실 코드를 확인하세요. 종료된 교실은 다시 열 수 없습니다.');
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('교실 서버에 접속할 수 없습니다.');
  return r.json()
 }
 function show(){
  el('remote').hidden=true;panel.hidden=false;status.textContent='';
  if(owner&&Date.now()>=owner.expires){owner=null;remember()}
  el('class-forms').hidden=!!owner;el('class-share').hidden=!owner;
  if(!owner)return;
  el('share-code').textContent=owner.code;
  el('class-expiry').textContent='종료 예정 '+new Date(owner.expires).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
  const qr=qrcode(0,'M');qr.addData(location.href.split('#')[0]+'#class='+owner.code);qr.make();
  el('class-qr').innerHTML=qr.createSvgTag({cellSize:6,margin:24,scalable:true})
 }
 async function run(fn){
  if(busy)return;
  busy=true;status.textContent='연결 중…';
  try{await fn();status.textContent=''}catch(e){status.textContent=e instanceof TypeError?'교실 서버 연결을 확인하세요.':e.message}
  finally{busy=false;key.value=''}
 }
 function join(){
  if(!/^\d{6}$/.test(code.value)){status.textContent='교실 코드 6자리를 입력하세요.';return}
  run(async()=>{current=await post('join',{code:code.value});panel.hidden=true;onEnter()})
 }
 el('create-class').onclick=()=>run(async()=>{
  if(!key.value)throw Error('교사용 비밀번호를 입력하세요.');
  owner=await post('create',{key:key.value});remember();show()
 });
 el('join-class').onclick=join;
 el('view-class').onclick=()=>{current=owner;panel.hidden=true;onEnter(true)};
 el('close-class').onclick=()=>{
  if(!confirm('교실을 닫으면 진행 중인 대전도 종료됩니다. 닫을까요?'))return;
  run(async()=>{if(owner.expires>Date.now())await post('end?class='+owner.code,{}, {'X-Owner':owner.owner});owner=current=null;remember();code.value='';show()})
 };
 el('class-back').onclick=()=>{if(!busy){panel.hidden=true;key.value=code.value='';el('remote').hidden=false;el('menu-local').focus()}};
 panel.onkeydown=e=>{
  if(e.key==='Escape')el('class-back').click();
  if(e.key==='Enter'&&e.target===code)join();
  if(e.key==='Enter'&&e.target===key)el('create-class').click()
 };
 return {show,get session(){return current},rooms:()=>post('rooms?class='+current.code,{}, {'X-Class':current.ticket}),
 init(fn){
  onEnter=fn;
  const invite=location.hash.match(/^#class=(\d{6})$/);
  if(invite){code.value=invite[1];history.replaceState(null,'',location.pathname+location.search);el('title-menu').hidden=true;show();join()}
 }}
})();
