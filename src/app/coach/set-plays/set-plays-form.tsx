"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorBox, StickyActions, TapChip } from "../matches/ui";
import { SIDES, SITUATIONS } from "@/lib/conditioning";
import { saveSetPlays, type SetPlayInput } from "./actions";

const EMPTY: SetPlayInput[] = [
  { situation: "kick_in", side: "attack", title: "", steps: ["", "", ""] },
  { situation: "corner", side: "defense", title: "", steps: ["", "", ""] },
];

/**
 * 약속마다: 상황(킥인·코너·프리킥) × 공격/수비 → 이름 → 순서 최대 4줄.
 * inline: 경기 전 카드 안에 펼쳐 둔다 (정현님 12/9, 작전판처럼). 저장 버튼은 카드 안, 고쳤을 때만.
 */
export function SetPlaysForm({ initial, inline = false }: { initial: SetPlayInput[]; inline?: boolean }) {
  const router = useRouter();
  const [plays, setPlays] = useState<SetPlayInput[]>(() =>
    (initial.length ? initial : EMPTY).map((p) => ({ ...p, steps: [...p.steps, "", "", ""].slice(0, Math.max(3, p.steps.length)) })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();

  const change = (f: (ps: SetPlayInput[]) => SetPlayInput[]) => {
    setSaved(false);
    setDirty(true);
    setPlays(f);
  };
  const update = (i: number, patch: Partial<SetPlayInput>) => change((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const save = () =>
    start(async () => {
      const r = await saveSetPlays(plays);
      setError(r.error);
      if (!r.error) {
        setSaved(true);
        setDirty(false);
        router.refresh();
      }
    });

  return (
    <div className={inline ? "space-y-3" : "space-y-4"}>
      {plays.map((p, i) => (
        <section key={i} className={inline ? "space-y-3 rounded-xl border border-line p-3" : "card space-y-3 p-4"}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">약속 {i + 1}</h2>
            <button
              type="button"
              onClick={() => change((ps) => ps.filter((_, j) => j !== i))}
              className="min-h-10 px-1 text-sm text-muted"
            >
              빼기
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SITUATIONS.map((s) => (
              <TapChip key={s.value} selected={p.situation === s.value} onClick={() => update(i, { situation: s.value })}>
                {s.label}
              </TapChip>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SIDES.map((s) => (
              <TapChip
                key={s.value}
                selected={p.side === s.value}
                tone={s.value === "defense" ? "danger" : "pitch"}
                onClick={() => update(i, { side: s.value })}
              >
                {s.value === "attack" ? "우리 공 · 공격" : "상대 공 · 수비"}
              </TapChip>
            ))}
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">이름</span>
            <input
              value={p.title}
              maxLength={30}
              onChange={(e) => update(i, { title: e.target.value })}
              placeholder={p.side === "attack" ? "예) 킥인 원투" : "예) 코너 지역 수비"}
              className="input"
            />
          </label>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">순서</legend>
            <div className="space-y-2">
              {p.steps.map((s, k) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="w-4 text-sm text-muted tabular-nums">{k + 1}</span>
                  <input
                    value={s}
                    maxLength={60}
                    onChange={(e) => update(i, { steps: p.steps.map((x, m) => (m === k ? e.target.value : x)) })}
                    placeholder={
                      k === 0
                        ? p.side === "attack"
                          ? "예) 키커는 오른발, 낮고 빠르게"
                          : "예) 가까운 포스트에 1명"
                        : k === 1
                          ? p.side === "attack"
                            ? "예) 피보가 내려와 받아 원터치"
                            : "예) 키커 앞 1명, 짧은 패스 막기"
                          : "(선택)"
                    }
                    className="input flex-1"
                  />
                </div>
              ))}
              {p.steps.length < 4 && (
                <button type="button" onClick={() => update(i, { steps: [...p.steps, ""] })} className="min-h-10 text-sm text-muted">
                  + 한 줄 더
                </button>
              )}
            </div>
          </fieldset>
        </section>
      ))}

      {plays.length < 4 && (
        <button
          type="button"
          onClick={() => change((ps) => [...ps, { situation: "kick_in", side: "attack", title: "", steps: ["", "", ""] }])}
          className="btn-ghost w-full"
        >
          + 약속 추가
        </button>
      )}
      <ErrorBox error={error} />
      {inline ? (
        (dirty || pending || saved) && (
          <button type="button" onClick={save} disabled={pending || !dirty} className="btn-primary w-full">
            {pending ? "저장 중…" : saved && !dirty ? "약속 저장했어요" : "세트피스 약속 저장"}
          </button>
        )
      ) : (
        <StickyActions>
          <button type="button" onClick={save} disabled={pending} className="btn-primary flex-1">
            {pending ? "저장 중…" : saved ? "저장했어요" : "저장"}
          </button>
        </StickyActions>
      )}
    </div>
  );
}
