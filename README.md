# QA 실무노트

QA 용어와 테스트 기법을 **기획자 시점**과 **개발자 시점**으로 하루 하나씩 풀어 쓰는 블로그입니다.
Vite + React + TypeScript 정적 사이트이고, GitHub Actions가 매일 한국 시간 오전 8시 17분 무렵에 그날 공개일이 된 글을 만들어 GitHub Pages에 올립니다. 외부 AI API는 쓰지 않습니다.

## 한눈에 보기

| 하는 일 | 어디서 |
| --- | --- |
| 글 데이터 | `content/posts/001.json` … |
| 글 이력(삭제한 글 포함) | `content/history.json` |
| 직접 올리는 영상 | `content/videos/*.mp4` |
| 사이트 설정(작성자, 포트폴리오, 통계, 검색 등록) | `site.config.json` |
| 검사·생성·빌드 스크립트 | `scripts/` |
| 자동화 | `.github/workflows/publish.yml` |

공개 조건은 **`draft: false` 이고 `publishDate`(한국 날짜)가 오늘 이전이거나 오늘인 글**입니다. 새 글은 `draft: true` 초안으로 시작하고, 검토 후 `false`로 바꾼 글만 공개됩니다. 공개일은 2026-12-05부터 하루 1개씩이고, 지금 있는 글(1~29번)은 모두 검토를 마쳐 `false`입니다.

## 준비물 (내 컴퓨터)

- Node.js 22 이상, Python 3.12 이상, `pip install -r requirements.txt` (Pillow)
- `ffmpeg`, `ffprobe` (Windows: `winget install Gyan.FFmpeg`)
- 글꼴 Noto Sans CJK KR (Linux: `fonts-noto-cjk`). Windows에는 `Noto Sans KR`이 있으면 대신 씁니다. 다른 곳에 있으면 `FONT_REGULAR`, `FONT_BOLD` 환경변수로 경로를 알려 주세요.

```powershell
npm ci
npm test
npm run validate
```

## 새 글 추가

1. `content/posts/` 의 **모든 글(draft 포함)** 과 `content/history.json` 을 읽고, 겹치는 주제·설명·예시가 없는지 확인합니다. (`CLAUDE.md` 에도 같은 규칙이 있습니다.)
2. 마지막 글을 복사해 `008.json` 처럼 번호를 이어 새 파일을 만들고 내용을 씁니다. `no`, `topicId`, `title`, `publishDate` 는 모두 이전 글과 달라야 합니다. 새 글은 `"draft": true` 로 시작합니다.
3. `content/history.json` 에 같은 번호의 항목을 추가합니다. 글을 지우거나 비공개로 돌려도 항목은 지우지 말고 `status` 만 `deleted` / `unpublished` 로 바꿉니다. 이 기록이 있어야 같은 topicId 를 다시 쓰는 실수를 막을 수 있습니다.
4. 예시에 계산이 있으면 `tests/facts.test.ts` 에 확인을 추가합니다. 실제 회사·고객사 사례는 쓰지 않고 가상 예시만 씁니다.
5. `npm run validate` 와 `npm test` 를 실행합니다.

글 필드: `no`, `topicId`, `publishDate`, `category`, `series{id,name}`, `draft`, `title`, `definition`, `usage`, `exampleHeaders`, `examples`(3~5행), `checkPoints`(2~3개), `plannerRoles`(2개), `developerRoles`(2개), `explanation`(문장 5~8개 배열), `hashtags`(5개 이하), `video`(선택). 길이 제한은 `schema/post.schema.json` 에 있습니다. 카드 2장에 글이 들어가도록 만든 제한입니다.

### 검사가 막는 것

`npm run validate` 는 아래 중 하나라도 걸리면 실패하고, Actions 에서는 빌드와 배포가 멈춥니다.

- JSON 스키마 위반, 파일 이름과 번호 불일치, 존재하지 않는 날짜
- 번호·topicId·제목·공개일 중복 (제목은 공백·기호·대소문자를 무시하고 비교)
- `history.json` 에 없는 글, 삭제된 글의 topicId·제목 재사용
- 경계값 분석 topicId 를 1번 외 글에 사용
- **본문·예시 유사도 의심**: 두 파일 이름과 점수를 보여 줍니다.
- 직접 올린 영상의 파일 없음, 20MB 초과, MP4·H.264·yuv420p 아님

