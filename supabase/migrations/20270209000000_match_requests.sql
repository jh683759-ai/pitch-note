-- =====================================================================
-- 감독이 경기 전에 선수 한 명 한 명에게 적는 요구 사항 (정현님 12/10)
--
--   match_requests : 경기 × 선수마다 한 줄 (300자까지). 감독만 쓰고, 선수는 자기 것만 본다. 기록원은 못 본다.
--   선수 내 기록의 다음 경기 카드·내 준비에 뜬다. (선수가 쓰던 '다음 경기 내 포인트'는 화면에서 뺐다)
-- 추가형: 표 하나. 기존 표는 바꾸지 않는다.
-- =====================================================================

create table public.match_requests (
  match_id   uuid not null references public.matches (id) on delete cascade,
  player_id  uuid not null references public.players (id) on delete cascade,
  body       text not null check (length(trim(body)) between 1 and 300),
  updated_at timestamptz not null default now(),
  primary key (match_id, player_id)
);

comment on table public.match_requests is '감독이 경기 전에 선수마다 적는 요구 사항. 감독만 쓰고 선수는 자기 것만 본다.';

create index match_requests_player_idx on public.match_requests (player_id);

alter table public.match_requests enable row level security;

create policy match_requests_coach_all on public.match_requests
  for all to authenticated
  using ((select public.is_coach()))
  with check ((select public.is_coach()));

create policy match_requests_self_select on public.match_requests
  for select to authenticated
  using (player_id = (select public.my_player_id()));

grant select, insert, update, delete on public.match_requests to authenticated;
