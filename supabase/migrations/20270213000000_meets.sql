-- =====================================================================
-- 정기 모임 투표 (정현님 12/24): 격주 평일 1회 + 주말 1회.
-- 투표가 때맞춰 저절로 열리고, 마감되면 인원수로 결과가 저절로 정해진다.
--
--   meet_settings : 인원 기준 한 줄 (자체전 / 훈련 / 모자랄 때)
--   meet_series   : 평일·주말 정기 일정 (첫 날짜부터 14일마다)
--   meets         : 투표 하나 = 모임 하나. result가 비면 투표 중
--   meet_votes    : 선수 답 (참여 / 미참여)
--   meet_push_subs, meet_notices, meet_cron_secret : 휴대폰 알림
--
-- 추가형: 기존 표·함수·데이터는 하나도 바꾸지 않는다. 경기(matches)·참가 응답(match_rsvp)과도 이어지지 않는다.
-- 표는 직접 못 읽고 못 쓴다. 아래 함수로만 드나든다 (선수에게 다른 선수의 답이 새지 않게).
-- 여는 일·정하는 일은 sync_meets()가 한다: 화면을 열 때와 하루 한 번 알림 작업 때 불리고, 언제 불려도 결과가 같다.
-- =====================================================================

create table public.meet_settings (
  id          boolean primary key default true check (id),
  min_match   smallint not null default 10 check (min_match between 2 and 40),
  min_train   smallint not null default 6 check (min_train between 1 and 39),
  low_action  text not null default 'find' check (low_action in ('find', 'cancel')),
  open_days   smallint not null default 7 check (open_days between 3 and 13),
  updated_at  timestamptz not null default now(),
  check (min_match > min_train)
);
comment on table public.meet_settings is '정기 모임 인원 기준 한 줄. min_match명 이상 자체전, min_train명 이상 훈련, 그 아래는 low_action';
insert into public.meet_settings (id) values (true);

create table public.meet_series (
  slot        text primary key check (slot in ('weekday', 'weekend')),
  is_active   boolean not null default false,
  first_on    date not null,
  start_time  time not null,
  venue       text check (length(venue) <= 60),
  updated_at  timestamptz not null default now(),
  check ((slot = 'weekend') = (extract(dow from first_on) in (0, 6)))
);
comment on table public.meet_series is '정기 일정. first_on부터 14일마다';

create table public.meets (
  id          uuid primary key default gen_random_uuid(),
  slot        text not null check (slot in ('weekday', 'weekend')),
  meet_on     date not null,
  start_time  time not null,
  venue       text,
  opens_on    date not null,
  guests      smallint not null default 0 check (guests between 0 and 20),
  result      text check (result in ('match', 'train', 'game', 'find', 'cancel')),
  headcount   smallint,
  decided_at  timestamptz,
  decided_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (slot, meet_on)
);
comment on column public.meets.result is 'null=투표 중, match=자체전, train=훈련, game=다른 팀과 경기, find=상대 찾는 중, cancel=취소';
comment on column public.meets.decided_by is '감독이 직접 정했으면 그 사람, 인원수로 저절로 정해졌으면 null';
create index meets_on_idx on public.meets (meet_on desc);

create table public.meet_votes (
  meet_id     uuid not null references public.meets (id) on delete cascade,
  player_id   uuid not null references public.players (id) on delete cascade,
  answer      text not null check (answer in ('yes', 'no')),
  answered_by uuid,
  updated_at  timestamptz not null default now(),
  primary key (meet_id, player_id)
);

create table public.meet_push_subs (
  endpoint    text primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  p256dh      text not null check (length(p256dh) between 40 and 200),
  auth        text not null check (length(auth) between 10 and 100),
  created_at  timestamptz not null default now()
);
create index meet_push_subs_user_idx on public.meet_push_subs (user_id);

create table public.meet_notices (
  meet_id     uuid not null references public.meets (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('open', 'remind', 'last', 'result')),
  sent_at     timestamptz not null default now(),
  primary key (meet_id, user_id, kind)
);
comment on table public.meet_notices is '보낸 알림. 같은 알림을 두 번 보내지 않게';

