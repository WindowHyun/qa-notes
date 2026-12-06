# QA 실무노트 작업 규칙

새 글을 쓰기 전에 반드시 지킬 것:

1. `content/posts/`의 **모든 글(draft 포함)** 과 `content/history.json`을 전부 읽는다.
2. 이전 글과 제목만 바꾼 같은 주제, 같은 핵심 설명, 같은 예시를 쓰지 않는다. 번호, topicId, 제목, 공개일은 모두 새 값이어야 한다.
3. 글을 추가하거나 삭제하면 `content/history.json`도 같이 고친다. 삭제·비공개한 글의 topicId는 지우지 않고 `status`만 바꾼다.
4. 경계값 분석은 1번 글 전용이다.
5. 실제 회사·고객사 사례는 쓰지 않는다. 가상 예시만 쓰고, 숫자와 계산은 `tests/facts.test.ts`에 확인을 추가한다.
6. 새 글은 `draft: true`로 만든다. `false`로 바꾸는 것은 사람이 검토한 뒤의 일이다.
7. 끝나면 `npm run validate`와 `npm test`를 실행한다.

그 외:

- 비밀값(토큰, 키)을 코드나 설정 파일에 넣지 않는다. 외부 AI API는 쓰지 않는다.
- 공개 전 글의 카드·영상·내용이 `dist/`에 들어가면 안 된다 (`scripts/postbuild.ts`가 검사한다).
- 저장소 생성과 push는 사용자에게 확인받고 한다.
