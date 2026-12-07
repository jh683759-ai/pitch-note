-- =====================================================================
-- 프로 구단 운영을 아마추어 크기로: 컨디션 체크 + 세트피스 약속
--
--   match_checkins : 경기 다음 날 선수가 30초에 답하는 컨디션 체크
--                    힘든 정도(0~10, RPE) · 뛴 시간(선택) · 몸 상태 · 아픈 부위
--                    sRPE(경기 부하) = rpe × minutes. 프로 구단이 쓰는 방식 그대로, 질문만 줄였다.
--                    본인과 감독만 본다. 쓰기는 save_checkin()으로만 (내가 뛴 끝난 경기, 7일 안).
--   set_plays      : 팀의 세트피스 약속 (킥인·코너 공격/수비). 경기마다가 아니라 팀에 하나.
--                    감독이 save_set_plays()로 쓰고, 기록원·선수는 읽기만.
--
-- 기존 테이블·함수는 바꾸지 않는다 (추가형).
-- 저장은 풍부하게, 화면에는 '오늘 조심할 선수 1~2명'과 '약속 2개'만.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 컨디션 체크
-- ---------------------------------------------------------------------
create table public.match_checkins (
  match_id    uuid not null references public.matches (id) on delete cascade,
  player_id   uuid not null references public.players (id) on delete cascade,
  rpe         smallint not null check (rpe between 0 and 10),
  minutes     smallint check (minutes between 1 and 300),
  body        text not null check (body in ('good', 'ok', 'sore', 'hurt')),
  sore_parts  text[] not null default '{}'
                check (sore_parts <@ array['hamstring', 'groin', 'thigh', 'knee', 'calf', 'ankle', 'back', 'other']::text[]),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (match_id, player_id),
  -- 아픈 부위는 '뻐근함'이나 '아픔'일 때만
  check (body in ('sore', 'hurt') or cardinality(sore_parts) = 0)
);

comment on table public.match_checkins is '경기 다음 날 컨디션 체크. RPE(0~10)×뛴 분 = sRPE. 본인과 감독만 본다.';
comment on column public.match_checkins.body is 'good=좋음, ok=보통, sore=뻐근함, hurt=아픔';

create index match_checkins_player_idx on public.match_checkins (player_id, created_at desc);

create trigger match_checkins_set_updated_at
  before update on public.match_checkins
  for each row execute function public.set_updated_at();

alter table public.match_checkins enable row level security;

create policy match_checkins_self_select on public.match_checkins
  for select to authenticated
  using (player_id = (select public.my_player_id()));
create policy match_checkins_coach_select on public.match_checkins
  for select to authenticated
  using ((select public.is_coach()));

-- 쓰기는 save_checkin() (security definer)만. 테이블에 직접 쓰는 권한은 주지 않는다.
grant select on public.match_checkins to authenticated;

-- 오늘 (한국 시간)
create or replace function public.today_kst()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Seoul')::date;
$$;

-- 선수: 체크할 경기 (내가 뛴 끝난 경기 중 최근, 3일 안). 없으면 null.
--   answered: 이미 답했으면 그 답
create or replace function public.my_checkin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pid uuid := public.my_player_id();
  m record;
begin
  if pid is null then
    return null;
  end if;
  select x.id, x.played_on, x.opponent into m
  from public.matches x
  join public.match_attendance a on a.match_id = x.id and a.player_id = pid and a.status = 'played'
  where x.status = 'finished' and x.played_on between public.today_kst() - 3 and public.today_kst()
  order by x.played_on desc, x.created_at desc
  limit 1;
  if m.id is null then
    return null;
  end if;
  return jsonb_build_object(
    'match_id', m.id,
    'played_on', m.played_on,
    'opponent', m.opponent,
    'answered', (
      select jsonb_build_object('rpe', c.rpe, 'minutes', c.minutes, 'body', c.body, 'sore_parts', to_jsonb(c.sore_parts))
      from public.match_checkins c where c.match_id = m.id and c.player_id = pid
    )
  );
end;
$$;

