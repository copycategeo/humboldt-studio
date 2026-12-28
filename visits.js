(()=>{
 const game=document.currentScript.dataset.game;
 const home=['https://www.geogame.co.kr','https://geogame.co.kr','https://copycategeo.github.io'];
 const host='https://geo-fighter-class.joingeo.workers.dev';
 if(window!==top||!(game==='fighter'?location.origin===host:home.includes(location.origin)))return;
 const endpoint=host+'/duel/visits';
 const day=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 const key='studio-visit-'+game;
 let busy=false,counted='';
 const options={cache:'no-store',credentials:'omit',referrerPolicy:'origin'};
 function render(counts){
  const series={today:counts.heat.today+counts.rain.today,total:counts.heat.total+counts.rain.total};
  for(const box of document.querySelectorAll('[data-visits]')){
   const c=box.dataset.visits==='series'?series:counts[box.dataset.visits];
   if(!c||!Number.isSafeInteger(c.today)||!Number.isSafeInteger(c.total))continue;
   box.querySelector('.daily').textContent=c.today.toLocaleString('ko-KR');
   box.querySelector('.alltime').textContent=c.total.toLocaleString('ko-KR')
  }
 }
 async function update(){
  if(busy||document.visibilityState!=='visible')return;
  busy=true;
  try{
   if(game){
    try{counted=sessionStorage.getItem(key)||counted}catch{}
    if(counted===day())return;
   }
   const r=await fetch(endpoint+(game?'?game='+game:''),{...options,method:game?'POST':'GET',keepalive:true,signal:AbortSignal.timeout(9000)});
   if(!r.ok)return;
   const data=await r.json();
   if(!game)render(data.counts);
   else{counted=data.day;try{sessionStorage.setItem(key,counted)}catch{}}
  }catch{}finally{busy=false}
 }
 addEventListener('pageshow',e=>{if(e.persisted)update()});
 document.addEventListener('visibilitychange',update);
 if(!game)setInterval(update,60000);
 update()
})();
