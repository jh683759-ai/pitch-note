"use client";

import { useState } from "react";
import { playTag } from "@/lib/conditioning";
import { coachStyle } from "@/lib/tactics";
import { playOptions, teamPlays, type SetPicks } from "@/lib/set-play-board";
import { SetPlayCard } from "@/components/set-play-pitch";

/**
 * 감독: 세트피스 약속 고르기 (정현님 12/31). 상황 칩(킥인·코너 × 공격·수비) → 약속 5개 중 하나 → 아래 판으로 바로 확인.
 * 우리 축구 유형의 약속이 「추천」. 저장은 바깥 카드의 저장 버튼.
 */
export function SetPlayPicker({
  styleId,
  players,
  picks,
  onPick,
}: {
  styleId: string;
  players: number;
  picks: SetPicks;
  onPick: (key: string, from: string) => void;
}) {
  const [tab, setTab] = useState("kick_in:attack");
  const plays = teamPlays(styleId, picks, players);
  const cur = plays.find((p) => p.key === tab) ?? plays[0];
  if (!cur) return null;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="상황">
        {["kick_in:attack", "corner:attack", "kick_in:defense", "corner:defense"].map((key) => {
          const [situation, side] = key.split(":");
          return (
            <button
              key={key}
              type="button"
              aria-pressed={key === cur.key}
              onClick={() => setTab(key)}
              className={`min-h-10 rounded-full border text-sm whitespace-nowrap ${key === cur.key ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line"}`}
            >
              {playTag(situation, side)}
            </button>
          );
        })}
      </div>
      <ul className="space-y-1.5" role="radiogroup" aria-label={`${playTag(cur.situation, cur.side)} 약속`}>
        {playOptions(styleId, cur.key).map((o) => {
          const on = o.from === cur.from;
          return (
            <li key={o.from}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onPick(cur.key, o.from)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm ${on ? "border-pitch bg-pitch-soft font-semibold" : "border-line"}`}
              >
                <span>
                  {on && <span className="mr-1 text-pitch">✓</span>}
                  {o.title}
                </span>
                <span className={`shrink-0 text-xs font-normal ${o.from === styleId ? "text-pitch" : "text-muted"}`}>
                  {o.from === styleId ? "우리 유형 추천" : coachStyle(o.from)?.kind}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <SetPlayCard
        // 약속·인원이 바뀌면 처음 단계부터
        key={`${cur.key}-${cur.from}-${players}`}
        tag={playTag(cur.situation, cur.side)}
        tagClass={cur.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}
        title={cur.title}
        steps={cur.steps}
        board={cur.board}
      />
    </div>
  );
}
