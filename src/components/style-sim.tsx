"use client";

import { useMemo } from "react";
import { BoardEditor } from "@/app/coach/matches/[id]/board-editor";
import { applyCoachShape, coachStyle, emptyBoard } from "@/lib/tactics";

/**
 * 우리 팀 축구 유형 시뮬레이션 (정현님 12/10: 홈에서 감독이, 선수는 언제든 돌려 본다).
 * 작전판의 시뮬레이션 모드: 이름 없이 자리만, 저장 없이. 인원은 그 자리에서 바꿔 볼 수 있다.
 */
export function StyleSim({ styleId }: { styleId: string }) {
  const initial = useMemo(() => [applyCoachShape(emptyBoard("우리 팀"), styleId)], [styleId]);
  if (!coachStyle(styleId)) return null;
  // 유형이 바뀌면 처음부터 (key)
  return <BoardEditor key={styleId} mode="sim" teamStyle={styleId} initialBoards={initial} onChange={noop} />;
}

const noop = () => {};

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
