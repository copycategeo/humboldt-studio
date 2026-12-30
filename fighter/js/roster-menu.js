// Name, field, birthplace, lifespan, key concept, heading and contribution.
const profiles=[
 ['알렉산더 폰 훔볼트','자연지리학','프로이센 베를린(현 독일)','1769~1859','등온선 지도',
  '같은 위도에서도 기온이 다를까?',
  '훔볼트는 여러 지역의 기온 관측 자료를 모아 1817년 연평균 기온이 같은 지점을 선으로 연결했다. 이 선을 등온선이라고 한다. 등온선이 위도선과 나란하지 않은 곳을 보면 같은 위도라도 지역에 따라 기온이 다르다는 사실을 알 수 있다.'],
 ['김정호','지도학','조선(출생지 미상)','생몰 연도 미상','대동여지도',
  '지도에서 길의 거리를 읽다',
  '조선의 지도와 지리 자료를 종합해 1861년 대동여지도를 펴냈다. 도로에 10리마다 점을 찍어 이동 거리를 가늠하게 했다. 전국의 산줄기와 물길, 교통망을 한눈에 비교할 수 있도록 조선의 지도 제작 기술을 집대성했다.'],
 ['이푸 투안','인본주의 지리학','중국 톈진','1930~2022','장소애',
  '익숙한 공간이 특별한 장소가 되다',
  '졸업한 뒤에도 학교 운동장을 그리워하는 까닭은 무엇일까? 미국에서 활동한 투안은 경험과 기억이 쌓이면 공간이 의미 있는 장소가 된다고 보았다. 장소에 대한 애착과 감정을 지리학의 연구 주제로 발전시켰다.'],
 ['알 이드리시','지도학','북아프리카 세우타','1100년경~1165년경','알 이드리시의 세계 지도',
  '지역 지도 70장으로 세계를 그리다',
  '알 이드리시는 시칠리아에서 여행자들의 증언을 기존 기록과 대조했다. 1154년 당시 알려진 세계를 남북으로 7개 띠로 나누고 각 띠를 다시 10개 구역으로 그렸다. 남쪽을 위로 둔 지도 70장을 이으면 유럽·아시아·아프리카의 도시와 길이 연결된다.'],
 ['발터 크리스탈러','도시지리학','독일 베르네크','1893~1969','중심지 이론',
  '왜 백화점보다 빵집이 더 많을까?',
  '백화점은 빵집보다 넓은 지역에서 손님을 모아야 유지될 수 있다. 독일 남부의 도시를 연구한 크리스탈러는 상품과 서비스를 이용하러 사람들이 이동하는 범위로 도시의 크기와 간격을 설명했다.'],
 ['에라토스테네스','수리 지리학','키레네(현 리비아)','기원전 276년경~194년경','지구 둘레 측정',
  '두 도시의 그림자로 지구를 재다',
  '하지 정오에 시에네와 알렉산드리아에서 햇빛이 비치는 각도가 약 7.2도 차이 난다는 점을 이용했다. 두 도시 사이 거리에 50을 곱해 지구 둘레를 추정하며 관측과 수학으로 지구의 크기를 구할 수 있음을 보였다.'],
 ['블라디미르 쾨펜','기후학','러시아 상트페테르부르크','1846~1940','쾨펜의 기후 구분',
  '기온과 강수량으로 세계 기후를 나누다',
  '식물이 자라는 지역과 기후의 관계에 주목했다. 월별 기온과 강수량을 기준으로 세계 기후를 열대·건조·온대·냉대·한대로 구분해 멀리 떨어진 지역의 기후를 같은 기준으로 비교할 수 있게 했다.'],
 ['윌리엄 모리스 데이비스','지형학','미국 필라델피아','1850~1934','침식 윤회설',
  '산과 골짜기의 변화를 시간으로 읽다',
  '땅이 솟아오른 뒤 하천이 골짜기를 깊게 파고 오랜 침식으로 지형이 완만해지는 과정을 유년기·장년기·노년기로 나누었다. 이 모형은 오늘날의 지형을 보고 과거의 형성 과정을 추론하는 데 영향을 주었다.'],
 ['헤라르뒤스 메르카토르','지도학','플란데런 루펠몬더(현 벨기에)','1512~1594','메르카토르 도법',
  '일정한 방향의 항로를 직선으로 그리다',
  '1569년 나침반으로 일정한 방향을 유지하는 항로가 직선으로 나타나는 세계 지도를 만들었다. 항해사가 지도 위에서 항로를 쉽게 정할 수 있게 했다. 다만 고위도일수록 면적이 실제보다 크게 표현된다.']
];
let rosterDraft=0,rosterForMatch=false;
const grid=$('roster-grid');
ROSTER.forEach((h,i)=>{
 const b=document.createElement('button');b.type='button';b.className='roster-card';b.dataset.hero=i;b.setAttribute('aria-pressed','false');
 const im=document.createElement('img');im.dataset.preview=GEOGRAPHER_ART[i].frames[0];im.alt='';im.draggable=false;
 b.setAttribute('aria-label',h.name);b.title=h.name;
 const pointer=document.createElement('span');pointer.className='choice-mark';pointer.textContent='1P';pointer.setAttribute('aria-hidden','true');
 b.append(im,pointer);b.addEventListener('click',()=>{rosterDraft=i;refreshRoster();});grid.append(b);
});
function refreshRoster(){
 const [full,field,origin,years,concept,topic,body]=profiles[rosterDraft];
 const h=ROSTER[rosterDraft];
 $('roster-name').textContent=h.name;
 $('roster-name').classList.toggle('long',h.name.length>=6);
 $('bio-field').textContent=field;
 $('bio-name').textContent=full;
 $('bio-origin').textContent=origin;
 $('bio-years').textContent=years;
 $('bio-concept').textContent=concept;
 $('bio-heading').textContent=topic;
 $('bio-heading').classList.toggle('long',topic.length>18);
 $('bio-text').textContent=body;
 $('roster-portrait').src=portrait(rosterDraft).src;
 for(const b of grid.children){
  const on=Number(b.dataset.hero)===rosterDraft;
  b.setAttribute('aria-pressed',String(on));b.tabIndex=on?0:-1;
 }
}
let rosterReturn=null;
function openRoster(forMatch,back=null,initial=fighterIDs[0]){
 for(const image of grid.querySelectorAll('img:not([src])'))image.src=image.dataset.preview;
 rosterReturn=back;rosterForMatch=forMatch;rosterDraft=initial;$('title-screen').classList.add('choosing');$('title-menu').hidden=true;$('roster-screen').hidden=false;const title=forMatch||back?'캐릭터 선택':'캐릭터 살펴보기';
 $('roster-screen').querySelector('h2').textContent=title;
 $('roster-screen').setAttribute('aria-label',title);
 $('roster-confirm').textContent=forMatch?'지도 선택하기':back?'대전 준비':'선택 완료';refreshRoster();grid.children[rosterDraft].focus();}
