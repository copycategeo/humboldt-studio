// A preliminary round reduces a non-power-of-two field to the main draw.
globalThis.GEO_CUP_RULES=Object.freeze({
 stages(size,format=0){
  if(!Number.isInteger(size)||size<2||size>64)return [];
  const count=Math.ceil(Math.log2(size));
  return Array.from({length:count},(_,i)=>{
   const n=2**(count-i),prelim=n>size;
   const name=prelim?'예선':n===2?'결승':n===4?'준결승':n+'강';
   const level=prelim||n>=32?0:n===16?1:n===2?3:2;
   return {name,level,goal:format||(!prelim&&n<=4?2:1)}
  })
 },
 valid(size,levels){
  return Array.isArray(levels)&&levels.length===Math.ceil(Math.log2(size))&&levels.every(n=>[0,1,2,3].includes(n))
 }
});
