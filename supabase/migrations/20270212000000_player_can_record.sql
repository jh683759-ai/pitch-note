-- =====================================================================
-- 선수 겸 기록원 (정현님 12/15): 기록원 신청을 따로 받지 않고,
-- 감독이 선수 계정에 「기록도 할 수 있음」을 켠다.
--   - 켜진 선수는 기록원과 같은 일(경기 만들기·출석·골/실점 기록과 고치기)을 한다.
--     삭제·명단·복습 노트·MVP·공유 링크는 여전히 감독만 (기록원 정책 그대로).
--   - 선수로서 보는 것(내 기록·참가 응답·소감)은 그대로.
--   - 예전 기록원 계정(status = 'recorder')도 그대로 동작한다. 데이터는 바꾸지 않는다.
-- =====================================================================

alter table public.members
  add column can_record boolean not null default false,
  add constraint members_can_record_player check (not can_record or status = 'player');

comment on column public.members.can_record is '선수 계정이 경기 기록도 할 수 있는지 (감독이 켠다). 기록원 권한과 같다.';

-- 기록원 = 예전 기록원 계정 또는 기록 권한이 켜진 선수 계정
create or replace function public.is_recorder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.user_id = (select auth.uid())
      and (m.status = 'recorder' or (m.status = 'player' and m.can_record))
  );
$$;

-- 기록한 사람 이름: 기록 권한이 있는 선수 계정도 넣는다
create or replace function public.staff_names()
returns table (user_id uuid, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.user_id, c.display_name from public.coaches c
  where public.is_coach() or public.is_recorder()
  union all
  select m.user_id, m.display_name from public.members m
  where (m.status = 'recorder' or (m.status = 'player' and m.can_record))
    and (public.is_coach() or public.is_recorder());
$$;

-- 가입은 이제 선수로만 (기록원 신청 화면을 뺐다). 예전 값은 그대로 둔다.
alter table public.members alter column wants set default 'player';
