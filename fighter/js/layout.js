const $ = (id) => document.getElementById(id);
const gameMain = document.querySelector('main'), answerForm = $('answer'), mapArticle = $('atlas').parentNode;
const touchInput = () => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && screen.width <= 1400 && !matchMedia('(pointer: fine)').matches);
let fightDensity=0;
let mobileLayout = false, mapLayoutKey = '', resizeFrame = 0;
function resize() {
  fightDensity=0;
  const vv = window.visualViewport;
  const w = Math.max(1, vv ? vv.width : innerWidth), h = Math.max(1, vv ? vv.height : innerHeight);
  const x = vv ? vv.pageLeft : scrollX, y = vv ? vv.pageTop : scrollY;
  mobileLayout = w < 850 || (touchInput() && (w <= 1400 || h < 450));
  gameMain.classList.toggle('mobile-layout', mobileLayout);
  gameMain.classList.toggle('wide-layout', mobileLayout && w >= h * 1.12 && w >= 440);
  gameMain.classList.toggle('short-layout', mobileLayout && h < 360);
  gameMain.classList.toggle('tiny-layout', mobileLayout && h < 230);
  const keyboard = mobileLayout && document.activeElement === $('entry') && (h < Math.max(document.documentElement.clientHeight, innerHeight) - 90 || h < 360);
  gameMain.classList.toggle('keyboard-layout', keyboard);
  if (mobileLayout) {
    Object.assign(gameMain.style, {left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, transform: 'none'});
    if (answerForm.parentNode !== gameMain) gameMain.insertBefore(answerForm, gameMain.querySelector('footer'));
  } else {
    if (answerForm.parentNode !== mapArticle) mapArticle.append(answerForm);
    Object.assign(gameMain.style, {left: `${x+w/2}px`, top: `${y+h/2}px`, width: '', height: '', transform: `translate(-50%,-50%) scale(${Math.min(w/1600,h/900)})`});
  }
  answerForm.inert = !$('title-screen').hidden;
  const stage = $('stage'), scene = $('scene');
  if (mobileLayout) {
    const fit = Math.min(stage.clientWidth/1515, stage.clientHeight/1128);
    Object.assign(scene.style, {width: `${1515*fit}px`, height: `${1128*fit}px`, left: `${(stage.clientWidth-1515*fit)/2}px`, top: `${(stage.clientHeight-1128*fit)/2}px`});
  } else Object.assign(scene.style, {width:'',height:'',left:'',top:''});
  const atlas = $('atlas');
  const key = mobileLayout ? `${atlas.clientWidth}x${atlas.clientHeight}` : 'desktop';
  if (key !== mapLayoutKey && typeof map === 'function') {
    mapLayoutKey = key;
    if (cur && !(typeof net!=='undefined' && net.active && state==='ready')) map();
  }
}
function scheduleResize() {
  if (!resizeFrame) resizeFrame = requestAnimationFrame(() => { resizeFrame=0; resize(); });
}
window.addEventListener('resize',scheduleResize);
window.addEventListener('orientationchange',scheduleResize);
window.addEventListener('scroll',scheduleResize,{passive:true});
window.visualViewport?.addEventListener('resize',scheduleResize);
window.visualViewport?.addEventListener('scroll',scheduleResize);
document.addEventListener('focusin',scheduleResize);
document.addEventListener('focusout',scheduleResize);
scheduleResize();
