-- =====================================================================
-- 작전판: 움직임에 상황(공격·수비·전환)을 붙인다
--
-- 정현님(12/4): 쿼터 판은 하나, 화살표마다 상황 칩. 칩을 누르면 그 상황 화살표만 보인다.
--   moves 원소: {"x":..,"y":..,"sit":"attack"|"defend"|"transition"} (sit 없으면 공격으로 읽는다)
--   상황마다 4개까지 → 자리당 12개까지로 제한을 넓힌다.
-- 추가형: 기존 값은 바꾸지 않는다 (제약만 넓힘). 저장 함수는 moves를 그대로 저장하므로 그대로 둔다.
-- =====================================================================

alter table public.tactic_board_spots drop constraint if exists tactic_board_spots_moves_check;
alter table public.tactic_board_spots
  add constraint tactic_board_spots_moves_check
    check (jsonb_typeof(moves) = 'array' and jsonb_array_length(moves) <= 12);

comment on column public.tactic_board_spots.moves is
  '움직임 [{x,y,sit}] — sit: attack/defend/transition (없으면 attack). 상황마다 자리에서 시작해 순서대로 이어진다. 상황당 4개, 모두 12개까지.';
