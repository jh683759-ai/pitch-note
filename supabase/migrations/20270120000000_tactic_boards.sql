-- =====================================================================
-- 작전판 (포메이션 보드)
--
-- 다가오는 경기마다 감독이 작전판을 1~3개 만든다 (예: 기본 · 2조 · 킥인).
--   tactic_boards      : 이름, 포메이션, 작전 설명, 공개 범위(팀 공개 / 감독만)
--   tactic_board_spots : 판 위 5자리 (GK 포함). 자리마다 선수·역할·좌표·움직임 화살표
-- 좌표는 코트 기준 % (x: 왼쪽 0 → 오른쪽 100, y: 상대 골문 0 → 우리 골문 100).
-- 포메이션은 처음 배치만 정하고, 감독이 끌어서 옮긴 자리는 좌표로 남는다.
-- 선수는 '팀 공개' 판만 다음 경기 카드에서 본다 (my_next_match).
-- 예상 포지션·조(match_lineup)는 그대로 두고, 작전판은 그 위에 그리는 그림이다.
-- 추가형: 기존 데이터는 바꾸지 않는다.
-- =====================================================================

create table public.tactic_boards (
  id          uuid primary key default gen_random_uuid(),
  match_id    uuid not null references public.matches (id) on delete cascade,
  title       text not null default '기본' check (length(trim(title)) between 1 and 20),
  formation   text not null default '1-2-1' check (formation in ('1-2-1', '2-2', '3-1', '4-0')),
  note        text check (length(note) <= 500),
  visibility  text not null default 'team' check (visibility in ('team', 'coach')),
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.tactic_boards is '경기 작전판. 포메이션 위에 선수·역할을 놓고 작전 설명을 붙인다. 경기당 3개까지.';
comment on column public.tactic_boards.note is '작전 설명 (예: 뺏기면 가까운 2명이 5초 압박)';
comment on column public.tactic_boards.visibility is 'team=선수 다음 경기 카드에 보임, coach=감독만 (구상 중)';

create index tactic_boards_match_idx on public.tactic_boards (match_id, sort_order);

create trigger tactic_boards_set_updated_at
  before update on public.tactic_boards
  for each row execute function public.set_updated_at();

create or replace function public.check_tactic_board_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.tactic_boards b where b.match_id = new.match_id and b.id <> new.id) >= 3 then
    raise exception '작전판은 경기당 3개까지입니다' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger tactic_boards_limit
  before insert or update of match_id on public.tactic_boards
  for each row execute function public.check_tactic_board_limit();

create table public.tactic_board_spots (
  board_id  uuid not null references public.tactic_boards (id) on delete cascade,
  slot      smallint not null check (slot between 0 and 4),
  position  text not null check (position in ('GK', 'FIXO', 'ALA', 'PIVO')),
  player_id uuid references public.players (id) on delete set null,
  role      text check (length(role) <= 40),
  x         smallint not null check (x between 0 and 100),
  y         smallint not null check (y between 0 and 100),
  arrow_x   smallint check (arrow_x between 0 and 100),
  arrow_y   smallint check (arrow_y between 0 and 100),
  primary key (board_id, slot),
  unique (board_id, player_id),
  check ((arrow_x is null) = (arrow_y is null))
);

comment on table public.tactic_board_spots is '작전판 위 자리. slot 0은 GK. 선수는 비워 둘 수 있다 (자리만 그린 판).';
comment on column public.tactic_board_spots.role is '이 경기에서 맡을 역할 (예: 킥인 전담, 뒷공간 침투)';
comment on column public.tactic_board_spots.arrow_x is '움직임 화살표 끝 (없으면 null)';

create index tactic_board_spots_player_idx on public.tactic_board_spots (player_id);

alter table public.tactic_boards enable row level security;
alter table public.tactic_board_spots enable row level security;
-- 감독만 직접 읽고 쓴다. 선수는 my_next_match로 '팀 공개' 판만 본다.
create policy tactic_boards_coach_all on public.tactic_boards
  for all to authenticated using ((select public.is_coach())) with check ((select public.is_coach()));
create policy tactic_board_spots_coach_all on public.tactic_board_spots
  for all to authenticated using ((select public.is_coach())) with check ((select public.is_coach()));
grant select, insert, update, delete on public.tactic_boards to authenticated;
grant select, insert, update, delete on public.tactic_board_spots to authenticated;

