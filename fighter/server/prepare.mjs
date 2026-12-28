import {cpSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {unzipSync} from 'fflate';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=join(root,'public');
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
for(const i of [1,2,3,4]){
 const files=unzipSync(readFileSync(join(root,'art','part'+i+'.zip')));
 for(const [name,bytes] of Object.entries(files)){
  if(!name.startsWith('assets/')||name.includes('\\')||name.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Invalid asset path '+name);
  const target=join(out,name);
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,bytes,{flag:'wx'});
 }
}
// Later releases can override individual files without repacking the original artwork.
for(const p of ['assets','css','data','js','index.html']){
 if(p==='assets'&&!existsSync(join(root,p)))continue;
 cpSync(join(root,p),join(out,p),{recursive:true});
}
rmSync(join(out,'js','qrcode.js'),{force:true});
console.log('GEO FIGHTER assets ready');

// Generate content-addressed files locally. Never put mutable HTML or API data in this cache.
import {createHash} from 'node:crypto';
mkdirSync(join(out,'cache'),{recursive:true});
function asset(name,ext,bytes){
 const id=createHash('sha256').update(bytes).digest('hex').slice(0,20);
 const path='cache/'+name+'-'+id+'.'+ext;
 writeFileSync(join(out,path),bytes);
 return path
}
const source=path=>readFileSync(join(out,path),'utf8');
let html=source('index.html');
const css=[],scripts=[];
html=html.replace(/<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">/g,(_,path)=>{
 css.push(source(path));return css.length===1?'<!--styles-->':''
}).replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g,(_,path)=>{
 scripts.push(source(path));return scripts.length===1?'<!--client-->':''
});
const client=scripts.join('\n;\n');
const groups=new Map(),packs={};
for(const path of new Set(client.match(/assets\/(?:characters\/[\w-]+|effects)\/[\w-]+\.webp/g)||[])){
 if(path.endsWith('/portrait.webp'))continue;
 const key=dirname(path);
 if(!groups.has(key))groups.set(key,[]);
 groups.get(key).push(path)
}
if(groups.size!==10)throw Error('Missing fighter artwork');
for(const [key,paths] of groups){
 const data=paths.map(path=>readFileSync(join(out,path)));
 const table=Buffer.from(JSON.stringify(paths.map((p,i)=>[p,data[i].length])));
 const size=Buffer.alloc(4);size.writeUInt32LE(table.length);
 packs[key]=asset(key.split('/').pop(),'bin',Buffer.concat([size,table,...data]))
}
const jsPath=asset('fighter','js','globalThis.FIGHTER_PACKS='+JSON.stringify(packs)+';\n'+client);
const cssPath=asset('fighter','css',css.join('\n'));
html=html.replace('<!--styles-->','<link rel="stylesheet" href="'+cssPath+'">').replace('<!--client-->','<script src="'+jsPath+'"></script>');
writeFileSync(join(out,'index.html'),html);
writeFileSync(join(out,'_headers'),'/cache/*\n  Cache-Control: public, max-age=31536000, immutable\n');
