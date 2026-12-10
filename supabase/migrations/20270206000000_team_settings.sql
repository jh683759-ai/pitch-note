-- =====================================================================
-- 팀 설정: 우리 팀 축구 유형 (정현님 12/10)
--
-- 축구 유형은 경기마다가 아니라 팀에 하나. 홈에서 감독이 고르고, 경기 전 작전판은 그 유형의 자리에
-- 누구를 넣을지만 정한다. 선수는 언제든 우리 유형 시뮬레이션을 돌려 본다 (그래서 선수도 읽는다).
--   team_settings : 한 줄짜리 표 (id = true). style = 축구 유형 id (src/lib/tactics.ts COACH_STYLES)
-- 처음 값: 가장 최근 경기 첫 작전판에 고른 유형 (extras.style). 없으면 비워 둔다.
-- 추가형: 기존 표·값은 바꾸지 않는다. tactic_boards.extras.style은 그대로 남는다 (예전 경기 읽기용).
-- =====================================================================

create table public.team_settings (
  id          boolean primary key default true check (id),
  style       text check (style is null or style ~ '^[a-z_]{2,30}$'),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id) on delete set null
);

comment on table public.team_settings is '팀 설정 한 줄 (id = true). style = 우리 팀 축구 유형 id';

create trigger team_settings_set_updated_at
  before update on public.team_settings
  for each row execute function public.set_updated_at();

alter table public.team_settings enable row level security;

-- 감독·기록원·선수 모두 읽는다 (선수 화면의 우리 팀 시뮬레이션)
create policy team_settings_team_select on public.team_settings
  for select to authenticated
  using ((select public.my_role()) in ('coach', 'recorder', 'player'));

grant select on public.team_settings to authenticated;

-- 감독: 축구 유형 바꾸기 (한 줄을 만들거나 고친다)
create or replace function public.set_team_style(p_style text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_coach() then
    raise exception '팀 축구 유형은 감독만 바꿀 수 있습니다' using errcode = 'insufficient_privilege';
  end if;
  if p_style is not null and p_style !~ '^[a-z_]{2,30}$' then
    raise exception '축구 유형 값이 잘못됐습니다' using errcode = 'invalid_parameter_value';
  end if;
  insert into public.team_settings (id, style, updated_by)
  values (true, p_style, (select auth.uid()))
  on conflict (id) do update set style = excluded.style, updated_by = excluded.updated_by;
end;
$$;

revoke all on function public.set_team_style(text) from public, anon;
grant execute on function public.set_team_style(text) to authenticated;

-- 처음 값: 가장 최근 경기의 첫 작전판 유형
insert into public.team_settings (id, style)
select true, b.extras ->> 'style'
from public.tactic_boards b
join public.matches m on m.id = b.match_id
where b.extras ->> 'style' ~ '^[a-z_]{2,30}$'
order by m.played_on desc, m.created_at desc, b.sort_order
limit 1
on conflict (id) do nothing;
