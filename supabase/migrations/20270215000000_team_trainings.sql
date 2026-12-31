-- =====================================================================
-- 팀 훈련 (정현님 12/31): 모이는 날마다 훈련 전·중·후에서 하나씩 골라 그날 훈련을 완성한다
--
--   team_trainings : 날짜마다 한 줄. before_id·during_id·after_id = 고른 훈련 번호 (src/lib/team-training.ts)
--   감독만 쓰고, 기록원·선수는 읽기만.
-- 추가형: 표 하나. 기존 표·값은 바꾸지 않는다.
-- (20270213·20270214는 다른 작업이 쓸 수 있어 비워 둔다)
-- =====================================================================

create table public.team_trainings (
  trained_on date primary key,
  before_id  text not null check (before_id ~ '^[a-z0-9_]{2,30}$'),
  during_id  text not null check (during_id ~ '^[a-z0-9_]{2,30}$'),
  after_id   text not null check (after_id ~ '^[a-z0-9_]{2,30}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.team_trainings is '모이는 날 팀 훈련. 훈련 전·중·후에서 고른 것 하나씩. 감독만 쓴다.';

create trigger team_trainings_set_updated_at
  before update on public.team_trainings
  for each row execute function public.set_updated_at();

alter table public.team_trainings enable row level security;

create policy team_trainings_coach_all on public.team_trainings
  for all to authenticated
  using ((select public.is_coach()))
  with check ((select public.is_coach()));

create policy team_trainings_team_select on public.team_trainings
  for select to authenticated
  using ((select public.my_role()) in ('recorder', 'player'));

grant select, insert, update, delete on public.team_trainings to authenticated;