create table public.meet_cron_secret (
  id          boolean primary key default true check (id),
  sha256      text not null check (sha256 ~ '^[0-9a-f]{64}$')
);
comment on table public.meet_cron_secret is '알림 작업만 아는 비밀값(Vercel CRON_SECRET)의 sha256. 비어 있으면 알림 함수가 아무에게도 안 열린다';

alter table public.meet_settings enable row level security;
alter table public.meet_series enable row level security;
alter table public.meets enable row level security;
alter table public.meet_votes enable row level security;
alter table public.meet_push_subs enable row level security;
alter table public.meet_notices enable row level security;
alter table public.meet_cron_secret enable row level security;
-- Supabase는 새 표에 기본 권한을 줄 수 있다. 정책이 없어 이미 막혀 있지만 권한도 거둔다.
revoke all on public.meet_settings, public.meet_series, public.meets, public.meet_votes,
  public.meet_push_subs, public.meet_notices, public.meet_cron_secret from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 안에서만 쓰는 함수
-- ---------------------------------------------------------------------
create function public.meet_today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 투표 마감: 모임 전날 저녁 6시 (한국 시간)
create function public.meet_closes_at(p_on date)
returns timestamptz language sql stable set search_path = ''
as $$ select ((p_on - 1) + time '18:00') at time zone 'Asia/Seoul' $$;

create function public.meet_headcount(p_meet_id uuid)
returns integer language sql stable security definer set search_path = ''
as $$
  select m.guests + (
    select count(*)::int from public.meet_votes v join public.players p on p.id = v.player_id
    where v.meet_id = m.id and v.answer = 'yes' and p.is_active
  )
  from public.meets m where m.id = p_meet_id;
$$;

create function public.sync_meets()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 1. 마감된 투표: 인원수로 정한다
  update public.meets m
  set headcount = c.n,
      result = case when c.n >= s.min_match then 'match' when c.n >= s.min_train then 'train' else s.low_action end,
      decided_at = now()
  from public.meet_settings s, (
    select x.id, public.meet_headcount(x.id) as n from public.meets x
    where x.result is null and now() >= public.meet_closes_at(x.meet_on)
  ) c
  where m.id = c.id and m.result is null;

  -- 2. 열 때가 된 투표를 연다 (이미 있거나 마감이 지난 날짜는 건너뛴다)
  insert into public.meets (slot, meet_on, start_time, venue, opens_on)
  select r.slot, d.day, r.start_time, r.venue, public.meet_today()
  from public.meet_series r
  cross join public.meet_settings s
  cross join lateral (
    select public.meet_today() + g as day from generate_series(0, s.open_days) as g
  ) d
  where r.is_active and d.day >= r.first_on and (d.day - r.first_on) % 14 = 0
    and now() < public.meet_closes_at(d.day)
  on conflict (slot, meet_on) do nothing;
end;
$$;

-- ---------------------------------------------------------------------
-- 화면이 읽는 것. 선수에게는 인원수와 자기 답만, 감독에게는 선수별 답까지.
-- ---------------------------------------------------------------------
create function public.get_meets()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  coach boolean := public.is_coach();
  pid uuid := public.my_player_id();
