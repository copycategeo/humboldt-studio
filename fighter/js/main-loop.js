function advance(now) {
  if (!paused && state != "over") t += Math.max(0, now - last) / 1000;
  if(state==='over')winAge+=Math.max(0,now-last)/1000;
  last = Math.max(last, now);
}
function frame(now) {
  if(!$('title-screen').hidden)return;
  if(state!=='loading'&&!paused){
    advance(now);tick();if(state!=='loading'&&!paused)draw()
  }else last=now;
  battleFrame=requestAnimationFrame(frame);
}

hud();
let battleFrame=0;
function syncBattleLoop(){
 cancelAnimationFrame(battleFrame);
 last=performance.now();
 if($('title-screen').hidden)battleFrame=requestAnimationFrame(frame)
}
new MutationObserver(syncBattleLoop).observe($('title-screen'),{attributes:true,attributeFilter:['hidden']});
syncBattleLoop();
