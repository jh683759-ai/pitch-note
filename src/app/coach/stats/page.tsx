import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { mergeSeasons, MIN_LINEUP_EVENTS, seasonRecord, sortNewestFirst, type Combo, type FinishedMatch } from "@/lib/dashboard";
import { formatMatchDate } from "@/lib/matches";
import { requireCoach } from "@/lib/role";
import { BackLink } from "../matches/ui";

export const metadata = { title: "통계 · pitch-note" };

/**
 * 정현님 12/11: 경기 기록(입력)과 통계를 나눈다. 여기는 지금까지 모든 끝난 경기의 통계만.
 * 시즌 구분 없이 (DB의 시즌별 뷰는 같은 선수·조합끼리 더한다).
 */
export default async function StatsPage() {
  await requireCoach();
  const supabase = await createClient();
  const [matchesRes, playerRes, courtRes, tagRes, lineupRes, pairRes] = await Promise.all([
    supabase
      .from("matches")
      .select("id, played_on, created_at, opponent, our_score, their_score, season_id")
      .eq("status", "finished")
      .order("played_on", { ascending: false })
      .limit(500),
    supabase.from("player_season_stats").select("*"),
    supabase.from("player_on_court_stats").select("*"),
    supabase.from("tag_counts").select("kind, label, events"),
    supabase.from("lineup_goal_diff").select("*"),
    supabase.from("pair_goal_diff").select("*"),
  ]);
  for (const r of [matchesRes, playerRes, courtRes, tagRes, lineupRes, pairRes]) {
    if (r.error) return <p className="mt-8 text-danger">통계를 불러오지 못했어요: {r.error.message}</p>;
  }
  const matches: FinishedMatch[] = sortNewestFirst(
    (matchesRes.data ?? []).map((m) => ({ ...m, our_score: m.our_score ?? 0, their_score: m.their_score ?? 0 })),
  );

  if (matches.length === 0) {
    return (
      <main className="pt-6 pb-10">
        <BackLink href="/coach">홈으로</BackLink>
        <h1 className="mt-2 text-2xl font-bold">통계</h1>
        <div className="card mt-6 p-6 text-center">
          <p className="font-medium">끝난 경기가 생기면 여기에 통계가 쌓여요</p>
        </div>
      </main>
    );
  }

  // --- 전적 ---
  const rec = seasonRecord(matches);
  const winRate = Math.round((rec.w / rec.played) * 100);
  const cleanSheets = matches.filter((m) => m.their_score === 0).length;
  const scoredIn = matches.filter((m) => m.our_score > 0).length;
  const margin = (m: FinishedMatch) => m.our_score - m.their_score;
  const bigWin = [...matches].sort((a, b) => margin(b) - margin(a))[0];
  const bigLoss = [...matches].sort((a, b) => margin(a) - margin(b))[0];
  const trend = matches.slice(0, 10).reverse();

  // --- 상대별 ---
  const byOpp = new Map<string, { w: number; d: number; l: number; gf: number; ga: number; n: number }>();
  for (const m of matches) {
    const o = byOpp.get(m.opponent) ?? { w: 0, d: 0, l: 0, gf: 0, ga: 0, n: 0 };
    o.n++;
    o.gf += m.our_score;
    o.ga += m.their_score;
    if (m.our_score > m.their_score) o.w++;
    else if (m.our_score < m.their_score) o.l++;
    else o.d++;
    byOpp.set(m.opponent, o);
  }
  const opponents = [...byOpp.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));

  // --- 선수별 (시즌 줄을 더함) ---
  type P = { id: string; name: string; guest: boolean; apps: number; goals: number; assists: number; attended: number; regular: number; diff: number; events: number };
  const players = new Map<string, P>();
  for (const r of playerRes.data ?? []) {
    const p = players.get(r.player_id) ?? { id: r.player_id, name: r.name, guest: r.membership === "guest", apps: 0, goals: 0, assists: 0, attended: 0, regular: 0, diff: 0, events: 0 };
    p.apps += Number(r.appearances ?? 0);
    p.goals += Number(r.goals ?? 0);
    p.assists += Number(r.assists ?? 0);
    p.attended += Number(r.attended ?? 0);
    p.regular += Number(r.regular_matches ?? 0);
    players.set(r.player_id, p);
  }
  for (const r of courtRes.data ?? []) {
    const p = players.get(r.player_id);
    if (!p) continue;
    p.diff += Number(r.on_court_diff ?? 0);
    p.events += Number(r.events ?? 0);
  }
  const playerRows = [...players.values()].filter((p) => p.apps > 0).sort((a, b) => b.apps - a.apps || b.goals - a.goals || a.name.localeCompare(b.name));
  const name = new Map([...players.values()].map((p) => [p.id, p.name]));
  const topScorer = [...playerRows].sort((a, b) => b.goals - a.goals)[0];
  const topAssist = [...playerRows].sort((a, b) => b.assists - a.assists)[0];

  // --- 골·실점 방식 ---
  const sumTags = (kind: string) => {
    const m = new Map<string, number>();
    for (const t of tagRes.data ?? []) if (t.kind === kind) m.set(t.label, (m.get(t.label) ?? 0) + Number(t.events ?? 0));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const goalTypes = sumTags("goal_type");
  const concedeCauses = sumTags("concede_cause");

  // --- 조합 ---
  const toCombo = (ids: string[], r: { goals_for: number | null; goals_against: number | null; goal_diff: number | null; events: number | null }): Combo => ({
    ids,
    goals_for: Number(r.goals_for ?? 0),
    goals_against: Number(r.goals_against ?? 0),
    goal_diff: Number(r.goal_diff ?? 0),
    events: Number(r.events ?? 0),
  });
  const ranked = (cs: Combo[]) => cs.filter((c) => c.events >= MIN_LINEUP_EVENTS).sort((a, b) => b.goal_diff - a.goal_diff || b.events - a.events);
  const lineups = ranked(mergeSeasons((lineupRes.data ?? []).map((r) => toCombo(r.player_ids ?? [], r))));
  const pairs = ranked(mergeSeasons((pairRes.data ?? []).map((r) => toCombo([r.player_a, r.player_b].filter((x): x is string => !!x), r))));
  const names = (c: Combo) => c.ids.map((id) => name.get(id) ?? "?").join(" · ");

  return (
    <main className="space-y-3 pt-6 pb-10">
      <BackLink href="/coach">홈으로</BackLink>
      <div>
        <h1 className="text-2xl font-bold">통계</h1>
        <p className="mt-1 text-sm text-muted">지금까지 {rec.played}경기 전체. 경기 입력은 아래 「경기」 탭에서 해요.</p>
      </div>

      <section className="card p-4">
        <h2 className="font-semibold">전적</h2>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center tabular-nums">
          <Stat n={`${rec.w}`} label="승" tone="text-pitch" />
          <Stat n={`${rec.d}`} label="무" />
          <Stat n={`${rec.l}`} label="패" tone="text-danger" />
          <Stat n={`${winRate}%`} label="승률" />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <Row k="득점 · 실점" v={`${rec.gf} : ${rec.ga} (득실 ${rec.gf - rec.ga > 0 ? "+" : ""}${rec.gf - rec.ga})`} />
          <Row k="경기당" v={`${(rec.gf / rec.played).toFixed(1)}골 넣고 ${(rec.ga / rec.played).toFixed(1)}골 먹음`} />
          <Row k="무실점 경기" v={`${cleanSheets}경기`} />
          <Row k="골 넣은 경기" v={`${scoredIn}경기`} />
          {margin(bigWin) > 0 && <Row k="가장 큰 승리" v={`${bigWin.our_score}:${bigWin.their_score} ${bigWin.opponent}`} />}
          {margin(bigLoss) < 0 && <Row k="가장 큰 패배" v={`${bigLoss.our_score}:${bigLoss.their_score} ${bigLoss.opponent}`} />}
        </dl>
        {trend.length >= 2 && (
          <div className="mt-4 flex items-center gap-2">
            <span className="shrink-0 text-[11px] text-muted">최근 {trend.length}경기</span>
            <span className="flex flex-wrap gap-1">
              {trend.map((m) => {
                const r = margin(m) > 0 ? "승" : margin(m) < 0 ? "패" : "무";
                return (
                  <Link
                    key={m.id}
                    href={`/coach/matches/${m.id}`}
                    aria-label={`${formatMatchDate(m.played_on)} ${m.opponent} ${m.our_score}:${m.their_score}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-white ${r === "승" ? "bg-pitch dark:text-black" : r === "패" ? "bg-danger" : "bg-muted"}`}
                  >
                    {r}
                  </Link>
                );
              })}
            </span>
          </div>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">선수별</h2>
        {(topScorer?.goals ?? 0) > 0 || (topAssist?.assists ?? 0) > 0 ? (
          <p className="mt-1 text-sm">
            {(topScorer?.goals ?? 0) > 0 && (
              <>
                최다 골 <b>{topScorer.name}</b> {topScorer.goals}골
              </>
            )}
            {(topScorer?.goals ?? 0) > 0 && (topAssist?.assists ?? 0) > 0 && " · "}
            {(topAssist?.assists ?? 0) > 0 && (
              <>
                최다 어시스트 <b>{topAssist.name}</b> {topAssist.assists}개
              </>
            )}
          </p>
        ) : null}
        {playerRows.length === 0 ? (
          <p className="mt-2 text-sm text-muted">출석을 기록하면 선수별 출전이 쌓여요.</p>
        ) : (
          <div className="-mx-4 mt-3 overflow-x-auto px-4">
            <table className="w-full min-w-[20rem] text-sm tabular-nums">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-1.5 font-medium">이름</th>
                  <th className="py-1.5 text-right font-medium">출전</th>
                  <th className="py-1.5 text-right font-medium">골</th>
                  <th className="py-1.5 text-right font-medium">어시</th>
                  <th className="py-1.5 text-right font-medium">출석률</th>
                  <th className="py-1.5 text-right font-medium" title="이 선수가 코트에 있을 때 넣은 골 - 먹은 골">뛸 때 득실</th>
                </tr>
              </thead>
              <tbody>
                {playerRows.map((p) => (
                  <tr key={p.id} className="border-b border-line/60 last:border-0">
                    <td className="py-1.5">
                      <Link href={`/coach/players/${p.id}`} className="font-medium">
                        {p.name}
                      </Link>
                      {p.guest && <span className="ml-1 text-xs text-muted">용병</span>}
                    </td>
                    <td className="py-1.5 text-right">{p.apps}</td>
                    <td className="py-1.5 text-right">{p.goals || "-"}</td>
                    <td className="py-1.5 text-right">{p.assists || "-"}</td>
                    <td className="py-1.5 text-right">{!p.guest && p.regular > 0 ? `${Math.round((p.attended / p.regular) * 100)}%` : "-"}</td>
                    <td className={`py-1.5 text-right ${p.diff > 0 ? "text-pitch" : p.diff < 0 ? "text-danger" : ""}`}>
                      {p.events ? `${p.diff > 0 ? "+" : ""}${p.diff}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-muted">출석률은 고정 멤버만. 뛸 때 득실 = 그 선수가 코트에 있을 때 넣은 골 − 먹은 골 (골·실점 때 코트 위 선수를 적은 것만).</p>
      </section>

      <TagBars title="골은 이렇게 넣었어요" rows={goalTypes} total={rec.gf} unit="골" tone="bg-pitch" empty="골 기록에 넣은 방식을 적으면 쌓여요." />
      <TagBars title="실점은 이렇게 했어요" rows={concedeCauses} total={rec.ga} unit="실점" tone="bg-danger" empty="실점 기록에 원인을 적으면 쌓여요." />

      <section className="card p-4">
        <h2 className="font-semibold">코트 위 조합</h2>
        <p className="text-xs text-muted">골·실점 순간 함께 있던 횟수가 {MIN_LINEUP_EVENTS}번 이상인 조합만</p>
        <ComboList title="4명 조합" combos={lineups} names={names} />
        <ComboList title="두 명 조합" combos={pairs} names={names} />
        {lineups.length === 0 && pairs.length === 0 && <p className="mt-2 text-sm text-muted">아직 표본이 모자라요.</p>}
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">상대별</h2>
        <ul className="mt-2 divide-y divide-line/60 text-sm tabular-nums">
          {opponents.map(([o, r]) => (
            <li key={o} className="flex items-center justify-between gap-2 py-1.5">
              <span className="min-w-0 truncate">{o}</span>
              <span className="shrink-0 text-muted">
                {r.n}경기 {r.w}승 {r.d}무 {r.l}패 · {r.gf}:{r.ga}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Stat({ n, label, tone = "" }: { n: string; label: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-background py-2">
      <b className={`block text-xl leading-tight ${tone}`}>{n}</b>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  );
}

function TagBars({ title, rows, total, unit, tone, empty }: { title: string; rows: [string, number][]; total: number; unit: string; tone: string; empty: string }) {
  const tagged = rows.reduce((s, [, n]) => s + n, 0);
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <section className="card p-4">
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {rows.map(([label, n]) => (
            <li key={label}>
              <div className="flex justify-between gap-2">
                <span>{label}</span>
                <span className="tabular-nums text-muted">
                  {n}
                  {unit}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-line/60">
                <div className={`h-full rounded-full ${tone}`} style={{ width: `${(n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {total > tagged && (
        <p className="mt-2 text-xs text-muted">
          전체 {total}
          {unit} 중 {total - tagged}
          {unit}은 방식을 안 적었어요.
        </p>
      )}
    </section>
  );
}

function ComboList({ title, combos, names }: { title: string; combos: Combo[]; names: (c: Combo) => string }) {
  if (combos.length === 0) return null;
  const best = combos.slice(0, 3);
  const worst = combos.length > 3 ? combos.slice(-Math.min(3, combos.length - 3)).reverse().filter((c) => c.goal_diff < best[best.length - 1].goal_diff) : [];
  return (
    <div className="mt-3">
      <h3 className="text-xs font-semibold text-muted">{title}</h3>
      <ul className="mt-1 space-y-1 text-sm">
        {[...best.map((c) => ({ c, bad: false })), ...worst.map((c) => ({ c, bad: true }))].map(({ c, bad }) => (
          <li key={(bad ? "w" : "b") + c.ids.join()} className="flex justify-between gap-2">
            <span className="min-w-0 truncate">{names(c)}</span>
            <span className={`shrink-0 tabular-nums ${c.goal_diff > 0 ? "text-pitch" : c.goal_diff < 0 ? "text-danger" : "text-muted"}`}>
              {c.goals_for}:{c.goals_against} ({c.events}번)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
