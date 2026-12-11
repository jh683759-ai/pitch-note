import type { ReactNode } from "react";
import { formatMatchDate, matchTypeLabel } from "@/lib/matches";
import type { SharedMatch } from "@/lib/share";
import { ResultBadge } from "@/app/s/[token]/ui";

type Goal = SharedMatch["goals"][number];

/**
 * 경기 리뷰 (공유 링크·선수 계정 공통).
 * 스코어·MVP → (children: 선수 화면의 감독 한 마디·내 소감) → 감독 복습 노트 → 쿼터별 기록 → 이 경기 통계.
 * 공유 링크는 '팀 공개' 노트만, 선수 계정은 감독 복습 노트 전부가 온다 (my_match, 정현님 12/11).
 */
export function MatchReview({
  m,
  children,
  played,
  emptyNotes = "감독님이 아직 이 경기 리뷰를 공개하지 않았어요.",
}: {
  m: SharedMatch;
  children?: ReactNode;
  /** 출전 선수 이름 (선수 계정에서만) */
  played?: string[];
  emptyNotes?: string;
}) {
  const good = m.notes.filter((n) => n.kind === "good");
  const improve = m.notes.filter((n) => n.kind === "improve");
  const focus = m.notes.filter((n) => n.kind === "next_focus");

  return (
    <>
      <section className="card p-5 text-center">
        <p className="text-xs text-muted">
          {formatMatchDate(m.played_on)} · {matchTypeLabel(m.match_type)}
          {m.venue ? ` · ${m.venue}` : ""}
        </p>
        <p className="mt-1 text-lg font-semibold">vs {m.opponent}</p>
        <p className="mt-2 flex items-center justify-center gap-3 text-5xl font-bold tabular-nums">
          {m.our_score}
          <span className="text-2xl text-muted">:</span>
          {m.their_score}
        </p>
        <div className="mt-2">
          <ResultBadge our={m.our_score} their={m.their_score} />
        </div>
        {m.mvp && (
          <p className="mt-4 text-base">
            <span className="mr-2 rounded-full bg-pitch px-2.5 py-0.5 text-xs font-bold text-white dark:text-black">MVP</span>
            <b>{m.mvp.name}</b>
          </p>
        )}
      </section>

      {children}

      {good.length + improve.length + focus.length > 0 ? (
        <section className="card space-y-3 p-4">
          <h2 className="font-semibold">감독님 복습 노트</h2>
          <NoteBlock title="잘된 점" accent items={good.map((n) => n.body)} />
          <NoteBlock title="안된 점" items={improve.map((n) => n.body)} />
          {focus.length > 0 && (
            <div className="rounded-xl bg-pitch-soft p-3">
              <h3 className="text-sm font-semibold text-pitch">다음에 개선할 부분</h3>
              <ol className="mt-1 space-y-1">
                {focus.map((f, i) => (
                  <li key={i} className="flex gap-2 font-semibold">
                    <span className="text-pitch">{i + 1}</span>
                    <span className="whitespace-pre-line">{f.body}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      ) : (
        <p className="px-1 text-sm text-muted">{emptyNotes}</p>
      )}

      <QuarterLog goals={m.goals} />
      <MatchStats m={m} played={played} />
    </>
  );
}

function NoteBlock({ title, items, accent }: { title: string; items: string[]; accent?: boolean }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={`text-sm font-semibold ${accent ? "text-pitch" : ""}`}>{title}</h3>
      {items.map((b, i) => (
        <p key={i} className="mt-1 whitespace-pre-line">
          {b}
        </p>
      ))}
    </div>
  );
}

/** 쿼터별 골·실점. 쿼터를 하나도 안 적은 경기는 묶지 않고 한 목록. */
function QuarterLog({ goals }: { goals: Goal[] }) {
  if (goals.length === 0) return null;
  const anyPeriod = goals.some((g) => g.period != null);
  const groups = new Map<number | null, Goal[]>();
  for (const g of goals) {
    const k = anyPeriod ? (g.period ?? null) : null;
    groups.set(k, [...(groups.get(k) ?? []), g]);
  }
  const keys = [...groups.keys()].sort((a, b) => (a ?? 99) - (b ?? 99));

  return (
    <section className="card p-4">
      <h2 className="font-semibold">{anyPeriod ? "쿼터별 기록" : "골·실점 기록"}</h2>
      <div className="mt-2 space-y-3">
        {keys.map((k) => {
          const list = groups.get(k)!;
          const f = list.filter((g) => g.side === "for").length;
          const a = list.length - f;
          return (
            <div key={String(k)}>
              {anyPeriod && (
                <p className="text-xs font-semibold text-muted">
                  {k == null ? "쿼터 안 적음" : `${k}쿼터`} · <span className="tabular-nums">{f}:{a}</span>
                </p>
              )}
              <ul className="mt-1 space-y-1.5 text-sm">
                {list.map((g) => (
                  <li key={g.seq} className="flex gap-2">
                    {g.side === "for" ? <span className="text-pitch">⚽</span> : <span className="text-muted">✕</span>}
                    <span className="flex-1">
                      {g.side === "for" ? (
                        <>
                          <b>{g.own_goal ? "상대 자책골" : (g.scorer ?? "득점자 안 적음")}</b>
                          {g.assist && <span className="text-muted"> · 어시 {g.assist}</span>}
                          {g.tags.length > 0 && <span className="text-muted"> · {g.tags.join(" · ")}</span>}
                        </>
                      ) : (
                        <span className="text-muted">실점</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** 이 경기 통계: 선수별 골·어시, 골 넣은 방식, 출전 선수. */
function MatchStats({ m, played }: { m: SharedMatch; played?: string[] }) {
  const ours = m.goals.filter((g) => g.side === "for");
  const per = new Map<string, { goals: number; assists: number }>();
  const bump = (name: string, key: "goals" | "assists") => {
    const r = per.get(name) ?? { goals: 0, assists: 0 };
    r[key]++;
    per.set(name, r);
  };
  for (const g of ours) {
    if (!g.own_goal && g.scorer) bump(g.scorer, "goals");
    if (g.assist) bump(g.assist, "assists");
  }
  const rows = [...per.entries()].sort((a, b) => b[1].goals - a[1].goals || b[1].assists - a[1].assists);

  const tagCount = new Map<string, number>();
  for (const g of ours) for (const t of g.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
  const tags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]);
  const ownGoals = ours.filter((g) => g.own_goal).length;
  const unknown = ours.filter((g) => !g.own_goal && !g.scorer).length;

  if (rows.length === 0 && tags.length === 0 && !played?.length && !m.mvp) return null;

  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-semibold">이 경기 통계</h2>
      {m.mvp && (
        <p className="text-sm">
          <span className="text-muted">MVP</span> <b>{m.mvp.name}</b>
        </p>
      )}
      {rows.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">골·어시스트</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {rows.map(([name, r]) => (
              <li key={name} className="flex justify-between">
                <span>{name}</span>
                <span className="tabular-nums text-muted">
                  {r.goals > 0 && `${r.goals}골`}
                  {r.goals > 0 && r.assists > 0 && " · "}
                  {r.assists > 0 && `${r.assists}어시`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(ownGoals > 0 || unknown > 0) && (
        <p className="text-xs text-muted">
          {[ownGoals > 0 && `상대 자책골 ${ownGoals}`, unknown > 0 && `득점자 안 적은 골 ${unknown}`].filter(Boolean).join(" · ")}
        </p>
      )}
      {tags.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">골 넣은 방식</h3>
          <p className="mt-1 text-sm">
            {tags.map(([t, n]) => `${t} ${n}`).join(" · ")}
          </p>
        </div>
      )}
      {played && played.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">출전 {played.length}명</h3>
          <p className="mt-1 text-sm text-muted">{played.join(", ")}</p>
        </div>
      )}
    </section>
  );
}
