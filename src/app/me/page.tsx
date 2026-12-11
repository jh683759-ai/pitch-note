import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMatchDate } from "@/lib/matches";
import { getMyPage } from "@/lib/me";
import { PlayerGrowth } from "@/components/player-growth";
import { getMyNextMatch } from "@/lib/next-match";
import { NextMatchCard } from "./next-match-card";
import { getMyCheckin, loadSetPlays } from "@/lib/conditioning-data";
import { RecoveryCard } from "@/components/recovery-card";
import { WarmupCard } from "@/components/warmup-card";
import { SetPlaysList } from "@/components/set-plays-list";
import { TeamSetPlays } from "@/components/team-set-plays";
import { StyleSim } from "@/components/style-sim";
import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";

import { coachStyle } from "@/lib/tactics";

export const metadata = { title: "내 기록 · pitch-note" };

// 선수 첫 화면: 지금 할 일(다음 경기 → 소감 쓰기 → 내 준비)이 위, 기록은 아래.
export default async function MyPage() {
  const [p, next, checkin, plays] = await Promise.all([
    getMyPage(),
    getMyNextMatch(),
    getMyCheckin(),
    loadSetPlays(),
  ]);
  // 우리 팀 축구 유형: 선수는 언제든 시뮬레이션해 본다 (정현님 12/10)
  const teamStyle = await loadTeamStyle();
  const teamPlayers = teamStyle ? await loadTeamPlayers() : 0;
  if (!p) redirect("/coach");

  const noted = new Set(p.noted_match_ids);
  // 다음 경기 작전판 쿼터마다 자리·선수 이름: 세트피스·시뮬레이션 쿼터 칩 (정현님 12/10)
  const quarters = (next?.boards ?? []).map((b, i) => ({
    label: b.title || `${i + 1}쿼터`,
    spots: [...b.spots].sort((x, z) => x.slot - z.slot).map((s) => ({ position: s.position, name: s.name })),
  }));

  return (
    <main className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pitch-soft text-lg font-bold text-pitch tabular-nums">
          {p.jersey_number ?? "-"}
        </span>
        <div>
          <h1 className="text-2xl font-bold">{p.name}</h1>
          {/* 정현님 12/11: 선수 화면은 포지션 없이 번호·이름만 */}
          <p className="text-sm text-muted">내 기록</p>
        </div>
      </div>

      {/* 정현님 12/11: 컨디션 체크 입력 대신 경기 후 몸 관리 안내만 (내가 뛴 경기 3일 안) */}
      {checkin && <RecoveryCard open />}

      {next && <NextMatchCard m={next} />}

      {/* 다음 경기 전: 세트피스 약속 + 10분 워밍업 */}
      {next && plays.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 text-sm font-semibold">세트피스 약속</h2>
          {/* 정현님 12/10: 다음 경기 작전판 쿼터 칩 → 그 쿼터 자리에 선수 이름 */}
          <SetPlaysList
            plays={plays}
            quarters={quarters}
          />
        </section>
      )}
      {/* 정현님 12/10: 워밍업은 감독 화면처럼 펼쳐 둔다 */}
      {next && <WarmupCard open />}

      {teamStyle && (
        <section className="card space-y-3 p-4">
          {/* 정현님 12/10: 판 위 「우리 팀 축구」 제목·유형 설명을 뺐다. 안내 한 줄만 */}
          {/* 정현님 12/11: 판 위에 우리 팀 축구 컨셉 한 줄 */}
          {coachStyle(teamStyle) && (
            <p className="text-sm">
              <span className="mr-1.5 font-semibold">우리 팀 경기 컨셉</span>
              <span className="font-semibold text-pitch">{coachStyle(teamStyle)!.kind}</span>
              <span className="text-muted"> · {coachStyle(teamStyle)!.idea}</span>
            </p>
          )}
          <p className="text-xs text-muted">옆에 선택지를 눌러 보세요.</p>
          {/* 정현님 12/10: 다음 경기 작전판 쿼터 칩 → 그 쿼터 선수 이름으로 시뮬레이션 */}
          <StyleSim styleId={teamStyle} players={teamPlayers} viewOnly quarters={quarters} />
          {/* 다음 경기가 없어도 세트피스 약속은 늘 본다 (정현님 12/10). 저장된 약속(감독 작전판 선수 이름)이 있으면 그것, 없으면 유형 약속 */}
          {!(next && plays.length > 0) && (
            <div className="space-y-3 border-t border-line pt-3">
              <h3 className="text-sm font-semibold">세트피스 약속</h3>
              {plays.length > 0 ? <SetPlaysList plays={plays} /> : <TeamSetPlays styleId={teamStyle} players={teamPlayers} />}
            </div>
          )}
        </section>
      )}

      {p.todo_match && (
        <Link href={`/me/m/${p.todo_match.id}`} className="card flex items-center gap-3 border-pitch p-4 ring-1 ring-pitch/30">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">경기 소감 쓰기</span>
            <span className="block truncate text-sm text-muted">
              {formatMatchDate(p.todo_match.played_on)} vs {p.todo_match.opponent} · 한 줄이면 충분해요
            </span>
          </span>
          <span className="text-pitch">→</span>
        </Link>
      )}

      {/* 다음 경기 준비: 감독님 요구(나에게) → 감독님 팀 포인트. 선수가 쓰던 내 포인트·연습 기록·자료는 뺐다 (정현님 12/10) */}
      <section className="rounded-2xl bg-pitch-soft p-5">
        <h2 className="text-sm font-semibold text-pitch">{next ? "내 준비" : "다음 경기 준비"}</h2>
        {next?.my_request ? (
          <p className="mt-2 text-lg font-semibold">{next.my_request}</p>
        ) : (
          <p className="mt-2 text-sm text-muted">감독님이 경기 전에 나에게 적은 요구 사항이 여기에 떠요.</p>
        )}
        {p.team_focus.length > 0 && !next?.points.length && (
          <div className="mt-4 border-t border-pitch/20 pt-3">
            <p className="text-xs font-semibold text-muted">감독님이 정한 다음 경기 포인트</p>
            <ul className="mt-1 space-y-1 text-sm">
              {p.team_focus.map((f, i) => (
                <li key={i}>· {f}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <PlayerGrowth
        rows={p.matches.map((r) => ({ ...r, goals: Number(r.goals), assists: Number(r.assists), on_court_for: Number(r.on_court_for) }))}
        coach={false}
        matchHref={(m) => `/me/m/${m}`}
        noted={noted}
      />
    </main>
  );
}
