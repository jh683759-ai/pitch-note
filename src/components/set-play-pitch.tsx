"use client";

import { useEffect, useRef, useState } from "react";
import { PitchLines } from "@/components/tactic-pitch";
import { MAX_FRAMES, SET_LABELS, type SetBoard, type SetFrame, type SetPos } from "@/lib/set-play-board";

/** 판 위 표시 하나: 0~4 = 선수 자리, "ball" = 공 */
type Key = number | "ball";

/** 앞 단계 → 이 단계 움직임: 선수는 점선, 공은 노란 실선 */
function moves(prev: SetFrame | undefined, cur: SetFrame) {
  if (!prev) return { arrows: [], passes: [] };
  const moved = (a: SetPos, b: SetPos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) >= 1;
  return {
    arrows: cur.spots.flatMap((s, i) => (moved(prev.spots[i], s) ? [{ x: prev.spots[i].x, y: prev.spots[i].y, ax: s.x, ay: s.y }] : [])),
    passes: moved(prev.ball, cur.ball) ? [{ x: prev.ball.x, y: prev.ball.y, ax: cur.ball.x, ay: cur.ball.y }] : [],
  };
}

function Token({ i, small, selected }: { i: number; small: boolean; selected?: boolean }) {
  return (
    <span
      className={`grid place-items-center rounded-full font-bold shadow-md ${small ? "h-6 w-6 text-[9px]" : "h-10 w-10 text-xs"} ${i === 0 ? "bg-amber-300 text-black" : "bg-white text-[#0f5132]"} ${selected ? "ring-4 ring-yellow-400" : ""}`}
    >
      {SET_LABELS[i]}
    </span>
  );
}

function Ball({ small }: { small: boolean }) {
  return <span className={`block rounded-full bg-white shadow ring-2 ring-black/70 ${small ? "h-2.5 w-2.5" : "h-5 w-5"}`} />;
}

/** 단계가 넘어갈 때 선수·공이 미끄러져 움직이는 시간 (작전판과 같은 700ms) */
const SLIDE = "transition-[left,top] duration-700 ease-in-out";
/** 재생할 때 한 단계에 머무는 시간: 움직임(0.7초) + 화살표 읽을 틈 */
const STEP_MS = 1600;

/**
 * 단계 넘기기 + 자동 재생 (정현님 12/10: 작전판처럼 단계를 넘기면 저절로 움직이게).
 * play() = 시작 자리부터 마지막 단계까지 저절로 넘긴다. 손으로 넘기거나 끌면 멈춘다.
 */
function useStepPlayer(n: number) {
  const [k0, setK0] = useState(0);
  const [playing, setPlaying] = useState(false);
  const k = Math.min(k0, n - 1);
  useEffect(() => {
    if (!playing) return;
    if (k >= n - 1) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setK0(k + 1), k === 0 ? 900 : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, k, n]);
  return {
    k,
    playing,
    /** 손으로 단계를 고르면 재생은 멈춘다 */
    go: (to: number) => {
      setPlaying(false);
      // 위쪽은 그리는 때 n으로 자른다 (방금 단계를 더했으면 n이 아직 옛값)
      setK0(Math.max(0, to));
    },
    play: () => {
      setK0(0);
      setPlaying(n > 1);
    },
    stop: () => setPlaying(false),
  };
}

/** 단계 이름: 0 = 시작 자리, 그다음은 순서 글 그 줄 */
const stepText = (steps: string[], k: number) => (k === 0 ? "시작 자리" : steps[k - 1]?.trim() || `${k}단계`);

function StepNav({
  k,
  last,
  canNext,
  nextLabel = "다음 →",
  playing,
  onPrev,
  onNext,
  onPlay,
}: {
  k: number;
  last: number;
  canNext: boolean;
  nextLabel?: string;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onPlay: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={onPrev} disabled={k === 0} className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40">
        ← 이전
      </button>
      <button
        type="button"
        onClick={onPlay}
        disabled={last === 0}
        aria-label={playing ? "재생 멈추기" : "처음부터 재생"}
        className={`min-h-10 w-14 rounded-lg border text-xs tabular-nums disabled:opacity-40 ${playing ? "border-pitch font-semibold text-pitch" : "border-line"}`}
      >
        {playing ? "■" : "▶"} {k}/{last}
      </button>
      <button type="button" onClick={onNext} disabled={!canNext} className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40">
        {nextLabel}
      </button>
    </div>
  );
}