유사도가 걸렸는데 정말 다른 글이면, 메시지에 나온 한 줄을 `content/similarity-approved.json` 배열에 넣어 승인합니다. 승인한 뒤 두 글이 더 비슷해지면(점수가 0.05 넘게 오르면) 다시 막힙니다. 기준값은 `scripts/lib/check.ts` 의 `THRESHOLD` 이고, `npm run validate -- --scores` 로 모든 쌍의 점수를 볼 수 있습니다. (지금 7개 글의 최고 점수는 본문 0.11, 예시 0.03, 기준은 0.25 / 0.3 입니다.)

## 검토하고 공개하기

1. `npm run review` 를 실행합니다. 검사 → 카드·영상 생성(초안 포함) → 개발 서버 순서로 진행되고, 초안에는 "초안" 표시가 붙습니다. 주소는 터미널에 나옵니다.
2. 카드, 영상, 예시 계산, 문장을 확인합니다. `generated/posts/001/` 에서 카드 PNG·영상 파일을 바로 볼 수도 있습니다.
3. 괜찮으면 해당 글의 `draft` 를 `false` 로 바꾸고 커밋·push 합니다.
4. push 하면 Actions 가 **검사·생성·빌드만** 하고 배포는 하지 않습니다. 공개 당일이 아니라 바로 오류를 알 수 있게 하려는 것입니다.
5. 배포는 매일 예약 실행(또는 Actions 탭 → publish → Run workflow)에서 일어납니다.

**주의**: 오늘 날짜보다 `publishDate` 가 이전인 글은 `draft: false` 로 바꾸는 즉시 다음 배포 때 한꺼번에 공개됩니다. 하루 1개씩 올리려면 검토하면서 공개일도 앞으로 고쳐 주세요.

공개 전 글은 화면 데이터, 카드, 영상, 정적 HTML, sitemap, RSS 어디에도 들어가지 않습니다. `scripts/postbuild.ts` 가 빌드 끝에 `dist/` 를 훑어서 공개 전 글의 흔적이 있으면 실패시킵니다. 다만 **저장소가 공개(public)면 `content/posts/*.json` 초안 파일은 누구나 볼 수 있습니다.** 무료 계정은 비공개 저장소에서 Pages 를 쓸 수 없으니, 초안을 숨기려면 요금제나 별도 보관 방법이 필요합니다.

## 영상

모든 글의 상세 화면에는 카드 2장과 영상이 나옵니다.

- **기본**: 자동 생성한 영상(1080×1920, 30fps, 약 19초, 무음, H.264 yuv420p, 1장 10초 → 2장 9초, 요소가 차례로 떠오름). 카드와 같은 파일에서 만들어서 내용이 같습니다.
- **직접 올린 영상으로 교체**: MP4 를 `content/videos/` 에 넣고 글에 한 줄 추가합니다. 되돌리려면 이 줄을 지웁니다.

  ```json
  "video": "content/videos/my-demo.mp4"
  ```

  권장은 H.264 MP4(yuv420p), 파일당 20MB 이하입니다. 휴대폰 영상은 이렇게 변환하면 맞습니다.

  ```powershell
  ffmpeg -i input.mov -c:v libx264 -pix_fmt yuv420p -crf 26 -movflags +faststart -an my-demo.mp4
  ```

- 화면에서는 `controls muted playsInline` 이 적용되고, 자동 재생하지 않으며, poster 는 카드 첫 장입니다.
- 영상 생성이나 검사가 실패하면 Actions 가 실패해서 배포가 멈춥니다. (이전 사이트는 그대로 남습니다.)
- 생성물은 `generated/` 에 글별 해시로 캐시됩니다. 글이나 `scripts/make_assets.py` 가 바뀐 글만 다시 만들고, 다시 실행해도 같은 결과가 나옵니다.

## GitHub 설정과 자동화

처음 한 번:

1. 저장소를 만들고 push 합니다. (이 프로젝트를 만든 쪽은 저장소 생성과 push 를 대신 하지 않습니다.)
2. Settings → Pages → Build and deployment → Source 를 **GitHub Actions** 로 바꿉니다.
3. Actions 탭에서 publish 워크플로를 수동 실행해 첫 배포를 확인합니다.

주소는 워크플로가 저장소 이름에서 알아서 정합니다 (`https://<계정>.github.io/<저장소>/`, 저장소 이름이 `<계정>.github.io` 면 루트). 커스텀 도메인을 쓰려면 Settings → Secrets and variables → Actions → **Variables** 에 `SITE_URL` (예: `https://blog.example.com`) 을 추가합니다. Vite 의 base 경로와 canonical·OG·sitemap 주소가 모두 이 값에서 나옵니다.

