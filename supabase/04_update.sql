-- =====================================================================
-- P∞INFINITE — 04 업데이트
-- 실행: Supabase Dashboard → SQL Editor → New query → 전체 붙여넣기 → Run
-- 01, 02, 03을 먼저 실행한 상태에서 실행합니다. 다시 실행해도 안전합니다.
-- 기존 행을 삭제하지 않습니다. 동아리 공개이면서 승인된 기록만 '검토 대기'로 바꿉니다.
--
-- 바뀌는 것
--   1) 회원가입 때 고른 동아리원/비동아리원을 profiles.member_kind에 저장
--      비동아리원(guest)은 비밀번호가 맞아도 join_club으로 동아리원이 되지 않음
--   2) 본인 계정 탈퇴 함수 delete_own_account() (관리자 계정은 거부)
--   3) 동아리 공개·학과 전체 공개는 관리자 승인 후에만 공개
--      이미 승인 없이 동아리 공개된 기록은 검토 대기로 되돌림 (행은 유지)
--   4) ASK PIP Q&A 게시판 표 qa_posts
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 동아리원 / 비동아리원
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists member_kind text;

alter table public.profiles
  drop constraint if exists profiles_member_kind_check;

alter table public.profiles
  add constraint profiles_member_kind_check
  check (member_kind is null or member_kind in ('club', 'guest'));

-- 가입을 끝낸 계정만 채운다. 3단계를 아직 안 끝낸 계정(onboarding != done)은 비워 둔다.
update public.profiles p
   set member_kind = case
     when exists (select 1 from public.club_members m where m.user_id = p.id) then 'club'
     else 'guest'
   end
 where p.member_kind is null
   and (
     exists (select 1 from public.club_members m where m.user_id = p.id)
     or exists (
       select 1 from auth.users u
       where u.id = p.id
         and coalesce(u.raw_user_meta_data ->> 'onboarding', '') = 'done'
     )
   );

-- 닉네임만 클라이언트가 고칠 수 있다. member_kind는 아래 함수로만 바뀐다.
revoke update on public.profiles from authenticated;
grant update (nickname) on public.profiles to authenticated;

create or replace function public.declare_guest()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다.';
  end if;
  select member_kind into v_kind from public.profiles where id = auth.uid();
  if v_kind = 'club' then
    raise exception '이미 동아리원으로 가입한 계정입니다.';
  end if;
  update public.profiles set member_kind = 'guest' where id = auth.uid();
end;
$$;

revoke all on function public.declare_guest() from public, anon;
grant execute on function public.declare_guest() to authenticated;

