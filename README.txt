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
supabase/08_update.sql           : 지도교수(보기 전용) 역할 (07 다음에 실행, 맨 아래에 지도교수 지정 안내)
supabase/09_update.sql           : 지도교수는 Q&A 공개 질문만 보게 함 (08 다음에 실행)
supabase/10_update.sql           : 회원관리 전체 목록(이메일 가림), 지도교수 좋아요·저장 허용 (09 다음에 실행)
supabase/11_update.sql           : PIP STUDIO 동아리별 현황 숫자 (10 다음에 실행)
supabase/12_update.sql           : 운영기록에서 삭제된 대상 구분 (11 다음에 실행)
supabase/13_update.sql           : Q&A 내 질문 삭제 (08 이후에 실행. 06은 실행하지 않음)
trace-draft_요청서.md            : AI 함수(trace-draft) 담당자 전달용
supabase/functions/trace-draft/  : AI 함수 코드 (Supabase 대시보드에 붙여넣고 Deploy)
현재 캐시 버전: final43(index.html의 ?v= 값, style.css·script.js를 고치면 올리기)

[연결된 것]
- 회원가입: 가천대 메일 → 6자리 인증번호 → 닉네임·동아리 (3단계) / 로그인: 메일 + 비밀번호
- 경험 기록·첨부파일·저장·도움이 됐어요·관리자 운영기록: Supabase에 저장
- 동아리 활동 기록: 동아리 비밀번호를 확인한 동아리원만 (처음 한 번)
- PIP(AI): Edge Function "trace-draft", 로그인한 사용자만
    · 빈칸 채우기 + '자료로 알아보기' Q&A: AI 활용에 동의하고 파일을 첨부한 기록만 (최대 3개·합계 12MB)
    · 질문 받기 / 다듬기: 2단계에서 버튼을 누를 때 적은 글을 전송
    · 모델이 바쁘면(429·503) 한 번 더 시도 후 gemini-3.5-flash-lite 사용
    · 질문 받기 / 다듬기는 속도를 위해 gemini-3.5-flash-lite를 먼저 쓰고, 바쁘면 한 번 더 → 그래도 안 되면 gemini-3.5-flash
- 비로그인: HOME·ABOUT, 홈의 최신 공개 카드 3장만 (활동 추천은 로그인 후)
- 공개: 동아리원 공개는 바로, 학과 전체 공개는 관리자 승인 / 익명 선택 가능
- 공개 중단: 관리자가 동아리·학과 카드 모두 중단 가능. 중단된 카드는 동아리 공개도 검토 후 다시 공개
- 활동 추천: 위비티는 분야별 외부 링크 (주소는 script.js의 RECOMMEND_LINKS)
- 교내 활동: Edge Function "get-wind-programs"가 돌려주는 WIND 공고를 카드로 표시 (이 사이트는 읽기만 함)

[아직 브라우저에만 저장되는 것]
ASK PIP 대화, 자료 관리(메뉴 숨김), 저장한 WIND 공고(MY ARCHIVE '저장' 탭에서 확인)

[주의]
- config.js의 키는 공개돼도 되는 Publishable key입니다. Secret key / service_role 키는 넣지 마세요.
- AI API 키는 Supabase Secrets에만 두세요.
- 관리자 지정, 동아리 비밀번호 설정은 Supabase SQL Editor에서 합니다 (01 파일 맨 아래 안내).

[Supabase 설정 확인]
- Authentication: Confirm email 켜기, Confirm signup 메일 양식에 {{ .Token }}, 번호 길이 6자리
- 학생에게 메일을 보내려면 Custom SMTP 연결이 필요합니다.
