let cur,
  deck = [],
  n = 0;
function map(){drawQuizMap(cur,$('atlas'),mobileLayout)}
function drawQuizMap(country,canvas,mobileLayout){
  if(country?.length===3)return koreaMap.paint(canvas,country[0],mobileLayout);
  let [id, _, x, y, w] = country, c = canvas.getContext('2d');
  // The desktop map retains the original fixed drawing geometry. On small screens
  // redraw both maps at the actual available aspect ratio instead of stretching them.
  const W = mobileLayout ? Math.max(1,canvas.clientWidth) : 512;
  const H = mobileLayout ? Math.max(1,canvas.clientHeight) : 526;
  const density = mobileLayout ? Math.min(2, Math.max(1,window.devicePixelRatio||1)) : 2;
  const bw = Math.round(W*density), bh = Math.round(H*density);
  if (canvas.width !== bw) canvas.width=bw;
  if (canvas.height !== bh) canvas.height=bh;
  c.setTransform(bw/W,0,0,bh/H,0,0);
  function panel(left, top, pw, h, cx, cy, k, label, overview) {
    // Give small countries extra context. Preserve the overview and its locator ring.
    if(!overview)k*=0.85/(1.12+0.24*Math.max(0,1-w/55));
    c.save(); c.translate(left,top);
    c.beginPath(); c.rect(0,0,pw,h); c.clip();
    c.fillStyle='#0b233c'; c.fillRect(0,0,pw,h);
    c.strokeStyle='#173654'; c.lineWidth=.8;
    for(let i=0;i<pw;i+=32)c.strokeRect(i,0,32,h);
    for(let i=0;i<h;i+=32)c.strokeRect(0,i,pw,32);
    c.save(); c.translate(pw/2-cx*k,h/2+cy*k); c.scale(k,k);
    const dx=(pw/2+2)/k,dy=(h/2+2)/k;
    for(let [i,p,west,east,south,north] of lands){
      if(east<cx-dx||west>cx+dx||north<cy-dy||south>cy+dy)continue;
      c.fillStyle=i==id?'#ff5945':'#93bac6';c.strokeStyle='#173750';
      c.lineWidth=(overview?.5:1.2)/k;c.fill(p,'evenodd');c.stroke(p);
    }
    c.restore();
    if(overview){
      c.strokeStyle='#ffde58';c.lineWidth=mobileLayout?1.5:2;c.beginPath();
      c.arc(pw/2+(x-cx)*k,h/2+(cy-y)*k,Math.max(mobileLayout?5:10,w*k*.34),0,7);c.stroke();
    }
    const fs=mobileLayout?Math.min(12,Math.max(9,h*.13)):15;
    const lx=mobileLayout?4:13, ly=mobileLayout?4:12;
    c.fillStyle='#091628ec';c.fillRect(lx,ly,mobileLayout?fs*5.2:94,mobileLayout?fs+6:30);
    c.fillStyle='#fff';c.font=`bold ${fs}px sans-serif`;c.fillText(label,lx+(mobileLayout?3:15),ly+(mobileLayout?fs+1:21));
    c.restore();
  }
  if(!mobileLayout){
    panel(0,0,512,220,0,14,1.39,'세계지도',true);
    c.fillStyle='#41556a';c.fillRect(0,220,512,2);
    panel(0,222,512,304,+x,+y,512/w,'확대 지도',false);
  } else if(W/H>1.25){
    const half=(W-2)/2;
    panel(0,0,half,H,0,14,Math.min(half/360,H/150),'세계지도',true);
    c.fillStyle='#41556a';c.fillRect(half,0,2,H);
    panel(half+2,0,half,H,+x,+y,Math.min(half/w,H/(w*.66)),'확대 지도',false);
  } else {
    const top=Math.round(H*.42), bottom=Math.max(1,H-top-2);
    panel(0,0,W,top,0,14,Math.min(W/360,top/150),'세계지도',true);
    c.fillStyle='#41556a';c.fillRect(0,top,W,2);
    panel(0,top+2,W,bottom,+x,+y,Math.min(W/w,bottom/(w*.66)),'확대 지도',false);
  }
}
