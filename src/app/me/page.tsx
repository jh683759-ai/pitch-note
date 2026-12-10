import Link from "next/link";
import { redirect } from "next/navigation";
import { positionLabel } from "@/lib/players";
import { formatMatchDate } from "@/lib/matches";
import { getMyPage } from "@/lib/me";
import { PlayerGrowth } from "@/components/player-growth";
import { getMyPrep } from "@/lib/prep";
import { ResourceList } from "./resource-list";
import { getMyNextMatch } from "@/lib/next-match";
import { NextMatchCard } from "./next-match-card";
import { getMyCheckin, loadSetPlays } from "@/lib/conditioning-data";
import { CheckinCard } from "./checkin-card";
import { WarmupCard } from "@/components/warmup-card";
import { SetPlaysList } from "@/components/set-plays-list";
import { TeamSetPlays } from "@/components/team-set-plays";
import { StyleSim, StyleSummary } from "@/components/style-sim";
import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";
import { coachStyle } from "@/lib/tactics";

export const metadata = { title: "내 기록 · pitch-note" };

// 선수 첫 화면: 지금 할 일(다음 경기 → 노트 쓰기 → 내 준비 → 자료)이 위, 기록은 아래.
export default async function MyPage({ searchParams }: { searchParams: Promise<{ trained?: string }> }) {
  const [p, prep, next, sp, checkin, plays] = await Promise.all([
    getMyPage(),
    getMyPrep(),
    getMyNextMatch(),
    searchParams,
    getMyCheckin(),
    loadSetPlays(),
  ]);
  // 우리 팀 축구 유형: 선수는 언제든 시뮬레이션해 본다 (정현님 12/10)
  const teamStyle = await loadTeamStyle();
  const teamPlayers = teamStyle ? await loadTeamPlayers() : 0;
  // 다음 경기 첫 작전판(팀 공개)에 감독이 넣은 선수 이름 → 시뮬레이션에도 (정현님 12/10)
  const firstBoard = next?.boards[0]?.spots;
  const lineup = firstBoard?.some((sp) => sp.name)
    ? firstBoard.map((sp) => ({ position: sp.position, name: sp.name, jersey: sp.jersey }))
    : undefined;
  if (!p) redirect("/coach");

  const noted = new Set(p.noted_match_ids);
  const practiced = new Set(prep?.focus_practiced ?? []);
  const trained = sp.trained === "1";

  return (
    <main className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pitch-soft text-lg font-bold text-pitch tabular-nums">
          {p.jersey_number ?? "-"}
        </span>
        <div>
          <h1 className="text-2xl font-bold">{p.name}</h1>
          <p className="text-sm text-muted">{positionLabel(p.main_position)} · 내 기록</p>
        </div>
      </div>

      {/* 경기 다음 날: 컨디션 체크가 가장 급하다 (답 안 했으면 맨 위) */}
      {checkin && !checkin.answered && <CheckinCard c={checkin} />}

      {next && <NextMatchCard m={next} />}

      {/* 다음 경기 전: 세트피스 약속 + 10분 워밍업 */}
      {next && plays.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 text-sm font-semibold">세트피스 약속</h2>
          <SetPlaysList plays={plays} />
        </section>
      )}
      {next && <WarmupCard />}

      {teamStyle && (
        <section className="card space-y-3 p-4">
          <h2 className="text-sm font-semibold">
            우리 팀 축구 <span className="font-normal text-pitch">{coachStyle(teamStyle)?.kind}</span>
          </h2>
          <StyleSummary styleId={teamStyle} />
          <p className="text-xs text-muted">
            우리 공·상대 공으로 시작해서 선택지를 눌러 보세요. 우리 팀이 어떻게 움직이는지 볼 수 있어요.
            {lineup ? ` 다음 경기 vs ${next?.opponent} 작전판 이름 그대로예요.` : ""}
          </p>
          <StyleSim styleId={teamStyle} players={teamPlayers} lineup={lineup} />
          {/* 다음 경기가 없어도 세트피스 약속은 늘 본다 (정현님 12/10). 저장된 약속(감독 작전판 선수 이름)이 있으면 그것, 없으면 유형 약속 */}
          {!(next && plays.length > 0) && (
            <div className="space-y-3 border-t border-line pt-3">
              <h3 className="text-sm font-semibold">세트피스 약속</h3>
              {plays.length > 0 ? <SetPlaysList plays={plays} /> : <TeamSetPlays styleId={teamStyle} players={teamPlayers} />}
            </div>
          )}
        </section>
      )}

      {checkin?.answered && <CheckinCard c={checkin} />}

      {p.todo_match && (
        <Link href={`/me/m/${p.todo_match.id}`} className="card flex items-center gap-3 border-pitch p-4 ring-1 ring-pitch/30">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">기록 노트 쓰기</span>
            <span className="block truncate text-sm text-muted">
              {formatMatchDate(p.todo_match.played_on)} vs {p.todo_match.opponent} · 잘된 점, 아쉬운 점, 다음에 해 볼 것
            </span>
          </span>
          <span className="text-pitch">→</span>
        </Link>
      )}

      {/* 다음 경기 준비: 내 포인트(연습하면 ✓) → 감독님 팀 포인트 → 오늘 연습 기록 */}
      <section className="rounded-2xl bg-pitch-soft p-5">
        <h2 className="text-sm font-semibold text-pitch">{next ? "내 준비" : "다음 경기 준비"}</h2>
        {p.my_focus.length > 0 ? (
          <ol className="mt-2 space-y-2">
            {p.my_focus.map((f, i) => {
              const done = practiced.has(i);
              return (
                <li key={i} className="flex gap-3 text-lg font-semibold">
                  <span className="text-pitch">{done ? "✓" : i + 1}</span>
                  <span>{f}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-muted">경기 노트에 &lsquo;다음 경기 내 포인트&rsquo;를 쓰면 여기에 떠요.</p>
        )}
        {p.team_focus.length > 0 && !next?.points.length && (
          <div className="mt-4 border-t border-pitch/20 pt-3">
            <p className="text-xs font-semibold text-muted">감독님 팀 포인트</p>
            <ul className="mt-1 space-y-1 text-sm">
              {p.team_focus.map((f, i) => (
                <li key={i}>· {f}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-pitch/20 pt-3">
          <span className="text-sm text-muted">
            {trained ? "저장했어요. " : ""}
            {prep && prep.trainings_since > 0 ? `지난 경기 뒤 연습 ${prep.trainings_since}번` : "지난 경기 뒤 연습 기록 없음"}
          </span>
          <Link href="/me/train" className="btn-primary min-h-10 shrink-0 px-4 text-sm">
            오늘 연습했어요
          </Link>
        </div>
      </section>

      {prep && prep.resources_total > 0 && (
        <section className="card px-4">
          <div className="flex items-baseline justify-between pt-3">
            <h2 className="text-sm font-semibold">
              감독님이 준 자료
              {prep.resources_unseen > 0 && <span className="ml-1 text-pitch">안 본 것 {prep.resources_unseen}</span>}
            </h2>
            {prep.resources_total > prep.resources.length && (
              <Link href="/me/resources" className="text-xs text-muted">
                전체 {prep.resources_total}개 →
              </Link>
            )}
          </div>
          <ResourceList items={prep.resources.filter((r) => !next?.resources.some((x) => x.id === r.id))} />
        </section>
      )}

      <PlayerGrowth
        rows={p.matches.map((r) => ({ ...r, goals: Number(r.goals), assists: Number(r.assists), on_court_for: Number(r.on_court_for) }))}
        coach={false}
        matchHref={(m) => `/me/m/${m}`}
        noted={noted}
      />
    </main>
  );
}
