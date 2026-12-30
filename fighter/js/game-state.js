const arenaFiles=GEO_ARENAS.list.map(row=>row[0]);
let usedArenas=[];
let arenaIndex=-1, matchGoal=1, opponents=[], opponentIndex=0, nextRival=false;
let arenaTicket=0,plannedArena=null;
function loadStage(index){
 const image=new Image();
 image.alt='';image.src='assets/stage/'+arenaFiles[index]+'.webp';
 return {index,ready:image.decode().then(()=>image,()=>null)}
}
function planRival(hero){
 return loadStage(GEO_ARENAS.pick([hero],arenaIndex,usedArenas))
}
function showStage(index,image){
 arenaIndex=index;
 $('location').textContent=image?'⚑　'+GEO_ARENAS.list[index][1]:'';
 $('back').replaceChildren(...(image?[image]:[]));
 $('stage').classList.remove('arena-loading')
}
function setArena(index){
 if(index===arenaIndex)return;
 const ticket=++arenaTicket;
 arenaIndex=index;$('stage').classList.add('arena-loading');
 loadStage(index).ready.then(image=>requestAnimationFrame(()=>{
  if(ticket===arenaTicket){showStage(index,image);draw()}
 }))
}
let previousOpener=-1;
try{previousOpener=Number(sessionStorage.getItem('geo-ai-opener')??-1)}catch{}
function planSeries(){
 trimArt([fighterIDs[0]]);warmGroup(fighterIDs[0],'high');warmGroup(-1);
 opponents=ROSTER.map((_,i)=>i).filter(i=>i!==fighterIDs[0]);
 for(let i=opponents.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[opponents[i],opponents[j]]=[opponents[j],opponents[i]]
 }
 if(opponents[0]===previousOpener&&opponents.length>1){
  const j=1+Math.floor(Math.random()*(opponents.length-1));
  [opponents[0],opponents[j]]=[opponents[j],opponents[0]]
 }
}
function startSeries(planned=false){
 if(!planned)planSeries();
 previousOpener=opponents[0];
 try{sessionStorage.setItem('geo-ai-opener',String(previousOpener))}catch{}
 usedArenas=[];plannedArena=null;opponentIndex=0;startRival()
}
async function startRival(){
 const ticket=++arenaTicket;
 nextRival=false;state='loading';$('answer').inert=true;$('stage').classList.add('arena-loading');
 const plan=plannedArena||planRival(opponents[opponentIndex]);plannedArena=null;
 const pair=[fighterIDs[0],opponents[opponentIndex]];
 trimArt(pair);
 const [image,ready]=await Promise.all([plan.ready,warmMatch(pair)]);
 if(ticket!==arenaTicket)return;
 if(!ready){
  $('stage').classList.remove('arena-loading');
  state='over';wins=[0,0];$('banner').hidden=false;$('banner').textContent='이미지 로딩 실패 · 다시 시도';
  return
 }
 await new Promise(requestAnimationFrame);
 if(ticket!==arenaTicket)return;
 showStage(plan.index,image);
 roundCue();
 nextRival=false;winAge=0;paused=false;last=performance.now();
 fighterIDs[1]=opponents[opponentIndex];
 for(let i=0;i<2;i++)$('fighter-name'+i).textContent=ROSTER[fighterIDs[i]].name;
 if(usedArenas.length>=arenaFiles.length)usedArenas=[];

 usedArenas.push(arenaIndex);
 $('back').style.filter='';$('stage').classList.remove('finished');
 $('answer').inert=false;$('shade').hidden=true;$('clock').textContent='60';
 hp=[100,100];energy=[0,0];correct=guards=0;miss=[];hud();
 preparePractice();begin();draw();
 const upcoming=opponents[opponentIndex+1];
 if(upcoming!=null&&!navigator.connection?.saveData){
  setTimeout(()=>{if(ticket===arenaTicket&&state!=='over')warmGroup(upcoming,'low')},3000)
 }
}
const levelNames=['쉬움','보통','어려움','아주 어려움'];
function aiBaseSeconds(level,index){return [10,8,6,4][level]-2*index/7}
function aiResponseTime(random=Math.random){
 if(random()>=.95)return Infinity;
 const letters=Math.min(...cur[1].split('/').map(v=>v.length));
 const base=aiBaseSeconds(cpuLevel,opponentIndex);
 const typingDelay=Math.max(0,.48*letters-1.2);
 return Math.min(quizSeconds[aiLevel],base+typingDelay+random()*.7)
}
let wins=[0,0],roundNo=1,breakUntil=0;
function showScore(){
 $('round-score').textContent=matchGoal===1?'단판제':'R'+roundNo+'　'+wins.join(' : ');
}
function roundText(win){
 return win<0?'무승부 · 라운드 재경기':win+1+'P 라운드 승리'
}
let lastVictor=-1,expired=false;
function roundCue(label='',detail=''){
 const el=$('round-cue');
 if(!label){el.hidden=true;return}
 if(!el.hidden&&el.firstElementChild.textContent===label&&el.lastElementChild.textContent===detail)return;
 el.hidden=false;el.firstElementChild.textContent=label;el.lastElementChild.textContent=detail;
 el.dataset.type=detail?'result':label==='FIGHT'?'fight':'round';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.firstElementChild.animate([{transform:'scale(1.23)',opacity:0},{transform:'scale(.97)',opacity:1,offset:.75},{transform:'scale(1)'}],{duration:180})
}
function verdictCue(win,timeout,left){
 if(timeout&&left>1.65)return roundCue('TIME OVER');
 if(win<0)return roundCue('DRAW','무승부 · 같은 라운드 재경기');
 const name=$('fighter-name'+win).textContent;
 roundCue((win+1)+'P WIN',name+' · '+(wins.includes(matchGoal)?'최종 승리':'라운드 승리'))
}
function introCue(left){
 roundCue(left>1.45?'ROUND '+roundNo:left>.65?'READY':'FIGHT')
}
function aiRoundEnd(){
 const win=lastVictor=hp[0]===hp[1]?-1:Number(hp[1]>hp[0]);
 expired=!hp.includes(0);
 if(win>=0)wins[win]++;
 showScore();
 if(!expired&&wins.includes(matchGoal))return finish();
 state='intermission';breakUntil=t+(expired?2.85:1.65);
 clearQuestionInput();$('answer').inert=true;
 $('seconds').textContent='';timeRatio(0);
 say('');hint('');verdictCue(win,expired,breakUntil-t)
}
let cpuLevel=1,aiLevel=1,aiOpener=-1;
function preparePractice(){
  setQuizLabels(aiKorea,aiConcept);wins=[0,0];roundNo=1;showScore();deck=[];n=0;next();state='ready';
  $('seconds').textContent=quizSeconds[aiLevel].toFixed(1)+'초';
  timeRatio(1);
  document.querySelector('footer small').textContent='AI 대전　'+(opponentIndex+1)+' / '+opponents.length+'　·　'+(matchGoal===1?'단판제':'3판 2선승제')+'　·　'+(aiKorea?'한국지도 · ':'')+'문제 '+levelNames[aiLevel]+' · AI '+levelNames[cpuLevel];
}
let state = "ready",
  paused = false,
  t = 0,
  last = performance.now(),
  start,
  round,
  bot,
  first,
  who,
  blocked,
  hp = [100, 100],
  energy = [0, 0],
  hit,
  correct = 0,
  guards = 0,
  miss = [],
  special = false;
