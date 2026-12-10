"use client";

import { useState } from "react";
import { playTag, type SetPlay } from "@/lib/conditioning";
import { SetPlayCard } from "@/components/set-play-pitch";

/**
 * 세트피스 약속 목록 (읽기). 경기 전 1분 확인용. 판은 이전·다음으로 단계별로 (정현님 12/9)
 * 정현님 12/10: 작전판이 쿼터마다 있으면 위에 쿼터 칩 → 그 쿼터 선수 이름으로
 */
export function SetPlaysList({ plays }: { plays: SetPlay[] }) {
  const labels = plays.find((p) => p.quarters?.length)?.quarters?.map((x) => x.label) ?? [];
  const [q, setQ] = useState(0);
  return (
    <div className="space-y-4">
      {labels.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="쿼터">
          {labels.map((l, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === q}
              onClick={() => setQ(i)}
              className={`min-h-9 rounded-full border px-3 text-sm ${i === q ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {l}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-4">
        {plays.map((p) => {
          const board = p.quarters?.[q]?.board ?? p.board;
          return (
            <li key={p.id}>
              <SetPlayCard
                // 쿼터를 바꾸면 인원이 다를 수 있어 처음 단계부터
                key={`${p.id}-${q}`}
                tag={playTag(p.situation, p.side)}
                tagClass={p.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}
                title={p.title}
                steps={p.steps}
                board={board}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
