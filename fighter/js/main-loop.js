function advance(now) {
  if (!paused && state != "over") t += Math.max(0, now - last) / 1000;
  if(state==='over')winAge+=Math.max(0,now-last)/1000;
  last = Math.max(last, now);
}
function frame(now) {
  advance(now);
  tick();
  draw();
  requestAnimationFrame(frame);
}
next();
state = "ready";
bot = 4.5;
hud();
requestAnimationFrame(frame);
