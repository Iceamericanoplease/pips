-- =====================================================================
-- P∞INFINITE — 03 업데이트
-- 실행: Supabase Dashboard → SQL Editor → New query → 전체 붙여넣기 → Run
-- 01, 02를 먼저 실행한 상태에서 실행합니다. 다시 실행해도 안전합니다.
--
-- 바뀌는 것
--   1) 저장된 기록의 활동 유형 '학과 주체 …' → '학과 주최 …'
--   2) 동아리원만 새 기록을 쓸 수 있게 서버에서도 막기
-- =====================================================================

-- 1. 활동 유형 이름 수정
--    공개된 기록은 내용 변경이 막혀 있어서, 이 작업 동안만 검사를 끕니다.
--    (begin ~ commit 은 한 묶음이라, 중간에 실패하면 모두 원래대로 돌아갑니다.)
begin;

alter table public.records disable trigger records_guard;

update public.records
   set data = jsonb_set(data, '{category}', to_jsonb('학과 주최 및 연계 활동'::text))
 where data ->> 'category' = '학과 주체 및 연계 활동';

alter table public.records enable trigger records_guard;

commit;

-- 2. 동아리원만 기록 작성
--    동아리 비밀번호 인증 여부는 기존 records_guard 가 확인하고,
--    여기서는 '동아리 없는 기록'만 추가로 막습니다.
create or replace function public.records_require_club()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(new.data ->> 'groupId', '') = ''
     and (tg_op = 'INSERT' or coalesce(old.data ->> 'groupId', '') <> '') then
    raise exception '동아리원만 기록을 작성할 수 있어요.';
  end if;
  return new;
end;
$$;

drop trigger if exists records_require_club on public.records;
create trigger records_require_club
  before insert or update on public.records
  for each row execute function public.records_require_club();
