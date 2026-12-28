// The questions and attack labels are independent of these geography notes.
const profiles=[
 ['알렉산더 폰 훔볼트','자연지리학','산의 높이에 따라 달라지는 식생',
  '안데스산맥에서 관찰한 식물들을 고도에 따라 산의 단면도에 그려 넣었다. 산을 오를수록 기온이 낮아지고 식물의 분포가 달라지는 모습을 한눈에 보여 주었다.'],
 ['김정호','지도학','접어서 들고 다니는 대동여지도',
  '조선 전역을 남북으로 나누어 22첩의 지도로 만들었다. 필요한 지역만 접어 들고 다닐 수도 있고, 모두 이어 붙여 전국의 산줄기와 물길을 살펴볼 수도 있었다.'],
 ['이푸 투안','인본주의 지리학','공간은 어떻게 장소가 될까?',
  '경험과 감정이 쌓여 공간이 의미 있는 장소로 바뀌는 과정을 연구했다. 같은 거리에서도 사람마다 다른 장소감을 느끼는 이유를 탐구했다.'],
 ['알 이드리시','세계 지리와 지도학','70장의 지도로 그린 세계',
  '여행자들이 전한 정보와 지리 기록을 모아 1154년 시칠리아에서 세계 지리서를 완성했다. 70장의 지도를 이어 붙이면 당시 알려진 세계가 남쪽을 위로 한 모습으로 펼쳐진다.'],
 ['발터 크리스탈러','도시지리학','도시의 크기와 간격을 설명한 중심지 이론',
  '주변 지역에 상품과 서비스를 제공하는 도시를 중심지라고 보았다. 빵집보다 백화점이 더 넓은 지역에서 손님을 모아야 하듯, 중심지의 기능에 따라 상권의 크기가 달라진다고 설명했다.'],
 ['에라토스테네스','수리 지리학','그림자로 잰 지구의 둘레',
  '하지 정오에 시에네와 알렉산드리아의 햇빛 각도 차이는 약 7.2도였다. 한 바퀴의 50분의 1에 해당해 두 도시 사이 거리에 50을 곱해 지구 둘레를 구했다.'],
 ['블라디미르 쾨펜','기후학','세계의 기후를 나누는 기준',
  '식물의 분포가 기온과 강수량에 따라 달라진다는 점에 주목했다. 월별 기온과 강수량을 이용해 세계의 기후를 열대·건조·온대·냉대·한대로 나누었다.'],
 ['윌리엄 모리스 데이비스','지형학','시간에 따라 변하는 지형',
  '땅이 솟아오른 뒤 하천이 골짜기를 깊게 파고, 오랜 침식으로 지형이 점차 완만해지는 과정을 설명했다. 이를 사람의 일생에 빗대어 유년기·장년기·노년기로 구분했다.'],
 ['헤라르뒤스 메르카토르','지도학','항해의 길잡이가 된 메르카토르 도법',
  '1569년, 나침반으로 일정한 방향을 유지하는 항로가 직선으로 나타나는 세계 지도를 만들었다. 항해에 편리하지만 극지방에 가까울수록 면적이 크게 부풀려진다.']
];
let rosterDraft=0,rosterForMatch=false;
const grid=$('roster-grid');
ROSTER.forEach((h,i)=>{
 const b=document.createElement('button');b.type='button';b.className='roster-card';b.dataset.hero=i;b.setAttribute('aria-pressed','false');
 const im=document.createElement('img');im.src=GEOGRAPHER_ART[i].frames[0];im.alt='';im.draggable=false;
 b.setAttribute('aria-label',h.name);b.title=h.name;
 const pointer=document.createElement('span');pointer.className='choice-mark';pointer.textContent='1P';pointer.setAttribute('aria-hidden','true');
 b.append(im,pointer);b.addEventListener('click',()=>{rosterDraft=i;refreshRoster();});grid.append(b);
});
function refreshRoster(){
 const [full,field,topic,body]=profiles[rosterDraft];
 const h=ROSTER[rosterDraft];
 $('roster-name').textContent=h.name;
 $('roster-name').classList.toggle('long',h.name.length>=6);
 $('bio-field').textContent=field;
 $('bio-name').textContent=full;
 $('bio-heading').textContent=topic;
 $('bio-heading').classList.toggle('long',topic.length>18);
 $('bio-text').textContent=body;
 $('roster-portrait').src=portraitArt[rosterDraft].src;
 for(const b of grid.children){
  const on=Number(b.dataset.hero)===rosterDraft;
  b.setAttribute('aria-pressed',String(on));b.tabIndex=on?0:-1;
 }
}
let rosterReturn=null;
function openRoster(forMatch,back=null,initial=fighterIDs[0]){
 rosterReturn=back;rosterForMatch=forMatch;rosterDraft=initial;$('title-screen').classList.add('choosing');$('title-menu').hidden=true;$('roster-screen').hidden=false;const title=forMatch||back?'캐릭터 선택':'캐릭터 살펴보기';
 $('roster-screen').querySelector('h2').textContent=title;
 $('roster-screen').setAttribute('aria-label',title);
 $('roster-confirm').textContent=forMatch?'난이도 선택하기':back?'대전 준비':'선택 완료';refreshRoster();grid.children[rosterDraft].focus();}
function closeRoster(apply){
 $('roster-screen').hidden=true;$('title-screen').classList.remove('choosing');
 if(rosterReturn){
  const back=rosterReturn;rosterReturn=null;
  back(apply?rosterDraft:null);return;
 }
 if(apply)fighterIDs[0]=rosterDraft;
 if(apply&&rosterForMatch){
  $('ai-choice').hidden=false;
  $('ai-choice').querySelectorAll('[data-ai]')[aiLevel].focus();return
 }
 $('title-menu').hidden=false;$(rosterForMatch?'menu-ai':'menu-custom').focus()
}
$('ai-back').onclick=()=>{$('ai-choice').hidden=true;openRoster(true)};
$('ai-choice').onkeydown=e=>{
 if(e.key==='Escape'){e.stopPropagation();$('ai-back').click();return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 const buttons=[...$('ai-choice').querySelectorAll('button')];
 buttons[(buttons.indexOf(e.target)+(['ArrowUp','ArrowLeft'].includes(e.key)?3:1))%4].focus()
};
for(const button of $('ai-choice').querySelectorAll('[data-ai]'))button.onclick=()=>{
 aiLevel=Number(button.dataset.ai);
 bot=[6.5,4.5,2.5][aiLevel];
 $('ai-choice').hidden=true;
 const others=ROSTER.map((_,i)=>i).filter(i=>i!==fighterIDs[0]);fighterIDs[1]=others[Math.floor(Math.random()*others.length)];for(let i=0;i<2;i++)$('fighter-name'+i).textContent=ROSTER[fighterIDs[i]].name;$('title-screen').hidden=true;for(const el of document.querySelectorAll('main > header, main > section, main > footer, #shade, #answer'))el.inert=false;scheduleResize();focusInput();};
$('roster-back').addEventListener('click',()=>closeRoster(false));$('roster-confirm').addEventListener('click',()=>closeRoster(true));
grid.addEventListener('keydown',e=>{const i=Number(document.activeElement?.dataset.hero);if(!Number.isInteger(i))return;const cols=getComputedStyle(grid).gridTemplateColumns.split(" ").length;const step=cols>=ROSTER.length?1:cols;const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-step,ArrowDown:step}[e.key];if(d!==undefined){e.preventDefault();const j=(i+d+ROSTER.length)%ROSTER.length;rosterDraft=j;refreshRoster();grid.children[j].focus();}});