-- ---------------------------------------------------------------------
-- 작전판 저장 (감독). 경기의 작전판 전체를 한 번에 바꾼다 (한 트랜잭션, RLS 적용).
--   p_boards: [{"title": "기본", "formation": "1-2-1", "note": "...", "visibility": "team",
--               "spots": [{"slot": 0, "position": "GK", "player_id": null, "role": "", "x": 50, "y": 92,
--                          "arrow_x": null, "arrow_y": null}, ...]}]
-- ---------------------------------------------------------------------
create or replace function public.save_tactic_boards(p_match_id uuid, p_boards jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  b record;
  v_id uuid;
begin
  if not public.is_coach() then
    raise exception '작전판은 감독만 쓸 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_boards) <> 'array' then
    raise exception '작전판 데이터 형식이 잘못됐습니다' using errcode = 'invalid_parameter_value';
  end if;

  delete from public.tactic_boards where match_id = p_match_id;

  for b in select value as v, ord from jsonb_array_elements(p_boards) with ordinality as t (value, ord) order by ord loop
    insert into public.tactic_boards (match_id, title, formation, note, visibility, sort_order)
    values (
      p_match_id,
      coalesce(nullif(trim(b.v ->> 'title'), ''), '기본'),
      coalesce(b.v ->> 'formation', '1-2-1'),
      nullif(trim(coalesce(b.v ->> 'note', '')), ''),
      case when b.v ->> 'visibility' = 'coach' then 'coach' else 'team' end,
      (b.ord - 1)::smallint
    )
    returning id into v_id;

    insert into public.tactic_board_spots (board_id, slot, position, player_id, role, x, y, arrow_x, arrow_y)
    select v_id, s.slot, s.position, s.player_id, nullif(trim(coalesce(s.role, '')), ''),
           s.x, s.y, s.arrow_x, s.arrow_y
    from jsonb_to_recordset(coalesce(b.v -> 'spots', '[]'::jsonb))
      as s (slot smallint, position text, player_id uuid, role text, x smallint, y smallint, arrow_x smallint, arrow_y smallint);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 선수 '다음 경기' 카드에 작전판(팀 공개만)을 더한다.
-- 판 위 다른 선수는 이름·등번호만 보이고 player_id는 내보내지 않는다. 내 자리는 me=true.
-- (나머지는 20270106000000_next_match.sql 과 같다)
-- ---------------------------------------------------------------------
create or replace function public.my_next_match()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pid uuid := public.my_player_id();
  m public.matches;
begin
  if pid is null then
    return null;
  end if;

  select * into m from public.matches x
  where x.status = 'scheduled' and x.played_on >= (now() at time zone 'Asia/Seoul')::date
  order by x.played_on, x.kickoff_time nulls last, x.created_at
  limit 1;
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', m.id,
    'played_on', m.played_on,
    'kickoff_time', to_char(m.kickoff_time, 'HH24:MI'),
    'opponent', m.opponent,
    'venue', m.venue,
    'match_type', m.match_type,
    'points', coalesce((
      select jsonb_agg(n.body order by n.sort_order) from public.match_notes n
      where n.match_id = m.id and n.kind = 'plan' and n.visibility = 'team'
    ), '[]'::jsonb),
    'scout', coalesce((
      select jsonb_agg(n.body order by n.sort_order) from public.match_notes n
      where n.match_id = m.id and n.kind = 'scout' and n.visibility = 'team'
    ), '[]'::jsonb),
    'resources', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', r.id, 'title', r.title, 'url', r.url, 'note', r.note,
               'seen', exists (select 1 from public.resource_views v where v.resource_id = r.id and v.player_id = pid)
             ) order by mr.sort_order)
      from public.match_resources mr join public.resources r on r.id = mr.resource_id
      where mr.match_id = m.id and not r.is_archived
    ), '[]'::jsonb),
    'my_lineup', (
      select jsonb_build_object('position', l.position, 'squad', l.squad)
      from public.match_lineup l where l.match_id = m.id and l.player_id = pid
    ),
    'my_rsvp', (
      select jsonb_build_object('answer', v.answer, 'note', v.note)
      from public.match_rsvp v where v.match_id = m.id and v.player_id = pid
    ),
    'going', (select count(*) from public.match_rsvp v where v.match_id = m.id and v.answer = 'yes'),
    'boards', coalesce((
      select jsonb_agg(jsonb_build_object(
               'title', b.title,
               'formation', b.formation,
               'note', b.note,
               'spots', coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'slot', s.slot, 'position', s.position, 'role', s.role,
                          'x', s.x, 'y', s.y, 'arrow_x', s.arrow_x, 'arrow_y', s.arrow_y,
                          'name', p.name, 'jersey', p.jersey_number, 'me', coalesce(s.player_id = pid, false)
                        ) order by s.slot)
                 from public.tactic_board_spots s left join public.players p on p.id = s.player_id
                 where s.board_id = b.id
               ), '[]'::jsonb)
             ) order by b.sort_order)
      from public.tactic_boards b
      where b.match_id = m.id and b.visibility = 'team'
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.check_tactic_board_limit() from public, anon;
revoke all on function public.save_tactic_boards(uuid, jsonb) from public, anon;
revoke all on function public.my_next_match() from public, anon;
grant execute on function public.save_tactic_boards(uuid, jsonb) to authenticated;
grant execute on function public.my_next_match() to authenticated;
