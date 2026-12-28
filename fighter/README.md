# GEO FIGHTER TEST · V089

기존 humboldt-studio 저장소의 fighter 폴더에서 게임만 빌드합니다. 홈페이지는 GitHub Pages에서 제공합니다.

- Cloudflare Workers Builds에서 humboldt-studio 저장소와 main 브랜치를 연결합니다.
- Worker 이름은 geo-fighter-class, Root directory는 fighter입니다.
- Build command는 비워 두고 Deploy command에 npx wrangler deploy를 지정합니다. wrangler.toml에서 npm run build를 실행합니다.
- 교실은 누구나 만들 수 있습니다. 기존 교사용 비밀번호는 사용하지 않습니다.
- 인터넷에 보이는 같은 IP에서 최근 10분간 교실을 최대 5개 만들 수 있습니다. 학교 공유망에서는 한 교실 안의 대전방 50개를 활용하세요.
- 최초 코드 입장이나 개설자의 참가하기 전에는 10분이 지나면 정리됩니다. QR 표시와 개설자의 관전 메뉴 열기는 입장으로 계산하지 않습니다.
- 교실은 개설 2시간 후 종료됩니다. 개설한 탭을 유지해야 직접 종료할 수 있습니다.
- v1 마이그레이션을 유지한 상태로 v2에서 생성 제한용 Durable Object가 자동으로 추가됩니다.
- 실제 발급 주소와 홈페이지 index.html의 GEO FIGHTER 링크가 같은지 확인합니다.
- art 폴더 안의 ZIP 네 개는 빌드할 때 자동으로 풀립니다. 변경한 이미지는 assets 폴더의 같은 경로에 추가할 수 있습니다.
- 로컬 검증은 fighter에서 npm ci 후 npm run dev로 실행합니다. public과 node_modules는 업로드하지 않습니다.

## 공개 대전

원격 대전 → 온라인 대전에서 코드 없이 입장합니다. 공개 대기실의 50개 방은 교실별 방과 분리됩니다. 입장 시 부여된 PLAYER 번호는 대기실을 나가거나 재접속하면 달라질 수 있습니다. 서버에서는 참가자 이름과 학급 정보를 받지 않고 공개 대전용 임시 번호만 표시합니다. 공개 대기실 연결은 최대 2시간입니다.
기존 v1 및 v2를 유지하고 v3에서 PublicPlay를 추가합니다. 공개 대기실은 한 Durable Object에서 관리하며 대규모 동시 접속은 별도 검증이 필요합니다.
