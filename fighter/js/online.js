const net=(()=>{
 let socket,seat,latest,base,stamp,active=false,pulse,code,disconnected=false;
 let publicMode=false,channel=null,guestId=null,guestLabel="";
 let mySerial,rankKey;
 const dialog=$('rank-dialog'),rows=$('rank-rows'),topList=$('rank-top');
 $('rank-title').prepend(document.querySelector('#rank-bar svg').cloneNode(true));
 $('rank-open').onclick=()=>{
  dialog.showModal();
  rows.scrollTop=0;
  rows.querySelector('.mine')?.scrollIntoView({block:'nearest'})
 };
 $('rank-close').onclick=()=>dialog.close();
 function rankings(data){
  const key=JSON.stringify([publicMode,mySerial,data]);
  if(rankKey===key)return;
  rankKey=key;
  const scroll=rows.scrollTop;
  topList.replaceChildren();rows.replaceChildren();
  $('rank-scope').textContent=(publicMode?'온라인 대전':'교실 '+classroom.session?.code)+'　·　현재 접속 중인 선수';
  if(!data?.length){topList.textContent=rows.textContent=data?'참가 대기 중':'순위 확인 중…';return}
  let place=0;
  data.forEach(([id,wins],i)=>{
   if(!i||data[i-1][1]!==wins)place=i+1;
   const tied=place!==i+1||data[i+1]?.[1]===wins;
   const mine=id===mySerial;
   const line=document.createElement('div');
   line.className='rank-line'+(mine?' mine':'');
   line.dataset.place=place;
   const name=publicMode?'PLAYER '+String(id).padStart(2,'0'):playerName(id);
   for(const text of [(tied?'공동 ':'')+place+'위',name,wins+'승']){
    const cell=document.createElement('span');cell.textContent=text;line.append(cell)
   }
   if(i<3){
    const item=line.cloneNode(true);
    item.firstChild.textContent=place+'위';
    topList.append(item)
   }
   if(mine){const mark=document.createElement('i');mark.textContent='나';line.children[1].append(mark)}
   rows.append(line)
  });
  rows.scrollTop=scroll
 }
 function detach(){
  const c=channel;channel=null;guestId=null;
  if(c)c.close()
 }
 function publicLobby(v){
  const reuse=channel?.readyState===1&&guestId;
  if(!reuse)detach();
  $('card-name').textContent='연결 중…';$('card-class').textContent='공개 대기실';
  const c=reuse?channel:(channel=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel/public/lobby'));
  c.onmessage=e=>{
   if(channel!==c||v!==version)return;
   const data=JSON.parse(e.data);
   if(data.id){
    mySerial=data.serial;guestId=data.id;guestLabel=data.label;$('card-name').textContent=guestLabel;
    msg.textContent='';
    enabled=true;busy(false)
   }
   rankings(data.ranks);heroes=data.rooms;counts=heroes.map(h=>h.length);showRooms()
  };
  if(reuse){
   $('card-name').textContent=guestLabel;enabled=true;busy(false);
   msg.textContent='';
   c.send('refresh')
  }
  c.onclose=()=>{
   if(channel!==c||v!==version)return;
   channel=null;guestId=null;
   if(socket)return;
   rankings([]);dialog.close();enabled=false;busy(true);$('card-name').textContent='접속 종료';
   msg.textContent='대기실 연결이 끊겼습니다. 돌아가서 다시 입장하세요.'
  }
 }
 let local=false,enabled=false,version=0;
 let viewer=false;
 const playerName=id=>'Player'+String(id).padStart(2,'0');
 function clearCard(){
  $('card-name').textContent=$('card-class').textContent='';
 }
 const msg=$('net-message'),field=$('room-code'),hero=$('net-hero');
 hero.value=0;
 let cup=false,room=1,counts=[],gameId=null,viewing=false;
 const rooms=$('rooms'),board=$('cup-board');
 function leaveClass(){
  version++;enabled=false;classroom.watchRooms(null);stop();clearCard();
  $('lobby').hidden=board.hidden=$('lan-menu').hidden=true;
  classroom.show()
 }
 function enterClass(watch){
  viewer=!!watch;publicMode=false;
  const s=classroom.session;
  if(s.mode==='raid'){
   const enter=hero=>hero===null?leaveClass():RaidUI.open(s,hero,watch,leaveClass);
   if(watch)return enter(s.teacher);
   openRoster(false,enter);$('roster-confirm').textContent='협동 대전 참가';return
  }
  if(!s.mode)return lanMenu(); // Classes created before V116.
  cup=s.mode==='cup';lastBoard=null;boardPage=0;
  function proceed(id){
   if(id===null)return leaveClass();
   fighterIDs[0]=id;
   open(true);
   if(cup)connect(viewer||s.owner?'watch':'join')
  }
  if(viewer)return proceed(fighterIDs[0]);
  openRoster(false,proceed);
  $('roster-confirm').textContent=cup?'토너먼트 참가':'대기실 입장'
 }
 function lanMenu(){
  if(classroom.session?.mode)return leaveClass();
  version++;stop();classroom.watchRooms(null);enabled=false;
  $('remote').hidden=true;$('lobby').hidden=true;$('lan-menu').hidden=false;
  const size=classroom.session.size||10,byes=2**Math.ceil(Math.log2(size))-size;
  $('cup-mode').textContent=size+'인 토너먼트';
  $('cup-guide').textContent=size+'명 참가 시 무작위 추첨'+(byes?' · 부전승 '+byes+'명':'')+' · 경기 관전 가능';
  $('duel-mode').nextElementSibling.textContent=(classroom.session.goal===2?'3판 2선승제':'단판제')+' · 1P가 난이도를 정하고 두 명이 준비를 누르면 시작합니다.';
  $('cup-guide').textContent+=' · '+['준결승부터 3판 2선승제','전체 단판제','전체 3판 2선승제'][classroom.session.format||0];
  $('lan-guide').textContent='교실 코드　'+classroom.session.code+'　·　'+(viewer?'관전 모드':playerName(classroom.session.serial));
  $('duel-mode').focus({preventScroll:true})
 }
 $('lan-back').onclick=()=>{$('lan-menu').hidden=true;classroom.show()};
 $('lan-menu').onkeydown=e=>{if(e.key==='Escape')$('lan-back').click()};
 $('duel-mode').onclick=()=>{cup=false;open(true)};
 $('cup-mode').onclick=()=>{cup=true;open(true)};
 $('cup-exit').onclick=()=>{
  if(!active&&lastBoard?.me&&!lastBoard.done&&lastBoard.rounds.length&&lastBoard.rounds.at(-1).some(g=>g.winner===lastBoard.me)&&!confirm('대진표를 나가면 다음 경기에 참가할 수 없습니다. 나갈까요?'))return;
  stop();board.hidden=true;gameId=null;viewing=false;
  lanMenu()
 };
 let page=0,waitingOnly=false,heroes=[];
 const pages=$('room-pages'),info=$('my-fighter');
 const selection=()=>Array.from({length:50},(_,i)=>i+1).filter(i=>!waitingOnly||counts[i-1]===waitingOnly);
 function preview(){
  const im=info.querySelector('img');
  im.src=GEOGRAPHER_ART[hero.value].frames[0];
  im.alt=ROSTER[hero.value].name;
  info.querySelector('strong').textContent=ROSTER[hero.value].name
 }
 hero.onclick=()=>{
  if(socket||!enabled||viewer)return;
  $('lobby').hidden=true;
  openRoster(false,id=>{
   if(id!==null){hero.value=id;fighterIDs[0]=id;preview()}
   $('lobby').hidden=false;hero.focus({preventScroll:true})
  },Number(hero.value))
 };
 function showRooms(){
  if(!enabled||socket||cup||!local)return;
  const list=selection(),total=Math.max(1,Math.ceil(list.length/6));
  page=Math.min(page,total-1);
  const group=list.slice(page*6,page*6+6);
  
  $('all-rooms').setAttribute('aria-pressed',String(!waitingOnly));
  $('open-rooms').setAttribute('aria-pressed',String(waitingOnly===1));$('live-rooms').setAttribute('aria-pressed',String(waitingOnly===2));
  pages.querySelector('b').textContent=(page+1)+' / '+total;
  pages.firstElementChild.disabled=page===0;pages.lastElementChild.disabled=page>=total-1;
  if(!group.length)rooms.textContent=waitingOnly===2?'관전 가능한 방이 없습니다.':'대기 중인 방이 없습니다.';
  else if(!rooms.children.length)rooms.replaceChildren();
  while(rooms.children.length>group.length)rooms.lastElementChild.remove();
  group.forEach((id,i)=>{
   const roster=heroes[id-1]||[],n=roster.length;
   let b=rooms.children[i];
   if(!b){
    b=document.createElement('div');b.setAttribute('role','group');
    b.innerHTML='<b></b><strong></strong><small></small><span></span><div class="room-buttons"><button data-role="join">참가</button><button data-role="watch">관전</button></div>';
    rooms.append(b);
    b.onclick=e=>{
     const role=e.target.dataset.role,id=+b.dataset.id;
     if(!role||socket||!enabled||!heroes[id-1])return;
     const size=counts[id-1];
     if(role==='join'?(viewer||size>=2):size!==2)return;
     room=id;connect(role)
    }
   }
   b.dataset.id=id;
   b.className='room-card '+['empty','waiting','playing'][n];
   b.setAttribute('aria-label',id+'번 방');
   const [join,watch]=b.lastElementChild.children;
   join.disabled=viewer||n>=2||!heroes[id-1];watch.disabled=n!==2;
   join.setAttribute('aria-label',id+'번 방 참가');
   watch.setAttribute('aria-label',id+'번 방 관전');
   b.children[0].textContent=String(id).padStart(2,'0');
   b.children[1].textContent=['빈 방','대기 중','대전 중'][n];
   b.children[2].textContent=n+' / 2';
   b.children[3].textContent=n?roster.map(k=>ROSTER[k].name).join('  VS  '):'참가자 없음'
  });
 }
 function turn(delta){if(socket||!enabled)return;page=Math.max(0,page+delta);showRooms()}
 pages.firstElementChild.onclick=()=>turn(-1);pages.lastElementChild.onclick=()=>turn(1);
 for(const id of ['all-rooms','open-rooms','live-rooms'])$(id).onclick=()=>{
  if(socket||!enabled)return;waitingOnly=id==='open-rooms'?1:id==='live-rooms'?2:0;page=0;showRooms();msg.textContent=''
 };
 function quick(n){
  if(socket||!enabled)return;
  const i=counts.indexOf(n);
  if(i<0){msg.textContent=n?'대기 중인 방이 없습니다.':'빈 방이 없습니다.';return}
  room=i+1;page=Math.floor(i/6);waitingOnly=false;showRooms();connect('join')
 }
 $('make-room').onclick=()=>quick(0);$('fast-room').onclick=()=>quick(1);
 function watchRooms(v){
  classroom.watchRooms((result,ranks)=>{
   if(v!==version||socket)return;
   rankings(ranks);heroes=result;counts=result.map(r=>r.length);showRooms()
  })
 }
 let boardPage=0,lastBoard;
 for(const dir of [-1,1])$(dir<0?'cup-prev':'cup-next').onclick=()=>{boardPage+=dir;boardState(lastBoard)};
 function endCup(){
  const channel=socket;
  confirmKick('',()=>channel===socket&&channel?.readyState===1&&!!lastBoard?.rounds.length&&!!classroom.session?.owner,
    ()=>channel.send(JSON.stringify({stop:true})), '대회 종료','진행 중인 대회를 종료하고 대기실로 돌아갈까요?','종료')
 }
 function boardState(m){
  const admin=!!classroom.session?.owner;
  const toggle=$('cup-role-switch');
  toggle.hidden=!admin||!!m.rounds.length;
  toggle.textContent=m.me?'관전 전환':'직접 참가';
  toggle.onclick=()=>{
   if(m.me)return socket.send(JSON.stringify({play:false}));
   board.hidden=true;
   openRoster(false,id=>{board.hidden=false;if(id!==null)socket?.send(JSON.stringify({play:true,hero:id}))});
   $('roster-confirm').textContent='토너먼트 참가'
  };
  $('cup-end').hidden=!admin||!m.rounds.length||m.done;
  $('cup-end').onclick=endCup;
  if(admin){classroom.session.participate=!!m.me;classroom.remember()}
  $('cup-now').hidden=!classroom.session?.owner||!!m.rounds.length;
  $('cup-now').disabled=m.players.length<2;
  $('cup-now').onclick=()=>socket?.send(JSON.stringify({start:true}));
  const size=m.size,total=Math.ceil(Math.log2(size)),stage=m.rounds.length-1;
  const stages=m.stages||GEO_CUP_RULES.stages(size,classroom.session.format).map(s=>({...s,level:classroom.session.level??1}));
  const title=i=>stages[i].name==='예선'&&total>4?'예선 '+(i+1)+'차':stages[i].name;
  const summary=s=>[s.name,levelNames[s.level],poolSize(s.level,classroom.session.kr),s.goal===2?'3판 2선승제':'단판제',s.initials?'초성 켜짐':'초성 꺼짐'].join('  |  ');
  const current=Math.max(stage,0);
  $('cup-rules').textContent=stage<0?'교실 코드　'+classroom.session.code:summary(stages[current]);
  if(lastBoard?.rounds.length!==m.rounds.length||lastBoard.size!==size)boardPage=0;
  lastBoard=m;
  const big=stage>=0&&m.rounds[stage].length>8;
  const count=stage<0?Math.max(1,Math.ceil(m.players.length/10)):big?Math.ceil(m.rounds[stage].length/8):1;
  boardPage=Math.max(0,Math.min(boardPage,count-1));
  $('cup-pages').hidden=count===1;$('cup-pages').querySelector('span').textContent=(boardPage+1)+' / '+count;
  $('cup-prev').disabled=!boardPage;$('cup-next').disabled=boardPage===count-1;
  board.querySelector('h2').textContent=stage<0?'토너먼트 대기실':size+'인 토너먼트';
  const grid=$('cup-grid');grid.replaceChildren();grid.classList.toggle('waiting-list',!m.rounds.length);
  if(!active){$('lobby').hidden=true;board.hidden=!$('roster-screen').hidden}
  const winner=m.rounds.at(-1)?.[0]?.winner;
  grid.style.gridTemplateColumns='';grid.classList.toggle('large-stage',big);
  $('cup-status').textContent=m.done?(winner?'우승　'+winner:'대회 종료')+'　·　잠시 후 대기실로 이동합니다.':stage>=0?title(stage)+' 진행 중':'현재 참가 '+m.players.length+'명　·　'+(admin?'2명부터 시작할 수 있어요.':'선생님의 시작을 기다리는 중');
  $('cup-note').textContent=(m.me?'나　'+m.me:'관전 중')+(m.rounds.length&&!m.done?'　·　진행 중인 경기를 누르면 관전합니다.':'');
  if(!m.rounds.length){
   for(let i=boardPage*10;i<Math.min(m.players.length,boardPage*10+10);i++){
    const el=document.createElement('div');el.className='player-slot'+(m.players[i]===m.me?' mine':'');
    const id=m.lineup?.[i];
    if(ROSTER[id]){
     const im=document.createElement('img');im.src=GEOGRAPHER_ART[id].frames[0];im.alt=ROSTER[id].name;el.append(im);
    }
    const label=document.createElement('span');label.textContent=(i+1)+'　'+(m.players[i]||'참가 대기');el.append(label);grid.append(el);
    if(admin&&m.players[i]!==m.me){
     const kick=document.createElement('button');kick.textContent='강퇴';kick.className='cup-remove';
     kick.onclick=()=>{
      const target=m.players[i],channel=socket;
      confirmKick(target,()=>channel===socket&&channel?.readyState===1&&!board.hidden&&!lastBoard.rounds.length&&lastBoard.players.includes(target),()=>channel.send(JSON.stringify({kick:target})))
     };el.append(kick)
    }
   }
   return
  }
  function card(g,col){
    const b=document.createElement('button'),status=document.createElement('b');
    b.textContent=g.names.join('\n');b.disabled=g.status!=='진행 중'||m.playing;
    status.textContent=g.winner&&g.names.length>1?g.winner+' '+g.status:g.status+(b.disabled?'':' · 관전');
    if(g.names.includes(m.me))b.className='mine';
    b.append(status);b.onclick=()=>socket.send(JSON.stringify({view:g.id}));col.append(b)
  }
  if(big){for(const g of m.rounds[stage].slice(boardPage*8,boardPage*8+8))card(g,grid);return}
  const start=Math.max(0,total-4);
  grid.style.gridTemplateColumns='repeat('+(total-start)+',minmax(var(--col-min,0px),1fr))';
  for(let i=start;i<total;i++){
   const col=document.createElement('div'),head=document.createElement('h3'),slots=2**(total-i-1);
   col.className='cup-col';col.style.gridTemplateRows='36px repeat('+slots+',minmax(76px,1fr))';
   head.textContent=title(i)+' · '+levelNames[stages[i].level];head.title=summary(stages[i]);col.append(head);grid.append(col);
   for(let j=0;j<slots;j++){
    const g=m.rounds[i]?.[j];
    if(g){card(g,col);continue}
    const b=document.createElement('button');b.disabled=true;b.className='future';
    b.textContent=[2*j,2*j+1].map(k=>m.rounds[i-1]?.[k]?.winner||title(i-1)+' '+(k+1)+'경기 승자').join('\n');
    col.append(b)
   }
  }
 }
 let staging=null,editing=false;
 function stageView(){
  if(staging&&!editing)versus.show(staging,seat,(local?room+'번 방':'채널　'+code)+(seat<0?'　·　관전': '　·　'+(seat+1)+'P'))
 }
 const hintDialog=$('hint-dialog');
 $('vs-hints').onclick=()=>{
  if(!staging||seat!==0||staging.fixed||staging.ready[0])return;
  $('h-on').textContent='ON · '+(staging.levels[0]===0?3:5)+'초 후 표시';
  hintDialog.showModal();$(staging.initials?'h-on':'h-off').focus()
 };
 hintDialog.onkeydown=e=>{e.stopPropagation();if(['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();const choices=[...hintDialog.querySelectorAll('button')];
  choices[(choices.indexOf(e.target)+(e.key==='ArrowDown'?1:2))%3].focus()
 }};
 $('h-cancel').onclick=()=>hintDialog.close();
 for(const on of [true,false])$(on?'h-on':'h-off').onclick=()=>{
  hintDialog.close();
  if(staging&&seat===0&&!staging.fixed&&!staging.ready[0]&&socket?.readyState===1)socket.send(JSON.stringify({initials:on}))
 };
 new MutationObserver(()=>{if($('vs-room').hidden||$('vs-actions').hidden)hintDialog.close()}).observe($('vs-room'),{attributes:true,subtree:true,attributeFilter:['hidden']});
 $('vs-goal').onchange=e=>{
  if(staging&&seat===0&&!staging.fixed&&!staging.ready[0])socket.send(JSON.stringify({goal:+e.target.value}))
 };
 $('vs-concept').onclick=()=>{
  if(staging?.kr&&seat===0&&!staging.fixed&&!staging.ready[0]&&socket?.readyState===1)socket.send(JSON.stringify({concept:!staging.concept}))
 }
 $('vs-kick').onclick=()=>{
  if(!staging||seat!==0||staging.heroes.length!==2||cup||socket?.readyState!==1)return;
  const version=staging.rosterVersion;
  const channel=socket,target=staging.labels[1];
  confirmKick(target,()=>channel===socket&&channel.readyState===1&&seat===0&&staging?.rosterVersion===version&&staging.labels[1]===target,()=>channel.send(JSON.stringify({kick:true,version})))
 }
 $('vs-map').onchange=e=>{
  if(staging&&seat===0&&!staging.fixed&&!staging.ready[0])socket.send(JSON.stringify({kr:e.target.value==='kr'}))
 }
 $('vs-level').onchange=e=>{
  if(staging&&seat===0&&!staging.levelFixed&&!staging.ready[seat])socket.send(JSON.stringify({level:Number(e.target.value)}))
 };
 $('vs-ready').onclick=()=>{
  if(staging&&$('vs-ready').dataset.retry==='yes'&&!staging.ready[seat])return stageView();
  if(staging&&seat>=0)socket.send(JSON.stringify({ready:!staging.ready[seat]}))
 };
 $('vs-pick').onclick=()=>{
  if(!staging||seat<0||staging.ready[seat])return;
  editing=true;versus.hide();
  openRoster(false,id=>{
   editing=false;if(!staging)return;
   if(id!==null){hero.value=id;fighterIDs[0]=id;preview();socket.send(JSON.stringify({hero:id}))}
   stageView()
  },staging.heroes[seat])
 };
 $('intro-back').onclick=returnFromMatch;
 function returnFromMatch(){
  if(!active)return;
  if(seat>=0&&state!=='over'&&!confirm(cup?'나가면 기권 처리됩니다. 토너먼트에서 나갈까요?':'현재 대전을 종료하고 대기실로 돌아갈까요?'))return;
  if(!cup)return leaveRoom();
  if(viewing&&socket?.readyState===1)return socket.send(JSON.stringify({view:-1}));
  backToBoard();$('cup-exit').click()
 }
 function leaveRoom(text=''){
  roundCue();
  const mine=seat>=0?(staging?.heroes[seat]??latest?.heroes[seat]):null;
  staging=null;versus.hide();stop();
  if(editing)closeRoster(false);
  if(mine!=null)fighterIDs[0]=mine;
  active=false;latest=null;state='ready';paused=false;winAge=0;who=-1;ko=heavy=special=decisive=blocked=false;
  hp=[100,100];energy=[0,0];hud();hint('');say('');clearQuestionInput();entry.blur();
  $('vs-return').hidden=true;$('title-screen').hidden=false;$('stage').classList.remove('finished');
  $('back').style.filter='';$('banner').hidden=false;$('banner').textContent='대전 시작';
  $('net-side').hidden=true;$('net-side').textContent='';
  $('pause').onclick=toggle;$('pause').textContent='▶';$('pause').title='대전 시작';
  gameMain.classList.remove('net-match');document.querySelector('footer small').textContent='AI 대전　 |　 ESC 일시정지';
  for(const el of document.querySelectorAll('main > header,main > section,main > footer,#answer'))el.inert=true;
  state='ready';$('clock').textContent='60';
  open(local).then(()=>{if(text&&!socket)msg.textContent=text})
 }
 $('vs-leave').onclick=$('vs-return').onclick=()=>leaveRoom();
 function backToBoard(){
  roundCue();
  gameMain.classList.remove('net-match');$('net-side').hidden=true;
  paused=false;$('cup-live-end')?.remove();$('pause').onclick=toggle;$('pause').textContent='Ⅱ';
  versus.hide();
  active=false;latest=null;state='ready';paused=false;who=-1;ko=heavy=decisive=special=false;clearQuestionInput();entry.blur();winAge=0;
  $('stage').classList.remove('finished');$('back').style.filter='';$('banner').hidden=true;
  $('title-screen').hidden=false;$('lobby').hidden=true;board.hidden=false;
  for(const el of document.querySelectorAll('main > header,main > section,main > footer,#answer'))el.inert=true;
  scheduleResize()
 }
 function busy(on){for(const b of $('lobby').querySelectorAll('.duel-only button,#rooms button'))b.disabled=on;for(const id of ['host','watch','join','net-hero','room-code'])$(id).disabled=on;if(!on)showRooms()}
 function stop(){
  const s=socket;socket=null;clearInterval(pulse);if(s)s.close();busy(false)
 }
 function lost(text){
  if(!cup&&(staging||active)){leaveRoom(text);return}
  versus.hide();
  stop();
  if(!cup&&local&&!publicMode&&classroom.session)watchRooms(version);
  msg.textContent=text;if(!active&&!board.hidden){$('cup-status').textContent=text;return}
  if(active){disconnected=true;showConcept(false);showInitials(false);$('answer').inert=true;entry.blur();hint(text);$('banner').hidden=false;$('banner').textContent='처음으로'}
 }
 function connect(role){
  if(!local)return;
  if(socket||!enabled||local&&viewer&&role!=='watch')return;
  if(publicMode&&!guestId)return;
  if(!publicMode&&!cup)classroom.watchRooms(null);
  const data=publicMode?guestId:JSON.stringify({mode:'local',ticket:classroom.session.ticket,participate:cup&&!viewer});
  role=cup?(role==='watch'?'watch':'join'):role==='watch'?'watch':counts[room-1]?'join':'host';
  code=cup?'TOUR00':'LAN'+String(room).padStart(3,'0');
  field.value=code;busy(true);msg.textContent='연결 중…';
  const target='/duel/'+(publicMode?'public/':'')+code+'?role='+role+'&hero='+hero.value+(publicMode?'':'&class='+classroom.session.code);
  const url=(location.protocol==='https:'?'wss://':'ws://')+location.host+target+'&stream=1';
  const s=socket=cup?classroom.transport(url):new WebSocket(url);
  s.onopen=()=>{if(s===socket)s.send(data)};
  let alive=Date.now();
  let probe=0;
  pulse=setInterval(()=>{
   if(s!==socket)return;
   const now=Date.now();
   if(probe&&now-probe>12000)return lost('연결이 끊어졌습니다.');
   if(s.readyState===0&&now-alive>30000)return lost('서버에 연결할 수 없습니다.');
   if(!probe&&s.readyState===1&&now-alive>=25000){probe=now;s.send('ping')}
  },5000);
  s.onclose=e=>{if(socket===s)lost(e.code===4006?'1P가 방에서 내보냈습니다.':e.code===4007?'관전이 종료되었습니다.':e.code===4010?'교실이 종료되었습니다.':e.code===4005?'대회가 이미 시작됐거나 중복 참가입니다.':e.code===4001?'코드가 없거나 대전 자리가 찼습니다.':e.code===4002?'참가자가 채널을 나갔습니다.':e.code===4003?'대기 시간이 끝났습니다.':'서버에 연결할 수 없습니다.')};
  s.onmessage=e=>{
   if(socket!==s)return;alive=Date.now();probe=0;let m=JSON.parse(e.data);
   if(m.delta){
    if(!latest)return;
    m={...latest,...m.delta};
    if(m.q===null)delete m.q
   }
   if('reconnecting'in m){paused=m.reconnecting;say(paused?'재접속 대기 중':'');return}
   if(m.pong)return;
   if(m.staging){
    if(active){backToBoard();board.hidden=true;$('vs-return').hidden=true;showInitials(false);showConcept(false);hint('');say('')}
    staging=m;$('lobby').hidden=true;stageView();return}
   if(m.bracket){if(active&&!m.playing&&!viewing)backToBoard();viewer=!m.me;if(m.rounds.length&&!$('roster-screen').hidden)closeRoster(false);clearCard();boardState(m);return}
   if(m.returnBoard){backToBoard();return}
   if(m.game!==undefined){gameId=m.game;viewing=m.seat<0}

   if('seat'in m){seat=m.seat;$('net-id').textContent=m.label;msg.textContent=(local?room+'번 방':'채널 코드　'+code)+'\n'+(seat<0?'관전 대기 중':(seat+1)+'P'+'　·　상대 대기 중');return}
   if(m.wrong){wrongAnswerHint();return}
   apply(m)
  }
 }
 function apply(m){
  roundCue();
  staging=null;
  if(m.phase==='ready')versus.show(m,seat,'');else versus.hide();
  $('vs-return').hidden=true;
  const fresh=!active||m.phase==='ready'||m.num!==latest.num;
  setQuizLabels(!!m.kr,m.concept);
  if(!active){
   remoteDensity=0;releaseStance(0);releaseStance(1);
   if((touchInput()||mobileLayout)&&(!readyArt.has(-1)||m.heroes.some(id=>!readyArt.has(id)))){
    const canvas=$('fight');
    c.save();c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);c.restore()
   }
   disconnected=false;active=true;trimArt(m.heroes);warmMatch(m.heroes);if(cup)clearCard();$('net-id').textContent='';fighterIDs=m.heroes;
   $('title-screen').hidden=true;
   for(const el of document.querySelectorAll('main > header,main > section,main > footer'))el.inert=false;
   for(let i=0;i<2;i++)$('fighter-name'+i).textContent=(seat===i?'나 · ':'')+m.labels[i];
   gameMain.classList.add('net-match');
   if(cup&&classroom.session?.owner&&!$('cup-live-end')){
    const end=document.createElement('button');end.id='cup-live-end';end.textContent='대회 종료';end.onclick=endCup;$('pause').before(end)
   }
   $('net-side').hidden=false;$('net-side').textContent=seat<0?'관전':(seat+1)+'P';
   $('pause').textContent=cup&&viewing?'대진표로 돌아가기':'← 돌아가기';$('pause').title='돌아가기';$('pause').onclick=returnFromMatch;
   document.querySelector('footer small').textContent=publicMode?'온라인 대전　·　'+room+'번 방':local?(cup?'토너먼트':room+'번 방'):'온라인 대전　·　'+code;
   scheduleResize()
  }
  if(!['ask','wind'].includes(m.phase)||latest?.num!==m.num)showInitials(false);
  latest=m;stamp=performance.now();base=m.now/1000;t=base;last=stamp;
  state=m.phase;who=m.who??-1;previous=m.move??0;move=moves[previous];
  first=m.first/1000;guardAt=m.guardAt/1000;sceneStart=first+move.time;start=m.end/1000-60;
  matchGoal=m.goal||1;setArena(m.arena??0);
  wins=m.wins||[0,0];roundNo=m.roundNo||1;showScore();
  hp=m.hp;energy=m.energy;blocked=m.blocked;special=m.special;decisive=m.decisive;
  ko=hp.includes(0);heavy=special&&!blocked;bot=Infinity;paused=false;
  $('banner').hidden=true;$('stage').classList.remove('finished');
  $('answer').inert=seat<0||state==='ready'||state==='over'||state==='intermission'||state==='roundIntro';
  if(fresh){clearQuestionInput();say('');$('call').className='';hint('');freeze=0}
  if(m.q!==undefined&&cur!==quizRows(m.kr)[m.q]||state==='ask'){
   cur=quizRows(m.kr)[m.q];map()
  }
  showConcept(m.kr&&m.concept&&(state==='ask'||state==='wind'),cur);
  hud();
  if(state==='ready'){winAge=0;$('back').style.filter='';$('banner').hidden=true;$('banner').textContent='대전 준비';const a=$('atlas');a.getContext('2d').clearRect(0,0,a.width,a.height)}
  if(state==='ask'){hint('');if(seat>=0)focusInput()}
  if(state==='wind')hint(special?'필살기 발동! 방어 불가':'');
  if(state==='result'){
   hit=m.hit/1000;freeze=ko||decisive?.253:blocked?.067:heavy?.195:.108;
   revealAnswer(cur[1].split('/')[0],blocked?'방어 성공':'');
   say(who<0?'시간 초과':ko?'K.O.':'');clearQuestionInput()
  }
  if(state==='intermission'||state==='roundIntro'){
   say('');hint('');clearQuestionInput();
   if(state==='roundIntro')$('atlas').getContext('2d').clearRect(0,0,$('atlas').width,$('atlas').height)
  }
  if(state==='over'){finish();$('banner').hidden=true;if(!cup)hint(seat<0?'관전 종료 · 대기실로 이동합니다.':'잠시 후 방 대기실로 돌아갑니다.')}
 }
 function tick(){
  if(disconnected)return;
  t=base+(performance.now()-stamp)/1000;
  showInitials(latest.initials,latest.level,t-latest.askedAt/1000);
  const left=Math.max(0,latest.until/1000-t),playing=state==='ask'||state==='wind';
  if(state==='intermission')verdictCue(latest.roundWinner,latest.expired,left);
  if(state==='roundIntro')introCue(left);
  setNumericText('clock',Math.min(60,Math.ceil(Math.max(0,latest.end/1000-t-(['cinema','closing'].includes(state)?left:0)))));
  setNumericText('seconds',playing?left.toFixed(1)+'초':'');
  timeRatio(playing?left/(state==='ask'?(latest.questionSeconds??10):move.time):0)
 }
 function answer(){
  if(!socket||seat<0||!(state==='ask'||state==='wind'&&!special&&who!==seat&&!blocked))return;
  if(entry.value.trim())socket.send(JSON.stringify({answer:entry.value.slice(0,40),num:latest.num,game:gameId}));
  clearQuestionInput();focusInput()
 }
 function again(){
  if(disconnected||seat<0)return cup?location.reload():leaveRoom();

 }
 async function open(isLocal){
  if(!isLocal)return;
  classroom.watchRooms(null);if(!isLocal)cup=false;
  $('lobby').classList.toggle('duel',isLocal&&!cup);
  if(isLocal&&!cup){
   mySerial=publicMode?mySerial:classroom.session?.serial;
   rankings();room=1;page=0;waitingOnly=false;heroes=[];counts=[];rooms.replaceChildren()}
  $('lan-menu').hidden=true;$('lobby').classList.toggle('lan',isLocal);rooms.hidden=!isLocal||cup;
  $('join').textContent=cup?'토너먼트 참가':isLocal?'방 입장':'대전 참가';
  $('watch').textContent=cup?'토너먼트 관전':'관전';
  const v=++version;local=isLocal;enabled=false;busy(true);
  $('remote').hidden=true;$('lan-address').hidden=true;
  $('title-menu').hidden=true;$('lobby').hidden=false;$('net-back').focus();hero.value=fighterIDs[0];field.value='';preview();
  $('student-card').hidden=!local||cup;
  $('lobby').classList.toggle('viewer',local&&viewer);
  if(publicMode){
   $('net-title').textContent='온라인 대전';$('net-id').textContent='임시 번호로 참가합니다.';
   msg.textContent='공개 대기실 연결 중…';
   publicLobby(v);return
  }
  if(local){
   $('card-name').textContent=viewer?'관전자':playerName(classroom.session?.serial);
   $('card-class').textContent=classroom.session?.mode?'1P 난이도 선택 · '+(classroom.session.goal===2?'3판 2선승제':'단판제'):(viewer?'관전할 방을 선택하세요.':'교실 대전');
  }
  $('net-title').textContent=local?(cup?'토너먼트':'1대1 대기실'):'온라인 대전';
  $('net-id').textContent=local?(viewer?'관전 모드':cup?$('card-class').textContent+'　'+$('card-name').textContent:'교실 '+classroom.session.code):'한국 시간 기준 당일 접속 순서로 번호를 부여합니다.';
  msg.textContent='접속 확인 중…';
  if(!classroom.session||Date.now()>=classroom.session.expires){msg.textContent='교실이 만료되었습니다.';return}
  enabled=true;busy(false);
  msg.textContent=cup?classroom.rules(classroom.session):'';
  if(!cup)watchRooms(v)
 }
 function remoteMenu(){
  classroom.watchRooms(null);detach();publicMode=false;version++;enabled=false;clearCard();stop();viewer=false;$('net-id').textContent='';
  $('lobby').hidden=true;$('title-menu').hidden=true;$('remote').hidden=false;
  $('remote-status').textContent='';$('menu-local').focus()
 }
 $('menu-remote').onclick=remoteMenu;
 $('menu-local').onclick=()=>{publicMode=false;classroom.show()};
 $('menu-online').onclick=()=>{
  if(location.protocol==='file:'){$('remote-status').textContent='온라인 대전은 배포된 게임 주소에서 이용하세요.';return}
  clearCard();viewer=false;cup=false;publicMode=true;open(true)
 };
 classroom.init(enterClass);
 $('remote-back').onclick=()=>{version++;$('remote').hidden=true;$('title-menu').hidden=false;$('menu-remote').focus()};
 $('remote').onkeydown=e=>{
  if(e.key==='Escape')$('remote-back').click();
  if(['ArrowLeft','ArrowRight'].includes(e.key))$(e.target===$('menu-local')?'menu-online':'menu-local').focus();
 };
 $('net-back').onclick=()=>publicMode?remoteMenu():lanMenu();
 $('lobby').onkeydown=e=>{if(e.key==='Escape')$('net-back').click();if(e.key==='Enter'&&e.target===field)connect('join')};
 for(const role of ['host','join','watch'])$(role).onclick=()=>connect(role);
 return {get active(){return active},answer,tick,again}
})();