/** 읽기 전용 판 한 장 (단계 k) */
function FrameView({ board, k, className = "" }: { board: SetBoard; k: number; className?: string }) {
  const cur = board.frames[k];
  const { arrows, passes } = moves(board.frames[k - 1], cur);
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-xl bg-[#1f7a4d] ${className}`}>
      <PitchLines arrows={arrows} passes={passes} />
      {cur.spots.map((s, i) => (
        <span
          key={i}
          className={`absolute -translate-x-1/2 -translate-y-1/2 ${SLIDE}`}
          style={{ left: `${s.x}%`, top: `${s.y}%` }}
        >
          <Token i={i} small />
        </span>
      ))}
      <span
        className={`absolute -translate-x-1/2 -translate-y-1/2 ${SLIDE}`}
        style={{ left: `${cur.ball.x}%`, top: `${cur.ball.y}%` }}
      >
        <Ball small />
      </span>
    </div>
  );
}

/** 읽기용 세트피스 약속 한 개: 판 + 순서. 단계를 넘기거나 ▶를 누르면 선수가 움직이고 그 줄이 강조된다 */
export function SetPlayCard({ tag, tagClass, title, steps, board }: { tag: string; tagClass: string; title: string; steps: string[]; board: SetBoard }) {
  const n = board.frames.length;
  const { k, playing, go, play, stop } = useStepPlayer(n);
  return (
    <div className="flex gap-3">
      <div className="w-28 shrink-0 space-y-1">
        <FrameView board={board} k={k} />
        {n > 1 && (
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => go(k - 1)}
              disabled={k === 0}
              aria-label="이전 단계"
              className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40"
            >
              ←
            </button>
            <button
              type="button"
              onClick={playing ? stop : play}
              aria-label={playing ? "재생 멈추기" : "처음부터 재생"}
              className={`min-h-10 flex-1 rounded-lg border text-xs ${playing ? "border-pitch text-pitch" : "border-line"}`}
            >
              {playing ? "■" : "▶"}
            </button>
            <button
              type="button"
              onClick={() => go(k + 1)}
              disabled={k >= n - 1}
              aria-label="다음 단계"
              className="min-h-10 flex-1 rounded-lg border border-line text-xs disabled:opacity-40"
            >
              →
            </button>
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          <span className={`mr-2 rounded-full px-2 py-0.5 text-xs ${tagClass}`}>{tag}</span>
          {title}
        </p>
        <ol className="mt-1 space-y-0.5 pl-1 text-sm">
          {steps.map((s, i) => (
            <li key={i} className={`flex gap-2 rounded px-1 ${k === i + 1 ? "bg-pitch-soft font-semibold" : ""}`}>
              <span className="text-muted tabular-nums">{i + 1}.</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * 세트피스 판 편집 (정현님 12/9: 단계별로, 이전·다음 두 개만).
 * 단계마다 끌어서 자리를 놓으면 앞 단계에서 움직인 길이 화살표로 그려진다. '다음'을 마지막 단계에서 누르면 새 단계.
 * 단계를 넘기면 선수·공이 미끄러져 움직이고, ▶ = 처음부터 끝까지 저절로 (정현님 12/10).
 */
export function SetPlayPitchEditor({
  board,
  steps,
  onChange,
  onReset,
  playSignal = 0,
}: {
  board: SetBoard;
  /** 순서 글 (단계 이름으로 보여 준다) */
  steps: string[];
  onChange: (b: SetBoard) => void;
  /** 처음 자리로 (상황별 기본 또는 고른 추천 약속) */
  onReset: () => void;
  /** 바뀔 때마다 처음부터 저절로 재생 (축구 유형 추천 약속이 채워졌을 때) */
  playSignal?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: Key; sx: number; sy: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState<Key | null>(null);
  const n = board.frames.length;
  const { k, playing, go: setK, play, stop } = useStepPlayer(n);
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (playSignal) playRef.current();
  }, [playSignal]);
  const cur = board.frames[k];
  const { arrows, passes } = moves(board.frames[k - 1], cur);

  const at = (cx: number, cy: number) => {
    const r = ref.current!.getBoundingClientRect();
    const c = (v: number) => Math.round(Math.min(97, Math.max(3, v)));
    return { x: c(((cx - r.left) / r.width) * 100), y: c(((cy - r.top) / r.height) * 100) };
  };
  /** 이 단계만 바꾼다 (앞뒤 단계는 그대로) */
  const put = (key: Key, p: SetPos) =>
    onChange({
      frames: board.frames.map((f, i) =>
        i !== k ? f : key === "ball" ? { ...f, ball: p } : { ...f, spots: f.spots.map((s, j) => (j === key ? p : s)) },
      ),
    });

  const down = (e: React.PointerEvent, key: Key) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    stop();
    drag.current = { key, sx: e.clientX, sy: e.clientY, moved: false };
    setHeld(key);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
    d.moved = true;
    put(d.key, at(e.clientX, e.clientY));
  };
  const up = () => {
    drag.current = null;
    setHeld(null);
  };
  const next = () => {
    if (k < n - 1) return setK(k + 1);
    if (n >= MAX_FRAMES) return;
    // 마지막 단계에서 '다음' = 지금 자리를 그대로 이어 새 단계
    onChange({ frames: [...board.frames, structuredClone(cur)] });
    setK(n);
  };
  const removeStep = () => {
    if (k === 0) return;
    onChange({ frames: board.frames.filter((_, i) => i !== k) });
    setK(k - 1);
  };

  return (
    <div className="space-y-1.5">
      <p className="text-center text-xs">
        <span className="font-semibold text-pitch">{k === 0 ? "시작" : `${k}단계`}</span> · {stepText(steps, k)}
      </p>
      <div
        ref={ref}
        className="relative mx-auto aspect-[2/3] w-full max-w-64 touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d]"
      >
        <PitchLines arrows={arrows} passes={passes} />
        {cur.spots.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${SET_LABELS[i]} 자리`}
            onPointerDown={(e) => down(e, i)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className={`absolute -translate-x-1/2 -translate-y-1/2 touch-none ${held === i ? "" : SLIDE}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <Token i={i} small={false} selected={held === i} />
          </button>
        ))}
        <button
          type="button"
          aria-label="공"
          onPointerDown={(e) => down(e, "ball")}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={`absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center ${held === "ball" ? "" : SLIDE}`}
          style={{ left: `${cur.ball.x}%`, top: `${cur.ball.y}%` }}
        >
          <Ball small={false} />
        </button>
      </div>
      <p className="text-center text-xs text-muted">
        {k === 0 ? "시작 자리를 끌어 놓아요" : "이 단계에서 움직인 자리로 끌어요 (공도 끌면 패스)"}
      </p>
      <div className="mx-auto max-w-64">
        <StepNav
          k={k}
          last={n - 1}
          canNext={k < n - 1 || n < MAX_FRAMES}
          nextLabel={k < n - 1 ? "다음 →" : "+ 다음 단계"}
          playing={playing}
          onPrev={() => setK(k - 1)}
          onNext={next}
          onPlay={playing ? stop : play}
        />
      </div>
      <div className="flex justify-center gap-1.5">
        {k > 0 && (
          <button type="button" onClick={removeStep} className="min-h-10 rounded-lg border border-line px-3 text-xs text-muted">
            이 단계 빼기
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setK(0);
            onReset();
          }}
          className="min-h-10 rounded-lg border border-line px-3 text-xs text-muted"
        >
          처음 자리로
        </button>
      </div>
    </div>
  );
}