const say = (s) => ($("call").textContent = s),
  hint = (s) => ($("feedback").textContent = s),
  entry = $("entry"),
  focusInput = (interactive = false) => {
    if (!$("title-screen").hidden || paused || state === "over") return;
    if (touchInput() && !interactive && document.activeElement !== entry) return;
    try { entry.focus({ preventScroll: true }); } catch { entry.focus(); }
  };
function setNumericText(id,value){
 const el=$(id),text=String(value);
 if(el.textContent!==text)el.textContent=text
}
// Match the country shown on reveal. Other accepted names remain valid.
function initialText(name){
 return Array.from(name.split('/')[0],c=>{
  const offset=c.charCodeAt(0)-0xac00;
  return offset>=0&&offset<11172?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(offset/588)]:c
 }).join('')
}
function showInitials(on,level,elapsed){
 const out=$('initials');
 if(on&&state==='wind'&&!special&&!blocked&&!out.hidden)return;
 if(!on||state!=='ask'||!cur||!(elapsed>=(level===0?3:5))){
  if(!out.hidden){out.hidden=true;out.textContent=''}
  return
 }
 if(out.hidden){out.textContent=initialText(cur[1]);out.hidden=false}
}
function timeRatio(value){
 $('timebar').style.transform='scaleX('+Math.min(1,Math.max(0,value))+')'
}
function hud() {
  for (let i of [0, 1]) {
    let bar = $("h" + i).parentNode;
    bar.classList.toggle("low", hp[i] <= 20);
    if (hp[i] === 100) bar.style.setProperty("--lost", "100%");
    $("h" + i).style.width = hp[i] + "%";
    $("e" + i).style.width = energy[i] + "%";
  }
}
function next() {
  showInitials(false);
  ko = heavy = decisive = false;
  $("call").className = "";
  if(!deck.length)deck=(aiKorea?KoreaQuiz.deal:shuffledQuiz)(aiLevel,quizRows(aiKorea).indexOf(cur),n===0?aiOpener:-1);
  $("timebar").style.background = "";
  const qIndex=deck.pop();
  if(!n)aiOpener=qIndex;
  cur=quizRows(aiKorea)[qIndex];
  ++n;
  map();
  round = t;
  bot = aiResponseTime();
  state = "ask";
  clearQuestionInput();
  who = -1;
  blocked = false;
  special = false;
  hint('');
  say("");
  focusInput();
}
function begin() {
  if (state != "ready") return;
  $("banner").hidden = true;
  $("pause").textContent = "Ⅱ";
  $("pause").title = "일시정지 (Esc)";
  start = t;
  round = t;
  state = "ask";
  focusInput(true);
}

