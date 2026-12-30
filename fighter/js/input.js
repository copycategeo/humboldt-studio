let composingAnswer = false;
entry.addEventListener('compositionstart', () => { composingAnswer = true; });
entry.addEventListener('compositionend', () => { composingAnswer = false; });
entry.addEventListener('blur', () => { composingAnswer = false; });
// End the IME session before clearing so a pending syllable cannot reappear.
function clearQuestionInput(){
 const refocus=composingAnswer && document.activeElement===entry;
 if(refocus)entry.blur();
 composingAnswer=false;
 entry.value='';
 if(refocus && !$('answer').inert)focusInput(true);
}
const retryText='오답! 다시 입력하세요.';
function wrongAnswerHint(){
 if($('initials').hidden && !entry.value && (state==='ask'||state==='wind'))hint(retryText)
}
entry.addEventListener('input',()=>{
 if($('feedback').textContent===retryText)hint('')
});
// A tap on the submit button should not dismiss a currently visible keyboard.
$('submit-answer').addEventListener('pointerdown', e => {
  if (document.activeElement === entry) e.preventDefault();
});
// An explicit touch/click on 제출 must also work while a Korean IME is composing.
// Enter used to commit an IME syllable is still ignored by the key handler.
$('submit-answer').addEventListener('click', e => {
  if (!composingAnswer || !(e.detail > 0 || e.pointerType)) return;
  e.preventDefault();
  if (paused || state === 'over' || state === 'result' || state === 'cinema' || state === 'closing') return;
  entry.blur(); // commit the composition; do not submit the same text twice
  composingAnswer = false;
  focusInput(true);
  submit();
});
$("answer").onsubmit = (e) => {
  e.preventDefault();
  if (!composingAnswer) submit();
};
$("banner").onclick = () => {
  if(net.active)return net.again();
  if (state==='over') $('go').click();
  else begin();
};
function toggle() {
  if(state==='loading')return;
  if(net.active)return;
  if (state == "over") return;
  if (state == "ready") {
    begin();
    return;
  }
  paused = !paused;last=performance.now();
  $("shade").hidden = !paused;
  $("title").textContent = "일시정지";
  $("summary").textContent =
    `일반 공격은 체력을 ${GEO_DAMAGE.normal} 깎습니다.\n기력이 가득 차면 다음 공격은 필살기가 되어 체력을 ${GEO_DAMAGE.special} 깎습니다.`;
  if (paused && touchInput()) entry.blur();
  if (!paused) focusInput(true);
}
$("pause").onclick = toggle;
function exitPractice(){
  if(state!=='over'&&!confirm('진행 중인 AI 대전을 끝내고 게임 메인으로 돌아갈까요?')){
    last=performance.now();if(!paused)focusInput(true);return
  }
  arenaTicket++;plannedArena=null;$('stage').classList.remove('arena-loading');
  roundCue();nextRival=false;paused=false;state='ready';entry.blur();entry.value='';
  $('shade').hidden=$('banner').hidden=true;
  $('stage').classList.remove('finished');$('back').style.filter='';
  $('title-screen').hidden=false;$('title-menu').hidden=false;
  formatStep(0);
  for(const el of document.querySelectorAll('main > header,main > section,main > footer,#shade,#answer'))el.inert=true;
  $('menu-ai').focus({preventScroll:true});scheduleResize()
}
$('reset').onclick=$('battle-back').onclick=exitPractice;
$("go").onclick = () => {
  if (state == "over") {
    if(nextRival)return;
    if(wins[0]===matchGoal)startSeries();else startRival();
  } else toggle();
};
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function fullLabel(){
 const text=isFull()?'전체화면 해제':'전체화면';
 for(const id of ['full','menu-full','roster-full']){
  $(id).title=text;$(id).setAttribute('aria-label',text);$(id).textContent=text
 }
 scheduleResize()
}
let autoFull=true;
async function switchFull(auto=false){
 autoFull=false;
 try{
  if(isFull()){
   if(!auto)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  }else{
   const root=document.documentElement;
   await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  }
 }catch{
  if(!auto){
   $('fs-note').hidden=false;
   setTimeout(()=>$('fs-note').hidden=true,3200)
  }
 }
 fullLabel()
}
$('roster-full').onclick=$('menu-full').onclick=$('full').onclick=()=>switchFull();
document.addEventListener('fullscreenchange',fullLabel);
document.addEventListener('webkitfullscreenchange',fullLabel);
$('title-menu').addEventListener('click',e=>{
 if(autoFull&&fullSupported&&e.target.closest('button'))switchFull(true)
},true);
fullLabel();
onkeydown = (e) => {
  if (!$("title-screen").hidden || e.isComposing || e.keyCode === 229 || composingAnswer) return;
  if (e.key == "Escape" && !["ready", "over"].includes(state)) {
    toggle();
    return;
  }
  if (
    e.key == "Enter" &&
    (e.target == entry || e.target == document.body) &&
    !e.repeat
  ) {
    e.preventDefault();
    submit();
  }
};
const fullSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && (document.fullscreenEnabled !== false || !!document.webkitFullscreenEnabled);
if(!fullSupported){$('roster-full').hidden=true;$('full').hidden=true;$('menu-full').hidden=true}
document.onvisibilitychange = () => {
  if (document.hidden && !paused && !["over", "ready"].includes(state))
    toggle();
};

// A browser confirm() can take the host out of fullscreen. Keep the prompt in the game.
function confirmKick(label,valid,remove,title='참가자 강퇴',question=label+' 님을 내보낼까요?',action='강퇴'){
 if(document.getElementById('kick-dialog')||!valid())return;
 const box=document.createElement('dialog');
 box.id='kick-dialog';
 box.setAttribute('aria-labelledby','kick-title');
 box.setAttribute('aria-describedby','kick-question');
 box.innerHTML='<h2 id="kick-title">참가자 강퇴</h2><p id="kick-question"></p><div><button type="button" autofocus>취소</button><button type="button">강퇴</button></div>';
 box.querySelector('h2').textContent=title;box.querySelector('p').textContent=question;
 const [cancel,accept]=box.querySelectorAll('button');
 accept.textContent=action;cancel.onclick=()=>box.close();
 accept.onclick=()=>{
  accept.disabled=true;
  box.close();
  if(valid())remove()
 };
 box.onkeydown=e=>e.stopPropagation();
 document.body.append(box);
 box.showModal();
 const check=setInterval(()=>{if(!valid())box.close()},200);
 box.onclose=()=>{clearInterval(check);box.remove()}
}
