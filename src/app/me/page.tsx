import Link from "next/link";
import { redirect } from "next/navigation";
import { formatMatchDate } from "@/lib/matches";
import { getMyPage } from "@/lib/me";
import { PlayerGrowth } from "@/components/player-growth";
import { getMyNextMatch } from "@/lib/next-match";
import { NextMatchCard, RsvpCard } from "./next-match-card";
import { getMyCheckin, loadSetPlays } from "@/lib/conditioning-data";
import { RecoveryCard } from "@/components/recovery-card";
import { WarmupCard } from "@/components/warmup-card";
import { SetPlaysList } from "@/components/set-plays-list";
import { loadTeamStyle } from "@/lib/team";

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
  if (!p) redirect("/coach");

  const noted = new Set(p.noted_match_ids);
  const attendedCount = p.matches.filter((r) => r.status === "played" || r.status === "bench").length;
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

      {/* 정현님 12/11: 우리 팀 컨셉(시뮬레이션·세트피스)은 카드만, 누르면 /me/style */}
      {teamStyle && (
        <Link href="/me/style" className="card flex items-center gap-3 p-4">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">우리 팀 컨셉</span>
            <span className="block text-sm text-muted">시뮬레이션{next ? "" : " · 세트피스 약속"}을 눌러 보며 익혀요</span>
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
