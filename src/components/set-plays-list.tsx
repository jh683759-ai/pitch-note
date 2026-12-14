"use client";

import { useState } from "react";
import { playTag, type SetPlay } from "@/lib/conditioning";
import { buildPlay, namesFor, SET_TEMPLATES } from "@/lib/set-play-board";
import { SetPlayCard } from "@/components/set-play-pitch";

/** 작전판 한 판(쿼터): 자리별 포지션·선수 이름 */
export type QuarterBoard = { label: string; spots: { position: string; name: string | null }[] };

/**
 * 세트피스 약속 목록 (읽기). 경기 전 1분 확인용. 판은 이전·다음으로 단계별로 (정현님 12/9)
 * 정현님 12/10: 위에 작전판처럼 쿼터 칩 → 그 쿼터 작전판의 인원·자리 그대로 약속 판에 이름을 넣는다
 */
export function SetPlaysList({ plays, quarters = [] }: { plays: SetPlay[]; quarters?: QuarterBoard[] }) {
  const [q, setQ] = useState(0);
  const cur = quarters[q];
  const tplOf = (p: SetPlay) => (p.tpl ? SET_TEMPLATES[p.tpl.style]?.[p.tpl.i] : undefined);
  const boardOf = (p: SetPlay) => {
    const t = tplOf(p);
    if (!cur || !t) return p.board;
    const built = buildPlay(t, cur.spots.length || 5).board;
    return { ...built, names: namesFor(built.labels, cur.spots) };
  };
  return (
    <div className="space-y-4">
      {quarters.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="쿼터">
          {quarters.map((b, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === q}
              onClick={() => setQ(i)}
              className={`min-h-9 rounded-full border px-3 text-sm ${i === q ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {b.label}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-4">
        {plays.map((p) => (
          <li key={p.id}>
            <SetPlayCard
              // 쿼터를 바꾸면 인원이 다를 수 있어 처음 단계부터
              key={`${p.id}-${q}`}
              tag={playTag(p.situation, p.side)}
              tagClass={p.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}
              // 유형 약속이면 문구는 코드의 최신 것 (12/11: 저장할 때 복사된 옛 문구가 남지 않게). 판은 그대로 저장된 것
              title={tplOf(p)?.title ?? p.title}
              steps={tplOf(p)?.steps ?? p.steps}
              board={boardOf(p)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
