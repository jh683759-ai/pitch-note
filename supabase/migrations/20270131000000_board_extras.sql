-- =====================================================================
-- 작전판: 공과 상대 선수
--
-- 정현님(12/4): "공도 넣어서 조금 더 자세하게, 상대 말도".
--   tactic_boards.extras : {"ball": {"attack": [{x,y}, ...], ...}, "opp": {"attack": [{x,y}, ...], ...}}
--     ball : 상황마다 공 위치(첫 칸)와 패스 경로(다음 칸들). 사람 움직임(점선)과 패스(실선)를 구분한다.
--     opp  : 상황마다 상대 선수 위치 ('상대 보기'를 켰을 때만 그린다).
--   한 판 단위로 통째 저장하는 값이라 jsonb 한 칸으로 둔다 (집계 대상 아님).
-- 추가형: 기존 판은 extras = {} 로 시작. 기존 값은 바꾸지 않는다.
-- =====================================================================

alter table public.tactic_boards
  add column extras jsonb not null default '{}'::jsonb
    check (jsonb_typeof(extras) = 'object' and length(extras::text) <= 8000);

comment on column public.tactic_boards.extras is '공(ball)·상대(opp) — 상황(attack/defend/transition)마다 칸 좌표 목록';

-- 저장: extras를 더한다 (나머지는 20270129000000_board_moves.sql 과 같다)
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
