"use client";

import { useMemo } from "react";
import { BoardEditor, type RosterPlayer } from "@/app/coach/matches/[id]/board-editor";
import { applyCoachShape, coachStyle, DEFAULT_PLAYERS, emptyBoard } from "@/lib/tactics";

/**
 * 우리 팀 축구 유형 시뮬레이션 (정현님 12/10: 홈에서 감독이, 선수는 언제든 돌려 본다).
 * 작전판의 시뮬레이션 모드: 저장 없이. 다음 경기 작전판이 있으면 그 선수 이름으로, 없으면 자리만. 인원은 그 자리에서 바꿔 볼 수 있다.
 */
export function StyleSim({
  styleId,
  players = DEFAULT_PLAYERS,
  onPlayers,
  lineup,
}: {
  styleId: string;
  /** 시작 인원 (팀 기본 인원) */
  players?: number;
  /** 인원을 바꾸면 알린다 (홈에서 팀 인원으로 저장할 때) */
  onPlayers?: (n: number) => void;
  /**
   * 다음 경기 작전판 자리 (정현님 12/10: 감독이 경기 전에 넣은 선수 이름으로 시뮬레이션).
   * 주면 그 인원으로 시작하고, 같은 포지션 자리에 이름을 넣는다.
   */
  lineup?: { position: string; name: string | null; jersey: number | null }[];
}) {
  const named = lineup?.some((l) => l.name) ? lineup : undefined;
  const start = named?.length ?? players;
  const { initial, roster } = useMemo(() => {
    const board = applyCoachShape(emptyBoard("우리 팀", start), styleId);
    if (!named) return { initial: [board], roster: [] as RosterPlayer[] };
    // 같은 포지션 자리에 앞에서부터 하나씩 (판 모양이 바뀌어도 포지션으로 맞춘다)
    const used = new Set<number>();
    const roster: RosterPlayer[] = [];
    const spots = board.spots.map((sp) => {
      const i = named.findIndex((l, j) => !used.has(j) && l.name && l.position === sp.position);
      if (i < 0) return { ...sp, player_id: null };
      used.add(i);
      const id = `lineup-${i}`;
      roster.push({ id, name: named[i].name!, jersey: named[i].jersey, guest: false, main: null, planned: null, squad: null, rsvp: null });
      return { ...sp, player_id: id };
    });
    return { initial: [{ ...board, spots }], roster };
  }, [styleId, start, named]);
  if (!coachStyle(styleId)) return null;
  // 유형·시작 인원이 바뀌면 처음부터 (key)
  return (
    <BoardEditor
      key={`${styleId}-${start}-${roster.map((r) => r.name).join(",")}`}
      mode="sim"
      teamStyle={styleId}
      initialBoards={initial}
      roster={roster}
      onChange={(bs) => onPlayers?.(bs[0]?.players ?? start)}
    />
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
