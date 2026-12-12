-- =====================================================================
-- P∞INFINITE — 02 업데이트: '해당 동아리원에게만 공개' 지원
-- 실행: Supabase Dashboard → SQL Editor → New query → 전체 붙여넣기 → Run
-- 01 파일을 먼저 실행한 상태에서 실행합니다. 다시 실행해도 안전합니다.
-- 표와 데이터는 바꾸지 않고, 권한 규칙만 바꿉니다.
--
-- 바뀌는 것
--   1) 동아리 공개는 작성자가 바로 할 수 있음 (관리자 승인 없음)
--   2) 학과 전체 공개는 지금처럼 관리자 승인이 있어야 함
--   3) 동아리 공개 기록: 같은 동아리원만 읽기·첨부파일 받기·도움이 됐어요
-- =====================================================================

-- 1. 기록 저장 규칙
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
    -- 작성자가 '승인' 상태를 만들 수 있는 것은 동아리 공개뿐
    if v_status = 'approved'
       and coalesce(new.data ->> 'visibility', 'private') <> 'club'
       and not (old.status = 'approved' and old.visibility = 'department'
                and new.data ->> 'visibility' = 'department') then
      raise exception '학과 전체 공개는 관리자 승인이 필요합니다.';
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

-- 2. 읽기: 동아리 공개는 '공유 완료'된 것만 같은 동아리원에게
drop policy if exists "records_select" on public.records;
create policy "records_select" on public.records
  for select to authenticated
  using (
    (status = 'approved' and visibility = 'department')
    or author_id = auth.uid()
    or (status = 'approved' and visibility = 'club'
        and exists (select 1 from public.club_members m
                    where m.user_id = auth.uid() and m.club_id = group_id))
    or ((select public.is_admin()) and status in ('pending', 'approved', 'returned') and visibility <> 'private')
  );

-- 3. 도움이 됐어요: 동아리 공개 기록은 같은 동아리원만
drop policy if exists "reactions_insert" on public.reactions;
create policy "reactions_insert" on public.reactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and not (select public.is_admin())
    and exists (
      select 1 from public.records r
      where r.id = record_id
        and r.status = 'approved'
        and r.author_id <> auth.uid()
        and (r.visibility = 'department'
             or (r.visibility = 'club' and exists (select 1 from public.club_members m
                                                   where m.user_id = auth.uid() and m.club_id = r.group_id)))
    )
  );

-- 4. 첨부파일: 파일 공유에 동의한 동아리 공개 기록은 같은 동아리원도 받기
drop policy if exists "attachments_read" on storage.objects;
create policy "attachments_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.records r
        where r.id = (storage.foldername(name))[2]
          and r.author_id::text = (storage.foldername(name))[1]
          and (
            (r.status = 'approved' and r.visibility = 'department' and r.file_share)
            or (r.status = 'approved' and r.visibility = 'club' and r.file_share
                and exists (select 1 from public.club_members m
                            where m.user_id = auth.uid() and m.club_id = r.group_id))
            or ((select public.is_admin()) and r.status in ('pending', 'approved'))
          )
      )
    )
  );
