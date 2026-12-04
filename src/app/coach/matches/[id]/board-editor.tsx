"use client";

import { useEffect, useRef, useState } from "react";
import { POSITIONS, positionLabel, type Position } from "@/lib/players";
import {
  BOARD_TITLES,
  COMMON_ROLES,
  defaultFormation,
  emptyBoard,
  formationsFor,
  MAX_BOARDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  presetSpots,
  cellAt,
  cellCenter,
  cellName,
  MAX_MOVES,
  situationOf,
  SITUATIONS,
  cardsFor,
  snapToSpot,
  formOf,
  placeFor,
  withFormation,
  SPACINGS,
  SPACING_TEXT,
  SITUATION_HINT,
  type Spacing,
  COACH_STYLES,
  coachStyle,
  MAX_BALL,
  passSegments,
  applyTacticCard,
  type TacticCard,
  type Move,
  type Situation,
  moveSegments,
  QUARTERS,
  quarterTitle,
  ROLE_PRESETS,
  zoneInfo,
  type Cell,
  type Board,
  type DrawSpot,
  type Formation,
  type Spot,
} from "@/lib/tactics";
import { BallMark, OppFace, PitchLines, TOKEN_OFFSET, TokenFace } from "@/components/tactic-pitch";

export type BoardPrevious = { opponent: string; playedOn: string; boards: Board[] };

export type RosterPlayer = {
  id: string;
  name: string;
  jersey: number | null;
  guest: boolean;
  main: string | null;
  planned: string | null; // 경기 계획의 예상 포지션
  squad: number | null;
  rsvp: "yes" | "no" | null;
};

type Drag =
  | { kind: "token"; slot: number; sx: number; sy: number; moved: boolean }
  | { kind: "player"; id: string; sx: number; sy: number; moved: boolean };

const MOVE_PX = 6;
/** 코트에 무엇을 그리나: 우리 선수 움직임 · 공(패스) · 상대 선수 */
type Tool = "player" | "ball" | "opp";
const RSVP_ORDER = { yes: 0, null: 1, no: 2 } as const;

/**
 * 작전판 편집. 지금 상황(누가 오는지) → 판 위에 선수 놓기 → 역할 → 작전 설명.
 * 선수 칩을 끌어 자리에 놓거나, 자리를 누르고 선수를 누른다. 자리는 고정 (포메이션으로만 바꾼다).
 * 경기 전 화면의 작전판 카드 안에 열린다. 저장은 화면 아래 '저장' 하나로 계획과 함께 한다.
 */
