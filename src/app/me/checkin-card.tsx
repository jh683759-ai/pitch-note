"use client";

import { useState, useTransition } from "react";
import { formatMatchDate } from "@/lib/matches";
import { BODY, MINUTES, PARTS, recoveryTip, bodyLabel, type Body, type MyCheckin } from "@/lib/conditioning";
import { saveCheckin } from "./actions";

const RPE_HINT: Record<number, string> = { 0: "전혀", 2: "가벼움", 4: "적당", 6: "힘듦", 8: "아주 힘듦", 10: "최대" };

/**
 * 경기 다음 날 30초: 얼마나 힘들었나(0~10) → 몸 상태 → (뻐근/아프면) 부위 → 저장.
 * 프로 구단의 sRPE·웰니스 체크를 질문 2개로 줄였다. 답하면 회복 한 줄.
 */
export function CheckinCard({ c }: { c: MyCheckin }) {
  const a = c.answered;
  const [editing, setEditing] = useState(!a);
  const [rpe, setRpe] = useState<number | null>(a?.rpe ?? null);
  const [minutes, setMinutes] = useState<number | null>(a?.minutes ?? null);
  const [body, setBody] = useState<Body | null>(a?.body ?? null);
  const [parts, setParts] = useState<string[]>(a?.sore_parts ?? []);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const showParts = body === "sore" || body === "hurt";

  if (!editing && a) {
    return (
      <section className="card p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted">컨디션 체크 완료 · vs {c.opponent}</p>
            <p className="mt-1 text-sm">
              힘든 정도 {a.rpe} · {bodyLabel(a.body)}
            </p>
            <p className="mt-1 text-sm text-pitch">{recoveryTip(a.body, a.sore_parts)}</p>
          </div>
          <button type="button" onClick={() => setEditing(true)} className="min-h-10 shrink-0 px-1 text-sm text-muted">
            고치기
          </button>
        </div>
      </section>
    );
  }

  const submit = () =>
    start(async () => {
      if (rpe == null || !body) {
        setError("힘든 정도와 몸 상태를 골라 주세요.");
        return;
      }
      const r = await saveCheckin({ matchId: c.match_id, rpe, minutes, body, parts: showParts ? parts : [] });
      setError(r.error);
      if (!r.error) setEditing(false);
    });

  return (
    <section className="card space-y-4 border-pitch p-4 ring-1 ring-pitch/30">
      <div>
        <h2 className="font-semibold">어제 경기 어땠어요? 30초 체크</h2>
        <p className="text-xs text-muted">
          {formatMatchDate(c.played_on)} vs {c.opponent} · 감독님만 봐요
        </p>
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-semibold">얼마나 힘들었어요?</legend>
        <div className="grid grid-cols-11 gap-0.5">
          {Array.from({ length: 11 }, (_, n) => (
            <button
              key={n}
              type="button"
              aria-pressed={rpe === n}
              aria-label={`${n}${RPE_HINT[n] ? ` ${RPE_HINT[n]}` : ""}`}
              onClick={() => setRpe(n)}
              className={`min-h-11 rounded-lg border text-sm font-semibold tabular-nums ${
                rpe === n ? "border-pitch bg-pitch text-white dark:text-black" : "border-line bg-card"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-muted">
          <span>0 전혀</span>
          <span>5 적당</span>
          <span>10 최대</span>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-sm font-semibold">지금 몸 상태</legend>
        <div className="grid grid-cols-4 gap-2">
          {BODY.map((b) => (
            <button
              key={b.value}
              type="button"
              aria-pressed={body === b.value}
              onClick={() => setBody(b.value)}
              className={`min-h-12 rounded-xl border text-sm font-semibold ${
                body === b.value
                  ? b.value === "hurt"
                    ? "border-danger bg-danger text-white dark:text-black"
                    : "border-pitch bg-pitch text-white dark:text-black"
                  : "border-line bg-card"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </fieldset>

      {showParts && (
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">어디가요?</legend>
          <div className="flex flex-wrap gap-2">
            {PARTS.map((p) => {
              const on = parts.includes(p.value);
              return (
                <button
                  key={p.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParts((xs) => (on ? xs.filter((x) => x !== p.value) : [...xs, p.value]))}
                  className={`min-h-10 rounded-full border px-3 text-sm ${on ? "border-danger bg-danger/10 font-semibold text-danger" : "border-line bg-card"}`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className="mb-1 text-sm font-semibold">
          몇 분쯤 뛰었어요? <span className="font-normal text-muted">(선택)</span>
        </legend>
        <div className="grid grid-cols-4 gap-2">
          {MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={minutes === m}
              onClick={() => setMinutes(minutes === m ? null : m)}
              className={`min-h-10 rounded-xl border text-sm ${minutes === m ? "border-pitch bg-pitch-soft font-semibold text-pitch" : "border-line bg-card"}`}
            >
              {m === 80 ? "80+" : m}분
            </button>
          ))}
        </div>
      </fieldset>

      {error && <p className="text-sm text-danger">{error}</p>}
      <button type="button" onClick={submit} disabled={pending} className="btn-primary w-full">
        {pending ? "저장 중…" : "저장"}
      </button>
    </section>
  );
}
