"use client";

import { useState } from "react";
import type { MyNextMatch } from "@/lib/next-match";
import { RoleList, TacticPitch } from "@/components/tactic-pitch";

/** 다음 경기 작전판: 판(쿼터)이 여럿이면 위에 쿼터 칩 (정현님 12/10: 세트피스 약속과 똑같이) */
export function QuarterBoards({ boards }: { boards: MyNextMatch["boards"] }) {
  const [q, setQ] = useState(0);
  const b = boards[Math.min(q, boards.length - 1)];
  if (!b) return null;
  return (
    <div>
      <p className="text-xs font-semibold text-muted">작전판</p>
      {boards.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-1.5" role="tablist" aria-label="쿼터">
          {boards.map((x, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === q}
              onClick={() => setQ(i)}
              className={`min-h-9 rounded-full border px-3 text-sm ${i === q ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {x.title || `${i + 1}쿼터`}
            </button>
          ))}
        </div>
      )}
      <div className="mt-2 flex gap-3">
        <TacticPitch spots={b.spots} small className="w-32 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <RoleList spots={b.spots} />
        </div>
      </div>
    </div>
  );
}
