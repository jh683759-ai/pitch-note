-- =====================================================================
-- 작전판: 한 자리에 선수 여러 명 (정현님 12/9)
--
-- 풋살은 교체가 자유라 한 자리(예: 아라)에 두세 명을 같이 적어 둔다.
--   tactic_board_spots.sub_player_ids : 첫 선수(player_id) 다음에 같은 자리를 맡을 선수들 (순서대로)
-- 판 하나에 같은 선수는 한 번만 (player_id와 sub_player_ids 전체에서) — 저장 함수가 확인한다.
-- 선수가 지워지면 배열에 남은 id는 읽을 때 players와 이어 보지 못해 저절로 빠진다.
-- 추가형: 기존 판은 sub_player_ids = {} 로 시작. 기존 값은 바꾸지 않는다.
-- =====================================================================

alter table public.tactic_board_spots
  add column sub_player_ids uuid[] not null default '{}'
    check (cardinality(sub_player_ids) <= 10);

comment on column public.tactic_board_spots.sub_player_ids is
  '같은 자리를 함께 맡는 선수들 (player_id 다음 순서). 교체 로테이션용. 10명까지';

-- 저장: sub_player_ids를 더하고, 한 판에 같은 선수가 두 번 나오면 막는다
-- (나머지는 20270131000000_board_extras.sql 과 같다)
create or replace function public.save_tactic_boards(p_match_id uuid, p_boards jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  b record;
  v_id uuid;
  v_players smallint;
begin
  if not public.is_coach() then
    raise exception '작전판은 감독만 쓸 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_boards) <> 'array' then
    raise exception '작전판 데이터 형식이 잘못됐습니다' using errcode = 'invalid_parameter_value';
  end if;

  delete from public.tactic_boards where match_id = p_match_id;

  for b in select value as v, ord from jsonb_array_elements(p_boards) with ordinality as t (value, ord) order by ord loop
    v_players := coalesce((b.v ->> 'players')::smallint, 5);
    insert into public.tactic_boards (match_id, title, formation, note, visibility, sort_order, players, quarter, extras)
    values (
      p_match_id,
      coalesce(nullif(trim(b.v ->> 'title'), ''), '기본'),
      coalesce(b.v ->> 'formation', '1-2-1'),
      nullif(trim(coalesce(b.v ->> 'note', '')), ''),
      case when b.v ->> 'visibility' = 'coach' then 'coach' else 'team' end,
      (b.ord - 1)::smallint,
      v_players,
      (b.v ->> 'quarter')::smallint,
      case when jsonb_typeof(b.v -> 'extras') = 'object' then b.v -> 'extras' else '{}'::jsonb end
    )
    returning id into v_id;

    insert into public.tactic_board_spots (board_id, slot, position, player_id, sub_player_ids, role, x, y, arrow_x, arrow_y, moves)
    select v_id, s.slot, s.position, s.player_id, coalesce(s.sub_player_ids, '{}'), nullif(trim(coalesce(s.role, '')), ''),
           s.x, s.y, s.arrow_x, s.arrow_y, coalesce(s.moves, '[]'::jsonb)
    from jsonb_to_recordset(coalesce(b.v -> 'spots', '[]'::jsonb))
      as s (slot smallint, position text, player_id uuid, sub_player_ids uuid[], role text, x smallint, y smallint, arrow_x smallint, arrow_y smallint, moves jsonb);

    if (select count(*) from public.tactic_board_spots where board_id = v_id) > v_players then
      raise exception '판의 자리 수가 인원(%명)보다 많습니다', v_players using errcode = 'check_violation';
    end if;

    if exists (
      select 1 from (
        select s.player_id as pid from public.tactic_board_spots s where s.board_id = v_id and s.player_id is not null
        union all
        select unnest(s.sub_player_ids) from public.tactic_board_spots s where s.board_id = v_id
      ) x group by x.pid having count(*) > 1
    ) then
      raise exception '한 판에 같은 선수를 두 번 넣을 수 없습니다' using errcode = 'unique_violation';
    end if;
  end loop;
end;
$$;

-- 선수 다음 경기: 자리마다 함께 맡는 선수 이름(more)을 더하고, 그 안에 있어도 '내 자리'(me)로 본다
-- (나머지는 20270120000000_tactic_boards.sql 과 같다)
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
                          'name', p.name, 'jersey', p.jersey_number,
                          'more', coalesce((
                            select jsonb_agg(q.name order by u.ord)
                            from unnest(s.sub_player_ids) with ordinality as u (id, ord)
                            join public.players q on q.id = u.id
                          ), '[]'::jsonb),
                          'me', coalesce(s.player_id = pid, false) or pid = any (s.sub_player_ids)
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