const moves = [ {time:.92}, {time:1.02}, {time:1.12}, {time:1.02} ];
let move = moves[0],
  sequence = [],
  previous = -1,
  guardAt = 0;
function strike(i, at) {
  swung = false;
  landed = false;
  if (!sequence.length) {
    sequence = [0,1,2,3];
    for(let j=3;j>0;j--){const k=Math.floor(Math.random()*(j+1));[sequence[j],sequence[k]]=[sequence[k],sequence[j]];}
    if(sequence[0]===previous)sequence.push(sequence.shift());
  }
  previous = sequence.shift();
  move = moves[previous];
  who = i;
  first = at;
  special = energy[i] >= 100;
  state = "wind";
  say("");
  hint(special ? "필살기 발동! 방어 불가" : "");
  if (!i) correct++;
  $("timebar").style.background = i ? "#ff806a" : "#53daff";
}
function guard(at) {
  blocked = true;
  guardAt = at;
  if (who) {
    correct++;
    say("");
    hint('');
  } else say("");
}
// Lock guard before the cut-in or the final approach. Neither adds time to the match clock.
const SPECIAL_SCENE=2.50, SPECIAL_CONTACT=1.65;
let sceneStart=0,decisive=false,winAge=0;
const LAST_BEAT=.39;
function wouldDecide(){
 if(who<0||blocked)return false;
 const other=1-who,after=hp[other]-(special ? GEO_DAMAGE.special : GEO_DAMAGE.normal);
 return after<=0 || (first+move.time-start+(special?1.65:1.28)>=60 && hp[who]>after);
}
function startSpecial(){
 sceneStart=first+move.time;
 state='cinema';
 timeRatio(0);
 $('seconds').textContent='';
 clearQuestionInput();
 hint(blocked?(who?'방어 성공':'상대 방어'):'');
}
function revealAnswer(name,defense=''){
 const country=document.createElement('strong');
 country.textContent=name;
 showConcept(false);showInitials(false);$('feedback').replaceChildren('정답',country,...(defense?['· '+defense]:[]))
}
function resolve() {
  hit = t;
  state = "result";
  timeRatio(0);
  $("seconds").textContent = "";
  let name = cur[1].split("/")[0];
  revealAnswer(name,blocked?(who?"방어 성공":"상대 방어"):"");
  clearQuestionInput();
  if (who < 0 || (who == 1 && !special && !blocked)) miss.push(name);
  if (who < 0) {
    say("시간 초과");
    return;
  }
  let other = 1 - who;
  if (special) energy[who] = 0;
  if (blocked) {
    energy = energy.map((e) => Math.min(100, e + 15));
    say("");

    if (who) guards++;
  } else {
    let damage = special ? GEO_DAMAGE.special : GEO_DAMAGE.normal;
    hp[other] = Math.max(0, hp[other] - damage);
    energy[who] = Math.min(100, energy[who] + 20);
    energy[other] = Math.min(100, energy[other] + 10);
    say(hp[other] == 0 ? "K.O." : "");
  }
  ko = hp.includes(0);
  heavy = special && !blocked;
  freeze = ko || decisive
    ? 0.253
    : blocked
      ? (special ? 0.106 : 0.067)
      : heavy
        ? 0.195
        : (rushFor(fighterIDs[who],previous) ? 0.143 : [0.098, 0.108, 0.12, 0.114][previous]);
  $("call").className = blocked ? "block" : "";
  hud();
}
function finish() {
  roundCue();
  state='over';
  winAge=0;
  entry.blur();clearQuestionInput();
  $('shade').hidden=true;
  $('summary').textContent='';
  $('stage').classList.add('finished');
  $('banner').textContent='재대결';
  $('banner').hidden=false;
  $('call').className='';
  $('answer').inert=true;
  hint('');
  say((wins[0]>wins[1]?'1P':'2P')+' 최종 승리');
  if(!net.active){
   const won=wins[0]===matchGoal;
   nextRival=won&&opponentIndex+1<opponents.length;
   if(nextRival)plannedArena=planRival(opponents[opponentIndex+1]);
   $('banner').hidden=nextRival;
   $('banner').textContent=won?'새 도전':'다시 도전';
   say(won?(nextRival?'승리!':'전원 격파!'):'패배');
   hint(nextRival?'다음 상대　'+ROSTER[opponents[opponentIndex+1]].name:won?'8명 모두 이겼습니다.':'')
  }
}
function tick() {
  if(!net.active&&state==='over'&&nextRival&&winAge>=2.8&&!document.hidden){
    opponentIndex++;startRival();return
  }
  if(net.active)return net.tick();
  showConcept(aiKorea&&aiConcept&&(state==="ask"||state==="wind"),cur);
  showInitials(aiInitials,aiLevel,t-round);
  if (paused || ["ready", "over","loading"].includes(state)) return;
  if(state==='intermission'){
    if(t<breakUntil)return verdictCue(lastVictor,expired,breakUntil-t);
    if(wins.includes(matchGoal))return finish();
    roundNo=1+wins[0]+wins[1];showScore();hp=[100,100];energy=[0,0];hud();
    $('clock').textContent='60';state='roundIntro';breakUntil=t+2.3;
    $('atlas').getContext('2d').clearRect(0,0,$('atlas').width,$('atlas').height);
    return introCue(2.3)
  }
  if(state==='roundIntro'){
    if(t<breakUntil)return introCue(breakUntil-t);
    roundCue();$('answer').inert=false;start=t;next();return;
  }
  const age=t-round;
  if(state==='ask'&&t>=start+60){$('clock').textContent='0';return aiRoundEnd()}
  if (state === 'ask' && age >= bot) strike(1, round+bot);
  if (state === 'wind') {
    const deadline=first+move.time;
    if (!swung && t>=deadline-.145) swung=true;
    if (!special && !who && !blocked && age>=bot && round+bot<deadline) guard(round+bot);
    if (t>=deadline) {
      decisive=wouldDecide();
      if (special) startSpecial();
      else if(decisive){
        state='closing';
        $('seconds').textContent='';timeRatio(0);
        clearQuestionInput();hint('');
      }
      else {resolve();return;}
    }
  }
  if(state==='closing'){
    const point=first+move.time;
    if(t<point+LAST_BEAT){
      $('clock').textContent=Math.ceil(Math.max(0,60-(point-start)));
      return;
    }
    start+=LAST_BEAT;
    resolve();hit=point+LAST_BEAT;
  }
  if(state==='cinema'){
    if(t<sceneStart+SPECIAL_CONTACT){
      $('clock').textContent=Math.ceil(Math.max(0,60-(sceneStart-start)));
      return;
    }
    start+=SPECIAL_CONTACT;
    resolve();
    hit=sceneStart+SPECIAL_CONTACT;
  }
  const remain = Math.max(0, 60 - (t - start));
  setNumericText('clock',Math.ceil(remain));
  if (state == "result") {
    if (t - hit > (ko ? 2.35 : heavy ? 1.65 : 1.28)) {
      if (!remain || hp.includes(0)) aiRoundEnd();
      else next();
    }
    return;
  }
  if (state == "ask" && age >= quizSeconds[aiLevel]) {
    resolve();
    return;
  }
  if (state == "ask" && !remain) {
    aiRoundEnd();
    return;
  }
  let left = Math.max(0, state == "wind" ? move.time - (t - first) : quizSeconds[aiLevel] - age);
  setNumericText('seconds',left.toFixed(1)+'초');
  timeRatio(left/(state==="wind"?move.time:quizSeconds[aiLevel]));
}
function submit() {
  if(net.active)return net.answer();
  if (paused || state==='loading' || state==="intermission" || state==="roundIntro" || state == "over" || state == "result" || state === "cinema" || state === "closing") return;
  advance(performance.now());
  let v = entry.value.replace(/\s/g, "").toUpperCase();
  if (state == "ready") begin();
  focusInput();
  tick();
  if (
    !v ||
    !(state == "ask" || (state == "wind" && who == 1 && !special && !blocked))
  )
    return;
  clearQuestionInput();
  if (!cur[1].split("/").includes(v)) {
    wrongAnswerHint();
    return;
  }
  if (state == "ask") strike(0, t);
  else {
    guard(t);
  }
}
