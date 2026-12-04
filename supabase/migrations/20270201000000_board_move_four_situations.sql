-- =====================================================================
-- 작전판: 전환을 둘로 나눈다 (수비 전환 / 공격 전환)
--
-- 정현님(12/4): "전환도 수비→공격, 공격→수비가 있다".
--   moves 원소 sit: attack | defend | transition(공격 중 뺏겼을 때) | counter(수비 중 뺏었을 때)
--   상황마다 4개까지 → 자리당 16개까지로 제한을 넓힌다.
-- 추가형: 기존 값은 바꾸지 않는다 (제약만 넓힘).
-- =====================================================================

alter table public.tactic_board_spots drop constraint if exists tactic_board_spots_moves_check;
alter table public.tactic_board_spots
  add constraint tactic_board_spots_moves_check
    check (jsonb_typeof(moves) = 'array' and jsonb_array_length(moves) <= 16);

comment on column public.tactic_board_spots.moves is
  '움직임 [{x,y,sit,chain?}] — sit: attack/defend/transition(수비 전환)/counter(공격 전환), 없으면 attack. chain=앞 움직임에서 이어서. 상황당 4개, 모두 16개까지.';
