-- =====================================================================
-- 작전판: 자리마다 움직임 화살표 여러 개 (이어진 경로)
--
-- 정현님(12/4): "움직임 여러 개 추가할 수 있게".
--   tactic_board_spots.moves : [{"x":..,"y":..}, ...] 최대 4개. 자리 → 1번 → 2번 … 순서로 이어진 움직임.
--   arrow_x/arrow_y 는 그대로 두고 첫 움직임을 같이 적는다 (선수 다음 경기 카드는 지금처럼 첫 화살표를 본다).
-- 추가형: 기존 자리는 moves = [] (화면은 moves가 비면 arrow_x/arrow_y를 첫 움직임으로 읽는다). 기존 값은 바꾸지 않는다.
-- =====================================================================

alter table public.tactic_board_spots
  add column moves jsonb not null default '[]'::jsonb
    check (jsonb_typeof(moves) = 'array' and jsonb_array_length(moves) <= 4);

comment on column public.tactic_board_spots.moves is '움직임 경로 [{x,y}] 최대 4개. 자리에서 시작해 순서대로 이어진다.';

-- 저장: moves를 더한다 (나머지는 20270128000000_board_size_quarter.sql 과 같다)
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

    insert into public.tactic_board_spots (board_id, slot, position, player_id, role, x, y, arrow_x, arrow_y, moves)
    select v_id, s.slot, s.position, s.player_id, nullif(trim(coalesce(s.role, '')), ''),
           s.x, s.y, s.arrow_x, s.arrow_y, coalesce(s.moves, '[]'::jsonb)
    from jsonb_to_recordset(coalesce(b.v -> 'spots', '[]'::jsonb))
      as s (slot smallint, position text, player_id uuid, role text, x smallint, y smallint, arrow_x smallint, arrow_y smallint, moves jsonb);

    if (select count(*) from public.tactic_board_spots where board_id = v_id) > v_players then
      raise exception '판의 자리 수가 인원(%명)보다 많습니다', v_players using errcode = 'check_violation';
    end if;
  end loop;
end;
$$;
