-- =====================================================================
-- 선수 경기 소감 화면 보강 (정현님 12/11)
--
--   1) 골·실점에 쿼터(period)를 내보낸다 → 쿼터별로 묶어 보여 준다.
--   2) 선수 계정(my_match)은 감독 복습 노트(잘된 점·안된 점·다음에 개선할 부분)를
--      공개 설정과 상관없이 본다. 로그인 없는 공개 링크(match_review_json 직접)는 예전처럼 '팀 공개'만.
--   3) 감독이 경기 후 선수마다 적는 한 마디 = match_notes kind 'player' (원래 있던 칸, 감독만 공개).
--      선수는 my_match로 자기 것만 받는다. 다른 선수 것은 안 온다.
--   4) 그 경기 출전 선수 이름(불참은 내보내지 않는다).
-- 추가형: 표는 바꾸지 않고 함수 두 개만 다시 만든다.
-- =====================================================================

create or replace function public.match_review_json(p_match_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m public.matches;
begin
  select * into m from public.matches where id = p_match_id and status = 'finished';
  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', m.id,
    'played_on', m.played_on,
    'opponent', m.opponent,
    'match_type', m.match_type,
    'venue', m.venue,
    'our_score', m.our_score,
    'their_score', m.their_score,
    'mvp', (select jsonb_build_object('id', p.id, 'name', p.name) from public.players p where p.id = m.mvp_player_id),
    'players_played', (select count(*) from public.match_attendance a where a.match_id = m.id and a.status = 'played'),
    'goals', coalesce((
      select jsonb_agg(jsonb_build_object(
               'seq', e.seq,
               'side', e.side,
               'period', e.period,
               'own_goal', e.is_own_goal,
               'scorer', sc.name,
               'assist', ast.name,
               -- 실점 원인은 내보내지 않는다
               'tags', case when e.side = 'for' then coalesce((
                         select jsonb_agg(t.label order by t.sort_order)
                         from public.goal_event_tags gt join public.event_tags t on t.id = gt.tag_id
                         where gt.event_id = e.id), '[]'::jsonb) else '[]'::jsonb end
             ) order by e.seq)
      from public.goal_events e
      left join public.players sc on sc.id = e.scorer_id
      left join public.players ast on ast.id = e.assist_id
      where e.match_id = m.id
    ), '[]'::jsonb),
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('kind', n.kind, 'body', n.body) order by n.kind, n.sort_order)
      from public.match_notes n
      where n.match_id = m.id and n.visibility = 'team' and n.kind in ('good', 'improve', 'next_focus')
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.my_match(p_match_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pid uuid := public.my_player_id();
  review jsonb;
begin
  if pid is null then
    return null;
  end if;
  review := public.match_review_json(p_match_id);
  if review is null then
    return null;
  end if;
  return review || jsonb_build_object(
    'attended', public.attended(p_match_id, pid),
    -- 감독 복습 노트는 공개 설정과 상관없이 팀 선수에게 (정현님 12/11)
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('kind', n.kind, 'body', n.body) order by n.kind, n.sort_order)
      from public.match_notes n
      where n.match_id = p_match_id and n.player_id is null and n.kind in ('good', 'improve', 'next_focus')
    ), '[]'::jsonb),
    -- 감독이 나에게 남긴 한 마디 (나만)
    'coach_message', (
      select n.body from public.match_notes n
      where n.match_id = p_match_id and n.kind = 'player' and n.player_id = pid
      order by n.sort_order limit 1
    ),
    'played', coalesce((
      select jsonb_agg(p.name order by p.jersey_number nulls last, p.name)
      from public.match_attendance a join public.players p on p.id = a.player_id
      where a.match_id = p_match_id and a.status = 'played'
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.match_review_json(uuid) from public, anon, authenticated;
revoke all on function public.my_match(uuid) from public, anon;
grant execute on function public.my_match(uuid) to authenticated;
