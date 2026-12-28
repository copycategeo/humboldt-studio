// V010 title menu (legacy script path retained for patch compatibility).
// No personal data collection, storage, or network calls.
(() => {
  // Reuse the already loaded Natural Earth paths. Draw once, no network or animation.
  const ctx = $('title-world').getContext('2d');
  const scale = 3.9;
  ctx.save();
  ctx.translate(800, 367);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(-180, -85, 360, 150);
  ctx.clip();
  ctx.lineWidth = .22;
  ctx.strokeStyle = 'rgba(110,139,198,.16)';
  for (let x=-180;x<=180;x+=30) {
    ctx.beginPath(); ctx.moveTo(x,-85);ctx.lineTo(x,65);ctx.stroke();
  }
  for (let y=-60;y<=60;y+=30) {
    ctx.beginPath();ctx.moveTo(-180,y);ctx.lineTo(180,y);ctx.stroke();
  }
  ctx.fillStyle = 'rgba(88,113,170,.32)';
  ctx.strokeStyle = 'rgba(136,163,218,.40)';
  ctx.lineWidth = .24;
  for (const shift of [-360,0,360]) {
    ctx.save();ctx.translate(shift,0);
    for (const [,path] of lands) {ctx.fill(path,'evenodd');ctx.stroke(path);}
    ctx.restore();
  }
  ctx.restore();
  const screen = $('title-screen'), menu = $('title-menu'), help = $('title-help');
  $('menu-ai').addEventListener('click', () => openRoster(true));
  $('menu-custom').addEventListener('click', () => {
    $('menu-status').textContent = '';
    openRoster(false);
  });
  $('menu-help').addEventListener('click', () => {
    $('menu-status').textContent = '';
    menu.hidden = true;
    help.hidden = false;
    $('menu-back').focus();
  });
  function back() {
    help.hidden = true;
    menu.hidden = false;
    $('menu-help').focus();
  }
  $('menu-back').addEventListener('click', back);
  screen.addEventListener('keydown', e => {
    if (!$('roster-screen').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeRoster(false); }
      return;
    }
    if (e.key === 'Escape' && !help.hidden) { e.preventDefault(); back(); }
    if (!['ArrowUp','ArrowDown'].includes(e.key) || menu.hidden) return;
    const choices = [...menu.querySelectorAll('button')];
    const i = choices.indexOf(document.activeElement);
    choices[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length].focus();
    e.preventDefault();
  });
})();

$('title-help').querySelectorAll('nav button').forEach((button,index)=>{
 button.onclick=()=>{
  $('title-help').querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  $('title-help').querySelectorAll(':scope > div').forEach((d,i)=>d.hidden=i!==index)
 }
});
