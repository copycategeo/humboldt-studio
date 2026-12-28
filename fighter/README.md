# GEO FIGHTER TEST · V087

기존 humboldt-studio 저장소의 fighter 폴더에서 게임만 빌드합니다. 홈페이지는 GitHub Pages에서 제공합니다.

- Cloudflare Workers Builds에서 humboldt-studio 저장소와 main 브랜치를 연결합니다.
- Worker 이름은 geo-fighter-class, Root directory는 fighter입니다.
- Build command는 비워 두고 Deploy command에 npx wrangler deploy를 지정합니다. wrangler.toml에서 npm run build를 실행합니다.
- Worker 설정의 Variables and Secrets에서 TEACHER_KEY를 Secret으로 등록합니다. 비밀번호는 저장소에 넣지 않습니다.
- 실제 발급 주소와 홈페이지 index.html의 GEO FIGHTER 링크가 같은지 확인합니다.
- art 폴더 안의 ZIP 네 개는 빌드할 때 자동으로 풀립니다. 변경한 이미지는 assets 폴더의 같은 경로에 추가할 수 있습니다.
- 로컬 검증은 fighter에서 npm ci 후 npm run dev로 실행합니다. public과 node_modules는 업로드하지 않습니다.
