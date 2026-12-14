"use client";

import { useState } from "react";
import { COACH_STYLES } from "@/lib/tactics";
import { DEMO_PLAYERS, DEMO_STYLE } from "@/lib/demo";
import { StyleSim, StyleSummary } from "@/components/style-sim";
import { TeamSetPlays } from "@/components/team-set-plays";
import { learnFor } from "@/lib/learn";

// 데모: 유형을 골라 보기만 (저장 없음)
export function DemoTactics({ initialStyle }: { initialStyle?: string }) {
  const [style, setStyle] = useState(initialStyle && COACH_STYLES.some((s) => s.id === initialStyle) ? initialStyle : DEMO_STYLE);
  const [players, setPlayers] = useState(DEMO_PLAYERS);
  return (
    <>
      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">축구 유형</h2>
        <div className="flex flex-wrap gap-1.5">
          {COACH_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStyle(s.id)}
              aria-pressed={s.id === style}
              className={`min-h-9 rounded-full border px-3 text-sm ${s.id === style ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {s.kind}
            </button>
          ))}
        </div>
        <StyleSummary styleId={style} />
        {learnFor(style).length > 0 && (
          <div className="border-t border-line pt-3">
            <p className="text-xs font-semibold text-pitch">프로 경기에서 배우기</p>
            <ul className="mt-1 space-y-1">
              {learnFor(style).map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-sm font-medium underline underline-offset-2">
                    {l.title}
                  </a>
                  <span className="text-xs text-muted"> · {l.sub} · {l.why}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <section className="card space-y-2 p-4">
        <h2 className="font-semibold">시뮬레이션</h2>
        <p className="text-sm text-muted">옆의 선택지를 눌러 다음 장면으로 넘어가요.</p>
        <StyleSim styleId={style} players={players} onPlayers={setPlayers} />
      </section>
      <section className="card space-y-2 p-4">
        <h2 className="font-semibold">세트피스 약속</h2>
        <TeamSetPlays styleId={style} players={players} />
      </section>
    </>
  );
}
