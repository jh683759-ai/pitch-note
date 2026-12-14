import Link from "next/link";
import { DEMO_MATCHES } from "@/lib/demo";
import { PlayerGrowth, type GrowthRow } from "@/components/player-growth";

export const metadata = { title: "선수 통계 · 데모 · pitch-note" };

const ME = { name: "이아라", jersey: 7 };
// 가짜 데이터에서 한 경기(11/14)는 불참으로 둔다
const ABSENT = new Set(["m4"]);

// 홈 「이런 걸 해요 · 지금 필요한 것만」에서 온다 (정현님 12/14). 선수 내 기록의 「내 통계」를 데모 팀 가짜 경기로.
export default function DemoPlayerPage() {
  const rows: GrowthRow[] = [...DEMO_MATCHES].reverse().map((m) => ({
    match_id: m.id,
    played_on: m.played_on,
    opponent: m.opponent,
    status: ABSENT.has(m.id) ? "absent" : "played",
    goals: ABSENT.has(m.id) ? 0 : m.goals.filter((g) => g.side === "for" && !g.own_goal && g.scorer === ME.name).length,
    assists: ABSENT.has(m.id) ? 0 : m.goals.filter((g) => g.side === "for" && g.assist === ME.name).length,
    on_court_for: ABSENT.has(m.id) ? 0 : m.our_score,
    mvp: m.mvp?.name === ME.name,
  }));
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <h1 className="text-2xl font-bold">
          <span className="mr-2 text-muted tabular-nums">{ME.jersey}</span>
          {ME.name}
        </h1>
        <p className="text-sm text-muted">내 기록 · 지금까지 모든 경기</p>
      </div>
      <PlayerGrowth rows={rows} coach={false} matchHref={(id) => `/demo/m/${id}`} showMatches={false} />
      <p className="px-1 text-xs text-muted">순위나 다른 선수와 비교는 없어요. 나 혼자 어제의 나와 비교해요.</p>
    </main>
  );
}