-- 선수: 컨디션 체크 저장 (다시 누르면 고친다)
create or replace function public.save_checkin(p_match_id uuid, p_rpe smallint, p_minutes smallint, p_body text, p_parts text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := public.my_player_id();
begin
  if pid is null then
    raise exception '선수 계정만 쓸 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if not exists (
    select 1 from public.matches x
    join public.match_attendance a on a.match_id = x.id and a.player_id = pid and a.status = 'played'
    where x.id = p_match_id and x.status = 'finished' and x.played_on >= public.today_kst() - 7
  ) then
    raise exception '내가 뛴 최근 경기만 체크할 수 있습니다' using errcode = 'insufficient_privilege';
  end if;

  insert into public.match_checkins (match_id, player_id, rpe, minutes, body, sore_parts)
  values (
    p_match_id, pid, p_rpe, p_minutes, p_body,
    case when p_body in ('sore', 'hurt') then coalesce(p_parts, '{}') else '{}' end
  )
  on conflict (match_id, player_id) do update
    set rpe = excluded.rpe, minutes = excluded.minutes, body = excluded.body, sore_parts = excluded.sore_parts;
end;
$$;

-- ---------------------------------------------------------------------
-- 세트피스 약속 (팀에 하나)
-- ---------------------------------------------------------------------
create table public.set_plays (
  id          uuid primary key default gen_random_uuid(),
  -- kick_in=킥인, corner=코너, free_kick=프리킥 / attack=우리 공, defense=상대 공
  situation   text not null check (situation in ('kick_in', 'corner', 'free_kick')),
  side        text not null check (side in ('attack', 'defense')),
  title       text not null check (length(trim(title)) between 1 and 30),
  steps       text[] not null check (cardinality(steps) between 1 and 4 and array_position(steps, null) is null),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.set_plays is '팀 세트피스 약속(킥인·코너·프리킥). 경기 전 1분 확인용. 감독만 쓴다.';

create trigger set_plays_set_updated_at
  before update on public.set_plays
  for each row execute function public.set_updated_at();

alter table public.set_plays enable row level security;

create policy set_plays_team_select on public.set_plays
  for select to authenticated
  using ((select public.my_role()) in ('coach', 'recorder', 'player'));

grant select on public.set_plays to authenticated;

-- 감독: 약속 통째로 저장 (최대 4개, 한 줄 60자, 줄 4개까지)
create or replace function public.save_set_plays(p_plays jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
  v_steps text[];
begin
  if not public.is_coach() then
    raise exception '세트피스 약속은 감독만 쓸 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_plays) <> 'array' then
    raise exception '세트피스 데이터 형식이 잘못됐습니다' using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_array_length(p_plays) > 4 then
    raise exception '세트피스 약속은 4개까지예요' using errcode = 'check_violation';
  end if;

  delete from public.set_plays where true;

  for p in select value as v, ord from jsonb_array_elements(p_plays) with ordinality as t (value, ord) order by ord loop
    select coalesce(array_agg(left(trim(s), 60) order by o), '{}') into v_steps
    from jsonb_array_elements_text(coalesce(p.v -> 'steps', '[]'::jsonb)) with ordinality as x (s, o)
    where length(trim(s)) > 0;

    insert into public.set_plays (situation, side, title, steps, sort_order)
    values (p.v ->> 'situation', p.v ->> 'side', trim(p.v ->> 'title'), v_steps, (p.ord - 1)::smallint);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 권한
-- ---------------------------------------------------------------------
revoke all on function public.today_kst() from public, anon;
revoke all on function public.my_checkin() from public, anon;
revoke all on function public.save_checkin(uuid, smallint, smallint, text, text[]) from public, anon;
revoke all on function public.save_set_plays(jsonb) from public, anon;
grant execute on function public.today_kst() to authenticated;
grant execute on function public.my_checkin() to authenticated;
grant execute on function public.save_checkin(uuid, smallint, smallint, text, text[]) to authenticated;
grant execute on function public.save_set_plays(jsonb) to authenticated;
