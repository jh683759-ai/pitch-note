import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMatchDate } from "@/lib/matches";
import { getMyPage } from "@/lib/me";
import { PlayerGrowth } from "@/components/player-growth";
import { getMyNextMatch } from "@/lib/next-match";
import { getCanRecord } from "@/lib/role";
import { NextMatchCard, RsvpCard } from "./next-match-card";
import { RecoveryCard } from "@/components/recovery-card";
import { WarmupCard } from "@/components/warmup-card";
import { loadTeamStyle } from "@/lib/team";
import { loadTrainings } from "@/lib/team-training-data";
import { NextTrainingCard } from "@/components/next-training-card";

export const metadata = { title: "내 기록 · pitch-note" };

// 선수 첫 화면: 지금 할 일(다음 경기 → 소감 쓰기 → 내 준비)이 위, 기록은 아래.
export default async function MyPage() {
  const [p, next, canRecord] = await Promise.all([getMyPage(), getMyNextMatch(), getCanRecord()]);
  // 우리 팀 축구 유형: 선수는 언제든 시뮬레이션해 본다 (정현님 12/10)
  const teamStyle = await loadTeamStyle();
  const training = (await loadTrainings()).rows[0];
  if (!p) redirect("/coach");

  const noted = new Set(p.noted_match_ids);
  const attendedCount = p.matches.filter((r) => r.status === "played" || r.status === "bench").length;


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

      {/* 정현님 12/15: 감독이 「기록도 할 수 있음」을 켠 선수는 경기 기록 화면으로 */}
      {canRecord && (
        <Link href="/coach/matches" className="card flex items-center gap-3 p-4">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">경기 기록하기</span>
            <span className="block text-sm text-muted">출석 · 골·실점 기록과 고치기</span>
          </span>
          <span aria-hidden className="text-muted">›</span>
        </Link>
      )}

      {/* 정현님 12/11: 감독이 경기를 잡으면 맨 위에 참여 / 미참여 */}
      {next && <RsvpCard m={next} />}

      {/* 정현님 12/11: 다음 경기 준비도 맨 위 (투표 다음) */}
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

      {next && <NextMatchCard m={next} />}

      {/* 정현님 12/31: 감독이 고른 다음 팀 훈련 (잡혀 있을 때만) */}
      {training && <NextTrainingCard t={training} />}

      {/* 정현님 12/15: 워밍업·경기 후 몸 관리는 경기 등록·출전 상관없이 늘 보이고, 기본은 접힘 */}
      <WarmupCard />
      <RecoveryCard />

      {/* 정현님 12/11: 우리 팀 컨셉(시뮬레이션·세트피스)은 카드만, 누르면 /me/style */}
      {teamStyle && (
        <Link href="/me/style" className="card flex items-center gap-3 p-4">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">우리 팀 컨셉</span>
            <span className="block text-sm text-muted">시뮬레이션 · 세트피스 약속</span>
          </span>
          <span className="shrink-0 text-sm text-muted">보기 ›</span>
        </Link>
      )}

      {/* 정현님 12/11: 경기 소감은 지난 경기 목록에서 골라 쓰고 고친다 (/me/notes). 안 쓴 최근 경기가 있으면 강조 */}
      {attendedCount > 0 && (
        <Link
          href="/me/notes"
          className={`card flex items-center gap-3 p-4 ${p.todo_match ? "border-pitch ring-1 ring-pitch/30" : ""}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">경기 소감</span>
            <span className="block truncate text-sm text-muted">
              {p.todo_match
                ? `${formatMatchDate(p.todo_match.played_on)} vs ${p.todo_match.opponent} 소감을 아직 안 썼어요`
                : `지난 경기 ${attendedCount}개 · 골라서 보고 고쳐요`}
            </span>
          </span>
          <span className={p.todo_match ? "text-pitch" : "text-sm text-muted"}>{p.todo_match ? "→" : "›"}</span>
        </Link>
      )}

      <PlayerGrowth
        rows={p.matches.map((r) => ({ ...r, goals: Number(r.goals), assists: Number(r.assists), on_court_for: Number(r.on_court_for) }))}
        coach={false}
        matchHref={(m) => `/me/m/${m}`}
        noted={noted}
        showMatches={false}
      />
    </main>
  );
}
