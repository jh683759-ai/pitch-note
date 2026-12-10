-- 경기 당일에는 선수가 참가 응답을 못 바꾼다 (정현님 12/10).
-- 선수 응답 정책(match_rsvp_self_*)이 쓰는 rsvp_open만 바꾼다: 예정 경기이고 경기 날짜가 오늘(한국 시간) 뒤일 때만.
-- 감독 대신 누르기(match_rsvp_coach_all)는 그대로 — 당일 출석 체크는 감독이 한다.
-- 추가형: 표·데이터는 그대로, 함수 본문만 바꾼다.
create or replace function public.rsvp_open(p_match_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.matches m
    where m.id = p_match_id
      and m.status = 'scheduled'
      and m.played_on > (now() at time zone 'Asia/Seoul')::date
  );
$$;
