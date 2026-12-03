-- =====================================================================
-- 작전판: 경기마다 다른 인원 수 + 쿼터별 판
--
-- 정현님(12/3): "그때그때 몇 명이서 뛸지 다르다", "쿼터별로도 판을 만들고 싶다".
--   tactic_boards.players : 이 판에서 뛰는 인원 (GK 포함, 3~11명). 기존 판은 5명.
--   tactic_boards.quarter : 몇 쿼터 판인지 (1~4). null = 쿼터 상관없는 판 (기본·킥인 등).
--   formation             : 고정 4종 → 뒤에서 앞으로 줄마다 인원 ('2-3-1' 등). 합 = 인원 - 1(GK).
--   tactic_board_spots.slot: 0~4 → 0~10 (11명까지).
--   판 수 제한: 경기당 3개 → 8개 (쿼터 4개 + 세트피스 몇 개).
-- 추가형: 기존 판·자리는 그대로 (players 기본값 5, quarter null). 제약을 넓히기만 한다.
-- =====================================================================

alter table public.tactic_boards
  add column players smallint not null default 5 check (players between 3 and 11),
  add column quarter smallint check (quarter between 1 and 4);

comment on column public.tactic_boards.players is '이 판에서 뛰는 인원 (GK 포함). 경기마다 다르다.';
comment on column public.tactic_boards.quarter is '쿼터 (1~4). null이면 쿼터 상관없는 판 (기본·킥인 등)';

alter table public.tactic_boards drop constraint if exists tactic_boards_formation_check;
alter table public.tactic_boards
  add constraint tactic_boards_formation_check check (formation ~ '^[0-9]{1,2}(-[0-9]{1,2}){0,3}$');
comment on column public.tactic_boards.formation is '뒤에서 앞으로 줄마다 필드 인원 (예: 1-2-1, 2-3-1). 처음 배치만 정한다.';

alter table public.tactic_board_spots drop constraint if exists tactic_board_spots_slot_check;
alter table public.tactic_board_spots
  add constraint tactic_board_spots_slot_check check (slot between 0 and 10);

comment on table public.tactic_boards is '경기 작전판. 포메이션 위에 선수·역할을 놓고 작전 설명을 붙인다. 경기당 8개까지 (쿼터별 판 포함).';

create or replace function public.check_tactic_board_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.tactic_boards b where b.match_id = new.match_id and b.id <> new.id) >= 8 then
    raise exception '작전판은 경기당 8개까지입니다' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

-- 저장: players·quarter를 더한다 (나머지는 20270120000000_tactic_boards.sql 과 같다)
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
    insert into public.tactic_boards (match_id, title, formation, note, visibility, sort_order, players, quarter)
    values (
      p_match_id,
      coalesce(nullif(trim(b.v ->> 'title'), ''), '기본'),
      coalesce(b.v ->> 'formation', '1-2-1'),
      nullif(trim(coalesce(b.v ->> 'note', '')), ''),
      case when b.v ->> 'visibility' = 'coach' then 'coach' else 'team' end,
      (b.ord - 1)::smallint,
      v_players,
      (b.v ->> 'quarter')::smallint
    )
    returning id into v_id;

    insert into public.tactic_board_spots (board_id, slot, position, player_id, role, x, y, arrow_x, arrow_y)
    select v_id, s.slot, s.position, s.player_id, nullif(trim(coalesce(s.role, '')), ''),
           s.x, s.y, s.arrow_x, s.arrow_y
    from jsonb_to_recordset(coalesce(b.v -> 'spots', '[]'::jsonb))
      as s (slot smallint, position text, player_id uuid, role text, x smallint, y smallint, arrow_x smallint, arrow_y smallint);

    if (select count(*) from public.tactic_board_spots where board_id = v_id) > v_players then
      raise exception '판의 자리 수가 인원(%명)보다 많습니다', v_players using errcode = 'check_violation';
    end if;
  end loop;
end;
$$;
