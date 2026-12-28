let composingAnswer = false;
entry.addEventListener('compositionstart', () => { composingAnswer = true; });
entry.addEventListener('compositionend', () => { composingAnswer = false; });
entry.addEventListener('blur', () => { composingAnswer = false; });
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
  if(net.active)return;
  if (state == "over") return;
  if (state == "ready") {
    begin();
    return;
  }
  paused = !paused;
  $("shade").hidden = !paused;
  $("title").textContent = "일시정지";
  $("summary").textContent =
    "노란 원 안의 빨간 국가를 맞혀 보세요.\n기력이 가득 차면 다음 공격이 두 배로 강해집니다.";
  if (paused && touchInput()) entry.blur();
  if (!paused) focusInput(true);
}
$("pause").onclick = toggle;
$("reset").onclick = () => location.reload();
$("go").onclick = () => {
  if (state == "over") {
    $('stage').classList.remove('finished');
    $('banner').hidden=true;
    $('answer').inert=false;
    hp = [100, 100];
    energy = [0, 0];
    correct = guards = 0;
    miss = [];
    start = t;
    n = 0;
    deck = countries.slice().sort(() => Math.random() - 0.5);
    $("shade").hidden = true;
    $("reset").hidden = false;
    $("go").textContent = "계속하기";
    hud();
    next();
    focusInput(true);
  } else toggle();
};
$("level").onchange = () => {
  if (state == "ready") {
    let l = $("level").selectedIndex;
    bot = [6.5, 4.5, 2.5][l];
  }
  focusInput();
};
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      const request = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!request) throw new Error("fullscreen unavailable");
      await request.call(root);
    }
  } catch {
    hint(touchInput() ? "이 브라우저는 전체 화면 전환을 지원하지 않습니다." : "브라우저에서 F11 키로 전체 화면을 켜세요.");
  }
  focusInput();
};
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
if (touchInput() && !fullSupported) $('full').hidden = true;
document.onvisibilitychange = () => {
  if (document.hidden && !paused && !["over", "ready"].includes(state))
    toggle();
};
