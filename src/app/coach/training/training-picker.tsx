"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatMatchDate } from "@/lib/matches";
import { DRILLS, STAGES, totalMin, type Picks, type Stage, type Training } from "@/lib/team-training";
import { DrillDetail } from "@/components/drill-detail";
import { markSaved } from "@/components/unsaved-guard";
import { ErrorBox, StickyActions } from "../matches/ui";
import { deleteTraining, saveTraining } from "./actions";

const EMPTY: Picks = { before: null, during: null, after: null };

export function TrainingPicker({ saved, ready, styleId, today }: { saved: Training[]; ready: boolean; styleId: string | null; today: string }) {
  const router = useRouter();
  const [day, setDay] = useState(saved[0]?.trained_on ?? today);
  const [picks, setPicks] = useState<Picks>(saved[0] ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const cur = saved.find((t) => t.trained_on === day);
  const same = !!cur && STAGES.every((s) => cur[s.id] === picks[s.id]);
  const left = STAGES.filter((s) => !picks[s.id]);

  // 이미 정한 날이면 그날 훈련을 열고, 아니면 고르던 것을 그대로 둔다
  const changeDay = (d: string) => {
    setDay(d);
    setError(null);
    const t = saved.find((x) => x.trained_on === d);
    if (t) setPicks(t);
  };
  const pick = (stage: Stage, id: string) => {
    setPicks((p) => ({ ...p, [stage]: id }));
    setError(null);
  };
  const run = (fn: () => Promise<{ error: string | null }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setError(r.error);
      if (r.error) return;
      markSaved();
      after?.();
      router.refresh();
    });

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">팀 훈련</h1>
        <p className="mt-1 text-sm text-muted">훈련 전·중·후에서 하나씩 고르면 그날 훈련이 완성돼요.</p>
        <p className="mt-1 text-xs text-muted">
          작은 게임으로, 공은 많이 만지고 기다리는 시간은 적게.{" "}
          <a href="https://www.dfb.de/mehr-fussball/dfb-akademie/trainingsphilosophie-deutschland" target="_blank" rel="noreferrer" className="underline">
            독일 유소년 훈련 기준
          </a>
          을 참고했어요.
        </p>
      </div>

      <label className="block">
        <span className="text-sm font-semibold">모이는 날</span>
        <input type="date" value={day} min={today} onChange={(e) => changeDay(e.target.value)} className="input mt-1" />
      </label>

      {STAGES.map((s) => (
        <fieldset key={s.id} className="space-y-2">
          <legend className="mb-2 font-semibold">
            {s.label} <span className="text-sm font-normal text-muted">{s.hint}</span>
          </legend>
          {DRILLS[s.id].map((d) => {
            const on = picks[s.id] === d.id;
            return (
              <div key={d.id} className={`card ${on ? "border-pitch ring-1 ring-pitch" : ""}`}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5">
                  <input
                    type="radio"
                    name={s.id}
                    checked={on}
                    onChange={() => pick(s.id, d.id)}
                    className="h-5 w-5 shrink-0 accent-pitch"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{d.name}</span>
                    <span className="block text-xs text-muted">{d.goal}</span>
                    {styleId && d.fits?.includes(styleId) && <span className="block text-xs font-semibold text-pitch">우리 팀 축구 유형과 잘 맞아요</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted tabular-nums">{d.min}분</span>
                </label>
                {on && (
                  <div className="border-t border-line px-4 py-3">
                    <DrillDetail d={d} />
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>
      ))}

      <ErrorBox error={error} />
      {!ready && <p className="text-sm text-muted">지금은 골라 보기만 돼요. 저장은 데이터 표를 추가한 뒤에 열려요.</p>}
      {cur && (
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => deleteTraining(day), () => setPicks(EMPTY))}
          className="min-h-11 w-full text-sm text-danger"
        >
          {formatMatchDate(day)} 훈련 지우기
        </button>
      )}

      <StickyActions>
        <button
          type="button"
          disabled={pending || !ready || !day || same || left.length > 0}
          onClick={() => run(() => saveTraining(day, picks))}
          className="btn-primary w-full disabled:opacity-50"
        >
          {pending
            ? "저장 중…"
            : left.length > 0
              ? `${left.map((s) => s.label).join(" · ")} 고르기`
              : same
                ? `저장됨 · 약 ${totalMin(picks)}분`
                : `이 훈련으로 저장 · 약 ${totalMin(picks)}분`}
        </button>
      </StickyActions>
    </>
  );
}