begin
  if not coach and pid is null then
    raise exception '감독과 선수만 볼 수 있어요' using errcode = 'insufficient_privilege';
  end if;
  perform public.sync_meets();

  return jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' - 'updated_at' from public.meet_settings s),
    'series', case when coach then coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', r.slot, 'is_active', r.is_active, 'first_on', r.first_on,
        'start_time', to_char(r.start_time, 'HH24:MI'), 'venue', r.venue) order by r.slot)
      from public.meet_series r), '[]'::jsonb) end,
    'meets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'slot', m.slot, 'meet_on', m.meet_on, 'start_time', to_char(m.start_time, 'HH24:MI'),
        'venue', m.venue, 'closes_at', public.meet_closes_at(m.meet_on), 'guests', m.guests,
        'result', m.result, 'by_coach', m.decided_by is not null,
        'going', coalesce(m.headcount, public.meet_headcount(m.id)),
        'my_answer', (select v.answer from public.meet_votes v where v.meet_id = m.id and v.player_id = pid),
        'players', case when coach then coalesce((
          select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'answer', v.answer)
                           order by p.jersey_number nulls last, p.name)
          from public.players p left join public.meet_votes v on v.meet_id = m.id and v.player_id = p.id
          where p.is_active and (p.membership = 'regular' or v.answer is not null)), '[]'::jsonb) end
      ) order by m.meet_on, m.start_time)
      from public.meets m where m.meet_on >= public.meet_today()), '[]'::jsonb),
    'past', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'meet_on', x.meet_on, 'result', x.result, 'going', x.headcount)
                       order by x.meet_on desc)
      from (select * from public.meets m where m.meet_on < public.meet_today() and m.result is not null
            order by m.meet_on desc limit 6) x), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 투표. 선수는 자기 것만, 감독은 선수를 골라 대신 (p_player_id)
