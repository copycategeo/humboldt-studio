let aiLevel=1,aiOpener=-1;
function preparePractice(){
  deck=[];n=0;next();state='ready';
  $('seconds').textContent=quizSeconds[aiLevel].toFixed(1)+'초';
  $('timebar').style.width='100%';
  document.querySelector('footer small').textContent='연습 대전　 ·　 '+quizPools[aiLevel].length+'개국　 |　 ESC 일시정지';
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
  lock = 0,
  hp = [100, 100],
  energy = [0, 0],
  hit,
  correct = 0,
  guards = 0,
  miss = [],
  special = false;
const say = (s) => ($("call").textContent = s),
  hint = (s) => ($("hint").textContent = s),
  entry = $("entry"),
  focusInput = (interactive = false) => {
    if (!$("title-screen").hidden || paused || state === "over") return;
    if (touchInput() && !interactive && document.activeElement !== entry) return;
    try { entry.focus({ preventScroll: true }); } catch { entry.focus(); }
  },
  normal = "상대의 공격이 닿기 전에 맞히면 자동 방어!";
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
  ko = heavy = decisive = false;
  $("call").className = "";
  if(!deck.length)deck=shuffledQuiz(aiLevel,duelCountries.indexOf(cur),n===0?aiOpener:-1);
  $("timebar").style.background = "";
  const qIndex=deck.pop();
  if(!n)aiOpener=qIndex;
  cur=duelCountries[qIndex];
  ++n;
  map();
  round = t;
  let l = aiLevel;
  bot =
    Math.random() < [0.26, 0.12, 0.04][l]
      ? Infinity
      : [5.5, 3.3, 1.6][l] + Math.random() * [3, 3, 2.2][l];
  state = "ask";
  entry.value = "";
  lock = 0;
  who = -1;
  blocked = false;
  special = false;
  hint(normal);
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
  hint(i ? "지금 맞히면 방어!" : "");
  if (!i) correct++;
  $("timebar").style.background = i ? "#ff806a" : "#53daff";
}
function guard(at) {
  blocked = true;
  guardAt = at;
  if (who) {
    correct++;
    say("");
    hint("방어 준비");
  } else say("");
}
// Lock guard before the cut-in or the final approach. Neither adds time to the match clock.
const SPECIAL_SCENE=2.50, SPECIAL_CONTACT=1.65;
let sceneStart=0,decisive=false,winAge=0;
const LAST_BEAT=.39;
function wouldDecide(){
 if(who<0||blocked)return false;
 const other=1-who,after=hp[other]-(special?20:10);
 return after<=0 || (first+move.time-start+(special?1.65:1.28)>=60 && hp[who]>after);
}
function startSpecial(){
 sceneStart=first+move.time;
 state='cinema';
 $('timebar').style.width='0%';
 $('seconds').textContent='';
 entry.value='';
 hint(blocked?(who?'방어 성공':'상대 방어'):'');
}
function resolve() {
  hit = t;
  state = "result";
  $("timebar").style.width = "0%";
  $("seconds").textContent = "";
  let name = cur[1].split("/")[0];
  hint("정답　" + name);
  entry.value = "";
  if (who < 0 || (who == 1 && !blocked)) miss.push(name);
  if (who < 0) {
    say("시간 초과");
    return;
  }
  let other = 1 - who;
  if (special) energy[who] = 0;
  if (blocked) {
    energy = energy.map((e) => Math.min(100, e + 15));
    say("");
    hint("정답　" + name + (who ? "　·　방어 성공" : "　·　상대 방어"));
    if (who) guards++;
  } else {
    let damage = special ? 20 : 10;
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
  state='over';
  winAge=0;
  entry.blur();entry.value='';
  $('shade').hidden=true;
  $('summary').textContent='';
  $('stage').classList.add('finished');
  $('banner').textContent='재대결';
  $('banner').hidden=false;
  $('call').className='';
  $('answer').inert=true;
  hint('');
  say(hp[0]===hp[1]?'무승부':(hp[0]>hp[1]?'1P':'2P')+' 승리');
}
function tick() {
  if(net.active)return net.tick();
  if (paused || ["ready", "over"].includes(state)) return;
  const age=t-round;
  if (state === 'ask' && age >= bot) strike(1, round+bot);
  if (state === 'wind') {
    const deadline=first+move.time;
    if (!swung && t>=deadline-.145) swung=true;
    if (!who && !blocked && age>=bot && round+bot<deadline) guard(round+bot);
    if (t>=deadline) {
      decisive=wouldDecide();
      if (special) startSpecial();
      else if(decisive){
        state='closing';
        $('seconds').textContent='';$('timebar').style.width='0%';
        entry.value='';hint('');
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
  $("clock").textContent = Math.ceil(remain);
  if (state == "result") {
    if (t - hit > (ko ? 2.35 : heavy ? 1.65 : 1.28)) {
      if (!remain || hp.includes(0)) finish();
      else next();
    }
    return;
  }
  if (state == "ask" && age >= quizSeconds[aiLevel]) {
    resolve();
    return;
  }
  if (state == "ask" && !remain) {
    finish();
    return;
  }
  if (lock && t >= lock) {
    lock = 0;
    hint(normal);
  }
  let left = Math.max(0, state == "wind" ? move.time - (t - first) : quizSeconds[aiLevel] - age);
  $("seconds").textContent = left.toFixed(1) + "초";
  $("timebar").style.width =
    (100 * left) / (state == "wind" ? move.time : quizSeconds[aiLevel]) + "%";
}
function submit() {
  if(net.active)return net.answer();
  if (paused || state == "over" || state == "result" || state === "cinema" || state === "closing") return;
  advance(performance.now());
  let v = entry.value.replace(/\s/g, "").toUpperCase();
  if (state == "ready") begin();
  focusInput();
  tick();
  if (
    !v ||
    t < lock ||
    !(state == "ask" || (state == "wind" && who == 1 && !blocked))
  )
    return;
  entry.value = "";
  if (!cur[1].split("/").includes(v)) {
    lock = t + 0.8;
    hint("오답! 0.8초 후 다시 입력하세요.");
    return;
  }
  if (state == "ask") strike(0, t);
  else {
    guard(t);
  }
}
