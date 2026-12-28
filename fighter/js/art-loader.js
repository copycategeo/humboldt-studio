// Sprite objects keep stable identities for drawing and canvas reuse.
const spritePaths=new WeakMap(),artJobs=new Map(),readyArt=new Set();
function loadSprite(path){
 const image=new Image();
 image.decoding='async';spritePaths.set(image,path);return image
}
function portrait(id){
 const image=portraitArt[id];
 if(!image.src)image.src=spritePaths.get(image);
 return image
}
async function unpackArt(path,priority){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(path,{signal:controller.signal,priority});
  if(!response.ok)throw Error('pack unavailable');
  const bytes=await response.arrayBuffer();
  let at=4+new DataView(bytes).getUint32(0,true);
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,at-4)));
  const files=new Map();
  for(const [name,size] of table){
   files.set(name,new Uint8Array(bytes,at,size));at+=size
  }
  if(at!==bytes.byteLength)throw Error('Incomplete pack');
  return files
 }finally{clearTimeout(timer)}
}
function groupImages(id){
 return id===-1?attackArt.filter(Boolean):[...heroFrames[id],...stanceArt[id],winningArt[id]].filter(Boolean)
}
async function readGroup(id,priority){
 const images=groupImages(id),key=spritePaths.get(images[0]).split('/').slice(0,-1).join('/');
 const url=globalThis.FIGHTER_PACKS?.[key];
 const files=url?await unpackArt(url,priority).catch(()=>null):null;
 const results=await Promise.all(images.map(async im=>{
  if(spriteReady(im))return true;
  const path=spritePaths.get(im),data=files?.get(path);
  if(data){
   const src=URL.createObjectURL(new Blob([data],{type:'image/webp'}));
   try{im.src=src;await im.decode();return true}
   catch{}finally{URL.revokeObjectURL(src)}
  }
  try{im.fetchPriority=priority;im.src=path;await im.decode();return true}catch{return false}
 }));
 return results.every(Boolean)
}
function warmGroup(id,priority='auto'){
 if(readyArt.has(id))return Promise.resolve(true);
 if(!artJobs.has(id)){
  artJobs.set(id,readGroup(id,priority).catch(()=>false).then(ok=>{
   artJobs.delete(id);if(ok)readyArt.add(id);return ok
  }))
 }
 return artJobs.get(id)
}
function warmMatch(ids){
 return Promise.all([...new Set([...ids,-1])].map(id=>warmGroup(id,'high'))).then(flags=>flags.every(Boolean))
}
function trimArt(ids){
 for(const id of readyArt){
  if(id===-1||ids.includes(id))continue;
  readyArt.delete(id);
  for(const im of groupImages(id)){inkCache.delete(im);im.removeAttribute('src')}
 }
}
