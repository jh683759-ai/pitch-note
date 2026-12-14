import Link from "next/link";
import { formatMatchDate } from "@/lib/matches";
import { seasonRecord } from "@/lib/dashboard";
import { DEMO_MATCHES, DEMO_TEAM, demoScorers, demoTagCounts } from "@/lib/demo";
import { GoalDiffBars } from "@/components/goal-diff-bars";
import { ResultBadge } from "@/app/s/[token]/ui";

export default function DemoHome() {
  const record = seasonRecord(DEMO_MATCHES.map((m) => ({ ...m, created_at: "", season_id: "demo" })));
  const last = DEMO_MATCHES[0];
  const focus = last.notes.filter((n) => n.kind === "next_focus");
  const trend = [...DEMO_MATCHES].reverse().map((m) => ({ id: m.id, label: `vs ${m.opponent} ${m.our_score}:${m.their_score}`, diff: m.our_score - m.their_score }));
  const scorers = demoScorers().slice(0, 5);
  const against = demoTagCounts("against").slice(0, 3);

  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <h1 className="text-2xl font-bold">{DEMO_TEAM}</h1>

      {focus.length > 0 && (
        <section className="rounded-2xl bg-pitch-soft p-5">
          <h2 className="text-sm font-semibold text-pitch">다음 경기 포인트</h2>
          <ol className="mt-2 space-y-1.5">
            {focus.map((f, i) => (
              <li key={i} className="flex gap-3 font-semibold">
                <span className="text-pitch">{i + 1}</span>
                <span>{f.body}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">시즌 흐름</h2>
          <p className="text-sm tabular-nums">
            {record.w}승 {record.d}무 {record.l}패 · 득실 {record.gf - record.ga >= 0 ? "+" : ""}
            {record.gf - record.ga}
          </p>
        </div>
        <div className="mt-3">
          <GoalDiffBars matches={trend} hrefBase="/demo/m/" />
        </div>
      </section>

      {against.length > 0 && (
        <section className="card p-4">
          <h2 className="font-semibold">자주 나온 실점 원인</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-sm">
            {against.map(([tag, n]) => (
              <li key={tag} className="rounded-full border border-line px-2.5 py-0.5">
                {tag} <b className="tabular-nums">{n}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-4">
        <h2 className="font-semibold">경기</h2>
        <ul className="mt-2 divide-y divide-line">
          {DEMO_MATCHES.map((m) => (
            <li key={m.id}>
              <Link href={`/demo/m/${m.id}`} className="flex min-h-12 items-center gap-3 py-2">
                <span className="w-[5.5rem] shrink-0 text-xs whitespace-nowrap text-muted">{formatMatchDate(m.played_on)}</span>
                <span className="min-w-0 flex-1 truncate">vs {m.opponent}</span>
                <span className="font-semibold tabular-nums">
                  {m.our_score}:{m.their_score}
                </span>
                <ResultBadge our={m.our_score} their={m.their_score} small />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">골 · 도움</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {scorers.map((s) => (
            <li key={s.name} className="flex justify-between">
              <span>{s.name}</span>
              <span className="tabular-nums text-muted">
                골 <b className="text-foreground">{s.goals}</b> · 도움 <b className="text-foreground">{s.assists}</b>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Link href="/demo/tactics" className="card block p-4">
        <p className="font-semibold">작전판 시뮬레이션 · 세트피스 약속</p>
        <p className="mt-1 text-sm text-muted">축구 유형을 고르면 선수들이 어떻게 움직이는지 단계별로 봐요.</p>
        <p className="mt-2 text-sm font-medium text-pitch">열어 보기 →</p>
      </Link>
    </main>
  );
}
