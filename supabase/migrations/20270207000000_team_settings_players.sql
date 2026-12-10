-- =====================================================================
-- 팀 설정에 기본 인원 (정현님 12/10: 홈 작전판에서 인원도 저장)
--
--   team_settings.players : 우리 팀 기본 인원 (GK 포함, 3~11). 비면 5명.
--   홈 시뮬레이션·새 경기 작전판·선수 화면 시뮬레이션이 이 인원으로 시작한다 (경기마다 바꿀 수 있다).
--   set_team_settings(p_style, p_players) : 유형과 인원을 함께 저장 (감독만). set_team_style은 그대로 둔다.
-- 추가형: 열 하나와 함수 하나를 더한다. 기존 값은 바꾸지 않는다.
-- =====================================================================

alter table public.team_settings
  add column players smallint check (players is null or players between 3 and 11);

comment on column public.team_settings.players is '우리 팀 기본 인원 (GK 포함, 3~11). 비면 5명';

create or replace function public.set_team_settings(p_style text, p_players integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() then
    raise exception '팀 설정은 감독만 바꿀 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if p_style is not null and p_style !~ '^[a-z_]{2,30}$' then
    raise exception '축구 유형 값이 잘못됐습니다' using errcode = 'invalid_parameter_value';
  end if;
  if p_players is not null and (p_players < 3 or p_players > 11) then
    raise exception '인원은 3~11명이에요' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.team_settings (id, style, players, updated_by)
  values (true, p_style, p_players, (select auth.uid()))
  on conflict (id) do update set style = excluded.style, players = excluded.players, updated_by = excluded.updated_by;
end;
$$;

revoke all on function public.set_team_settings(text, integer) from public, anon;
grant execute on function public.set_team_settings(text, integer) to authenticated;
