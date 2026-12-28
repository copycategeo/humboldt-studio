// [asset, location, associated scholar ID]. Locations are stylized, not period reconstructions.
globalThis.GEO_ARENAS=(()=>{
 const list=[
  ['courtyard','대한민국 · 서울 경복궁',1],
  ['kyoto','일본 · 교토 오층탑'],
  ['giza','이집트 · 기자 피라미드'],
  ['paris','프랑스 · 파리 에펠탑'],
  ['agra','인도 · 아그라 타지마할'],
  ['berlin','독일 · 베를린 브란덴부르크문',0],
  ['tianjin','중국 · 톈진 하이허강',2],
  ['palermo','이탈리아 · 시칠리아 팔레르모',3],
  ['bavaria','독일 · 바이에른 시장 광장',4],
  ['cyrene','리비아 · 키레네 유적',5],
  ['winter','러시아 · 상트페테르부르크 겨울궁전',6],
  ['philly','미국 · 필라델피아 독립기념관',7],
  ['flanders','벨기에 · 플란데런 항구',8]
 ];
 const indices=list.map((_,i)=>i);
 function pick(heroes,previous,seen=[]){
  const pool=indices.filter(i=>i!==previous&&!seen.includes(i));
  if(!pool.length)return pick(heroes,previous);
  const related=pool.filter(i=>list[i][2]!=null&&heroes.includes(list[i][2]));
  const neutral=pool.filter(i=>list[i][2]==null);
  const options=related.length&&Math.random()<.75?related:neutral.length?neutral:pool;
  return options[Math.floor(Math.random()*options.length)]
 }
 return {list,pick}
})();
