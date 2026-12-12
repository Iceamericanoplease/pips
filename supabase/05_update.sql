-- =====================================================================
-- P∞INFINITE — 05 업데이트: Q&A 질문 공개/비공개
-- 실행: Supabase Dashboard → SQL Editor → New query → 전체 붙여넣기 → Run
-- 04를 먼저 실행한 상태에서 실행합니다. 다시 실행해도 안전합니다. 행을 지우지 않습니다.
--   공개 질문: 로그인한 모든 회원이 볼 수 있음 (기존 질문은 모두 공개로 유지)
--   비공개 질문: 작성자 본인과 관리자만 볼 수 있음
-- =====================================================================

alter table public.qa_posts
  add column if not exists is_public boolean not null default true;

drop policy if exists "qa_posts_read" on public.qa_posts;
create policy "qa_posts_read" on public.qa_posts
  for select to authenticated
  using (is_public or author_id = auth.uid() or (select public.is_admin()));
