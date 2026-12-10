"use client";

import { useState } from "react";
import { OppFace, PitchLines, TokenFace } from "@/components/tactic-pitch";
import type { DrawSpot } from "@/lib/tactics";
import type { SetBoard, SetFrame, SetPos } from "@/lib/set-play-board";

/**
 * 세트피스 약속 보기 (정현님 12/10): 작전판에서 고른 축구 유형으로 정해지고 손으로 고치지 않는다.
 * 작전판처럼 판에 선(움직임 점선·패스 노란 실선·상대 빨간 점선)과 선수 이름을 넣고, 이전·다음으로 하나씩 넘긴다.
 */

/** 단계가 넘어갈 때 선수·공이 미끄러져 움직이는 시간 (작전판과 같은 700ms) */
const SLIDE = "transition-[left,top] duration-700 ease-in-out";
/** 작은 선수 표시(h-7)의 동그라미 가운데가 자리에 오게 (이름은 아래로) */
const TOKEN_AT = "-translate-x-1/2 -translate-y-[14px]";
const LABEL_POS: Record<string, string> = { GK: "GK", 픽소: "FIXO", 아라: "ALA", 피보: "PIVO" };
const OPP_RED = "#f87171";

/** 앞 단계 → 이 단계 움직임: 우리 점선(흰), 상대 점선(빨강), 공 노란 실선 */
function moves(prev: SetFrame | undefined, cur: SetFrame) {
  if (!prev) return { arrows: [], passes: [] };
  const moved = (a: SetPos, b: SetPos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 1;
  const line = (a: SetPos, b: SetPos) => ({ x: a.x, y: a.y, ax: b.x, ay: b.y });
  return {
    arrows: [
      ...cur.spots.flatMap((s, i) => (moved(prev.spots[i], s) ? [line(prev.spots[i], s)] : [])),
      ...(cur.opp ?? []).flatMap((o, i) => (prev.opp?.[i] && moved(prev.opp[i], o) ? [{ ...line(prev.opp[i], o), color: OPP_RED }] : [])),
    ],
    passes: moved(prev.ball, cur.ball) ? [line(prev.ball, cur.ball)] : [],
  };
}

/** 단계 이름: 0 = 시작 자리, 그다음은 순서 글 그 줄 */
const stepText = (steps: string[], k: number) => (k === 0 ? "시작 자리" : steps[k - 1]?.trim() || `${k}단계`);

/** 판 한 장 (단계 k). 선수 이름이 있으면 작전판처럼 이름, 없으면 자리 이름 */
function FrameView({ board, k }: { board: SetBoard; k: number }) {
  const cur = board.frames[k];
  const { arrows, passes } = moves(board.frames[k - 1], cur);
  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#1f7a4d]">
      <PitchLines arrows={arrows} passes={passes} />
      <span className="pointer-events-none absolute top-1 left-2 text-[10px] font-semibold text-white/70">↑ 공격</span>
      {(cur.opp ?? []).map((o, i) => (
        <span key={`o${i}`} aria-label="상대" className={`absolute -translate-x-1/2 -translate-y-1/2 ${SLIDE}`} style={{ left: `${o.x}%`, top: `${o.y}%` }}>
          <OppFace small />
        </span>
      ))}
      {cur.spots.map((s, i) => {
        const label = board.labels[i] ?? "";
        const spot = { slot: i, position: LABEL_POS[label] ?? "ALA", name: board.names?.[i] ?? null, jersey: null } as unknown as DrawSpot;
        return (
          <span key={i} aria-label={`${board.names?.[i] ?? label} (${label})`} className={`absolute ${TOKEN_AT} ${SLIDE}`} style={{ left: `${s.x}%`, top: `${s.y}%` }}>
            <TokenFace s={spot} small />
          </span>
        );
      })}
      <span
        aria-label="공"
        className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow ring-2 ring-black/70 ${SLIDE}`}
        style={{ left: `${cur.ball.x}%`, top: `${cur.ball.y}%` }}
      />
    </div>
  );
}

/** 세트피스 약속 한 개: 이름 → 판 + 이전·다음 → 순서 (지금 단계 줄 강조) */
export function SetPlayCard({ tag, tagClass, title, steps, board }: { tag: string; tagClass: string; title: string; steps: string[]; board: SetBoard }) {
  const [k0, setK] = useState(0);
  const n = board.frames.length;
  const k = Math.min(k0, n - 1);
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        <span className={`mr-2 rounded-full px-2 py-0.5 text-xs ${tagClass}`}>{tag}</span>
        {title}
      </p>
      <div className="mx-auto w-full max-w-60 space-y-1.5">
        <p className="min-h-8 text-center text-xs">
          <span className="font-semibold text-pitch">{k === 0 ? "시작" : `${k}단계`}</span> · {stepText(steps, k)}
        </p>
        <FrameView board={board} k={k} />
        {n > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setK(Math.max(0, k - 1))}
              disabled={k === 0}
              className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40"
            >
              ← 이전
            </button>
            <span className="w-10 text-center text-xs tabular-nums text-muted">
              {k}/{n - 1}
            </span>
            <button
              type="button"
              onClick={() => setK(Math.min(n - 1, k + 1))}
              disabled={k >= n - 1}
              className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40"
            >
              다음 →
            </button>
          </div>
        )}
      </div>
      <ol className="space-y-0.5 pl-1 text-sm">
        {steps.map((s, i) => (
          <li key={i} className={`flex gap-2 rounded px-1 ${k === i + 1 ? "bg-pitch-soft font-semibold" : ""}`}>
            <span className="text-muted tabular-nums">{i + 1}.</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
