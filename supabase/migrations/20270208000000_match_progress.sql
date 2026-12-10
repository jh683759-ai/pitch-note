-- =====================================================================
-- 경기 화면 단계 진행 (정현님 12/10: 출석 체크 → 경기 전 → 경기 중 → 경기 후, 완료를 누르면 다음 칩)
--
--   matches.progress : 완료한 단계 수 (0 = 출석 체크부터, 1 = 경기 전, 2 = 경기 중, 3 = 경기 후).
--   경기 화면을 열면 이 단계 칩이 먼저 열린다. 칩을 누르면 다른 단계도 언제든 들어간다.
--   감독·기록원이 각자 matches를 고칠 수 있어서(기존 RLS) 함수 없이 열만 더한다.
-- 추가형: 열 하나. 이미 있는 경기는 끝난 경기 = 3(경기 후), 다가오는 경기 = 0(출석 체크).
-- =====================================================================

alter table public.matches
  add column progress smallint not null default 0 check (progress between 0 and 3);

comment on column public.matches.progress is '완료한 단계 수: 0 출석 체크, 1 경기 전, 2 경기 중, 3 경기 후';

update public.matches set progress = 3 where status = 'finished';
