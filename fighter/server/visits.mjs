const ids=['city','heat','rain','fighter'];
const siteOrigins=['https://www.geogame.co.kr','https://geogame.co.kr','https://copycategeo.github.io'];
export async function visits(req,env,url){
 const origin=req.headers.get('Origin');
 const same=origin===url.origin;
 if(origin&&!same&&!siteOrigins.includes(origin))return new Response(null,{status:403});
 const headers={'Cache-Control':'no-store','Vary':'Origin','Content-Type':'application/json'};
 if(origin)headers['Access-Control-Allow-Origin']=origin;
 const id=url.searchParams.get('game');
 if(req.method==='POST'){
  if(!origin||!ids.includes(id)||same!==(id==='fighter'))return new Response(null,{status:403,headers});
  if(!(await env.GATE.limit({key:'play:'+id+':'+req.headers.get('CF-Connecting-IP')})).success)return new Response(null,{status:429,headers});
 }else if(req.method!=='GET')return new Response(null,{status:405,headers});
 const store=env.PLAY_COUNTS;
 const res=await store.get(store.idFromName('studio')).fetch('https://internal/'+(req.method==='POST'?id:''),{method:req.method});
 return new Response(res.body,{status:res.status,headers})
}
export class PlayCounts{
 constructor(ctx){
  this.sql=ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS plays (game TEXT PRIMARY KEY, day TEXT NOT NULL, today INTEGER NOT NULL, total INTEGER NOT NULL)')
 }
 async fetch(req){
  const game=new URL(req.url).pathname.slice(1);
  const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
  if(req.method==='POST'&&ids.includes(game)){
   this.sql.exec(`INSERT INTO plays VALUES(?,?,1,1) ON CONFLICT(game) DO UPDATE SET
    today=CASE WHEN day=excluded.day THEN today+1 ELSE 1 END,day=excluded.day,total=total+1`,game,day)
  }
  const counts=Object.fromEntries(ids.map(id=>[id,{today:0,total:0}]));
  for(const row of this.sql.exec('SELECT * FROM plays'))counts[row.game]={today:row.day===day?row.today:0,total:row.total};
  return Response.json({day,counts})
 }
}