function closeRoster(apply){
 $('roster-screen').hidden=true;$('title-screen').classList.remove('choosing');
 if(rosterReturn){
  const back=rosterReturn;rosterReturn=null;
  back(apply?rosterDraft:null);return;
 }
 if(apply)fighterIDs[0]=rosterDraft;
 if(apply&&rosterForMatch){
  planSeries();chooseMap();return
 }
 $('title-menu').hidden=false;$(rosterForMatch?'menu-ai':'menu-custom').focus()
}
let choiceStep=0;
let aiInitials=false,aiConcept=false;
for(const b of $('ai-choice').querySelectorAll('[data-concept]'))b.onclick=()=>{
 aiConcept=b.dataset.concept==='1';formatStep(3)
};
for(const b of $('ai-choice').querySelectorAll('[data-initial]'))b.onclick=()=>{
 aiInitials=b.dataset.initial==='1';formatStep(aiKorea?2:3)
};
function formatStep(step){
 choiceStep=step;
 $('hint-delay').textContent=(aiLevel===0?3:5)+'초 후 표시';
 $('ai-heading').textContent=['문제 난이도 선택','초성 힌트','개념 힌트','AI 난이도','경기 방식 선택'][step];
 const group=['ai','initial','concept','cpu','goal'][step];
 for(const b of $('ai-choice').querySelectorAll('[data-ai],[data-initial],[data-concept],[data-cpu],[data-goal]'))b.hidden=!(group in b.dataset);
 $('ai-choice').querySelector('[data-'+group+'="'+[aiLevel,+aiInitials,+aiConcept,cpuLevel,matchGoal][step]+'"]').focus()
}
$('ai-back').onclick=()=>{if(choiceStep)return formatStep(choiceStep===3&&!aiKorea?1:choiceStep-1);$('ai-choice').hidden=true;chooseMap()};
$('ai-choice').onkeydown=e=>{
 if(e.key==='Escape'){e.stopPropagation();$('ai-back').click();return}
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();e.stopPropagation();
 const buttons=[...$('ai-choice').querySelectorAll('button:not([hidden])')];
 buttons[(buttons.indexOf(e.target)+(['ArrowUp','ArrowLeft'].includes(e.key)?buttons.length-1:1))%buttons.length].focus()
};
for(const button of $('ai-choice').querySelectorAll('[data-ai]'))button.onclick=()=>{
 aiLevel=Number(button.dataset.ai);
 warmGroup(opponents[0]);formatStep(1)
};
for(const b of $('ai-choice').querySelectorAll('[data-cpu]'))b.onclick=()=>{
 cpuLevel=Number(b.dataset.cpu);formatStep(4)
};
for(const b of $('ai-choice').querySelectorAll('[data-goal]'))b.onclick=()=>{
 matchGoal=Number(b.dataset.goal);
 $('ai-choice').hidden=true;
 $('title-screen').hidden=true;for(const el of document.querySelectorAll('main > header, main > section, main > footer, #shade, #answer'))el.inert=false;scheduleResize();startSeries(true);};
$('roster-back').addEventListener('click',()=>closeRoster(false));$('roster-confirm').addEventListener('click',()=>closeRoster(true));
grid.addEventListener('keydown',e=>{const i=Number(document.activeElement?.dataset.hero);if(!Number.isInteger(i))return;const cols=getComputedStyle(grid).gridTemplateColumns.split(" ").length;const step=cols>=ROSTER.length?1:cols;const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-step,ArrowDown:step}[e.key];if(d!==undefined){e.preventDefault();const j=(i+d+ROSTER.length)%ROSTER.length;rosterDraft=j;refreshRoster();grid.children[j].focus();}});
