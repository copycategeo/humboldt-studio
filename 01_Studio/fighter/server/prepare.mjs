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