-- ---------------------------------------------------------------------
create function public.vote_meet(p_meet_id uuid, p_answer text, p_player_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if public.is_coach() and p_player_id is not null then
    target := p_player_id;
  else
    target := public.my_player_id();
    if target is null or (p_player_id is not null and p_player_id <> target) then
      raise exception '내 답만 누를 수 있어요' using errcode = 'insufficient_privilege';
    end if;
  end if;
  if p_answer is null or p_answer not in ('yes', 'no') then
    raise exception '참여와 미참여 중에 골라 주세요' using errcode = 'invalid_parameter_value';
  end if;
  -- 마감·결정과 겹치지 않게 줄을 잡고 확인한다
  perform 1 from public.meets m
  where m.id = p_meet_id and m.result is null and now() < public.meet_closes_at(m.meet_on)
  for update;
  if not found then
    raise exception '투표가 마감됐어요. 바뀐 게 있으면 감독님께 말해 주세요.' using errcode = 'check_violation';
  end if;
  insert into public.meet_votes (meet_id, player_id, answer, answered_by)
  values (p_meet_id, target, p_answer, (select auth.uid()))
  on conflict (meet_id, player_id)
  do update set answer = excluded.answer, answered_by = excluded.answered_by, updated_at = now();
end;
$$;

-- 감독: 용병 인원 (이름 없이 숫자만)
create function public.set_meet_guests(p_meet_id uuid, p_guests integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() then
    raise exception '감독만 바꿀 수 있어요' using errcode = 'insufficient_privilege';
  end if;
  if p_guests is null or p_guests < 0 or p_guests > 20 then
    raise exception '용병은 0~20명이에요' using errcode = 'invalid_parameter_value';
  end if;
  update public.meets m set guests = p_guests
  where m.id = p_meet_id and m.result is null and now() < public.meet_closes_at(m.meet_on);
  if not found then
    raise exception '투표가 마감됐어요' using errcode = 'check_violation';
  end if;
end;
$$;

-- 감독: 결과를 직접 정하거나 바꾼다. null = 다시 투표 받기 (마감 전만)
create function public.set_meet_result(p_meet_id uuid, p_result text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() then
    raise exception '결과는 감독만 바꿀 수 있어요' using errcode = 'insufficient_privilege';
  end if;
  if p_result is not null and p_result not in ('match', 'train', 'game', 'find', 'cancel') then
    raise exception '결과 값이 잘못됐어요' using errcode = 'invalid_parameter_value';
  end if;
  update public.meets m
  set result = p_result,
      headcount = case when p_result is null then null else coalesce(m.headcount, public.meet_headcount(m.id)) end,
      decided_at = case when p_result is null then null else now() end,
      decided_by = case when p_result is null then null else (select auth.uid()) end
  where m.id = p_meet_id and m.meet_on >= public.meet_today()
    and (p_result is not null or now() < public.meet_closes_at(m.meet_on));
  if not found then
    raise exception '이미 지났거나 마감된 모임이에요' using errcode = 'check_violation';
  end if;
  -- 바뀐 결과는 다시 알린다
  delete from public.meet_notices n where n.meet_id = p_meet_id and n.kind = 'result';
end;
$$;

-- 감독: 정기 일정과 인원 기준 저장
--   p_series : [{"slot":"weekday","is_active":true,"first_on":"2027-01-05","start_time":"20:00","venue":"..."}]
create function public.save_meet_settings(
  p_min_match integer, p_min_train integer, p_low_action text, p_open_days integer, p_series jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() then
    raise exception '정기 일정은 감독만 바꿀 수 있어요' using errcode = 'insufficient_privilege';
  end if;
  if p_min_match <= p_min_train then
    raise exception '자체전 인원은 훈련 인원보다 많아야 해요' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_series) as r (slot text, first_on date)
    where (r.slot = 'weekend') <> (extract(dow from r.first_on) in (0, 6))
  ) then
    raise exception '평일 모임은 월~금, 주말 모임은 토·일 날짜로 골라 주세요' using errcode = 'check_violation';
  end if;

  -- 이미 마감된 투표는 예전 기준으로 먼저 정한다
  perform public.sync_meets();

  update public.meet_settings
  set min_match = p_min_match, min_train = p_min_train, low_action = p_low_action, open_days = p_open_days, updated_at = now()
  where id;

  insert into public.meet_series (slot, is_active, first_on, start_time, venue)
  select r.slot, r.is_active, r.first_on, r.start_time, nullif(trim(r.venue), '')
  from jsonb_to_recordset(p_series) as r (slot text, is_active boolean, first_on date, start_time time, venue text)
  on conflict (slot) do update set is_active = excluded.is_active, first_on = excluded.first_on,
    start_time = excluded.start_time, venue = excluded.venue, updated_at = now();

  -- 새 일정과 안 맞는 투표 중 아무도 답하지 않은 것만 거둔다. 답이 있는 투표는 남긴다 (감독이 직접 취소).
  delete from public.meets m
  using public.meet_series r
  where r.slot = m.slot and m.result is null and m.guests = 0
    and not exists (select 1 from public.meet_votes v where v.meet_id = m.id)
    and (not r.is_active or m.meet_on < r.first_on or (m.meet_on - r.first_on) % 14 <> 0
         or m.meet_on > public.meet_today() + p_open_days);

  -- 날짜가 그대로인 투표는 시간·장소를 맞춘다
  update public.meets m set start_time = r.start_time, venue = r.venue
  from public.meet_series r
  where r.slot = m.slot and r.is_active and m.result is null
    and m.meet_on >= r.first_on and (m.meet_on - r.first_on) % 14 = 0;

  perform public.sync_meets();
end;
$$;

-- ---------------------------------------------------------------------
-- 휴대폰 알림
-- ---------------------------------------------------------------------
create function public.save_meet_push(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() and public.my_player_id() is null then
    raise exception '감독과 선수만 알림을 켤 수 있어요' using errcode = 'insufficient_privilege';
  end if;
  -- 서버가 이 주소로 요청을 보내므로 브라우저 회사의 알림 서버만 받는다
  if length(p_endpoint) > 1000 or p_endpoint !~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/' then
    raise exception '이 브라우저의 알림은 아직 지원하지 않아요' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.meet_push_subs (endpoint, user_id, p256dh, auth)
  values (p_endpoint, (select auth.uid()), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

create function public.delete_meet_push(p_endpoint text)
returns void language sql security definer set search_path = ''
as $$ delete from public.meet_push_subs where endpoint = p_endpoint and user_id = (select auth.uid()) $$;

create function public.meet_cron_ok(p_secret text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.meet_cron_secret s
    where length(p_secret) >= 32 and s.sha256 = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex')
  );
$$;

-- 지금 보낼 알림을 꺼낸다 (꺼내면 보낸 것으로 적는다). 하루 한 번 저녁 7시쯤 불린다.
--   open   : 투표가 열렸다            remind : 열린 지 이틀, 아직 답이 없다
--   last   : 모임 이틀 전, 아직 답이 없다   result : 결과가 정해졌다
-- 한 사람에게 한 모임당 가장 급한 것 하나만 보낸다.
create function public.meet_push_queue(p_secret text)
returns table (endpoint text, p256dh text, auth text, kind text, is_coach boolean,
               meet_id uuid, meet_on date, start_time text, venue text, result text, going integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.meet_cron_ok(p_secret) then
    raise exception '권한이 없어요' using errcode = 'insufficient_privilege';
  end if;
  perform public.sync_meets();

  return query
  with people as (
    select m.user_id, m.player_id, false as is_coach
    from public.members m join public.players p on p.id = m.player_id
    where m.status = 'player' and p.is_active
    union all
    select c.user_id, null::uuid, true from public.coaches c
  ),
  due as (
    select x.id as meet_id, w.user_id, w.is_coach, k.kind, k.rank
    from public.meets x
    cross join people w
    cross join lateral (values
      ('open', 1, x.result is null),
      ('remind', 2, x.result is null and public.meet_today() >= x.opens_on + 2),
      ('last', 3, x.result is null and public.meet_today() >= x.meet_on - 2),
      ('result', 4, x.result is not null)
    ) as k (kind, rank, is_due)
    where k.is_due and x.meet_on >= public.meet_today()
      and exists (select 1 from public.meet_push_subs s where s.user_id = w.user_id)
      and (k.kind = 'result' or (not w.is_coach and not exists (
        select 1 from public.meet_votes v where v.meet_id = x.id and v.player_id = w.player_id)))
  ),
  fresh as (
    insert into public.meet_notices (meet_id, user_id, kind)
    select distinct d.meet_id, d.user_id, d.kind from due d
    on conflict do nothing
    returning meet_id, user_id, kind
  ),
  top as (
    select distinct on (d.meet_id, d.user_id) d.meet_id, d.user_id, d.kind, d.is_coach
    from due d join fresh f on f.meet_id = d.meet_id and f.user_id = d.user_id and f.kind = d.kind
    order by d.meet_id, d.user_id, d.rank desc, d.is_coach desc
  )
  select s.endpoint, s.p256dh, s.auth, t.kind, t.is_coach, m.id, m.meet_on, to_char(m.start_time, 'HH24:MI'), m.venue, m.result,
         coalesce(m.headcount::int, public.meet_headcount(m.id))
  from top t
  join public.meets m on m.id = t.meet_id
  join public.meet_push_subs s on s.user_id = t.user_id;
end;
$$;

-- 더는 없는 기기(앱 삭제·알림 끔)를 지운다
create function public.meet_push_gone(p_secret text, p_endpoints text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.meet_cron_ok(p_secret) then
    raise exception '권한이 없어요' using errcode = 'insufficient_privilege';
  end if;
  delete from public.meet_push_subs s where s.endpoint = any (p_endpoints);
end;
$$;

-- ---------------------------------------------------------------------
-- 권한
-- ---------------------------------------------------------------------
revoke all on function public.meet_today(), public.meet_closes_at(date), public.meet_headcount(uuid), public.sync_meets(),
  public.meet_cron_ok(text), public.get_meets(), public.vote_meet(uuid, text, uuid), public.set_meet_guests(uuid, integer),
  public.set_meet_result(uuid, text), public.save_meet_settings(integer, integer, text, integer, jsonb),
  public.save_meet_push(text, text, text), public.delete_meet_push(text), public.meet_push_queue(text),
  public.meet_push_gone(text, text[]) from public, anon, authenticated;
grant execute on function public.get_meets(), public.vote_meet(uuid, text, uuid), public.set_meet_guests(uuid, integer),
  public.set_meet_result(uuid, text), public.save_meet_settings(integer, integer, text, integer, jsonb),
  public.save_meet_push(text, text, text), public.delete_meet_push(text) to authenticated;
-- 알림 작업은 로그인이 없다. 비밀값을 모르면 아무것도 못 한다.
grant execute on function public.meet_push_queue(text), public.meet_push_gone(text, text[]) to anon;