-- 비밀번호 비교는 그대로 두고, 비동아리원은 그 앞에 거절한다.
create or replace function public.join_club(p_club text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash  text;
  v_fails int;
  v_kind  text;
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다.';
  end if;
  select member_kind into v_kind from public.profiles where id = auth.uid();
  if v_kind = 'guest' then
    raise exception '학과 내 동아리 소속인만 기록을 작성할 수 있어요.';
  end if;
  if exists (select 1 from public.club_members where user_id = auth.uid() and club_id = p_club) then
    update public.profiles set member_kind = 'club' where id = auth.uid();
    return true;
  end if;
  select password_hash into v_hash from public.clubs where id = p_club;
  if not found then
    raise exception '동아리를 찾을 수 없습니다.';
  end if;
  if v_hash is null then
    raise exception '아직 이 동아리의 비밀번호가 설정되지 않았습니다. 관리자에게 문의해 주세요.';
  end if;
  select count(*) into v_fails from public.club_join_attempts
  where user_id = auth.uid() and club_id = p_club and not ok and created_at > now() - interval '10 minutes';
  if v_fails >= 5 then
    raise exception '비밀번호를 여러 번 틀렸습니다. 10분 뒤에 다시 시도해 주세요.';
  end if;
  if extensions.crypt(coalesce(p_password, ''), v_hash) = v_hash then
    insert into public.club_members (user_id, club_id) values (auth.uid(), p_club)
    on conflict do nothing;
    insert into public.club_join_attempts (user_id, club_id, ok) values (auth.uid(), p_club, true);
    update public.profiles set member_kind = 'club' where id = auth.uid();
    return true;
  end if;
  insert into public.club_join_attempts (user_id, club_id, ok) values (auth.uid(), p_club, false);
  return false;
end;
$$;

revoke all on function public.join_club(text, text) from public, anon;
grant execute on function public.join_club(text, text) to authenticated;


-- ---------------------------------------------------------------------
-- 2. 본인 계정 탈퇴
--    클라이언트(publishable key)는 auth.users를 직접 지우지 못하므로 함수로 처리한다.
--    로그인한 본인만 지우고, 관리자 계정은 거부한다.
--    profiles, records, club_members 등은 auth.users 삭제 시 함께 지워진다.
-- ---------------------------------------------------------------------
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception '로그인이 필요합니다.';
  end if;
  if public.is_admin() then
    raise exception '관리자 계정은 이 화면에서 탈퇴할 수 없습니다.';
  end if;
  begin
    delete from storage.objects
    where bucket_id = 'attachments'
      and (storage.foldername(name))[1] = v_id::text;
  exception when others then
    null;
  end;
  delete from auth.users where id = v_id;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;


-- ---------------------------------------------------------------------
-- 3. 공개 승인
--    작성자는 '승인' 상태를 새로 만들 수 없다. 동아리 공개도 관리자 승인 후 공개.
--    나만 보기(draft/private)는 지금처럼 바로 저장된다.
-- ---------------------------------------------------------------------
create or replace function public.records_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin     boolean := public.is_admin();
  v_status    text;
  v_vis       text;
  v_patch     jsonb;
  v_key       text;
  review_keys text[] := array['reviewedBy', 'reviewedAt', 'reviewComment', 'reviewAction', 'reviewReason'];
  meta_keys   text[] := array['status', 'visibility', 'updatedAt', 'aiConsent', 'attachmentAiConsent',
                              'attachmentAiFileIds', 'fileShareConsent', 'shareConsent', 'rightsConfirmed',
                              'authorVerified', 'reviewedBy', 'reviewedAt', 'reviewComment',
                              'reviewAction', 'reviewReason', 'recordId', 'authorId',
                              'passportDraft', 'held'];
begin
  if tg_op = 'INSERT' then
    new.author_id := auth.uid();
    new.data := new.data - review_keys;
    v_status := coalesce(new.data ->> 'status', 'draft');
    if v_status not in ('draft', 'pending') then
      v_status := 'draft';
    end if;
    new.data := jsonb_set(new.data, '{status}', to_jsonb(v_status));

  elsif v_admin and old.author_id <> auth.uid() then
    select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into v_patch
    from jsonb_each(new.data)
    where key = any (review_keys || array['status', 'visibility', 'fileShareConsent', 'updatedAt']);
    new.data := old.data || v_patch;
    v_status := coalesce(new.data ->> 'status', old.status);
    if v_status = 'approved' and old.status not in ('pending', 'approved') then
      raise exception '검토 대기 상태인 기록만 승인할 수 있습니다.';
    end if;
    if v_status = 'draft' and old.status <> 'draft' then
      raise exception '관리자는 기록을 초안으로 되돌릴 수 없습니다.';
    end if;
    new.author_id := old.author_id;

  else
    new.author_id := old.author_id;
    foreach v_key in array review_keys loop
      if coalesce(new.data ->> v_key, '') <> ''
         and (new.data -> v_key) is distinct from (old.data -> v_key) then
        if old.data ? v_key then
          new.data := jsonb_set(new.data, array[v_key], old.data -> v_key);
        else
          new.data := new.data - v_key;
        end if;
      end if;
    end loop;
    v_status := coalesce(new.data ->> 'status', old.status);
    if v_status = 'returned' and old.status <> 'returned' then
      raise exception '수정 요청 상태는 관리자만 바꿀 수 있습니다.';
    end if;
    if v_status = 'approved'
       and not (
         old.status = 'approved'
         and old.visibility = coalesce(new.data ->> 'visibility', old.visibility)
       ) then
      raise exception '동아리 공개와 학과 전체 공개는 관리자 승인이 필요합니다.';
    end if;
    if old.status = 'approved' and v_status = 'approved'
       and (new.data - meta_keys) is distinct from (old.data - meta_keys) then
      raise exception '공개된 기록의 내용을 바꾸면 다시 검토를 받아야 합니다.';
    end if;
  end if;

  v_vis := coalesce(new.data ->> 'visibility', 'private');
  if v_vis not in ('private', 'club', 'department') then
    v_vis := 'private';
  end if;
  if v_status = 'pending' and v_vis = 'private' then
    raise exception '공개 범위를 정한 기록만 검토를 요청할 수 있습니다.';
  end if;

  new.status     := v_status;
  new.visibility := v_vis;
  new.group_id   := nullif(new.data ->> 'groupId', '');

  if v_vis = 'club' and new.group_id is null then
    raise exception '동아리 기록만 동아리원에게 공개할 수 있습니다.';
  end if;
  if new.group_id is not null
     and (tg_op = 'INSERT' or new.group_id is distinct from old.group_id)
     and not exists (select 1 from public.club_members m
                     where m.user_id = new.author_id and m.club_id = new.group_id) then
    raise exception '동아리 비밀번호 인증을 마친 동아리원만 동아리 활동 기록을 쓸 수 있습니다.';
  end if;
  new.file_share := coalesce(new.data ->> 'fileShareConsent', '') = 'true';
  new.data := new.data || jsonb_build_object(
    'recordId',   new.id,
    'authorId',   new.author_id::text,
    'status',     new.status,
    'visibility', new.visibility
  );
  new.updated_at := now();
  return new;
end;
$$;

-- 승인 없이 동아리 공개된 기록을 검토 대기로 되돌린다. 행과 본문은 지우지 않는다.
begin;

alter table public.records disable trigger records_guard;
alter table public.records disable trigger records_require_club;

update public.records
   set status = 'pending',
       data = jsonb_set(data, '{status}', '"pending"'::jsonb)
 where visibility = 'club'
   and status = 'approved';

alter table public.records enable trigger records_guard;
alter table public.records enable trigger records_require_club;

commit;


-- ---------------------------------------------------------------------
-- 4. Q&A 게시판
--    예전 질문 코드는 브라우저에만 있었고, DB 표는 없었다.
--    학생은 질문을 올리고, 관리자만 답변을 쓴다.
-- ---------------------------------------------------------------------
create table if not exists public.qa_posts (
  id          text primary key check (id ~ '^[A-Za-z0-9_-]{2,40}$'),
  author_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nickname    text not null default '',
  body        text not null check (char_length(body) between 1 and 2000),
  answer      text not null default '' check (char_length(answer) <= 4000),
  answered_at timestamptz,
  created_at  timestamptz not null default now()
);

alter table public.qa_posts enable row level security;
revoke all on public.qa_posts from anon, authenticated;
grant select, insert, update on public.qa_posts to authenticated;

create or replace function public.qa_posts_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then
      raise exception '로그인이 필요합니다.';
    end if;
    if public.is_admin() then
      raise exception '관리자 계정은 질문을 남길 수 없습니다.';
    end if;
    new.author_id := auth.uid();
    select left(coalesce(nullif(trim(nickname), ''), '회원'), 30)
      into v_name
      from public.profiles
     where id = auth.uid();
    new.nickname := coalesce(v_name, '회원');
    new.body := trim(new.body);
    new.answer := '';
    new.answered_at := null;
    new.created_at := now();
    return new;
  end if;

  if public.is_admin() then
    new.author_id := old.author_id;
    new.nickname := old.nickname;
    new.body := old.body;
    new.created_at := old.created_at;
    new.answer := trim(coalesce(new.answer, ''));
    if new.answer = '' then
      new.answered_at := null;
    elsif new.answer is distinct from old.answer then
      new.answered_at := now();
    else
      new.answered_at := old.answered_at;
    end if;
    return new;
  end if;

  raise exception '답변은 관리자만 작성할 수 있습니다.';
end;
$$;

drop trigger if exists qa_posts_guard on public.qa_posts;
create trigger qa_posts_guard
  before insert or update on public.qa_posts
  for each row execute function public.qa_posts_guard();

drop policy if exists "qa_posts_read" on public.qa_posts;
create policy "qa_posts_read" on public.qa_posts
  for select to authenticated
  using (true);

drop policy if exists "qa_posts_insert" on public.qa_posts;
create policy "qa_posts_insert" on public.qa_posts
  for insert to authenticated
  with check (author_id = auth.uid() and not (select public.is_admin()));

drop policy if exists "qa_posts_update_admin" on public.qa_posts;
create policy "qa_posts_update_admin" on public.qa_posts
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
