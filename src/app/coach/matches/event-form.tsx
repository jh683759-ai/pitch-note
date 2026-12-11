"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MAX_ON_COURT, type Side } from "@/lib/matches";
import { deleteGoalEvent, saveGoalEvent, type GoalEventInput } from "./actions";
import { ErrorBox, StickyActions, TapChip } from "./ui";

type P = { id: string; name: string; jersey: number | null; gk: boolean };
type Tag = { id: number; kind: string; label: string };

export function EventForm({
  matchId,
  eventId,
  players,
  tags,
  initial,
  prefilledFromLast,
  canDelete,
  inline = false,
  maxQuarter = 0,
  lineups = {},
}: {
  matchId: string;
  eventId: string | null;
  players: P[];
  tags: Tag[];
  initial: GoalEventInput;
  prefilledFromLast: boolean;
  /** 기록 삭제는 감독만 (기록원은 고치기만) */
  canDelete: boolean;
  /** 경기 중 탭에 펼쳐 둔다: 카드 안 저장, 저장하면 화면 그대로 다음 기록 (정현님 12/10) */
  inline?: boolean;
  /** 이 경기에서 이미 쓴 가장 큰 쿼터 (칩 개수) */
  maxQuarter?: number;
  /** 쿼터별 작전판 배치 (경기 전에 정한 것). 쿼터를 고르면 코트 위·GK가 따라온다 */
  lineups?: Record<number, { gk: string | null; onCourt: string[] }>;
}) {
  const router = useRouter();
  const [v, setV] = useState<GoalEventInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [showNote, setShowNote] = useState(Boolean(initial.note));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();

  const isFor = v.side === "for";
  const fieldPlayers = players.filter((p) => p.id !== v.goalkeeperId);
  const sideTags = tags.filter((t) => t.kind === (isFor ? "goal_type" : "concede_cause"));
  const courtFull = v.onCourt.length >= MAX_ON_COURT;

  // 쿼터 작전판 배치를 이 경기 출전 선수로 (필드는 최대 MAX_ON_COURT명)
  const lineupFor = (q: number | null | undefined) => {
    const l = q != null ? lineups[q] : undefined;
    if (!l) return null;
    const ok = (id: string | null) => !!id && players.some((p) => p.id === id);
    const gk = ok(l.gk) ? l.gk : null;
    const onCourt = l.onCourt.filter((id) => ok(id) && id !== gk).slice(0, MAX_ON_COURT);
    return onCourt.length || gk ? { goalkeeperId: gk, onCourt } : null;
  };
  const lineup = lineupFor(v.quarter);
  const sameAsLineup =
    !!lineup && lineup.goalkeeperId === v.goalkeeperId && lineup.onCourt.length === v.onCourt.length && lineup.onCourt.every((id) => v.onCourt.includes(id));
  // 작전판대로면 코트 위·GK는 한 줄로 접어 둔다 (정현님 12/11: 따로 안 골라도 되게). 「바꾸기」로 펼친다
  const [editCourt, setEditCourt] = useState(false);

  const patch = (p: Partial<GoalEventInput>) => {
    setError(null);
    setV((prev) => ({ ...prev, ...p }));
  };

  // 득점자·어시스트는 당연히 코트 위에 있었다 → 자리가 있으면 자동으로 넣는다
  const withOnCourt = (court: string[], id: string | null) =>
    id && id !== v.goalkeeperId && !court.includes(id) && court.length < MAX_ON_COURT ? [...court, id] : court;

  const pickScorer = (id: string) => {
    const scorerId = v.scorerId === id ? null : id;
    patch({
      scorerId,
      isOwnGoal: false,
      assistId: v.assistId === scorerId ? null : v.assistId,
      onCourt: withOnCourt(v.onCourt, scorerId),
    });
  };
  const pickAssist = (id: string | null) => {
    const assistId = v.assistId === id ? null : id;
    patch({ assistId, onCourt: withOnCourt(v.onCourt, assistId) });
  };
  const pickGk = (id: string) => {
    const goalkeeperId = v.goalkeeperId === id ? null : id;
    patch({ goalkeeperId, onCourt: v.onCourt.filter((p) => p !== goalkeeperId) });
  };
  const toggleCourt = (id: string) =>
    patch({ onCourt: v.onCourt.includes(id) ? v.onCourt.filter((p) => p !== id) : [...v.onCourt, id] });
  const toggleTag = (id: number) =>
    patch({ tagIds: v.tagIds.includes(id) ? v.tagIds.filter((t) => t !== id) : [...v.tagIds, id] });
  const switchSide = (side: Side) =>
    side !== v.side && patch({ side, tagIds: [], scorerId: null, assistId: null, isOwnGoal: false });

  const missingScorerOnCourt =
    isFor && v.scorerId && v.scorerId !== v.goalkeeperId && !v.onCourt.includes(v.scorerId);

  const save = (next: "match" | "another") =>
    start(async () => {
      const res = await saveGoalEvent(matchId, eventId, v, inline ? "stay" : next);
      if (res.error) return setError(res.error);
      // 저장하면 목록·스코어가 새로 그려지고, 이 폼은 다음 기록용으로 다시 열린다 (key = 기록 수).
      // 기록을 다 적으면 자동 단계가 '경기 후'로 바뀌니 경기 중 탭에 머문다
      if (inline) router.replace(`/coach/matches/${matchId}?t=during`, { scroll: false });
    });

  // 쿼터 칩: 기본 4개, 이미 쓴 쿼터가 더 크면 거기까지, 「+」로 하나씩 (최대 10)
  const [quarterCount, setQuarterCount] = useState(Math.max(4, maxQuarter, v.quarter ?? 0));

  return (
    <div className={inline ? "space-y-5" : "mt-5 space-y-6 pb-28"}>
      {/* 정현님 12/11: 쿼터별로 기록. 직전 기록의 쿼터가 기본 */}
      <Field label="몇 쿼터">
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: quarterCount }, (_, i) => i + 1).map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={v.quarter === q}
              onClick={() => {
                const next = v.quarter === q ? null : q;
                const l = lineupFor(next);
                // 쿼터를 바꾸면 그 쿼터 작전판 배치로 (득점자·어시스트는 코트 위에 넣는다)
                patch(l ? { quarter: next, goalkeeperId: l.goalkeeperId, onCourt: l.onCourt } : { quarter: next });
              }}
              className={`min-h-10 min-w-12 rounded-lg border px-3 text-sm ${v.quarter === q ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line"}`}
            >
              {q}쿼터
            </button>
          ))}
          {quarterCount < 10 && (
            <button type="button" onClick={() => setQuarterCount((n) => n + 1)} className="min-h-10 rounded-lg px-2 text-sm text-muted">
              + 쿼터
            </button>
          )}
        </div>
      </Field>

      {/* 우리 골 / 실점 */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-line/40 p-1">
        <TapChip selected={isFor} onClick={() => switchSide("for")}>
          우리 골
        </TapChip>
        <TapChip selected={!isFor} tone="danger" onClick={() => switchSide("against")}>
          실점
        </TapChip>
      </div>

      {isFor ? (
        <>
          <Field label="누가 넣었나요">
            <Grid>
              {players.map((p) => (
                <TapChip key={p.id} selected={v.scorerId === p.id} onClick={() => pickScorer(p.id)}>
                  <Name p={p} />
                </TapChip>
              ))}
              <TapChip
                selected={v.isOwnGoal}
                onClick={() => patch({ isOwnGoal: !v.isOwnGoal, scorerId: null, assistId: null })}
                className="text-sm"
              >
                상대 자책골
              </TapChip>
            </Grid>
          </Field>

          {!v.isOwnGoal && (
            <Field label="어시스트">
              <Grid>
                <TapChip selected={v.assistId === null} onClick={() => pickAssist(null)} className="text-sm">
                  없음
                </TapChip>
                {players
                  .filter((p) => p.id !== v.scorerId)
                  .map((p) => (
                    <TapChip key={p.id} selected={v.assistId === p.id} onClick={() => pickAssist(p.id)}>
                      <Name p={p} />
                    </TapChip>
                  ))}
              </Grid>
            </Field>
          )}
        </>
      ) : (
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-card px-4">
          <input
            type="checkbox"
            checked={v.isOwnGoal}
            onChange={(e) => patch({ isOwnGoal: e.target.checked })}
            className="h-5 w-5 accent-[var(--danger)]"
          />
          <span>우리 자책골</span>
        </label>
      )}

      <Field label={isFor ? "어떻게 넣었나요" : "왜 먹었나요"} hint="여러 개 골라도 돼요">
        <div className="flex flex-wrap gap-2">
          {sideTags.map((t) => (
            <TapChip key={t.id} selected={v.tagIds.includes(t.id)} tone={isFor ? "pitch" : "danger"} onClick={() => toggleTag(t.id)} className="px-4">
              {t.label}
            </TapChip>
          ))}
        </div>
      </Field>

      {sameAsLineup && !editCourt && !missingScorerOnCourt ? (
        <div className="rounded-xl bg-line/40 px-3 py-2.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block text-xs text-muted">코트 위 · {v.quarter}쿼터 작전판대로</span>
              <span className="block">
                {v.onCourt.map((id) => players.find((p) => p.id === id)?.name ?? "?").join(" · ")}
                {v.goalkeeperId && <span className="text-muted"> · GK {players.find((p) => p.id === v.goalkeeperId)?.name}</span>}
              </span>
            </span>
            <button type="button" onClick={() => setEditCourt(true)} className="min-h-9 shrink-0 px-1 text-xs text-muted underline">
              교체했어요
            </button>
          </div>
        </div>
      ) : (
      <>
      <Field
        label={`그 순간 코트 위 필드 4명`}
        // 정현님 12/10: 몇 명 골랐는지는 안 보여 준다 (4명이 차면 나머지는 눌리지 않는다)
        hint={prefilledFromLast && v.onCourt.length > 0 ? "직전 기록 그대로" : undefined}
      >
        <Grid>
          {fieldPlayers.map((p) => {
            const on = v.onCourt.includes(p.id);
            return (
              <TapChip key={p.id} selected={on} disabled={!on && courtFull} onClick={() => toggleCourt(p.id)}>
                <Name p={p} />
              </TapChip>
            );
          })}
        </Grid>
        {missingScorerOnCourt && (
          <p className="mt-2 text-xs text-danger">득점자가 코트 위 4명에 없어요. 한 명을 빼고 득점자를 넣어주세요.</p>
        )}
      </Field>

      <Field label="골키퍼">
        <Grid>
          {players.map((p) => (
            <TapChip key={p.id} selected={v.goalkeeperId === p.id} onClick={() => pickGk(p.id)} className="text-sm">
              <Name p={p} />
            </TapChip>
          ))}
        </Grid>
      </Field>
      </>
      )}

      {showNote ? (
        <label className="block">
          <span className="text-sm text-muted">메모 (선택)</span>
          <input
            value={v.note}
            onChange={(e) => patch({ note: e.target.value })}
            maxLength={200}
            placeholder="예) 후반 초반, 킥인 약속 2번"
            className="input mt-1"
            autoFocus={!initial.note}
          />
        </label>
      ) : (
        <button type="button" onClick={() => setShowNote(true)} className="text-sm text-muted">
          + 메모 추가
        </button>
      )}

      <ErrorBox error={error} />

      {eventId && !canDelete && (
        <p className="border-t border-line pt-4 text-center text-xs text-muted">기록 삭제는 감독만 할 수 있어요. 잘못 넣었으면 고쳐서 저장하세요.</p>
      )}
      {eventId && canDelete && (
        <div className="border-t border-line pt-4">
          {confirmDelete ? (
            <div className="flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setConfirmDelete(false)}>
                취소
              </button>
              <button
                type="button"
                disabled={pending}
                className="btn-ghost flex-1 border-danger text-danger"
                onClick={() => start(async () => setError((await deleteGoalEvent(matchId, eventId)).error))}
              >
                이 기록 삭제
              </button>
            </div>
          ) : (
            <button type="button" className="w-full py-3 text-sm text-danger" onClick={() => setConfirmDelete(true)}>
              기록 삭제 (스코어는 그대로, 필요하면 직접 고치세요)
            </button>
          )}
        </div>
      )}

      {inline ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => save("match")}
          className={`w-full ${isFor ? "btn-primary" : "btn-ghost border-danger/40 text-danger"}`}
        >
          {pending ? "저장 중…" : isFor ? "우리 골 저장" : "실점 저장"}
        </button>
      ) : (
      <StickyActions>
        {!eventId && (
          <button type="button" disabled={pending} onClick={() => save("another")} className="btn-ghost flex-1 px-2">
            저장하고 하나 더
          </button>
        )}
        <button type="button" disabled={pending} onClick={() => save("match")} className="btn-primary flex-1">
          {pending ? "저장 중…" : "저장"}
        </button>
      </StickyActions>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between">
        <span className="text-sm font-semibold">{label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-3 gap-2">{children}</div>;
}

function Name({ p }: { p: P }) {
  return (
    <span className="block truncate">
      {p.name}
      {p.jersey != null && <span className="ml-1 text-xs opacity-60">{p.jersey}</span>}
    </span>
  );
}
