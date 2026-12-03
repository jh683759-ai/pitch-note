-- =====================================================================
-- 감독 노트 (홈의 '오늘의 질문' 카드) — AI 감독의 첫 조각
--
-- 감독이 성장하도록 답 대신 질문을 준다. 카드 내용(전술 개념·질문)은 코드에 있고,
-- DB에는 두 가지만 쌓는다.
--   coach_reflections : 감독이 질문에 적은 '내 생각'. 나중에 AI 감독이 읽는 감독 일지.
--   coach_guide_daily : AI가 하루 한 번 만든 오늘의 질문 (캐시). API 키가 없으면 비어 있다.
-- 둘 다 감독만 읽고 쓴다. 추가형: 기존 데이터는 바꾸지 않는다.
-- =====================================================================

create table public.coach_reflections (
  id          uuid primary key default gen_random_uuid(),
  card_id     text not null check (length(card_id) between 1 and 40),
  -- 카드 문구는 코드에서 바뀔 수 있어서, 그때 본 질문을 같이 남긴다
  question    text not null check (length(trim(question)) between 1 and 300),
  match_id    uuid references public.matches (id) on delete set null,
  body        text not null check (length(trim(body)) between 1 and 1000),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.coach_reflections is '감독 노트: 오늘의 질문에 감독이 적은 생각. AI 감독이 읽는 감독 일지.';
comment on column public.coach_reflections.card_id is '개념 카드 id (src/lib/coach-agent/library.ts)';
comment on column public.coach_reflections.match_id is '경기 전·후 질문이면 그 경기';

create index coach_reflections_card_idx on public.coach_reflections (card_id, created_at desc);
create index coach_reflections_created_idx on public.coach_reflections (created_at desc);

create trigger coach_reflections_set_updated_at
  before update on public.coach_reflections
  for each row execute function public.set_updated_at();

create table public.coach_guide_daily (
  day         date primary key,
  stage       text not null check (stage in ('before', 'after', 'any')),
  match_id    uuid references public.matches (id) on delete set null,
  card_id     text not null check (length(card_id) between 1 and 40),
  context     text check (length(context) <= 300),
  question    text not null check (length(trim(question)) between 1 and 300),
  model       text,
  created_at  timestamptz not null default now()
);

comment on table public.coach_guide_daily is 'AI가 우리 팀 기록을 읽고 하루 한 번 만든 오늘의 질문 (호출을 하루 1번으로 줄이는 캐시)';

alter table public.coach_reflections enable row level security;
alter table public.coach_guide_daily enable row level security;
create policy coach_reflections_coach_all on public.coach_reflections
  for all to authenticated using ((select public.is_coach())) with check ((select public.is_coach()));
create policy coach_guide_daily_coach_all on public.coach_guide_daily
  for all to authenticated using ((select public.is_coach())) with check ((select public.is_coach()));

grant select, insert, update, delete on public.coach_reflections to authenticated;
grant select, insert, update, delete on public.coach_guide_daily to authenticated;
