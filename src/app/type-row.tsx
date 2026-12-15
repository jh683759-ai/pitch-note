"use client";

import Link from "next/link";
import { useState } from "react";
import { PLAYER_TYPES, TYPE_GROUPS, type PlayerType } from "@/lib/player-types";

/** 홈 선수 유형: 자리 칩으로 고르고, 고른 자리의 카드만 옆으로 넘긴다 (정현님 12/15) */
export function TypeRow() {
  const [g, setG] = useState<PlayerType["group"]>("mid");
  const list = PLAYER_TYPES.filter((t) => t.group === g);
  return (
    <>
      <div className="mt-3 flex gap-1.5" role="tablist" aria-label="자리">
        {TYPE_GROUPS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={x.id === g}
            onClick={() => setG(x.id)}
            className={`min-h-9 flex-1 whitespace-nowrap rounded-full border px-2 text-sm font-medium ${x.id === g ? "border-pitch bg-pitch-soft text-pitch" : "border-line text-muted"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <ul className="-mx-5 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {list.map((t) => (
          <li key={t.id} className="w-56 shrink-0 snap-start">
            <Link href={`/types/${t.id}`} className="card block h-full p-3">
              <p className="text-xs font-semibold text-pitch">풋살에선 {t.futsal}</p>
              <p className="mt-0.5 font-medium">{t.name}</p>
              <p className="mt-0.5 text-xs text-muted">{t.one.split(".")[0]}</p>
              <p className="mt-1 text-xs text-muted">{t.players}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
