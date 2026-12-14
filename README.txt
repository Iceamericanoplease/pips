P∞INFINITE — 최종본
One Record, Infinite Value.

[폴더 구성]
index.html, style.css, script.js : 사이트 전체
config.js                        : Supabase 연결 정보 (프로젝트 주소 + Publishable key)
assets/                          : PIP 그림, 로고
supabase/01_pinfinite_schema.sql : DB 표·권한 규칙 (먼저 실행)
supabase/02_update.sql           : '해당 동아리원에게만 공개' 권한 (01 다음에 실행)
supabase/03_update.sql           : 활동 유형 이름 수정, 동아리원만 기록 작성 (02 다음에 실행)
supabase/07_update.sql           : 동아리 바로 공개, 익명 공개, 운영 계정 메일 예외 (01~05 다음에 실행, 06은 없어도 됨)
trace-draft_요청서.md            : AI 함수(trace-draft) 담당자 전달용

[연결된 것]
- 회원가입: 가천대 메일 → 6자리 인증번호 → 닉네임·동아리 (3단계) / 로그인: 메일 + 비밀번호
- 경험 기록·첨부파일·저장·도움이 됐어요·관리자 운영기록: Supabase에 저장
- 동아리 활동 기록: 동아리 비밀번호를 확인한 동아리원만 (처음 한 번)
- AI 초안: Edge Function "trace-draft" (AI 활용에 동의한 기록만, 첨부파일은 최대 3개·합계 12MB까지 함께 전송)
- 비로그인: HOME·ABOUT·활동 추천, 홈의 최신 공개 카드 3장만
- 공개: 동아리원 공개는 바로, 학과 전체 공개는 관리자 승인 / 익명 선택 가능
- 공개 중단: 관리자가 동아리·학과 카드 모두 중단 가능. 중단된 카드는 동아리 공개도 검토 후 다시 공개
- 활동 추천: 위비티·WIND 외부 링크 (주소는 script.js의 RECOMMEND_LINKS)

[아직 브라우저에만 저장되는 것]
ASK PIP 대화, 자료 관리, 회원관리, 동아리 관리

[주의]
- config.js의 키는 공개돼도 되는 Publishable key입니다. Secret key / service_role 키는 넣지 마세요.
- AI API 키는 Supabase Secrets에만 두세요.
- 관리자 지정, 동아리 비밀번호 설정은 Supabase SQL Editor에서 합니다 (01 파일 맨 아래 안내).

[Supabase 설정 확인]
- Authentication: Confirm email 켜기, Confirm signup 메일 양식에 {{ .Token }}, 번호 길이 6자리
- 학생에게 메일을 보내려면 Custom SMTP 연결이 필요합니다.
