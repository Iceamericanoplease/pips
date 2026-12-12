-- =====================================================================
-- P∞INFINITE — Supabase 데이터베이스 설정 (1회 실행)
-- 실행 위치: Supabase Dashboard → SQL Editor → New query → 전체 붙여넣기 → Run
-- 다시 실행해도 안전하도록 작성했습니다(기존 데이터는 지우지 않음).
--
-- 만드는 것
--   1) profiles     : 사용자 닉네임·역할(student/admin)
--   2) records      : 경험 기록 (사이트의 기록 객체를 data(jsonb)에 그대로 저장)
--   3) bookmarks    : 저장한 카드
--   4) reactions    : 도움이 됐어요
--   5) admin_logs   : 관리자 운영기록
--   6) clubs / club_members : 동아리(너울·WHY NOT·행아웃)와 비밀번호 인증된 동아리원
--   7) Storage 버킷 attachments (비공개, 8MB)
--   8) 가천대 메일(@gachon.ac.kr)만 가입 허용
--   9) 비로그인용 '홈 최근 공개 카드 3장' 함수
--   + 모든 표에 RLS(행 단위 권한) 적용
--
-- 권한 원칙
--   - 비로그인: 홈의 최근 공개 카드 3장만 (라이브러리·다른 카드는 로그인 필요)
--   - 로그인 학생: 본인 기록 작성·수정·삭제, 승인된 공개 기록 읽기, 저장·도움이 됐어요
--   - 동아리 활동 기록: 동아리 비밀번호로 인증한 동아리원만 작성
--   - 관리자(1명): 공개 승인·수정 요청·공개 중단만 가능
--             비공개 초안은 볼 수 없고, 기록 작성·수정·삭제·저장·도움이 됐어요 불가
--   - 첨부파일: 작성자가 공유에 동의하고 관리자가 공개 승인한 카드만 로그인 학우 누구나 내려받기
--   - 관리자 지정은 맨 아래 'SQL로만' 가능 (사이트에서 스스로 관리자가 될 수 없음, 1명만)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nickname   text not null default '' check (char_length(nickname) <= 30),
  role       text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 관리자 여부 확인 함수 (정책 안에서 사용)
-- 관리자는 1명만 둘 수 있음
create unique index if not exists profiles_single_admin on public.profiles (role) where role = 'admin';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nickname) on public.profiles to authenticated;   -- 역할(role)은 바꿀 수 없음

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or (select public.is_admin()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());


-- 가입 시: 가천대 메일 확인 + 프로필 자동 생성
create or replace function public.enforce_gachon_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or lower(new.email) not like '%@gachon.ac.kr' then
    raise exception '가천대학교 메일(@gachon.ac.kr)로만 가입할 수 있습니다.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_gachon_email on auth.users;
create trigger enforce_gachon_email
  before insert on auth.users
  for each row execute function public.enforce_gachon_email();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), split_part(new.email, '@', 1)), 30)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 이미 만들어 둔 테스트 계정에도 프로필 생성
insert into public.profiles (id, nickname)
select id, left(split_part(coalesce(email, 'user'), '@', 1), 30)
from auth.users
on conflict (id) do nothing;



-- ---------------------------------------------------------------------
-- 1-2. 동아리와 동아리원 (비밀번호 인증)
--      비밀번호는 암호화(bcrypt)해서 저장하고, 서버 함수 join_club()에서만 확인합니다.
--      사이트 코드에는 비밀번호가 들어가지 않습니다.
-- ---------------------------------------------------------------------
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.clubs (
  id            text primary key,
  name          text not null,
  password_hash text,                     -- 관리자가 맨 아래 SQL로 설정 (설정 전에는 가입 불가)
  created_at    timestamptz not null default now()
);

insert into public.clubs (id, name) values
  ('NEOUL', '너울'), ('WHY', 'WHY NOT'), ('HANGOUT', '행아웃')
on conflict (id) do update set name = excluded.name;

