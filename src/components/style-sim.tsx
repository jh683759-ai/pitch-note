"use client";

import { useMemo, useState } from "react";
import { BoardEditor, type RosterPlayer } from "@/app/coach/matches/[id]/board-editor";
import { applyCoachShape, coachStyle, DEFAULT_PLAYERS, emptyBoard } from "@/lib/tactics";

/**
 * 우리 팀 축구 유형 시뮬레이션 (정현님 12/10: 홈에서 감독이, 선수는 언제든 돌려 본다).
 * 작전판의 시뮬레이션 모드: 저장 없이. 홈은 이름 없이 자리만, 선수 화면은 다음 경기 쿼터 작전판 이름 (12/10).
 */
export function StyleSim({
  styleId,
  players = DEFAULT_PLAYERS,
  onPlayers,
  viewOnly = false,
  quarters,
}: {
  styleId: string;
  /** 시작 인원 (팀 기본 인원) */
  players?: number;
  /** 인원을 바꾸면 알린다 (홈에서 팀 인원으로 저장할 때) */
  onPlayers?: (n: number) => void;
  /** 선수 화면: 인원 조절·설명 없이 판과 선택지만 (정현님 12/10) */
  viewOnly?: boolean;
  /** 다음 경기 작전판 쿼터들 (정현님 12/10): 위에 쿼터 칩, 고른 쿼터 인원·자리에 선수 이름 */
  quarters?: { label: string; spots: { position: string; name: string | null }[] }[];
}) {
  const [q, setQ] = useState(0);
  const cur = quarters?.[Math.min(q, (quarters?.length ?? 1) - 1)];
  const n = cur?.spots.length || players;
  const { initial, roster } = useMemo(() => {
    const b = applyCoachShape(emptyBoard("우리 팀", n), styleId);
    if (!cur) return { initial: [b], roster: [] as RosterPlayer[] };
    // 같은 포지션 자리를 앞에서부터 하나씩: 그 쿼터 작전판 선수 이름 (이름만 쓰는 가짜 id)
    const used = new Set<number>();
    const roster: RosterPlayer[] = [];
    // 정현님 12/11: 같은 포지션이 없으면(유형 포메이션과 판 포지션이 다를 때) 남은 이름을 차례로 — 내 이름이 빠지지 않게
    const pick = (pos: string) => {
      const same = cur.spots.findIndex((x, j) => !used.has(j) && x.name && x.position === pos);
      if (same >= 0) return same;
      return pos === "GK" ? -1 : cur.spots.findIndex((x, j) => !used.has(j) && x.name && x.position !== "GK" && !b.spots.some((y) => y.position === x.position));
    };
    const spots = b.spots.map((sp, slot) => {
      const i = pick(sp.position);
      if (i < 0 || !cur.spots[i].name) return sp;
      used.add(i);
      const id = `q${slot}`;
      roster.push({ id, name: cur.spots[i].name!, jersey: null, guest: false, main: null, planned: null, squad: null, rsvp: null });
      return { ...sp, player_id: id };
    });
    return { initial: [{ ...b, spots }], roster };
  }, [styleId, n, cur]);
  if (!coachStyle(styleId)) return null;
  return (
    <div className="space-y-2">
      {quarters && quarters.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="쿼터">
          {quarters.map((x, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === q}
              onClick={() => setQ(i)}
              className={`min-h-9 rounded-full border px-3 text-sm ${i === q ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      )}
      {/* 유형·인원·쿼터가 바뀌면 처음부터 (key) */}
      <BoardEditor
        key={`${styleId}-${n}-${q}`}
        mode="sim"
        teamStyle={styleId}
        initialBoards={initial}
        roster={roster}
        viewOnly={viewOnly}
        onChange={(bs) => onPlayers?.(bs[0]?.players ?? players)}
      />
    </div>
  );
}

/** 유형 설명 (대표 감독·핵심·이런 팀에·따라 하기). 홈·선수 화면 공용 */
export function StyleSummary({ styleId }: { styleId: string }) {
  const style = coachStyle(styleId);
  if (!style) return null;
  return (
    <div className="space-y-0.5 text-sm">
      <p className="text-xs text-muted">대표 감독 · {style.coach}</p>
      <p className="font-semibold">{style.idea}</p>
      <p>
        <span className="mr-1 text-xs text-muted">{style.team}</span>
        {style.teamNote}
      </p>
      <p>
        <span className="mr-1 text-xs font-semibold text-pitch">이런 팀에</span>
        {style.fits}
      </p>
      <p>
        <span className="mr-1 text-xs font-semibold text-pitch">따라 하기</span>
        {style.amateur}
      </p>
    </div>
  );
}
