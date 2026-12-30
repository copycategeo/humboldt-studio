// V055. [three anticipation/release drawings, recovery, hit Y, effect flight,
//          wind duration, forward step]. Time is in seconds. Entry 4 is the special.
const ATTACK_PROFILES=[
 [[2,3,4,7,404,.27,.63,16],[3,2,7,1,557,.36,.68,6],[1,3,5,6,510,.41,.74,0],[2,7,6,3,429,.34,.66,14],[2,5,7,6,506,1.10,SPECIAL_CONTACT,0]],
 [[1,3,6,7,431,.36,.67,9],[2,3,4,7,410,.29,.61,21],[2,7,6,3,446,.38,.71,11],[3,5,7,3,475,.39,.75,0],[2,3,5,6,430,1.05,SPECIAL_CONTACT,0]],
 [[2,3,4,6,423,.34,.71,12],[2,5,7,3,539,.48,.83,4],[1,2,4,7,431,.42,.78,15],[2,6,5,6,415,.45,.79,0],[2,3,6,5,461,1.24,SPECIAL_CONTACT,4]],
 [[3,2,4,3,422,.36,.76,11],[3,5,6,3,548,.42,.78,9],[2,6,7,3,476,.48,.84,5],[3,5,7,6,515,.36,.81,22],[3,6,5,7,482,1.20,SPECIAL_CONTACT,0]],
 [[2,3,4,2,526,.34,.73,0],[2,3,6,4,527,.46,.80,0],[2,3,5,4,410,.47,.83,0],[2,6,7,2,466,.35,.76,0],[2,5,7,3,456,1.24,SPECIAL_CONTACT,0]],
 [[1,2,3,4,419,.35,.7,10],[2,5,6,7,447,.43,.79,11],[2,5,6,4,519,.59,.89,0],[5,6,7,8,505,.55,.85,4],[2,5,6,7,519,1.18,SPECIAL_CONTACT,0]],
 [[2,3,5,7,405,.32,.68,0],[2,3,4,6,410,.29,.63,4],[3,5,6,0,477,.38,.69,0],[2,3,7,0,397,.38,.73,0],[2,5,7,6,443,1.09,SPECIAL_CONTACT,0]],
 [[2,3,4,1,402,.24,.58,24],[1,2,7,3,530,.33,.67,0],[2,5,6,1,556,.38,.74,12],[3,7,6,1,488,.43,.75,4],[2,5,6,7,508,1.18,SPECIAL_CONTACT,9]],
 [[2,3,4,2,442,.42,.73,0],[2,5,6,3,488,.49,.80,0],[2,3,5,4,421,.48,.79,0],[2,7,4,3,444,.49,.82,0],[2,7,6,3,458,1.22,SPECIAL_CONTACT,0]]
];
// Technique index, leading edge measured in stage units, height and dash length in seconds.
// A short extension includes the part of a weapon or projection beyond the hand.
const entries55=[
 [0,259,375,.184],[1,229,399,.171],[2,180,409,.203],
 [0,325,410,.194],[3,236,397,.168],[1,302,402,.19],
 [0,383,462,.18],[0,243,395,.166],[0,264,386,.195]
];
function rushFor(id,n){const e=motionOf(id)?.rush||entries55[id];return e[0]===n?e:null;}
function attackProfile(id,k,sp){
 const n=sp?4:Math.max(0,k),[prep,mid,strike,follow,y,release,wind,step]=ATTACK_PROFILES[id][n];
 const rush=rushFor(id,n);
 return {id,n,prep,mid:rush&&id===4?3:mid,strike:rush&&id===4?6:strike,follow,y:rush?rush[2]:y,
  step,release:rush?rush[3]:release,wind,rush};
}
function phaseFrame(frames,u){return frames[Math.min(frames.length-1,Math.floor(clamp(u)*frames.length))];}
function fullPose(id,n,progress,dt,end){
 const m=motionOf(id),a=m.moves[n];
 if(!end)return phaseFrame(a.wind,progress);
 const hold=n===4?.18:n===0?.057:.082;
 if(dt<hold)return a.wind.at(-1);
 return phaseFrame(a.back,(dt-hold)/(n===4?.6:.37));
}
function attackPose(profile,base,dir,target,left,end,dt){
 const {id,n,prep,mid,strike,follow,release,wind,step,rush}=profile;
 const load=clamp((wind-left)/(wind-release)),raw=end?1:clamp(1-left/release);
 const progress=end?1:clamp(1-left/wind);
 const flight=rush?raw:n===4?raw:raw*(.53+.47*raw);
 const pull=rush?21:n===4?8:11;
 const travel=rush?Math.abs(target-base)-rush[1]:step;
 const push=rush?smooth(raw*1.045):easeOut(raw*3.5);
 let offset=mix(-pull*smooth(load),travel,push);
 // First three drawings lead into the launch. Preserve measured dash contacts.
 const main=[1,0,0,0,0,0,2,1,1][id]===n;
 let f;
 if(n===4)f=progress<.13?17:progress<.36?18:progress<.59?19:progress<.87?20:21;
 else if(rush)f=load<.26?12:load<.56?13:load<.84?mid:raw<.34?14:strike;
 else if(main)f=load<.32?12:load<.79?13:raw<.18?14:raw<.77?15:16;
 else f=load<.27?prep:load<.57?12:load<.85?mid:raw<.18?14:strike;
 if(end){
  const hold=n===4?.29:rush?.058:.096;
  const back=smooth((dt-hold)/(rush?.285:.31));
  offset=travel*(1-back)-(n===4?12:rush?16:6)*Math.sin(Math.PI*clamp(dt/.19));
  if(dt>=hold)f=n===4?(dt<.47?follow:dt<.64?1:0):
   dt<hold+.114?(rush?16:main?12:follow):dt<hold+.27?1:0;
 }
 if(motionOf(id)){
  f=fullPose(id,n,progress,dt,end);
  if(!rush)offset=0;
  else{
   const step=travel*.34;
   offset=end?travel*(1-smooth((dt-.06)/.36)):
    step*smooth(progress/.4)+(travel-step)*smooth(raw);
  }
 }
 const lift=rush&&end&&!motionOf(id)?17*Math.sin(Math.PI*clamp((dt-.065)/.28)):0;
 return {f,x:base+dir*offset,y:642-lift,angle:0,travel,flight,progress};
}
const easeOut=x=>1-(1-clamp(x))**3;
const px=x=>Math.round(x);
function combatSprite(id,f,x,y,dir,angle=0,alpha=1){
 c.save();c.globalAlpha=alpha;c.translate(px(x),px(y));c.scale(dir,1);
 if(angle){c.translate(0,-105);c.rotate(angle);c.translate(0,105);}
 drawHero(c,id,f,dir);c.restore();
}
let remoteDensity=0;
function draw(){
 const target=$('fight');
 const mobileDuel=mobileLayout&&net.active;
 if(mobileDuel){
  // Keep the same backing store throughout the duel, including keyboard transitions.
  if(!artReady())return;
  if(!remoteDensity){
   const scene=$('scene');
   if(!scene.clientWidth||!scene.clientHeight)return;
   remoteDensity=Math.min(2,Math.max(1,Math.ceil(scene.clientWidth*(window.devicePixelRatio||1)*4/1010)/4));
  }
  fightDensity=remoteDensity;
 }
 if(!fightDensity){
  const rect=$('stage').getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  fightDensity=Math.min(2.5,Math.max(1,Math.ceil(Math.max((rect.width-2)/1010,(rect.height-2)/752)*dpr*4)/4));
 }
 const density=fightDensity;
 const bw=Math.round(1010*density),bh=Math.round(752*density);
 if(target.width!==bw||target.height!==bh){target.width=bw;target.height=bh;}
 c.setTransform(bw/1010,0,0,bh/752,0,0);c.clearRect(0,0,1010,752);if(!artReady())return;
 if(state==='over'){victoryStage();return;}
 const closing=state==='closing',cinema=state==='cinema',wind=state==='wind'||cinema||closing,end=state==='result'&&who>=0,action=wind||end;
 const age=end?Math.max(0,t-hit):0,dt=end?Math.max(0,age-freeze)*(ko?.55:1):0;
 let left=cinema?Math.max(0,sceneStart+SPECIAL_CONTACT-t):
  wind?Math.max(0,first+move.time-t)+(special?SPECIAL_CONTACT:0):0;
 // Visual time only. The guard closes at the original answer deadline.
 const setup=state==='wind'&&!special&&wouldDecide();
 let sceneAge=special&&(cinema||end)?t-sceneStart:-1;
 if(setup&&left<.195)left+=.098*smooth(1-left/.195);
 if(closing){
  const q=clamp((t-first-move.time)/LAST_BEAT);
  left=.098*(1-.34*q-.66*q**5);
 }
 if(cinema&&decisive&&left<.61){
  const k=1-left/.61;
  left=.61*(1-.53*k-.47*k**5);
  sceneAge=SPECIAL_CONTACT-left;
 }
 const dirA=who===1?-1:1;
 // A late guard intercepts close to the body, without pulling a launched shot backwards.
 const guardShift=blocked?108*smooth((first+move.time-guardAt)/.21)*(wind?smooth((t-guardAt)/.075):1):0;
 const impact=(who===1?320:690)-dirA*guardShift;
 const profile=action?attackProfile(fighterIDs[who],previous,special):null,height=profile?profile.y:454;
 const viewScale=mobileLayout?$('scene').clientWidth/1010:1;
 const sceneOn=sceneAge>=0&&sceneAge<SPECIAL_SCENE;
 const focus=closing?.21+.79*smooth((t-first-move.time)/LAST_BEAT):
  setup?.21*smooth(1-(first+move.time-t)/.195):
  cinema&&decisive?smooth((t-sceneStart-1.04)/.61):
  end&&decisive?1-smooth((age-.18)/.79):0;
 impactCamera(dirA,age,sceneAge,end,viewScale,impact,height,profile,focus);
 $('back').style.filter=end&&ko?'grayscale(.55) brightness(.75)':'';
 if(end&&!blocked){let lost=(heavy ? GEO_DAMAGE.special : GEO_DAMAGE.normal)*(1-smooth((age-.20)/.45));$('h'+(1-who)).parentNode.style.setProperty('--lost',Math.min(100,hp[1-who]+lost)+'%');}
 if(sceneOn){
  specialBackdrop(profile.id,dirA,sceneAge,impact);
  cinemaLighting(profile.id,dirA,sceneAge,impact,height);
 }
 if(focus>0)closingFocus(impact,height,dirA,focus);
 if(end)impactShade(impact,height,age,dirA,profile);
 const idleTime=mobileDuel?performance.now()/1000:t;
 const poses=[];
 for(let i of [0,1]){
  const id=fighterIDs[i],atk=i===who,dir=i?-1:1,base=i?728:282;
  const recovery=atk?(special ? .86 : .49) : blocked ? .39 : heavy||ko ? 1.03 : .66;
  if(!action||(wind&&!atk&&!blocked)||(wind&&atk&&left>profile.wind)||(end&&(atk||!ko)&&dt>=recovery)){poses[i]={idle:true,i,base};continue;}
  let f=0,x=base,y=642,angle=0;
  if(atk){
   poses[i]={i,id,dir,base,atk,...attackPose(profile,base,dir,impact,left,end,dt)};continue;
  }else if(blocked){
   const r=end?easeOut(dt/.07)*(1-smooth((dt-.11)/.22)):0;
   f=8;x-=dir*(4+(special?45:28)*r);
   if(end&&dt>.29)f=0;
  }else if(end){
   f=9;
   if(ko){
    const q=clamp(dt/.51),settle=clamp((dt-.51)/.16);
    // Rotate only the airborne recoil. The last drawing rests flat on the ground.
    const slide=Math.min(58,258-fallenExtent(id));
    x-=dir*slide*easeOut(q);
    if(q<.68){
     angle=-1.12*smooth(q/.73);
     y-=111*4*q*(1-q);
    }else{
     f=11;
     y-=124*(1-q)/.32+8*Math.sin(Math.PI*settle);
    }
   }else if(heavy){
    const q=clamp(dt/.43),back=smooth((dt-.66)/.34);
    x-=dir*(6+Math.min(123,257-GEOGRAPHER_ART[id].anchors[motionOf(id)?.hit[0]??9]*celScale(id,motionOf(id)?.hit[0]??9))*easeOut(q))*(1-back);
    y-=111*4*q*(1-q);
    if(dt>=.405&&dt<.665)f=10;
    else if(dt>=.665)f=dt<.83?1:0;
   }else{
    const drive=profile.rush||height>500,q=clamp(dt/(drive?.19:.135));
    const distance=Math.min(drive?94:66,251-GEOGRAPHER_ART[id].anchors[motionOf(id)?.hit[0]??9]*celScale(id,motionOf(id)?.hit[0]??9));
    x-=dir*(6+distance*easeOut(q))*(1-smooth((dt-.245)/.36));
    y-=(drive?31:12)*4*q*(1-q);
    if(dt>.236)f=dt<.48?1:0;
   }
  }
  const m=motionOf(id);
  if(m){
   if(blocked)f=end?(dt<.14?m.guard[1]:dt<.31?m.guard[2]:0):m.guard[Math.min(1,Math.floor(Math.max(0,t-guardAt)*12))];
   else if(end){
    if(ko){
     f=dt<.115?phaseFrame(m.hit,dt/.14):phaseFrame(m.fall,(dt-.115)/.56);
     x=base-dir*Math.min(58,258-fallenExtent(id))*smooth(dt/.56);
     y=642-58*Math.sin(Math.PI*clamp(dt/.44));angle=0;
    }else{
     const r=dt/(heavy?.97:.59);
     f=r<.68?phaseFrame(m.hit,r/.68):r<.96?phaseFrame(heavy&&m.heavyRecover||m.recover,(r-.68)/.28):0;
    }
   }
  }
  poses[i]={i,id,f,x,y,dir,angle,base,atk};
 }
 for(const p of poses){
  const id=fighterIDs[p.i],width=p.f===fallenFrame(id)?fallenExtent(id):ROSTER[id].height*.30;
  drawShadow(p.idle?p.base:p.x,width,p.idle?0:642-p.y,p);
 }
 // The ground grid, large structures and rear half of the orbit pass behind the bodies.
 const actor=action?poses[who]:null;
 const active=actor&&!actor.idle&&sceneAge<SPECIAL_SCENE;
 const fxState=active?{p:actor,profile,left,end,dt,impact,height,blocked}:null;
 if(active){
  if(profile.rush)rushTrail(actor,profile,dt,end);
  paintTechnique(fxState,true);
 }
 for(let i of action?[1-who,who]:[0,1]){
  const p=poses[i];
  if(p.idle){drawIdle(i,p.base,idleTime);continue;}
  releaseStance(i);
  const {id,f,x,y,dir,angle,atk}=p;
  if(!atk&&end&&!blocked)dust(x,(dt-(ko?.51:heavy?.43:.14))/.26,dir,heavy||ko?1.15:.65);
  if(!atk&&end&&!blocked&&angle===0)recoilEcho(p,dt,profile);
  combatSprite(id,f,x,y,dir,angle);
  if(!atk&&end&&!blocked&&age<.073&&!angle)hitSilhouette(id,f,x,y,dir,(heavy?.91:.67)*(1-age/.073));
 }
 if(active){
  paintTechnique(fxState,false);
 }
 if(action&&blocked&&!poses[1-who].idle){
  const a=wind?smooth((t-guardAt)/.08):1-smooth(dt/.25);
  const def=poses[1-who];
  if(a>0)drawGuard(def,height,a);
 }
 if(sceneOn&&sceneAge<.635)superCut(profile.id,dirA,sceneAge);
 if(end)combatImpact(impact,height,age,dirA,profile);
}