### 워크플로가 하는 일

| 실행 조건 | 하는 일 |
| --- | --- |
| 매일 `23:17 UTC` (한국 시간 08:17) | 검사 → 테스트 → 생성 → 빌드 → 배포, 재고 확인 |
| 수동 실행 | 위와 같음 |
| `main` 에 push | 검사 → 테스트 → 생성 → 빌드 (배포 없음) |

- GitHub 의 예약 실행은 **몇 분에서 길게는 한 시간 이상 늦어질 수 있습니다.** 정각에 올라간다고 기대하지 마세요.
- 같은 날 몇 번 실행해도 같은 글 목록이 나오고 중복은 생기지 않습니다. 배포는 한 번에 하나씩만 실행됩니다 (`concurrency`).
- 사용하는 권한은 잡마다 최소한입니다: 빌드 `contents: read`, 배포 `pages: write` + `id-token: write`, 알림 `issues: write` + `actions: read`, 예약 유지 `actions: write`. 비밀값은 코드에 없습니다.

### 재고 알림

배포가 성공하면 **검토를 마쳤지만(`draft: false`) 아직 공개일이 오지 않은 글**의 수를 셉니다. 7개 이하면 `low-stock` 라벨 이슈를 만듭니다. 열린 이슈가 있으면 매일 새로 쓰지 않고 그대로 둡니다. 처음에는 검토 완료 글이 0개라 첫 실행 때 이슈가 생기는 게 정상입니다.

### 실패 알림

검사, 테스트, 생성, 빌드, 배포 어느 단계든 실패하면 `pipeline-failure` 라벨 이슈가 만들어집니다. 이슈에는 **실패한 잡과 단계 이름**, **실행 로그 링크**가 들어갑니다. 같은 라벨의 열린 이슈가 이미 있으면 새로 만들지 않고 댓글을 추가합니다. 원인을 고친 뒤 이슈를 닫으세요.

**알림이 못 잡는 경우**: 예약 실행이 **아예 시작되지 않은 날**은 실패한 실행 자체가 없어서 알림도 오지 않습니다. 예약이 꺼졌거나 GitHub 가 실행을 건너뛴 경우입니다. 그래서 가끔(예: 주 1번) Actions 탭에서 최근 실행이 있는지, 사이트의 RSS 최신 글이 오늘 것인지 눈으로 확인해야 합니다.

**알림 시험(첫 배포 직후 한 번 해 보세요)**: 새 브랜치에서 `content/posts/` 에 일부러 중복 글(예: 3번을 복사해 제목만 바꾼 글)을 넣고 push 한 다음, Actions 에서 그 브랜치로 publish 를 수동 실행합니다. 검사 단계에서 멈추므로 배포는 일어나지 않고, 알림 이슈만 생겨야 합니다. 시험이 끝나면 이슈를 닫고 브랜치를 지웁니다.

### 예약 워크플로가 꺼지는 조건과 대처

- **60일 동안 저장소 활동이 없으면** GitHub 가 공개 저장소의 예약 실행을 자동으로 비활성화합니다. 검토한 글을 한꺼번에 많이 올려 두고 두 달 넘게 push 하지 않으면 재고가 남아 있어도 멈출 수 있습니다.
- 워크플로에는 `keepalive` 잡이 있어서 예약 실행 때마다 스스로 다시 켜는 API 를 호출해 이 시계를 되돌리려 합니다. **이것이 실제로 60일 시계를 되돌리는지는 이 저장소에서 아직 확인하지 못했습니다.** 두 달 뒤에 Actions 탭에서 꺼지지 않았는지 꼭 확인하세요.
- 예약 실행은 **기본 브랜치**의 워크플로 파일만 읽습니다. 브랜치 이름을 바꾸거나 파일을 옮기면 멈춥니다.
- 꺼져 있으면: Actions 탭 → publish → "Enable workflow" 를 누르고, 수동 실행으로 한 번 돌려 봅니다. 어떤 push 든 활동으로 쳐 주므로 작은 커밋을 올려도 됩니다.
- 저장소를 비공개로 바꾸거나 계정에서 Actions 가 제한되어도 멈춥니다.

## Pages 용량 한도

GitHub 공식 문서([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))의 한도입니다. 바뀔 수 있으니 가끔 다시 확인하세요.