export function BoardEditor({
  initialBoards,
  roster,
  previous,
  onChange,
}: {
  initialBoards: Board[];
  roster: RosterPlayer[];
  previous: BoardPrevious | null;
  /** 고칠 때마다 지금 판 전체를 알린다 */
  onChange: (boards: Board[]) => void;
}) {
  const [boards, setBoards] = useState<Board[]>(initialBoards.length ? initialBoards : [{ ...emptyBoard(quarterTitle(1)), quarter: 1 }]);
  const [active, setActive] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [arrowMode, setArrowMode] = useState(false);
  // 움직임 그리기: 선수 자리에서 출발(false) / 앞 화살표 끝에서 이어서(true)
  const [chainMode, setChainMode] = useState(false);
  // 재생: 지금 몇 번째 움직임인지 (null = 멈춤)
  const [step, setStep] = useState<number | null>(null);
  // 지금 보고 그리는 상황 (공격·수비·전환). 다른 상황 화살표는 숨긴다
  const [sit, setSit] = useState<Situation>("attack");
  // 방금 불러온 전술 카드 (언제 쓰나 한 줄 보여 주기)
  const [card, setCard] = useState<TacticCard | null>(null);
  const [tool, setTool] = useState<Tool>("player");
  // 상대 선수는 켜고 끈다 (그려 둔 게 있으면 켠 채로 연다)
  const [showOpp, setShowOpp] = useState(() => initialBoards.some((b) => Object.values(b.extras?.opp ?? {}).some((v) => v?.length)));
  const [showStyle, setShowStyle] = useState(false);
  // 누른 칸 (공간 설명을 보여 준다)
  const [zone, setZone] = useState<Cell | null>(null);
  const [ghost, setGhost] = useState<{ label: string; x: number; y: number } | null>(null);
  // 되돌리기: 판을 바꾸기 직전 상태를 쌓아 둔다 (글자 입력은 빼고)
  const [history, setHistory] = useState<{ boards: Board[]; active: number }[]>([]);
  const [showPrev, setShowPrev] = useState(initialBoards.length === 0 && !!previous);
  const touched = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pitchRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const board = boards[active];
  const byId = new Map(roster.map((p) => [p.id, p]));
  const sorted = [...roster].sort((a, b) => RSVP_ORDER[`${a.rsvp}`] - RSVP_ORDER[`${b.rsvp}`] || (a.jersey ?? 999) - (b.jersey ?? 999));
  const placed = new Set(board.spots.map((s) => s.player_id).filter(Boolean));
  const going = roster.filter((p) => p.rsvp === "yes").length;
  const noGo = board.spots.filter((s) => s.player_id && byId.get(s.player_id)?.rsvp === "no");
  const selSpot = sel != null ? board.spots[sel] : null;
  // 지금 상황의 자리 (수비·전환 포메이션, 간격 좁게)
  const view = placeFor(board.spots, board.formation, board.extras, sit);
  const viewOf = (slot: number) => view.find((v) => v.slot === slot) ?? board.spots[slot];
  const ofSit = (moves: Move[]) => moves.filter((m) => situationOf(m) === sit);
  const selMoves = selSpot ? ofSit(selSpot.moves) : [];
  const ball = board.extras.ball[sit] ?? [];
  const opp = board.extras.opp[sit] ?? [];
  const style = coachStyle(board.extras.style);
  const { cards, fitted } = cardsFor(board.players, sit, board.extras.style);
  const setExtra = (key: "ball" | "opp", pts: Move[]) =>
    update((b) => {
      const next = { ...b.extras[key] };
      if (pts.length) next[sit] = pts;
      else delete next[sit];
      return { ...b, extras: { ...b.extras, [key]: next } };
    });
  /** 팀 스타일은 이 경기 모든 판에 같이 */
  const setStyle = (id: string | null) => {
    remember();
    setBoards((bs) => bs.map((b) => ({ ...b, extras: { ...b.extras, style: id } })));
    setCard(null);
    touch();
  };
  const pickTool = (t: Tool) => {
    setTool((cur) => (cur === t ? "player" : t));
    setSel(null);
    setArrowMode(false);
    if (t === "opp") setShowOpp(true);
  };
  const addBall = (m: Move) => {
    if (ball.length < MAX_BALL) setExtra("ball", [...ball, { x: Math.round(m.x), y: Math.round(m.y) }]);
  };

  // 끌어서 바꾼 것도 '저장 안 한 내용'으로 잡히게 (입력칸이 아니라서 직접 알린다)
  const touch = () => {
    touched.current = true;
    rootRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
  };
  // 처음 열었을 때(빈 판)는 알리지 않는다: 손댄 뒤부터 저장 대상
  useEffect(() => {
    if (touched.current) onChange(boards);
  }, [boards, onChange]);

  const remember = () => setHistory((h) => [...h.slice(-29), { boards, active }]);
  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setBoards(last.boards);
    const nextActive = Math.min(last.active, last.boards.length - 1);
    setActive(nextActive);
    // 같은 판이면 고르던 자리는 그대로 (화살표를 하나 지우고 바로 이어 그리기)
    if (nextActive !== active) setSel(null);
    setArrowMode(false);
    touch();
  };

  /** record=false: 글자 입력처럼 한 글자마다 되돌리기에 쌓을 필요 없는 것 */
  const update = (fn: (b: Board) => Board, record = true) => {
    if (record) remember();
    setBoards((bs) => bs.map((b, i) => (i === active ? fn(b) : b)));
    touch();
  };
  const setSpot = (slot: number, patch: Partial<Spot>, record = true) =>
    update((b) => ({ ...b, spots: b.spots.map((s) => (s.slot === slot ? { ...s, ...patch } : s)) }), record);

  /** 선수를 자리에 놓는다. 이미 다른 자리에 있으면 그 자리와 바꾼다. */
  const assign = (playerId: string, slot: number) =>
    update((b) => {
      const from = b.spots.find((s) => s.player_id === playerId);
      const target = b.spots.find((s) => s.slot === slot);
      return {
        ...b,
        spots: b.spots.map((s) => {
          if (s.slot === slot) return { ...s, player_id: playerId };
          if (from && s.slot === from.slot) return { ...s, player_id: target?.player_id ?? null };
          return s;
        }),
      };
    });

  const pct = (cx: number, cy: number) => {
    const r = pitchRef.current!.getBoundingClientRect();
    return {
      x: ((cx - r.left) / r.width) * 100,
      y: ((cy - r.top) / r.height) * 100,
      inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom,
    };
  };
  const nearest = (x: number, y: number) =>
    view.reduce((best, s) => (Math.hypot(s.x - x, (s.y - y) * 1.5) < Math.hypot(best.x - x, (best.y - y) * 1.5) ? s : best)).slot;

  /** 자리를 안 고르고 선수를 누르면: 그 선수 포지션 빈자리 → 아무 빈자리 */
  const autoSlot = (p: RosterPlayer) => {
    const pos = p.planned ?? p.main;
    const empty = board.spots.filter((s) => !s.player_id);
    return (empty.find((s) => s.position === pos) ?? empty[0])?.slot ?? null;
  };

  // ----- 포인터 (마우스·손가락 공통) -----
  const down = (e: React.PointerEvent, d: Drag) => {
    e.preventDefault(); // 글자 선택·브라우저 끌기 막기
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = d;
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < MOVE_PX) return;
    d.moved = true;
    // 자리는 고정 (포메이션 버튼으로만 바꾼다). 끄는 건 선수 칩만
    if (d.kind === "player") {
      const p = byId.get(d.id);
      setGhost({ label: p ? `${p.jersey ?? ""} ${p.name}`.trim() : "", x: e.clientX, y: e.clientY });
    }
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setGhost(null);
    if (!d) return;
    if (d.kind === "token") {
      const t0 = viewOf(d.slot);
      // 공 그리기 중이면 선수를 누른 게 '그 선수에게 패스'
      if (tool === "ball" && t0) return addBall(t0);
      setArrowMode(false);
      setSel((cur) => (cur === d.slot ? null : d.slot));
      const t = viewOf(d.slot);
      if (t) setZone(cellAt(t.x, t.y));
      return;
    }
    const p = byId.get(d.id);
    if (!p) return;
    if (d.moved) {
      const at = pct(e.clientX, e.clientY);
      if (at.inside) {
        const slot = nearest(at.x, at.y);
        assign(p.id, slot);
        setSel(slot);
      }
      return;
    }
    // 그냥 누름
    const onBoard = board.spots.find((s) => s.player_id === p.id);
    if (sel != null) {
      assign(p.id, sel);
    } else if (onBoard) {
      setSel(onBoard.slot);
    } else {
      const slot = autoSlot(p);
      if (slot != null) {
        assign(p.id, slot);
        setSel(slot);
      }
    }
  };

  const onPitchClick = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    const p = pct(e.clientX, e.clientY);
    const cell = cellAt(p.x, p.y);
    setZone(cell);
    if (tool === "ball") return addBall(snapToSpot(view, cell));
    if (tool === "opp") {
      const c = cellCenter(cell);
      const hit = opp.findIndex((o) => cellName(o) === cell.name);
      if (hit >= 0)
        setExtra(
          "opp",
          opp.filter((_, i) => i !== hit),
        );
      else if (opp.length < board.players) setExtra("opp", [...opp, c]);
      return;
    }
    if (arrowMode && sel != null) {
      // 누를 때마다 그 칸 가운데로 한 칸씩 이어서. 마지막 칸이면 끝낸다
      const all = board.spots[sel].moves;
      const n = ofSit(all).length;
      if (n < MAX_MOVES) setSpot(sel, { moves: [...all, { ...cellCenter(cell), sit, ...(chainMode && n > 0 ? { chain: true } : {}) }] });
      if (n + 1 >= MAX_MOVES) setArrowMode(false);
      return;
    }
    setSel(null);
  };

  /** 인원을 바꾸면 그 인원의 기본 포메이션으로 다시 놓는다 (앞자리 선수는 그대로) */
  const setPlayers = (n: number) => {
    if (n < MIN_PLAYERS || n > MAX_PLAYERS) return;
    const f = defaultFormation(n);
    // 자리가 다 바뀌니 공·상대도 새로 (스타일은 그대로)
    update((b) => ({ ...b, players: n, formation: f, spots: presetSpots(f, b.spots), extras: { ...b.extras, ball: {}, opp: {} } }));
    setSel(null);
    setArrowMode(false);
  };

  /** 지금 상황(공격·수비·전환)의 포메이션만 바꾼다. 그 상황 움직임·공만 새로 */
  const setFormation = (f: Formation) => {
    update((b) => withFormation(b, sit, f));
    setArrowMode(false);
  };
  const spacing = SPACINGS.find((t) => t.key === (board.extras.spacing?.[sit] ?? "normal"))!;
  const setSpacing = (k: Spacing) =>
    update((b) => {
      const next = { ...b.extras.spacing };
      if (k === "normal") delete next[sit];
      else next[sit] = k;
      return { ...b, extras: { ...b.extras, spacing: next } };
    });

  // ----- 재생: 움직임과 공을 순서대로 보여 준다 -----
  const steps = Math.max(0, ...view.map((s) => ofSit(s.moves).length), ball.length - 1);
  useEffect(() => {
    if (step == null) return;
    const t = setTimeout(() => setStep(step < steps ? step + 1 : null), step === 0 ? 500 : step >= steps ? 1600 : 1300);
    return () => clearTimeout(t);
  }, [step, steps]);
  const posAt = (s: Spot) => {
    const ms = ofSit(s.moves);
    if (step == null || step === 0 || ms.length === 0) return s;
    return ms[Math.min(step, ms.length) - 1];
  };
  const ballAt = step == null ? ball[0] : ball[Math.min(step, ball.length - 1)];
  const caption = (() => {
    if (step == null || step === 0) return null;
    const parts: string[] = [];
    if (step < ball.length) parts.push(`공 → ${cellName(ball[step])}`);
    for (const s of view) {
      const m = ofSit(s.moves)[step - 1];
      if (!m) continue;
      const nm = s.player_id ? (byId.get(s.player_id)?.name ?? positionLabel(s.position)) : positionLabel(s.position);
      parts.push(`${nm} ${cellName(m)}`);
    }
    return `${step}/${steps} · ${parts.join(" · ")}`;
  })();

  const fillFromPlan = () =>
    update((b) => {
      const used = new Set(b.spots.map((s) => s.player_id).filter(Boolean));
      const pool = sorted.filter((p) => p.planned && p.rsvp !== "no").sort((a, c) => (a.squad ?? 9) - (c.squad ?? 9));
      return {
        ...b,
        spots: b.spots.map((s) => {
          if (s.player_id) return s;
          const p = pool.find((x) => x.planned === s.position && !used.has(x.id));
          if (!p) return s;
          used.add(p.id);
          return { ...s, player_id: p.id };
        }),
      };
    });

  // 쿼터를 안 쓴 판(예전 '기본')만 있으면 그 판을 1쿼터로 보고 이어간다
  const anyQuarter = boards.some((b) => b.quarter);
  const lastQ = anyQuarter ? Math.max(...boards.map((b) => b.quarter ?? 0)) : 1;
  const nextQ = lastQ < QUARTERS.length ? lastQ + 1 : null;
  const nextTitle = nextQ
    ? quarterTitle(nextQ)
    : (BOARD_TITLES.find((t) => !boards.some((b) => b.title === t)) ?? `판 ${boards.length + 1}`);

  /** 판 추가 = 다음 쿼터. 지금 판 배치를 그대로 이어받아 조금만 고친다. 4쿼터 뒤에는 세트피스 판 */
  const addBoard = () => {
    if (boards.length >= MAX_BOARDS) return;
    const copy = { ...board, title: nextTitle, quarter: nextQ, note: "", spots: board.spots.map((s) => ({ ...s })) };
    remember();
    setBoards((bs) => [
      ...bs.map((b) => (!anyQuarter && b === board && b.title === "기본" ? { ...b, quarter: 1, title: quarterTitle(1) } : b)),
      copy,
    ]);
    setActive(boards.length);
    setSel(null);
    touch();
  };
  const removeBoard = () => {
    if (boards.length <= 1) return;
    remember();
    setBoards((bs) => bs.filter((_, i) => i !== active));
    setActive(Math.max(0, active - 1));
    setSel(null);
    touch();
  };

  const draw = (s: Spot): DrawSpot => {
    const p = s.player_id ? byId.get(s.player_id) : undefined;
    return { ...s, arrow_x: null, arrow_y: null, name: p?.name ?? null, jersey: p?.jersey ?? null, warn: p?.rsvp === "no" };
  };
  const arrows = view.flatMap((s) => moveSegments(s, sit));
  const hasPlanned = roster.some((p) => p.planned);

  return (
    <div ref={rootRef} className="space-y-4">
      {showPrev && previous && (
        <div className="flex items-center gap-3 rounded-xl bg-pitch-soft px-4 py-3 text-sm text-pitch">
          <p className="min-w-0 flex-1">
            지난 작전판 ({previous.playedOn} vs {previous.opponent})을 가져와 고쳐 쓸 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => {
              remember();
              setBoards(previous.boards);
              setActive(0);
              setShowPrev(false);
              touch();
            }}
            className="min-h-10 shrink-0 rounded-lg bg-pitch px-3 font-semibold text-white dark:text-black"
          >
            가져오기
          </button>
        </div>
      )}

      {/* 지금 상황: 누가 오는지, 판에 몇 명 놓았는지 */}
      <p className="text-sm">
        <span className="font-semibold">갈게요 {going}명</span>
        <span className="text-muted">
          {" "}
          · 이 판에 {placed.size}/{board.players}명
        </span>
        {noGo.length > 0 && <span className="text-danger"> · 못 간다는 선수 {noGo.length}명이 판에 있어요</span>}
      </p>

      {/* 판 고르기 */}
      <div className="flex flex-wrap items-center gap-1.5">
        {boards.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setActive(i);
              setSel(null);
              setArrowMode(false);
            }}
            aria-pressed={i === active}
            className={`min-h-10 rounded-lg border px-3 text-sm ${i === active ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line bg-card"}`}
          >
            {b.title || "기본"}
            {b.visibility === "coach" && <span className="ml-1 text-xs opacity-75">🔒</span>}
          </button>
        ))}
        {boards.length < MAX_BOARDS && (
          <button type="button" onClick={addBoard} className="min-h-10 rounded-lg border border-dashed border-line px-3 text-sm text-muted">
            + {nextTitle}
          </button>
        )}
      </div>

      {/* 되돌리기: 방금 한 것(화살표·판 추가·포메이션·선수 놓기)을 바로 취소 */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={undo}
          disabled={history.length === 0}
          className="min-h-10 rounded-lg border border-line px-3 text-sm font-semibold disabled:opacity-30"
        >
          ↶ 되돌리기
        </button>
        {boards.length > 1 && (
          <button type="button" onClick={removeBoard} className="min-h-10 px-1 text-sm text-danger">
            &lsquo;{board.title || "기본"}&rsquo; 판 빼기
          </button>
        )}
      </div>

      {/* 우리 팀 스타일: 감독이 정한다. 고르면 맞는 전술 카드만 먼저 (핵심 세 줄만) */}
      <div className="rounded-xl border border-line p-3">
        <button
          type="button"
          onClick={() => setShowStyle((v) => !v)}
          className="flex min-h-10 w-full items-center justify-between text-left"
        >
          <span className="text-sm">
            <span className="font-semibold">팀 스타일</span>
            <span className="text-muted"> · {style ? `${style.coach}형` : "아직 안 정함"}</span>
          </span>
          <span className="text-xs text-muted">{showStyle ? "접기" : "고르기"}</span>
        </button>
        {showStyle && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {COACH_STYLES.map((c) => (
              <SmallChip key={c.id} on={style?.id === c.id} onClick={() => setStyle(style?.id === c.id ? null : c.id)}>
                {c.coach}
              </SmallChip>
            ))}
          </div>
        )}
        {style && (
          <div className="mt-2 space-y-0.5 text-sm">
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
        )}
      </div>

      {/* 인원 (경기마다 다르다) + 쿼터 나누기 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">인원</span>
        <div className="flex items-center rounded-xl border border-line">
          <button
            type="button"
            onClick={() => setPlayers(board.players - 1)}
            disabled={board.players <= MIN_PLAYERS}
            aria-label="한 명 줄이기"
            className="min-h-10 w-10 text-lg disabled:opacity-30"
          >
            −
          </button>
          <span className="min-w-12 text-center font-bold tabular-nums">{board.players}명</span>
          <button
            type="button"
            onClick={() => setPlayers(board.players + 1)}
            disabled={board.players >= MAX_PLAYERS}
            aria-label="한 명 늘리기"
            className="min-h-10 w-10 text-lg disabled:opacity-30"
          >
            +
          </button>
        </div>
        <span className="text-xs text-muted">GK 포함</span>
      </div>

      {/* 포메이션 (인원에 맞는 것만). 상황마다 따로: 공격과 수비 모양을 다르게 */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm">
          <span className="font-semibold">{SITUATIONS.find((t) => t.key === sit)!.label} 포메이션</span>
          <span className="text-xs text-muted"> · 아래 상황을 바꾸면 따로 정해요</span>
        </span>
      </div>
      {/* 간격: 좁게·보통·넓게 + 특징 한 줄. 전환은 몇 초짜리 순간이라 따로 고르지 않는다 (공격·수비 간격이 그대로 이어진다) */}
      {!SPACING_TEXT[sit] ? (
        <p className="text-xs text-muted">
          {sit === "transition"
            ? "전환은 몇 초짜리 순간이라 간격을 따로 정하지 않아요. 뺏긴 순간엔 공격할 때 간격이 그대로 이어져요. 공격을 좁게 서면 뺏겨도 바로 되찾기 쉬워요."
            : "전환은 몇 초짜리 순간이라 간격을 따로 정하지 않아요. 뺏은 순간엔 수비할 때 간격이 그대로 이어져요. 수비를 넓게 서면 뺏은 뒤 바로 넓게 나가기 쉬워요."}
        </p>
      ) : (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="mr-0.5 text-xs text-muted">간격</span>
            {SPACINGS.map((t) => (
              <SmallChip key={t.key} on={spacing.key === t.key} onClick={() => setSpacing(t.key)}>
                {t.label}
              </SmallChip>
            ))}
          </div>
          <p className="mt-1 text-xs">
            <span className="text-pitch">좋은 점</span> {SPACING_TEXT[sit]![spacing.key].good} ·{" "}
            <span className="text-danger">약한 점</span> {SPACING_TEXT[sit]![spacing.key].risk}
          </p>
        </div>
      )}
      <div className="grid grid-cols-4 gap-1.5">
        {formationsFor(board.players).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFormation(f.key)}
            aria-pressed={formOf(board, sit) === f.key}
            className={`min-h-12 rounded-xl border px-1 py-1 text-center ${formOf(board, sit) === f.key ? "border-pitch bg-pitch-soft text-pitch" : "border-line bg-card"}`}
          >
            <span className="block font-bold tabular-nums">{f.label}</span>
            <span className="block text-[11px] text-muted">{f.hint}</span>
          </button>
        ))}
      </div>

      {/* 상황 칩: 한 판에서 상황마다 움직임만 따로 */}
      <div className="grid grid-cols-4 gap-1.5">
        {SITUATIONS.map((t) => {
          const n = board.spots.reduce((a, sp) => a + sp.moves.filter((m) => situationOf(m) === t.key).length, 0);
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setSit(t.key);
                setArrowMode(false);
                setCard(null);
              }}
              aria-pressed={sit === t.key}
              className={`min-h-10 rounded-lg border px-1 text-[13px] leading-tight ${sit === t.key ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line bg-card"}`}
            >
              <span className="mr-1 inline-block h-2 w-2 rounded-full align-middle ring-1 ring-black/20" style={{ background: t.color }} />
              {t.label}
              {n > 0 && <span className="ml-1 text-xs opacity-75 tabular-nums">{n}</span>}
            </button>
          );
        })}
      </div>
      <p className="-mt-2 text-xs text-muted">{SITUATION_HINT[sit]}</p>

      {/* 그리기 도구: 우리 선수 움직임(점선) · 공 패스(실선) · 상대 선수 */}
      <div className="flex flex-wrap items-center gap-1.5">
        <SmallChip on={tool === "ball"} onClick={() => pickTool("ball")}>
          ● 공·패스{ball.length > 0 && ` ${ball.length}`}
        </SmallChip>
        <SmallChip on={tool === "opp"} onClick={() => pickTool("opp")}>
          ✕ 상대 놓기{opp.length > 0 && ` ${opp.length}`}
        </SmallChip>
        <SmallChip on={showOpp} onClick={() => setShowOpp((v) => !v)}>
          상대 보기 {showOpp ? "켬" : "끔"}
        </SmallChip>
        {tool === "ball" && ball.length > 0 && (
          <button type="button" onClick={() => setExtra("ball", [])} className="min-h-10 px-1 text-xs text-muted underline">
            공 지우기
          </button>
        )}
        {tool === "opp" && opp.length > 0 && (
          <button type="button" onClick={() => setExtra("opp", [])} className="min-h-10 px-1 text-xs text-muted underline">
            상대 지우기
          </button>
        )}
      </div>

      {/* 전술 카드: 지금 상황에 맞는 보편 전술을 판에 한 번에 (되돌리기로 취소). 팀 스타일에 맞는 것 먼저 */}
      {cards.length > 0 ? (
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-xs text-muted">{fitted && style ? `${style.coach}형 전술` : "전술 불러오기"}</span>
            {cards.map((c) => (
              <SmallChip
                key={c.id}
                on={card?.id === c.id}
                onClick={() => {
                  update((b) => applyTacticCard(b, c));
                  setCard(c);
                  setShowOpp(true);
                  setSel(null);
                  setArrowMode(false);
                }}
              >
                {c.name}
              </SmallChip>
            ))}
          </div>
          {card && (
            <p className="mt-1 text-xs text-muted">
              <span className="font-semibold text-foreground">{card.name}</span> · {card.when}. 마음에 안 들면 되돌리기.
            </p>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted">전술 불러오기는 4명 이상 판에서 쓸 수 있어요.</p>
      )}

      {/* 코트 */}
      <div className="mx-auto max-w-sm">
        <div
          ref={pitchRef}
          onClick={onPitchClick}
          className={`relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d] ${arrowMode || tool !== "player" ? "cursor-crosshair ring-4 ring-yellow-400" : ""}`}
        >
          <PitchLines arrows={arrows} passes={passSegments(ball)} grid labels highlight={zone} />
          {showOpp &&
            opp.map((o, i) => (
              <button
                key={`o${i}`}
                type="button"
                aria-label={`상대 ${cellName(o)}`}
                disabled={tool !== "opp"}
                onClick={() =>
                  setExtra(
                    "opp",
                    opp.filter((_, k) => k !== i),
                  )
                }
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${tool === "opp" ? "" : "pointer-events-none"}`}
                style={{ left: `${o.x}%`, top: `${o.y}%` }}
              >
                <OppFace />
              </button>
            ))}
          <span className="pointer-events-none absolute top-1 left-2 text-[10px] font-semibold text-white/70">↑ 공격</span>
          {view.map((s) => (
            <button
              key={s.slot}
              type="button"
              aria-label={`${positionLabel(s.position)} 자리`}
              onPointerDown={(e) => down(e, { kind: "token", slot: s.slot, sx: e.clientX, sy: e.clientY, moved: false })}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
              className={`absolute ${TOKEN_OFFSET} touch-none cursor-grab transition-[left,top] duration-700 ease-in-out active:cursor-grabbing`}
              style={{ left: `${posAt(s).x}%`, top: `${posAt(s).y}%` }}
            >
              <TokenFace s={draw(s)} selected={sel === s.slot} />
            </button>
          ))}
          {ballAt && <BallMark at={ballAt} className="transition-[left,top] duration-700 ease-in-out" />}
        </div>
        {/* 재생: 상대·공을 놓고 움직임을 순서대로 */}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSel(null);
              setArrowMode(false);
              setTool("player");
              setStep((v) => (v == null ? 0 : null));
            }}
            disabled={steps === 0}
            className={`min-h-10 rounded-lg border px-3 text-sm font-semibold disabled:opacity-30 ${step != null ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
          >
            {step != null ? "■ 멈춤" : "▶ 재생"}
          </button>
          <p className="min-w-0 flex-1 text-xs text-muted">
            {caption ??
              (steps
                ? `${SITUATIONS.find((t) => t.key === sit)!.label} 움직임 ${steps}단계를 차례로 보여 줘요`
                : "움직임이나 공을 그리면 재생할 수 있어요")}
          </p>
        </div>
        {tool === "ball" && (
          <p className="mt-1 text-center text-xs font-semibold text-pitch">
            {ball.length === 0
              ? "공이 있는 칸(또는 선수)을 누르세요"
              : ball.length < MAX_BALL
                ? `패스 받을 칸·선수를 이어서 누르세요 (${ball.length}/${MAX_BALL})`
                : "공 경로를 다 그렸어요"}
          </p>
        )}
        {tool === "opp" && (
          <p className="mt-1 text-center text-xs font-semibold text-pitch">
            칸을 누르면 상대가 놓이고, 다시 누르면 빠져요 ({opp.length}/{board.players})
          </p>
        )}
        {ball.length > 1 && <p className="mt-1 text-center text-xs text-muted tabular-nums">공 {ball.map(cellName).join(" → ")}</p>}
        {arrowMode && (
          <p className="mt-1 text-center text-xs font-semibold text-pitch">
            {chainMode ? "누를 때마다 앞 화살표 끝에서 이어져요" : "누를 때마다 선수 자리에서 화살표가 나가요"} (최대 {MAX_MOVES}개)
          </p>
        )}
        {zone && <ZoneCard cell={zone} />}
      </div>

      {/* 고른 자리: 선수·역할·움직임 */}
      {selSpot ? (
        <section className="space-y-3 rounded-xl border border-line p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">
              {positionLabel(selSpot.position)} 자리 ·{" "}
              {selSpot.player_id ? (
                (byId.get(selSpot.player_id)?.name ?? "?")
              ) : (
                <span className="text-muted">아래에서 선수를 누르세요</span>
              )}
            </h2>
            <button type="button" onClick={() => setSel(null)} className="min-h-10 px-1 text-sm text-muted">
              닫기
            </button>
          </div>
          {selSpot.slot !== 0 && (
            <div className="flex gap-1.5">
              {POSITIONS.filter((p) => p.value !== "GK").map((p) => (
                <SmallChip
                  key={p.value}
                  on={selSpot.position === p.value}
                  onClick={() => setSpot(selSpot.slot, { position: p.value as Position })}
                >
                  {p.label}
                </SmallChip>
              ))}
            </div>
          )}
          <div>
            <input
              value={selSpot.role}
              maxLength={40}
              onChange={(e) => setSpot(selSpot.slot, { role: e.target.value }, false)}
              placeholder="역할 (예: 킥인 전담, 상대 7번 마크)"
              className="input"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[...ROLE_PRESETS[selSpot.position], ...COMMON_ROLES].map((r) => (
                <SmallChip key={r} on={selSpot.role === r} onClick={() => setSpot(selSpot.slot, { role: selSpot.role === r ? "" : r })}>
                  {r}
                </SmallChip>
              ))}
            </div>
          </div>
          {selMoves.length > 0 && (
            <p className="text-sm">
              <span className="text-muted">{SITUATIONS.find((t) => t.key === sit)!.label} </span>
              <span className="font-semibold tabular-nums">
                {cellAt(viewOf(selSpot.slot).x, viewOf(selSpot.slot).y).name}
                {selMoves.map((m, i) => `${m.chain && i ? " → " : i ? " · ↗ " : " ↗ "}${cellName(m)}`).join("")}
              </span>
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {arrowMode ? (
              <button
                type="button"
                onClick={() => setArrowMode(false)}
                className="min-h-10 rounded-lg border border-yellow-500 bg-yellow-400 px-3 text-sm font-semibold text-black"
              >
                움직임 다 그렸어요
              </button>
            ) : (
              <>
                {(selMoves.length > 0 ? [false, true] : [false]).map((chain) => (
                  <button
                    key={String(chain)}
                    type="button"
                    onClick={() => {
                      // 휴대폰에선 코트가 위로 밀려 있으니 그릴 수 있게 코트를 보여 준다
                      pitchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                      setChainMode(chain);
                      setArrowMode(true);
                    }}
                    disabled={selMoves.length >= MAX_MOVES}
                    className="min-h-10 rounded-lg border border-line px-3 text-sm disabled:opacity-40"
                  >
                    {chain ? "→ 이어서" : `↗ ${selMoves.length ? "자리에서" : `${SITUATIONS.find((t) => t.key === sit)!.label} 움직임`}`} (
                    {selMoves.length}/{MAX_MOVES})
                  </button>
                ))}
              </>
            )}
            {selMoves.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSpot(selSpot.slot, { moves: selSpot.moves.filter((m) => situationOf(m) !== sit) });
                  setArrowMode(false);
                }}
                className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted"
              >
                움직임 지우기
              </button>
            )}
            {selSpot.player_id && (
              <button
                type="button"
                onClick={() => setSpot(selSpot.slot, { player_id: null })}
                className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted"
              >
                선수 빼기
              </button>
            )}
          </div>
        </section>
      ) : (
        <p className="text-center text-xs text-muted">
          선수를 끌어 자리에 놓거나, 자리를 누른 뒤 선수를 누르세요. 자리 모양은 위 포메이션으로 바꿔요.
        </p>
      )}

      {/* 선수 (갈게요 → 미응답 → 못 가요) */}
      <section className="rounded-xl border border-line p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">선수</h2>
          {hasPlanned && (
            <button type="button" onClick={fillFromPlan} className="min-h-10 px-1 text-sm text-pitch underline">
              예상 포지션대로 채우기
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {sorted.map((p) => {
            const on = placed.has(p.id);
            const pos = p.planned ?? p.main;
            return (
              <button
                key={p.id}
                type="button"
                onPointerDown={(e) => down(e, { kind: "player", id: p.id, sx: e.clientX, sy: e.clientY, moved: false })}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => {
                  drag.current = null;
                  setGhost(null);
                }}
                className={`min-h-11 touch-none rounded-xl select-none border px-2.5 text-sm ${
                  on
                    ? "border-pitch bg-pitch-soft text-pitch"
                    : p.rsvp === "no"
                      ? "border-line text-muted line-through"
                      : "border-line bg-card"
                }`}
              >
                <Dot c={p.rsvp === "yes" ? "bg-pitch" : p.rsvp === "no" ? "bg-danger" : "bg-line"} />
                <span className="mr-1 text-xs text-muted tabular-nums">{p.jersey ?? ""}</span>
                {p.name}
                {pos && <span className="ml-1 text-[11px] text-muted">{positionLabel(pos)}</span>}
                {p.guest && <span className="ml-1 text-[11px] text-muted">용병</span>}
                {on && " ✓"}
              </button>
            );
          })}
        </div>
        <p className="mt-2 flex gap-3 text-xs text-muted">
          <span>
            <Dot c="bg-pitch" /> 갈게요
          </span>
          <span>
            <Dot c="bg-danger" /> 못 가요
          </span>
          <span>
            <Dot c="bg-line" /> 응답 없음
          </span>
        </p>
      </section>

      {/* 작전 설명 + 판 설정 */}
      <section className="space-y-3 rounded-xl border border-line p-3">
        <h2 className="font-semibold">작전 설명</h2>
        <textarea
          value={board.note}
          maxLength={500}
          rows={3}
          onChange={(e) => update((b) => ({ ...b, note: e.target.value }), false)}
          placeholder="예) 공 뺏기면 가까운 2명이 5초 압박, 나머지는 가운데 막기"
          className="input"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={board.title}
            maxLength={20}
            onChange={(e) => update((b) => ({ ...b, title: e.target.value }), false)}
            aria-label="판 이름"
            className="input w-28 flex-none py-2"
          />
          {BOARD_TITLES.filter((t) => t !== board.title)
            .slice(0, 4)
            .map((t) => (
              <SmallChip key={t} on={false} onClick={() => update((b) => ({ ...b, title: t }))}>
                {t}
              </SmallChip>
            ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => update((b) => ({ ...b, visibility: b.visibility === "team" ? "coach" : "team" }))}
            aria-pressed={board.visibility === "team"}
            className={`min-h-10 rounded-lg border px-3 text-sm ${board.visibility === "team" ? "border-pitch font-semibold text-pitch" : "border-line text-muted"}`}
          >
            {board.visibility === "team" ? "팀 공개 (선수 다음 경기 카드에 보여요)" : "감독만 (구상 중)"}
          </button>
        </div>
      </section>

      {ghost && (
        <span
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[120%] rounded-full bg-pitch px-3 py-1.5 text-sm font-semibold text-white shadow-lg dark:text-black"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {ghost.label}
        </span>
      )}
    </div>
  );
}

function SmallChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 rounded-lg border px-2.5 text-xs ${on ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line text-muted"}`}
    >
      {children}
    </button>
  );
}

function Dot({ c }: { c: string }) {
  return <span className={`mr-1 inline-block h-2 w-2 rounded-full align-middle ${c}`} />;
}

/** 누른 칸이 어떤 공간인지: 구역·레인 + 공격·수비에서 할 것 한 줄씩 */
function ZoneCard({ cell }: { cell: Cell }) {
  const z = zoneInfo(cell);
  return (
    <div className="mt-2 rounded-xl border border-line p-3 text-sm">
      <p>
        <span className="mr-1.5 font-bold tabular-nums text-pitch">{cell.name}</span>
        <span className="font-semibold">{z.title}</span>
      </p>
      <p className="mt-1">
        <span className="mr-1 text-xs text-muted">공격</span>
        {z.attack}
      </p>
      <p className="mt-0.5">
        <span className="mr-1 text-xs text-muted">수비</span>
        {z.defend}
      </p>
    </div>
  );
}