alter table public.clubs enable row level security;
revoke all on public.clubs from anon, authenticated;
grant select (id, name) on public.clubs to anon, authenticated;   -- 비밀번호 칸은 읽을 수 없음

drop policy if exists "clubs_read" on public.clubs;
create policy "clubs_read" on public.clubs
  for select to anon, authenticated
  using (true);

create table if not exists public.club_members (
  user_id   uuid not null references auth.users(id) on delete cascade,
  club_id   text not null references public.clubs(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

alter table public.club_members enable row level security;
revoke all on public.club_members from anon, authenticated;
grant select on public.club_members to authenticated;            -- 등록은 join_club()으로만

drop policy if exists "club_members_read_own" on public.club_members;
create policy "club_members_read_own" on public.club_members
  for select to authenticated
  using (user_id = auth.uid() or (select public.is_admin()));

-- 비밀번호 무작위 대입 방지용 기록
create table if not exists public.club_join_attempts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null,
  club_id    text not null,
  ok         boolean not null,
  created_at timestamptz not null default now()
);
alter table public.club_join_attempts enable row level security;
revoke all on public.club_join_attempts from anon, authenticated;

create or replace function public.join_club(p_club text, p_password text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash  text;
  v_fails int;
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다.';
  end if;
  if exists (select 1 from public.club_members where user_id = auth.uid() and club_id = p_club) then
    return true;                                              -- 이미 인증된 동아리원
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
    return true;
  end if;
  insert into public.club_join_attempts (user_id, club_id, ok) values (auth.uid(), p_club, false);
  return false;
end;
$$;

revoke all on function public.join_club(text, text) from public, anon;
grant execute on function public.join_club(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. records (경험 기록)
--    사이트는 { id, data } 만 보내면 됨. 나머지 칸은 아래 트리거가 data에서 채움.
-- ---------------------------------------------------------------------
create table if not exists public.records (
  id          text primary key check (id ~ '^[A-Za-z0-9_-]{2,40}$'),
  author_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  visibility  text not null default 'private' check (visibility in ('private', 'club', 'department')),
  status      text not null default 'draft'   check (status in ('draft', 'pending', 'approved', 'returned')),
  group_id    text,
  file_share  boolean not null default false,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists records_author_idx on public.records (author_id);
create index if not exists records_public_idx on public.records (status, visibility);

alter table public.records enable row level security;

-- 작성자·관리자 규칙을 DB에서 강제하는 트리거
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
                              'reviewAction', 'reviewReason', 'recordId', 'authorId'];
begin
  if tg_op = 'INSERT' then
    new.author_id := auth.uid();                       -- 작성자는 항상 로그인한 본인
    new.data := new.data - review_keys;                -- 검토 결과는 작성자가 만들 수 없음
    v_status := coalesce(new.data ->> 'status', 'draft');
    if v_status not in ('draft', 'pending') then
      v_status := 'draft';
    end if;
    new.data := jsonb_set(new.data, '{status}', to_jsonb(v_status));

  elsif v_admin and old.author_id <> auth.uid() then
    -- 관리자가 남의 기록을 처리할 때: 검토 관련 칸만 바뀌고 내용은 그대로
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
    -- 작성자 본인의 수정
    new.author_id := old.author_id;
    -- 검토 결과 칸은 비우는 것만 허용 (새로 써넣을 수 없음)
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
    if v_status in ('approved', 'returned') and v_status <> old.status then
      raise exception '승인·수정 요청 상태는 관리자만 바꿀 수 있습니다.';
    end if;
    if old.status = 'approved' and v_status = 'approved'
       and (new.data - meta_keys) is distinct from (old.data - meta_keys) then
      raise exception '공개된 기록의 내용을 바꾸면 다시 검토를 받아야 합니다.';
    end if;
  end if;

  -- data 안의 값과 표의 칸을 맞춤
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

  -- 동아리 활동 기록은 인증된 동아리원만 (작성자 기준, 동아리를 새로 지정·변경할 때)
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

drop trigger if exists records_guard on public.records;
create trigger records_guard
  before insert or update on public.records
  for each row execute function public.records_guard();

revoke all on public.records from anon, authenticated;
grant select on public.records to authenticated;           -- 비로그인은 아래 home_cards()로만
grant insert, update, delete on public.records to authenticated;

drop policy if exists "records_select" on public.records;
create policy "records_select" on public.records
  for select to authenticated
  using (
    (status = 'approved' and visibility = 'department')                         -- 학과 공개 승인
    or author_id = auth.uid()                                                   -- 본인 기록
    or (visibility = 'club' and exists (select 1 from public.club_members m     -- (이전 버전) 동아리 공유
                                        where m.user_id = auth.uid() and m.club_id = group_id))
    or ((select public.is_admin()) and status in ('pending', 'approved', 'returned') and visibility <> 'private')
  );

drop policy if exists "records_insert_own" on public.records;
create policy "records_insert_own" on public.records
  for insert to authenticated
  with check (author_id = auth.uid() and not (select public.is_admin()));   -- 관리자 계정은 기록 작성 불가

drop policy if exists "records_update_own_or_admin" on public.records;
create policy "records_update_own_or_admin" on public.records
  for update to authenticated
  using (
    (author_id = auth.uid() and not (select public.is_admin()))                 -- 작성자 본인
    or ((select public.is_admin()) and status in ('pending', 'approved', 'returned') and visibility <> 'private')  -- 관리자 검토
  )
  with check (author_id = auth.uid() or (select public.is_admin()));

drop policy if exists "records_delete_own" on public.records;
create policy "records_delete_own" on public.records
  for delete to authenticated
  using (author_id = auth.uid() and not (select public.is_admin()));   -- 작성자 본인만 (공개 승인된 기록 포함)


-- ---------------------------------------------------------------------
-- 3. bookmarks (저장한 카드) — 본인 것만
-- ---------------------------------------------------------------------
create table if not exists public.bookmarks (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_id text not null references public.records(id) on delete cascade,
  saved_at  timestamptz not null default now(),
  primary key (user_id, record_id)
);

alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

drop policy if exists "bookmarks_own" on public.bookmarks;
create policy "bookmarks_own" on public.bookmarks
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and not (select public.is_admin()));   -- 관리자는 저장 불가


-- ---------------------------------------------------------------------
-- 4. reactions (도움이 됐어요) — 개수는 누구나, 누르기는 로그인·남의 공개 카드만
-- ---------------------------------------------------------------------
create table if not exists public.reactions (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_id  text not null references public.records(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, record_id)
);

create index if not exists reactions_record_idx on public.reactions (record_id);

alter table public.reactions enable row level security;
revoke all on public.reactions from anon, authenticated;
grant select on public.reactions to authenticated;
grant insert, delete on public.reactions to authenticated;

drop policy if exists "reactions_read" on public.reactions;
create policy "reactions_read" on public.reactions
  for select to authenticated
  using (true);

drop policy if exists "reactions_insert" on public.reactions;
create policy "reactions_insert" on public.reactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and not (select public.is_admin())         -- 관리자는 누를 수 없음
    and exists (
      select 1 from public.records r
      where r.id = record_id
        and r.status = 'approved'
        and r.visibility = 'department'
        and r.author_id <> auth.uid()          -- 본인 기록에는 누를 수 없음
    )
  );

drop policy if exists "reactions_delete_own" on public.reactions;
create policy "reactions_delete_own" on public.reactions
  for delete to authenticated
  using (user_id = auth.uid());


-- ---------------------------------------------------------------------
-- 5. admin_logs (관리자 운영기록) — 관리자만
-- ---------------------------------------------------------------------
create table if not exists public.admin_logs (
  id         text primary key,
  admin_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_logs enable row level security;
revoke all on public.admin_logs from anon, authenticated;
grant select, insert on public.admin_logs to authenticated;

drop policy if exists "admin_logs_read" on public.admin_logs;
create policy "admin_logs_read" on public.admin_logs
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "admin_logs_insert" on public.admin_logs;
create policy "admin_logs_insert" on public.admin_logs
  for insert to authenticated
  with check ((select public.is_admin()) and admin_id = auth.uid());



-- ---------------------------------------------------------------------
-- 5-2. 비로그인용: 홈 화면 '최근 공개된 경험카드' 3장
--      카드에 필요한 내용만 돌려줍니다 (원본·첨부파일·작성자 계정 정보 제외).
-- ---------------------------------------------------------------------
create or replace function public.home_cards()
returns table (id text, card jsonb, reactions bigint, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id,
         jsonb_build_object(
           'recordId',     r.id,
           'title',        r.data -> 'title',
           'category',     r.data -> 'category',
           'otherCategory',r.data -> 'otherCategory',
           'year',         r.data -> 'year',
           'groupId',      r.data -> 'groupId',
           'groupName',    r.data -> 'groupName',
           'materialAuthor', r.data -> 'materialAuthor',
           'action',       r.data -> 'action',
           'situation',    r.data -> 'situation',
           'difficulty',   r.data -> 'difficulty',
           'lesson',       r.data -> 'lesson',
           'tags',         r.data -> 'tags',
           'status',       'approved',
           'visibility',   'department',
           'updatedAt',    r.data -> 'updatedAt'
         ) as card,
         (select count(*) from public.reactions x where x.record_id = r.id) as reactions,
         r.updated_at
  from public.records r
  where r.status = 'approved' and r.visibility = 'department'
  order by r.updated_at desc
  limit 3;
$$;

revoke all on function public.home_cards() from public;
grant execute on function public.home_cards() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. 첨부파일 Storage (비공개 버킷, 8MB)
--    파일 경로 규칙: {작성자 user id}/{기록 id}/{파일 id}
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('attachments', 'attachments', false, 8388608)
on conflict (id) do update set public = false, file_size_limit = 8388608;

drop policy if exists "attachments_owner_write" on storage.objects;
create policy "attachments_owner_write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "attachments_owner_update" on storage.objects;
create policy "attachments_owner_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "attachments_owner_delete" on storage.objects;
create policy "attachments_owner_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "attachments_read" on storage.objects;
create policy "attachments_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text                -- 작성자 본인
      or exists (
        select 1 from public.records r
        where r.id = (storage.foldername(name))[2]
          and r.author_id::text = (storage.foldername(name))[1]
          and (
            (r.status = 'approved' and r.visibility = 'department' and r.file_share)   -- 파일 공유 동의한 공개 카드
            or ((select public.is_admin()) and r.status in ('pending', 'approved'))   -- 검토 중인 관리자
          )
      )
    )
  );


-- =====================================================================
-- 실행 후 확인
--   Table Editor에 profiles, clubs, club_members, club_join_attempts, records,
--   bookmarks, reactions, admin_logs 8개가 보이면 성공.
--   Storage에 attachments 버킷이 보이면 성공.
--
-- 관리자 지정 (관리자가 될 사람이 사이트에서 먼저 가입한 뒤, 이메일만 바꿔서 실행)
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = '관리자메일@gachon.ac.kr');
-- 관리자 교체 (1명만 가능하므로 기존 관리자를 먼저 student로)
--   update public.profiles set role = 'student' where role = 'admin';
--
-- 동아리 비밀번호 설정 (관리자가 따로 실행 — 이 파일이나 GitHub에 실제 비밀번호를 적지 마세요)
--   update public.clubs set password_hash = extensions.crypt('여기에비밀번호', extensions.gen_salt('bf'))
--   where id = 'NEOUL';      -- 너울 / 'WHY' = WHY NOT / 'HANGOUT' = 행아웃
-- =====================================================================
