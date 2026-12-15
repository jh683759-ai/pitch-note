"use client";

import { useState } from "react";
import { SetPlayCard } from "@/components/set-play-pitch";
import type { Scene } from "@/lib/basics";

/** 장면 칩(공격·수비·전환 또는 비교하는 두 방식) → 세트피스처럼 이전·다음으로 단계만 넘겨 본다 */
export function BasicScenes({ scenes }: { scenes: Scene[] }) {
  const [i, setI] = useState(0);
  const s = scenes[i];
  return (
    <div className="space-y-3">
      {scenes.length > 1 && (
        <div className="flex gap-1.5" role="tablist">
          {scenes.map((sc, k) => (
            <button
              key={sc.tag}
              type="button"
              role="tab"
              aria-selected={k === i}
              onClick={() => setI(k)}
              className={`min-h-9 flex-1 whitespace-nowrap rounded-full border px-2 text-[13px] font-medium ${k === i ? "border-pitch bg-pitch-soft text-pitch" : "border-line text-muted"}`}
            >
              {sc.tag}
            </button>
          ))}
        </div>
      )}
      <SetPlayCard key={i} tag={s.tag} tagClass="bg-pitch-soft text-pitch" title={s.title} steps={s.steps} board={s.board} />
    </div>
  );
}
