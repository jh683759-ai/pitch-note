-- =====================================================================
-- 세트피스 약속에 판 (정현님 12/9)
--
-- 글 순서만으로는 누가 어디로 가는지 안 보여서, 약속마다 작은 코트를 붙인다.
--   set_plays.board : {"frames": [{"ball": {x,y}, "spots": [{x,y} x 5]}, ...]}  (단계 0 = 시작 자리, 단계 n = 순서 n줄 뒤. spots 0 = GK, 고정·아라·아라·피보)
--   좌표는 작전판과 같은 %. 화면은 앞 단계 → 이 단계 움직임을 화살표로 그린다 (선수 점선, 공 실선)
-- 추가형: 기존 약속은 board = {} 로 시작 (화면은 상황별 기본 자리로 그린다). 기존 값은 바꾸지 않는다.
-- =====================================================================

alter table public.set_plays
  add column board jsonb not null default '{}'::jsonb
    check (jsonb_typeof(board) = 'object' and length(board::text) <= 2000);

comment on column public.set_plays.board is
  '세트피스 판: ball(공·패스), spots(GK·고정·아라·아라·피보 자리와 달리는 길). 비면 상황별 기본 자리';

-- 저장: board를 더한다 (나머지는 20270203000000_conditioning.sql 과 같다)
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

    insert into public.set_plays (situation, side, title, steps, sort_order, board)
    values (
      p.v ->> 'situation', p.v ->> 'side', trim(p.v ->> 'title'), v_steps, (p.ord - 1)::smallint,
      case when jsonb_typeof(p.v -> 'board') = 'object' then p.v -> 'board' else '{}'::jsonb end
    );
  end loop;
end;
$$;
