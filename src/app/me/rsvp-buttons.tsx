"use client";

import { useEffect, useTransition, useState } from "react";
import { RSVP, type RsvpAnswer } from "@/lib/matches";
import { setMyRsvp } from "./actions";

/** 갈게요 / 못 가요 둘 중 하나. 누르면 바로 저장 (다시 눌러 비우지 않는다). */
export function RsvpButtons({ matchId, answer, locked = false }: { matchId: string; answer: RsvpAnswer | null; locked?: boolean }) {
  // 고른 값을 화면에 그대로 둔다 (정현님 12/10: 다시 누르면 취소되는 것처럼 보였다 — 낙관적 표시가 서버 값 오기 전에 풀려서)
  const [shown, setShown] = useState(answer);
  useEffect(() => setShown(answer), [answer]);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const press = (v: RsvpAnswer) => {
    // 갈게요·못 가요 둘 중 하나. 이미 고른 걸 다시 눌러도 그대로
    if (shown === v || locked) return;
    const before = shown;
    setShown(v);
    start(async () => {
      const res = await setMyRsvp(matchId, v);
      if (res.error) setShown(before);
      setError(res.error);
    });
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {RSVP.map((o) => {
          const on = shown === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              disabled={locked}
              onClick={() => press(o.value)}
              className={`min-h-12 rounded-xl border font-semibold disabled:cursor-not-allowed ${locked && !on ? "opacity-50 " : ""}${
                on
                  ? o.value === "yes"
                    ? "border-pitch bg-pitch text-white dark:text-black"
                    : "border-danger bg-danger text-white dark:text-black"
                  : "border-line bg-card text-foreground"
              }`}
            >
              {on ? "✓ " : ""}
              {o.label}
            </button>
          );
        })}
      </div>
      {/* 정현님 12/10: 경기 당일에는 못 바꾼다 */}
      {locked && <p className="mt-1 text-xs text-muted">경기 당일이라 바꿀 수 없어요. 못 오게 되면 감독님께 말해 주세요.</p>}
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