| 항목 | 한도 |
| --- | --- |
| 배포된 사이트 크기 | **1GB 이하** |
| 대역폭 | 월 100GB (소프트 한도) |
| 배포 시간 | 10분을 넘으면 실패 |
| 빌드 횟수 | 시간당 10회 (소프트, Actions 로 배포하면 적용되지 않음) |

이 프로젝트에서 직접 재 본 값: 자동 생성물은 **글 1개당 약 0.65~0.75MB** (카드 2장 약 75KB, 썸네일·OG 약 90KB, 영상 약 0.4~0.55MB)입니다. 자동 영상만 쓰면 1GB 안에 **약 1,400개**, 하루 1개로 3년 넘게 들어갑니다. 직접 올린 영상은 최대 20MB 이므로 하나만 올려도 이 계산이 크게 달라집니다. 가능하면 5MB 안쪽으로 줄여서 올리세요.

빌드는 배포 크기를 매번 출력하고, **800MB 를 넘으면 경고, 950MB 를 넘으면 실패**합니다. 한도에 가까워지면 오래된 글의 직접 올린 영상을 줄이거나, 자동 영상으로 되돌리세요.

## 방문 통계 (GoatCounter)

쿠키 없는 [GoatCounter](https://www.goatcounter.com) 를 씁니다. 이 문서를 쓰면서 약관과 개인정보 안내를 읽고 정리한 내용입니다.

- 호스팅 서비스는 "합리적인 공개 사용" 범위에서 무료이고 개인 웹사이트는 괜찮다고 되어 있습니다. 월 페이지뷰의 숫자 상한은 약관에 없습니다. 약관에는 "현재 무료"라고 되어 있고, 변경은 최소 2주 전에 이메일로 알립니다. 가입에는 이메일이 필요합니다.
- 개인정보 안내에 따르면 방문자 브라우저에 쿠키나 localStorage 를 저장하지 않고, IP 와 전체 User-Agent 도 저장하지 않습니다.
- 동의 배너가 필요 없다는 판단은 운영자 본인의 해석이며 법률 자문이 아닙니다. 서버는 핀란드·독일에 있어서, 국외 이전 고지가 필요한지는 직접 판단하세요.
- 광고 차단기가 막으면 그 방문은 집계되지 않습니다.

사용법: GoatCounter 에 가입해 사이트 코드(주소 앞부분, 예: `myblog`)를 만들고 `site.config.json` 의 `goatcounterCode` 에 적습니다. **비워 두면 통계 스크립트는 로드되지 않습니다.** 사이트 코드는 비밀값이 아닙니다.

- 첫 화면과 화면 이동(글 → 글)을 모두 집계합니다. 검색어(`?q=`)는 보내지 않습니다.
- `localhost`, `127.0.0.1` 등 로컬 접속과 개발 모드는 집계하지 않습니다.
- 내 접속을 운영 사이트에서도 빼려면 GoatCounter 설정의 "Ignore IPs" 에 내 IP 를 넣거나, 사이트 주소 뒤에 `#toggle-goatcounter` 를 붙여 한 번 열어 보세요.
- 이 연동은 실제 사이트 코드로 실행해 본 적이 없습니다. 코드를 넣은 뒤 대시보드에 첫 방문이 찍히는지 확인하세요.

## 검색 노출

글마다 고유 주소(`/posts/001/`)와 미리 만든 정적 HTML 이 있어서 새로고침해도 404 가 나지 않고, 자바스크립트를 실행하지 않는 크롤러도 본문을 읽을 수 있습니다. 글마다 `title`, `description`, `canonical`, OG·Twitter 태그가 들어가고, OG 이미지는 카드 첫 장을 쓴 1200×630 JPG 입니다. 공개된 글만 `sitemap.xml` 과 `rss.xml` 에 들어갑니다.

### robots.txt 의 위치와 한계

- 크롤러는 **도메인 루트**의 `/robots.txt` 만 읽습니다. 프로젝트 사이트 주소(`계정.github.io/저장소/`)에 올라가는 `저장소/robots.txt` 는 **무시됩니다.** 효과가 있으려면 사용자 사이트(`계정.github.io` 저장소)나 커스텀 도메인이어야 합니다. 이 빌드는 그래도 `Sitemap:` 줄이 들어간 `robots.txt` 를 만들어 둡니다.
- `robots.txt` 는 크롤링을 요청할 뿐 색인에서 지우는 장치가 아닙니다. 공개 전 글을 숨기는 것은 `robots.txt` 가 아니라 **배포하지 않는 것**으로 해결합니다.
- 알 수 없는 주소에는 `404.html`(noindex)이 나갑니다.

### Google Search Console

1. [Search Console](https://search.google.com/search-console) → 속성 추가 → **URL 접두어** 에 사이트 주소(끝의 `/` 까지, 예: `https://계정.github.io/저장소/`)를 넣습니다. 프로젝트 사이트는 DNS 를 가질 수 없어 "도메인" 속성은 못 씁니다.
2. 소유권 확인에서 **HTML 태그**를 고르고, `content="..."` 안의 값만 복사해 `site.config.json` 의 `googleSiteVerification` 에 넣습니다. 배포한 뒤 "확인"을 누릅니다. (태그는 모든 정적 페이지의 `<head>` 에 들어갑니다.)
3. 왼쪽 메뉴 Sitemaps → `sitemap.xml` 을 제출합니다.

### 네이버 서치어드바이저

1. [서치어드바이저](https://searchadvisor.naver.com) → 웹마스터 도구 → 사이트 등록에 주소를 넣습니다.
2. 소유 확인에서 **HTML 태그**를 고르고, 값만 `site.config.json` 의 `naverSiteVerification` 에 넣은 뒤 배포하고 확인을 누릅니다.
3. 요청 → 사이트맵 제출에 `sitemap.xml`, RSS 제출에 `rss.xml` 을 넣습니다. 검증 → robots.txt 에서 규칙을 확인할 수 있습니다.

**확인하지 못한 점**: 서치어드바이저가 `계정.github.io/저장소/` 처럼 **경로가 붙은 주소**를 사이트로 받아 주는지, 소유 확인 태그를 사이트 첫 화면에서만 찾는지는 공식 문서로 확인하지 못했습니다. 블로그 글들의 설명도 서로 다릅니다. 등록이 거절되면 사용자 사이트(`계정.github.io` 이름의 저장소)나 커스텀 도메인으로 옮기는 것이 가장 확실합니다. 화면의 메뉴 이름은 바뀔 수 있습니다.

## 소개 페이지와 개인정보

작성자 이름, 소개, 포트폴리오 링크는 `site.config.json` 에서 채웁니다. 비어 있으면 화면에는 "준비 중" 자리표시만 나가고, 이름이나 연락처를 지어내지 않습니다. 소개 페이지의 "블로그를 만든 이유"와 "다루는 주제" 문구는 기본 초안이니 본인 말로 고치세요.

## 로컬 확인

```powershell
npm run review                      # 검사 + 초안 포함 영상 생성 + 개발 서버
npm run build                       # 공개 대상만 빌드 (SITE_URL 을 주면 그 주소 기준)
$env:SITE_URL = 'http://localhost:4173/blog'; npm run build; npm run preview
```

- 새로고침 확인: 빌드 후 `npm run preview` 로 열고 `/posts/001/` 에서 새로고침해 봅니다.
- 휴대폰 확인: 같은 와이파이에서 `npm run preview -- --host` 로 열고 휴대폰으로 접속해 영상 재생(소리 꺼짐, 재생 버튼, 전체 화면)을 눈으로 확인합니다. 데스크톱 브라우저의 모바일 모드로는 실제 기기와 같다고 보장할 수 없습니다.
- 빌드 환경변수 `BUILD_DATE=2026-12-07`(YYYY-MM-DD)을 주면 그 한국 날짜 기준으로 공개 대상을 정합니다. 날짜 필터 시험용입니다. `CONTENT_DIR` 로 다른 `content` 폴더를 가리킬 수도 있습니다.

## 문제 해결

| 증상 | 확인할 것 |
| --- | --- |
| `글자가 영역을 넘칩니다` | 메시지의 글 번호·요소의 문장을 줄입니다. 글자 크기는 자동으로 줄어들지만 한계가 있습니다. |
| `유사 의심` | 두 파일 이름과 점수를 보고, 정말 다른 글이면 `similarity-approved.json` 에 승인 줄을 넣습니다. |
| `history.json 에 N번이 없습니다` | `content/history.json` 에 항목을 추가합니다. |
| `ffprobe가 없어…` | ffmpeg 를 설치합니다. |
| `Noto Sans CJK KR 글꼴을 찾지 못했습니다` | 글꼴을 설치하거나 `FONT_REGULAR`, `FONT_BOLD` 를 지정합니다. |
| 공개 전 글이 배포물에 섞였습니다 | `--drafts` 로 만든 데이터가 섞였는지 확인합니다. `npm run build` 로 다시 만듭니다. |
