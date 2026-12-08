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
  oppShift,
  keepApart,
  ourBall,
  autoOpp,
  playBall,
  formOf,
  withFormation,
  SPACINGS,
  SPACING_TEXT,
  SITUATION_HINT,
  isTransition,
  shapeSit,
  TRANSITION_GUIDE,
  type Spacing,
  COACH_STYLES,
  coachStyle,
  passSegments,
  applyTacticCard,
  type TacticCard,
  type Move,
  type Situation,
  moveSegments,
  moveWhy,
  oppShootsNow,
  gkSaveToAttack,
  QUARTERS,
  quarterTitle,
  ROLE_PRESETS,
  buildOptions,
  applyBuildOption,
  isCoachMove,
  MOVE_WHY,
  COACH_WHY,
  COACH_MOVE_WHY,
  MAX_BALL,
  type BuildOption,
  builtSteps,
  endPos,
  ballHolder,
  withSimStart,
  resetSim,
  startTransitionAt,
  startCounterAt,
  flowView,
  continueSim,
  wonToCounter,
  isOppSim,
  defendOptions,
  applyDefOption,
  isCoachDef,
  DEF_WHY,
  COACH_DEF_WHY,
  COACH_ROLE,
  oppAt,
  simWon,
  type DefOption,
  applyCoachShape,
  POSITION_GUIDE,
  POSITION_LABELS,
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
  // 넘겨 보는 단계 (1부터). '전체'를 켜면 화살표를 한 번에
  // 미리 보는 선택지
  const [pick, setPick] = useState<string | null>(null);
  const [moreOpts, setMoreOpts] = useState(false);
  // 지금 보고 그리는 상황 (공격·수비·전환). 다른 상황 화살표는 숨긴다
  const [sit, setSit] = useState<Situation>("attack");
  const [showStyle, setShowStyle] = useState(false);
  // 누른 칸 (공간 설명을 보여 준다)
  const [zone, setZone] = useState<Cell | null>(null);
  const [ghost, setGhost] = useState<{ label: string; x: number; y: number } | null>(null);
  // 한 흐름의 단계 번호: 상황이 바뀌거나 이어 가도 1부터 다시 세지 않는다 (정현님 12/8)
  const [flowBase, setFlowBase] = useState(0);
  const [flowHist, setFlowHist] = useState<
    { board: Board; sit: Situation; flowBase: number; lastResult: string | null; prevWhy: { text: string; why: string } | null }[]
  >([]);
  // 상황이 바뀐 순간(뺏음·GK 세이브)에는 바로 전 선택의 이유를 보여 준다
  const [prevWhy, setPrevWhy] = useState<{ text: string; why: string } | null>(null);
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
  const view = flowView(board, sit);
  const viewOf = (slot: number) => view.find((v) => v.slot === slot) ?? board.spots[slot];
  const ofSit = (moves: Move[]) => moves.filter((m) => situationOf(m) === sit);
  const selMoves = selSpot ? ofSit(selSpot.moves) : [];
  // 공·상대는 자동: 카드로 정한 것이 있으면 그것, 없으면 기본 배치·자동 경로 (정현님 12/4)
  // 정현님 12/4: 공격은 GK 공, 수비는 상대 GK 공, 수비 전환은 상대가 막 뺏은 순간, 공격 전환은 우리가 막 뺏은 순간에서 시작
  const oppSim = isOppSim(sit);
  const bb = withSimStart(board, sit, view);
  const opp = bb.extras.opp[sit]?.length ? bb.extras.opp[sit]! : autoOpp(board.players, sit);
  const storedBall = bb.extras.ball[sit]!;
  // 12/8: 상대 공일 때 상대 GK 쪽으로 간 공은 슛이 아니라 백패스
  const shotDone = !oppSim && (storedBall.at(-1)?.y ?? 100) <= 4;
  // 자동 슛은 미리 그리지 않는다 (슛은 직접 고른다)
  const ball = shotDone ? playBall(storedBall, view, sit, opp).path : storedBall;
  const shot = shotDone;
  const style = coachStyle(board.extras.style);
  const { picks, others } = cardsFor(board.players, sit, board.extras.style);
  // 지금 상황에 쓰고 있는 전술 카드 (판에 저장된다. 감독 자동 추천도 여기 들어간다)
  const card = [...picks, ...others].find((c) => c.id === board.extras.cards?.[sit]) ?? null;
  const [showOthers, setShowOthers] = useState(false);
  /** 팀 스타일은 이 경기 모든 판에 같이. 고르면 지금 판을 그 감독 추천(포메이션·간격·상황별 전술)으로 채운다 */
  const setStyle = (id: string | null) => {
    setBoards((bs) => bs.map((b, i) => (id && i === active ? applyCoachShape(b, id) : { ...b, extras: { ...b.extras, style: id } })));
    setSel(null);
    setFlowHist([]);
    setArrowMode(false);
    setShowStyle(false);
    touch();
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

  // 정현님 12/8: 되돌리기 버튼은 없앴다 (선택지로 흐름을 이어 가고, 처음부터 다시는 '시작' 버튼)
  const update = (fn: (b: Board) => Board) => {
    setBoards((bs) => bs.map((b, i) => (i === active ? fn(b) : b)));
    touch();
  };
  const setSpot = (slot: number, patch: Partial<Spot>) =>
    update((b) => ({ ...b, spots: b.spots.map((s) => (s.slot === slot ? { ...s, ...patch } : s)) }));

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
    update((b) => {
      const next = {
        ...b,
        players: n,
        formation: f,
        spots: presetSpots(f, b.spots),
        extras: { ...b.extras, ball: {}, opp: {}, oppPath: {} },
      };
      // 감독을 골랐으면 그 인원에서도 그 감독 모양으로 고정
      return b.extras.style ? applyCoachShape(next, b.extras.style) : next;
    });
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

  // ----- 지금까지 만든 단계: 지난 단계는 흐리게, 마지막 단계는 진하게, 선수는 끝난 자리에 -----
  const building = true;
  const built = builtSteps(bb, sit);
  // 선수를 고르거나 화살표를 그릴 때는 그 상황 화살표를 다 보여 준다
  // 정현님 12/7: 선수·칸을 눌러도 지금 단계 그대로 (전으로 돌아가지 않게). 화살표를 직접 그릴 때만 다 보여 준다
  const focus = arrowMode ? null : built + 1;
  const posAt = (s: Spot) => {
    const ms = ofSit(s.moves);
    if (focus == null || ms.length === 0) return s;
    // 이 단계 화살표가 시작하는 곳에 서 있다 (끝난 선수는 마지막 칸에)
    const i = focus - 1;
    if (ms[i]) return ms[i].chain && i > 0 ? ms[i - 1] : s;
    return ms[ms.length - 1];
  };
  const ballAt = focus != null ? ball[Math.min(focus - 1, ball.length - 1)] : ball[0];
  // 공이 움직이면 상대도 공 쪽으로 움직인다
  // 처음에도 상대가 우리 선수(GK 포함) 위에 겹치지 않게
  // 수비·수비 전환은 상대가 공을 가진 시뮬레이션: 상대 자리는 고른 선택지의 반응대로
  const oppNow = oppSim
    ? oppAt(bb, sit, built)
    : (focus ?? 1) > 1
      ? oppShift(opp, ballAt, sit, view.map(posAt))
      : keepApart(opp, [...view.map(posAt), ...(ballAt ? [ballAt] : [])]);
  // 화면에 그릴 때만: 상대 ✕가 우리 선수 이름을 가리지 않게 비켜 그린다. 공 가진 상대는 공과 같이 그대로 (12/8 맥 화면 점검)
  const oursShown = view.map((v) => endPos(view, bb, sit, v.slot, built));
  const oppBallAt = oppSim ? storedBall.at(-1) : undefined;
  // 겹침이 가장 적은 가까운 자리를 고른다 (반지름: 선수 12.5, 상대 10.5, 공 7 — 판 가로 100 기준, 세로는 ×1.5)
  const oppShow = (() => {
    const tokens: { x: number; y: number; r: number }[] = [
      ...oursShown.map((p) => ({ ...p, r: 12.5 })),
      ...(ballAt ? [{ ...ballAt, r: 7 }] : []),
    ];
    const cost = (q: Move, o: Move, gk: boolean) =>
      tokens.reduce((t, k) => t + Math.max(0, k.r + 10.5 - Math.hypot(q.x - k.x, (q.y - k.y) * 1.5)) ** 2, 0) +
      Math.hypot(q.x - o.x, (q.y - o.y) * 1.5) * (gk ? 1.2 : 0.4);
    // 공 가진 상대는 먼저, 조금만(공과 같이) 비켜 놓는다. 우리 압박 선수가 바로 앞에 붙어 있어 겹치던 18건 (12/8 맥 전수 점검)
    const holds = (o: Move) => !!oppBallAt && Math.hypot(o.x - oppBallAt.x, o.y - oppBallAt.y) < 2;
    const shown = new Map<number, Move>();
    oppNow.forEach((o, i) => {
      if (!holds(o)) return;
      let best = o;
      let bc = cost(o, o, false);
      for (const d of [3, 5, 7, 9])
        for (let k = 0; k < 12; k++) {
          const a = (Math.PI / 6) * k;
          const q = { x: Math.min(95, Math.max(5, o.x + Math.cos(a) * d)), y: Math.min(95, Math.max(5, o.y + (Math.sin(a) * d) / 1.5)) };
          const qc = cost(q, o, false) + Math.hypot(q.x - o.x, (q.y - o.y) * 1.5) * 1.5;
          if (qc < bc) {
            bc = qc;
            best = q;
          }
        }
      shown.set(i, best);
      tokens.push({ ...best, r: 10.5 });
    });
    return oppNow.map((o, i) => {
      const h = shown.get(i);
      if (h) return h;
      let best = o;
      let bc = cost(o, o, i === 0);
      for (const d of [6, 11, 16, 21, 26])
        for (let k = 0; k < 12; k++) {
          const a = (Math.PI / 6) * k;
          const q = { x: Math.min(97, Math.max(3, o.x + Math.cos(a) * d)), y: Math.min(97, Math.max(3, o.y + (Math.sin(a) * d) / 1.5)) };
          const qc = cost(q, o, i === 0);
          if (qc < bc) {
            bc = qc;
            best = q;
          }
        }
      tokens.push({ ...best, r: 10.5 });
      return best;
    });
  })();
  // 공 가진 상대를 비켜 그렸으면 공도 같이 옮겨 그린다
  const ballShow = (() => {
    if (!ballAt || !oppBallAt || Math.hypot(ballAt.x - oppBallAt.x, ballAt.y - oppBallAt.y) > 2) return ballAt;
    const i = oppNow.findIndex((o) => Math.hypot(o.x - oppBallAt.x, o.y - oppBallAt.y) < 2);
    return i < 0 ? ballAt : { x: ballAt.x + oppShow[i].x - oppNow[i].x, y: ballAt.y + oppShow[i].y - oppNow[i].y };
  })();
  // 상대가 방금 어디로 움직였나 (빨간 화살표)
  const oppArrows =
    oppSim && built > 0
      ? oppAt(bb, sit, built - 1)
          .map((o, i) => ({
            x: o.x,
            y: o.y,
            ax: oppAt(bb, sit, built)[i]?.x ?? o.x,
            ay: oppAt(bb, sit, built)[i]?.y ?? o.y,
            color: "#ef4444",
          }))
          .filter((a) => Math.hypot(a.ax - a.x, a.ay - a.y) > 2)
      : [];
  const describe = (n: number) => {
    const parts: string[] = [];
    if (n < ball.length) parts.push(shot && n === ball.length - 1 ? "슛!" : `공 → ${cellName(ball[n])}`);
    for (const s of view) {
      const ms = ofSit(s.moves);
      const m = ms[n - 1];
      if (!m) continue;
      const from = m.chain && n > 1 ? ms[n - 2] : s;
      if (Math.abs(from.x - m.x) + Math.abs(from.y - m.y) < 0.5) continue; // 제자리
      const nm = s.player_id ? (byId.get(s.player_id)?.name ?? positionLabel(s.position)) : positionLabel(s.position);
      parts.push(`${nm} ${cellName(m)}`);
    }
    return `${flowBase + n}단계 · ${parts.join(" · ")}`;
  };
  const caption = building ? (built > 0 ? describe(built) : null) : focus != null ? describe(focus) : null;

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
    setBoards((bs) => bs.filter((_, i) => i !== active));
    setActive(Math.max(0, active - 1));
    setSel(null);
    touch();
  };

  const draw = (s: Spot): DrawSpot => {
    const p = s.player_id ? byId.get(s.player_id) : undefined;
    return { ...s, arrow_x: null, arrow_y: null, name: p?.name ?? null, jersey: p?.jersey ?? null, warn: p?.rsvp === "no" };
  };
  // 방금 단계에서 움직인 우리 선수마다 '왜 거기로' 한 줄 (정현님 12/8)
  const nameOfSpot = (sp: Spot) => (sp.player_id && byId.get(sp.player_id)?.name) || positionLabel(sp.position);
  const lastWhy0 =
    built > 0
      ? view.flatMap((s) => {
          const seg = moveSegments(s, sit).find((a) => a.step === built);
          // 같은 칸 안에서 조금 옮긴 건 움직임으로 안 적는다 ('B3→B3' 같은 줄이 안 나오게)
          if (!seg || cellName({ x: seg.x, y: seg.y }) === cellName({ x: seg.ax, y: seg.ay })) return [];
          const spot = board.spots[s.slot];
          const to = { x: seg.ax, y: seg.ay };
          return [
            {
              slot: s.slot,
              text: `${nameOfSpot(spot)} ${cellName({ x: seg.x, y: seg.y })}→${cellName(to)}`,
              why: moveWhy({
                ourBall: !oppSim,
                position: spot.position,
                from: { x: seg.x, y: seg.y },
                to,
                ballFrom: ball[built - 1] ?? null,
                ballTo: ball[built] ?? null,
              }),
            },
          ];
        })
      : [];
  // 슛 단계는 '패스'가 아니라 슛으로 적고 맨 앞에 둔다 (12/8 맥 전수 점검: 슛 943장면이 '패스만 했어요'로 나옴)
  const shotStep = !oppSim && built > 0 && !!ball[built] && !!ball[built - 1] && ball[built].y <= 4;
  const shotLine = shotStep
    ? [{ slot: -1, text: `${cellName(ball[built - 1])}에서 슛`, why: prevWhy?.why ?? "골문 앞이 열렸으니 바로 슛" }]
    : [];
  // 아무도 안 움직이고 공만 옮긴 단계도 한 줄 (12/8)
  const lastWhy =
    built === 0
      ? prevWhy && flowHist.length
        ? [{ slot: -1, text: prevWhy.text, why: prevWhy.why }]
        : []
      : shotStep
        ? [...shotLine, ...lastWhy0]
        : lastWhy0.length || !ball[built] || !ball[built - 1]
          ? lastWhy0
          : [
              {
                slot: -1,
                text: `공 ${cellName(ball[built - 1])}→${cellName(ball[built])}`,
                why: oppSim
                  ? "상대가 공을 돌렸어요. 우리는 자리를 지키며 다음 패스 길을 본다"
                  : "패스만 했어요. 받는 선수가 이미 빈 곳에 서 있어서 아무도 움직이지 않았어요",
              },
            ];
  const arrows = view
    .flatMap((s) => moveSegments(s, sit))
    // 정현님 12/8: 화살표는 방금 움직인 단계만. 다음 단계로 가면 지운다 (직접 그릴 때만 다 보여 줌)
    .filter((a) => focus == null || a.step === built);
  // 수비 시뮬레이션의 패스는 상대 패스 (빨간색). 마지막에 우리가 뺏은 것만 노란색
  const wonNow = oppSim && simWon(view, bb, sit) != null;
  const passes = passSegments(ball)
    .map((p, i, all) => ({ ...p, step: i + 1, ...(oppSim && !(wonNow && i === all.length - 1) ? { color: "#ef4444" } : {}) }))
    .filter((p) => focus == null || p.step === built);
  const hasPlanned = roster.some((p) => p.planned);

  // ----- 선택해서 만들기 -----
  const nameOf = (slot: number) => {
    const s = board.spots[slot];
    return (s.player_id && byId.get(s.player_id)?.name) || positionLabel(s.position);
  };
  // 정현님 12/4: 감독을 골랐으면 포메이션·간격·전술은 그 감독으로 고정, 선택지도 그 감독 컨셉에 맞는 것만
  const locked = !!style;
  const holder0 = oppSim ? null : ballHolder(view, bb, sit);
  const won = oppSim ? simWon(view, bb, sit) : null;
  const oppBall = oppSim && won == null ? (storedBall.at(-1) ?? null) : null;
  const atLimit = built >= MAX_MOVES || storedBall.length > MAX_BALL - 2;
  type UiOpt = {
    key: string;
    name: string;
    how: string;
    why: string;
    coachWhy: string | null;
    mine: boolean;
    from: Move;
    to: Move;
    runs: { slot: number; to: Move }[];
    receiver: number | null;
    react: Move | null;
    apply: (b: Board) => Board;
    result: string | null;
  };
  // 슛도 그 감독다운 이유를 붙인다 (정현님 12/7)
  const coachWhyOf = (k: string, mine: boolean, def: boolean) =>
    !style || !(mine || k === "shot")
      ? null
      : def
        ? (COACH_DEF_WHY[style.id]?.[k as DefOption["key"]] ?? style.concept[simSit])
        : (COACH_MOVE_WHY[style.id]?.[k as BuildOption["key"]] ?? COACH_WHY[style.id]);
  // 정현님 12/7: 4단계에서 끝내지 않는다. 단계가 다 차면 지금 자리 그대로 이어 간다
  // (수비·수비 전환 → 공 뺏을 때까지 수비, 공격·공격 전환 → 슛하거나 뺏길 때까지 공격)
  const rollTo: Situation = oppSim ? "defend" : "attack";
  // 정현님 12/8: 전환은 축구 기준으로 끝난다.
  // 수비 전환: 바로 압박하는 시간(약 5초 ≈ 2단계)이 지나면 자리 잡은 수비로 (PL 공식: 압박이 안 되면 미드·로우 블록으로 빠르게 복귀)
  //   https://www.premierleague.com/news/4244321
  // 공격 전환: 수적 우위가 있을 때만 역습(FA 풋살: 역습은 2:1·3:2). 공을 뒤로 돌리거나 3단계 안에 슛이 안 나오면 공격(지공)으로
  //   https://community.thefa.com/coaching/futsal/b/game-guide/posts/counter-attacking-in-futsal
  const backPass = built > 0 && (storedBall[built]?.y ?? 0) > (storedBall[built - 1]?.y ?? 0) + 5;
  const phaseOver = sit === "transition" ? built >= 2 : sit === "counter" ? built >= 3 || backPass : false;
  const roll = (atLimit || phaseOver) && (oppSim ? won == null : holder0 != null && !shotDone);
  const simSit: Situation = roll ? rollTo : sit;
  const simB = roll ? continueSim(bb, sit, rollTo) : bb;
  const simView = roll ? flowView(simB, rollTo) : view;
  const simN = roll ? 0 : built;
  const holder = roll ? ballHolder(simView, simB, simSit) : holder0;
  const holderAt = holder != null ? endPos(simView, simB, simSit, holder, simN) : null;
  const allOptions: UiOpt[] = oppSim
    ? won == null
      ? defendOptions(simB, simSit, simView, board.extras.style).map((o) => {
          const mine = isCoachDef(board.extras.style, o.key);
          return {
            key: o.key,
            name: o.name,
            how: o.how,
            why: DEF_WHY[o.key],
            coachWhy: coachWhyOf(o.key, mine, true),
            mine,
            from: endPos(simView, simB, simSit, o.main, simN),
            to: o.ours[o.main] ?? endPos(simView, simB, simSit, o.main, simN),
            runs: Object.entries(o.ours).map(([slot, to]) => ({ slot: Number(slot), to })),
            receiver: null,
            react: o.ball,
            apply: (b: Board) => {
              const start = withSimStart(b, sit, view);
              const r = roll ? continueSim(start, sit, rollTo) : start;
              return applyDefOption(r, simSit, roll ? flowView(r, rollTo) : view, o);
            },
            result: o.result,
          };
        })
      : []
    : holder != null && !shotDone
      ? buildOptions(simB, simSit, simView, board.extras.style).map((o) => {
          const mine = isCoachMove(board.extras.style, o.key);
          return {
            key: o.key,
            name: o.name,
            how: o.how,
            why: MOVE_WHY[o.key],
            coachWhy: coachWhyOf(o.key, mine, false),
            mine,
            from: holderAt!,
            to: o.ball,
            runs: Object.entries(o.moves).map(([slot, to]) => ({ slot: Number(slot), to })),
            receiver: o.receiver,
            react: null,
            apply: (b: Board) => {
              const start = withSimStart(b, sit, view);
              const r = roll ? continueSim(start, sit, rollTo) : start;
              return applyBuildOption(r, simSit, roll ? flowView(r, rollTo) : view, o);
            },
            result: null,
          };
        })
      : [];
  // 감독형이면 그 감독다운 것(+슛)만. 이 자리에서 하나도 없을 때만 기본 2개
  const coachOnly = allOptions.filter((o) => o.mine || o.key === "shot");
  const MAIN = 4 + (allOptions[0]?.key === "shot" ? 1 : 0);
  // 이 자리에서 감독 선택지가 하나도 없으면(막다른 곳) 기본 선택지 둘만 (흐름이 멈추지 않게)
  const options = locked ? (coachOnly.length ? coachOnly : allOptions.slice(0, 2)) : moreOpts ? allOptions : allOptions.slice(0, MAIN);
  const preview = options.find((o) => o.key === pick) ?? null;
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  // 정현님 12/8: 흐름은 '이전 단계로' 한 단계씩 되돌릴 수 있다 (판 편집 되돌리기와 다름)
  const snap = () => setFlowHist((h) => [...h.slice(-39), { board, sit, flowBase, lastResult, prevWhy }]);
  const stepBack = () => {
    const last = flowHist.at(-1);
    if (!last) return;
    setFlowHist((h) => h.slice(0, -1));
    update(() => last.board);
    setSit(last.sit);
    setFlowBase(last.flowBase);
    setLastResult(last.lastResult);
    // 그 단계의 '왜'도 같이 되돌린다 (12/8: 이전 단계로 갔다 오면 설명이 비던 문제)
    setPrevWhy(last.prevWhy);
    setPick(null);
    setMoreOpts(false);
  };
  const choose = (o: UiOpt) => {
    snap();
    setPrevWhy({ text: `방금 ${o.name}`, why: o.coachWhy ?? o.why });
    // 수비에서 뺏으면 버튼 없이 바로 그 자리에서 공격 전환
    const next = o.apply(board);
    const toCounter = oppSim ? wonToCounter(next, simSit) : null;
    update((b) => {
      const a = o.apply(b);
      return (oppSim && wonToCounter(a, simSit)?.board) || a;
    });
    if (toCounter) {
      setFlowBase((f) => f + built + 1);
      setSit("counter");
      setLastResult(`${o.result ?? ""} ${nameOf(toCounter.slot)} 뺏음. 바로 역습`.trim());
      setPick(null);
      setMoreOpts(false);
      return;
    }
    // 상대가 우리 골문 앞까지 오면 슛 → GK가 잡고 바로 공격
    if (oppSim && oppShootsNow(next, simSit)) {
      update((b) => gkSaveToAttack(o.apply(b), simSit));
      setFlowBase((f) => f + built + 1);
      setSit("attack");
      setLastResult(`${o.result ? `${o.result} ` : ""}상대가 골문 앞에서 슛, 우리 GK가 잡았어요. 바로 공격`);
      setPick(null);
      setMoreOpts(false);
      return;
    }
    if (roll) {
      setFlowBase((f) => f + built);
      setSit(simSit);
    }
    const phaseNote =
      roll && sit === "transition"
        ? " · 압박 시간이 지나 자리 잡은 수비로"
        : roll && sit === "counter"
          ? " · 역습이 멈춰 공격(지공)으로"
          : "";
    setLastResult(`${o.result ?? ""}${phaseNote}`.trim() || null);
    setPick(null);
    setMoreOpts(false);
  };
  // 한 흐름: 시작은 우리 GK 공 또는 상대 GK 공. 시작하면 네 상황 기록을 다 비운다
  const startFrom = (s: "attack" | "defend") => {
    setFlowHist([]);
    update((b) => SITUATIONS.reduce((x, t) => resetSim(x, t.key), b));
    setFlowBase(0);
    setSit(s);
    setSel(null);
    setArrowMode(false);
    setLastResult(null);
    setPick(null);
  };
  const restart = () => startFrom(oppSim ? "defend" : "attack");
  // 수비하다 뺏으면 공격 전환으로 이어서 (뺏은 선수부터)
  const continueCounter = (slot: number) => {
    snap();
    const ours = nowOurs();
    const o = oppNow;
    update((b) => startCounterAt(b, ours, o, slot));
    setFlowBase((f) => f + built);
    setSit("counter");
    setLastResult(`${nameOf(slot)} 뺏음. 바로 역습`);
    setPick(null);
  };
  // 지금 이 순간 우리 선수 자리 (슬롯 순서) = 다음 상황의 시작 자리
  const nowOurs = () => {
    const out: Move[] = [];
    for (const s of board.spots) out[s.slot] = endPos(view, bb, sit, s.slot, built);
    return out;
  };
  // 공격하다 지금 공 가진 자리에서 뺏기면 → 수비 전환으로 (그 자리에서 시작)
  const loseHere = () => {
    if (!holderAt) return;
    snap();
    const at = holderAt;
    const ours = nowOurs();
    const o = oppNow;
    update((b) => startTransitionAt(b, ours, o, at));
    setFlowBase((f) => f + built);
    setSit("transition");
    setLastResult(`${cellName(at)}에서 뺏김 (${nameOf(holder!)})`);
    setPick(null);
  };
  // 판 위 선택지 화살표 (번호를 눌러 미리 보기 → '이걸로')
  const ghostPasses = oppSim
    ? preview?.react && oppBall
      ? [{ x: oppBall.x, y: oppBall.y, ax: preview.react.x, ay: preview.react.y }]
      : []
    : holderAt
      ? options.map((o) => ({ x: holderAt.x, y: holderAt.y, ax: o.to.x, ay: o.to.y, faded: preview ? preview.key !== o.key : true }))
      : [];
  const ghostRuns = [
    ...(oppSim && !preview ? options.map((o) => ({ x: o.from.x, y: o.from.y, ax: o.to.x, ay: o.to.y, faded: true })) : []),
    ...(preview
      ? preview.runs.map(({ slot, to }) => {
          const from = endPos(view, bb, sit, slot, built);
          return { x: from.x, y: from.y, ax: to.x, ay: to.y };
        })
      : []),
  ];
  // 번호는 화살표 끝(선수 이름)이 아니라 화살표 중간쯤에. 같은 곳으로 가는 선택지는 거리를 달리하고, 번호끼리 겹치면 조금씩 민다
  const markers = (() => {
    // 판 단위(가로 100)로 본 반지름: 선수 원 44px, 상대 ✕ 32px, 공 14px, 번호 24px (코트 폭 약 280px 기준)
    const placed: { x: number; y: number }[] = [];
    const tokens: { x: number; y: number; r: number }[] = [
      ...view.map((v) => ({ ...endPos(view, bb, sit, v.slot, built), r: 12.5 })),
      ...oppShow.map((o) => ({ ...o, r: 10.5 })),
      ...(ballShow ? [{ x: ballShow.x + 8, y: ballShow.y + 4, r: 7 }] : []),
    ];
    // 가장 가까운 것과의 여유 (0보다 크면 안 겹친다)
    const room = (x: number, y: number) =>
      Math.min(
        ...placed.map((p) => Math.hypot(p.x - x, (p.y - y) * 1.5) - 9),
        ...tokens.map((p) => Math.hypot(p.x - x, (p.y - y) * 1.5) - p.r),
        99,
      );
    return options.map((o, i) => {
      const from = o.from;
      const dx = o.to.x - from.x;
      const dy = (o.to.y - from.y) * 1.5;
      const len = Math.hypot(dx, dy) || 1;
      // 화살표를 따라, 안 되면 옆으로 비켜 본다. 다 겹치면 가장 덜 겹치는 곳 (선수 이름·상대·다른 번호를 가리지 않게)
      let best = { x: from.x + dx * 0.6, y: from.y + (dy * 0.6) / 1.5 };
      let bestRoom = -Infinity;
      for (const t of [0.6, 0.75, 0.45, 0.9, 0.3, 1, 0.15]) {
        for (const side of [0, 7, -7, 12, -12, 17, -17, 23, -23, 29, -29]) {
          const x = from.x + dx * t + (-dy / len) * side;
          const y = from.y + (dy * t + (dx / len) * side) / 1.5;
          if (x < 5 || x > 95 || y < 4 || y > 96) continue;
          const r = room(x, y);
          if (r > bestRoom) {
            best = { x, y };
            bestRoom = r;
          }
          if (r > 0) break;
        }
        if (bestRoom > 0) break;
      }
      // 화살표가 짧거나(제자리 근처) 다 겹치면 공 가진 선수 둘레에서 빈 곳을 찾는다
      if (bestRoom <= 0)
        for (const d of [18, 24, 30])
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI / 6) * k;
            const x = from.x + Math.cos(a) * d;
            const y = from.y + (Math.sin(a) * d) / 1.5;
            if (x < 5 || x > 95 || y < 4 || y > 96) continue;
            const r = room(x, y);
            if (r > bestRoom) {
              best = { x, y };
              bestRoom = r;
            }
          }
      placed.push(best);
      return { o, no: i + 1, x: best.x, y: best.y };
    });
  })();
  const sitLabel = SITUATIONS.find((t) => t.key === simSit)!.label;
  const startText: Record<Situation, string> = {
    attack: "골키퍼가 공을 잡았어요. 옆 선택지에서 골라 만들어 가요",
    defend: "상대 골키퍼가 공을 잡았어요. 옆에서 우리 수비를 골라요",
    transition: "방금 뺏겼어요. 옆에서 어떻게 막을지 골라요",
    counter: "방금 뺏었어요. 옆 선택지로 역습해요",
  };
  const doneBox = (title: string, children?: React.ReactNode) => (
    <div className="space-y-2">
      {lastResult && <p className="rounded-lg bg-card px-2 py-1.5 text-xs">{lastResult}</p>}
      <p className="text-sm font-semibold">{title}</p>
      {children}
      <div className="flex gap-1.5">
        {flowHist.length > 0 && (
          <button type="button" onClick={stepBack} className="min-h-10 flex-1 rounded-lg border border-line text-sm">
            ← 이전 단계로
          </button>
        )}
        <button type="button" onClick={restart} className="min-h-10 flex-1 rounded-lg border border-line text-sm">
          처음부터 다시
        </button>
      </div>
    </div>
  );
  const buildPanel = (
    <section className="space-y-2 rounded-xl border-2 border-pitch p-2">
      {won != null ? (
        doneBox(
          `${nameOf(won)} 뺏었어요!`,
          <button
            type="button"
            onClick={() => continueCounter(won)}
            className="min-h-10 w-full rounded-lg bg-pitch text-sm font-semibold text-white dark:text-black"
          >
            공격 전환으로 이어 하기
          </button>,
        )
      ) : !oppSim && (holder == null || shotDone) ? (
        doneBox(
          shotDone ? "슛으로 끝났어요." : "공 가진 선수를 찾을 수 없어요.",
          shotDone && (
            <button
              type="button"
              onClick={() => {
                snap();
                update((b) => resetSim(b, "defend"));
                setFlowBase((f) => f + built);
                setSit("defend");
                setLastResult("슛 뒤 상대 골킥. 이제 수비");
                setPick(null);
              }}
              className="min-h-10 w-full rounded-lg bg-pitch text-sm font-semibold text-white dark:text-black"
            >
              상대 골킥부터 수비
            </button>
          ),
        )
      ) : (
        <>
          {oppSim ? (
            <p className="text-xs">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" />
              <b className="text-sm">상대 공</b> · {oppBall ? cellName(oppBall) : ""}
            </p>
          ) : (
            <p className="text-xs">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-white align-middle ring-2 ring-black/40" />
              <b className="text-sm">{nameOf(holder!)}</b> 공 · {cellName(holderAt!)}
            </p>
          )}
          {lastResult && !preview && <p className="rounded-lg bg-card px-2 py-1.5 text-[11px] leading-snug">{lastResult}</p>}
          {style && !preview && (
            <p className="rounded-lg bg-pitch-soft/60 px-2 py-1.5 text-[11px] leading-snug">
              <b className="text-pitch">★ {style.coach}형</b> {simSit === "attack" ? COACH_WHY[style.id] : style.concept[simSit]}
            </p>
          )}
          <ol className="space-y-1.5">
            {options.map((o, i) => {
              const on = preview?.key === o.key;
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPick(on ? null : o.key)}
                    className={`flex min-h-10 w-full items-center gap-1.5 rounded-lg border px-1.5 py-1 text-left text-xs leading-snug ${on ? "border-pitch bg-pitch-soft" : "border-line"}`}
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-yellow-400 text-[11px] font-bold text-black">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 font-semibold">
                      {o.name}
                      {o.mine && !locked && <span className="ml-1 text-pitch">★</span>}
                    </span>
                  </button>
                  {on && (
                    <div className="mt-1 space-y-1 rounded-lg bg-card px-1.5 py-1.5 text-[11px] leading-snug">
                      {o.receiver != null && o.receiver !== holder && <p className="text-muted">→ {nameOf(o.receiver)}에게</p>}
                      <p>
                        <b className="text-pitch">어떻게</b> {o.how}
                      </p>
                      <p>
                        <b className="text-pitch">왜</b> {o.why}
                      </p>
                      {o.coachWhy && style && (
                        <p>
                          <b className="text-pitch">{style.coach}형인 이유</b> {o.coachWhy}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => choose(o)}
                        className="mt-1 min-h-10 w-full rounded-lg bg-pitch text-sm font-semibold text-white dark:text-black"
                      >
                        이걸로
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {!locked && allOptions.length > MAIN && (
            <button type="button" onClick={() => setMoreOpts((v) => !v)} className="min-h-10 text-xs text-muted underline">
              {moreOpts ? "다른 선택지 접기" : `다른 선택지 ${allOptions.length - MAIN}`}
            </button>
          )}
          {!oppSim && (built > 0 || sit === "counter") && (
            <button type="button" onClick={loseHere} className="min-h-10 w-full rounded-lg border border-danger/50 text-xs text-danger">
              여기서 뺏기면? → 수비 전환
            </button>
          )}
        </>
      )}
    </section>
  );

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
              setFlowHist([]);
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

      {boards.length > 1 && (
        <div className="flex justify-end">
          <button type="button" onClick={removeBoard} className="min-h-10 px-1 text-sm text-danger">
            &lsquo;{board.title || "기본"}&rsquo; 판 빼기
          </button>
        </div>
      )}

      {/* 우리 팀 스타일: 감독이 정한다. 고르면 맞는 전술 카드만 먼저 (핵심 세 줄만) */}
      <div className="rounded-xl border border-line p-3">
        <button
          type="button"
          onClick={() => setShowStyle((v) => !v)}
          className="flex min-h-10 w-full items-center justify-between text-left"
        >
          <span className="text-sm">
            <span className="font-semibold">팀 스타일</span>
            <span className="text-muted"> · {style ? `${style.coach}형` : "감독을 먼저 골라요"}</span>
          </span>
          <span className="text-xs text-muted">{showStyle ? "접기" : "고르기"}</span>
        </button>
        {(showStyle || !style) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {COACH_STYLES.map((c) => (
              <SmallChip key={c.id} on={style?.id === c.id} onClick={() => style?.id !== c.id && setStyle(c.id)}>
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
            <p className="pt-1 text-xs text-muted">
              포메이션·간격·선택지는 {style.coach}형으로 고정이에요. 바꾸려면 위에서 다른 감독을 골라요.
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

      {/* 정현님 12/8: 감독을 반드시 고른다. 고르기 전에는 판을 보여 주지 않는다 (수동 설정 없음) */}
      {!style ? (
        <p className="rounded-xl bg-pitch-soft px-3 py-4 text-center text-sm">
          위에서 감독을 고르면 포메이션·간격·전술이 그 감독형으로 정해지고 작전판이 열려요.
        </p>
      ) : (
        <>
          {/* 정현님 12/4: 공격·수비를 나누지 않고 한 흐름으로. 뺏기면 수비 전환, 뺏으면 공격 전환으로 저절로 넘어간다 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold">경기 흐름</span>
            <button type="button" onClick={() => startFrom("attack")} className="min-h-10 rounded-lg border border-line px-2.5 text-xs">
              우리 공으로 시작
            </button>
            <button type="button" onClick={() => startFrom("defend")} className="min-h-10 rounded-lg border border-line px-2.5 text-xs">
              상대 공으로 시작
            </button>
          </div>
          <ol className="grid grid-cols-4 gap-1" aria-label="지금 상황">
            {SITUATIONS.map((t) => (
              <li
                key={t.key}
                aria-current={simSit === t.key ? "step" : undefined}
                className={`rounded-lg border px-1 py-1.5 text-center text-[12px] leading-tight ${simSit === t.key ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line text-muted"}`}
              >
                <span
                  className="mr-1 inline-block h-2 w-2 rounded-full align-middle ring-1 ring-black/20"
                  style={{ background: t.color }}
                />
                {t.label}
              </li>
            ))}
          </ol>
          <p className="-mt-2 text-xs text-muted">{SITUATION_HINT[simSit]}</p>
          {/* 우리 경기 컨셉: 패턴보다 먼저 이해할 핵심 한 줄 (정현님 12/4) */}
          {style ? (
            <div className="rounded-xl border-2 border-pitch px-3 py-2">
              <p className="text-xs text-muted">
                우리 경기 컨셉 · {style.coach}형 {SITUATIONS.find((t) => t.key === simSit)!.label}
              </p>
              <p className="font-semibold">{style.concept[simSit]}</p>
            </div>
          ) : (
            <p className="text-xs text-muted">
              위에서 팀 스타일을 고르면 상황마다 &lsquo;우리 경기 컨셉&rsquo; 한 줄과 맞는 전술이 나와요.
            </p>
          )}

          {isTransition(simSit) ? (
            /* 전환: 포메이션·간격은 따로 없다. 어떻게 플레이하나만 */
            <div className="rounded-xl bg-pitch-soft p-3 text-sm">
              <p className="font-semibold text-pitch">{TRANSITION_GUIDE[simSit as "transition" | "counter"].title}</p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                {(style
                  ? style.guide[simSit as "transition" | "counter"]
                  : TRANSITION_GUIDE[simSit as "transition" | "counter"].points
                ).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <p className="mt-1.5 text-xs text-muted">
                {simSit === "transition" ? "뺏긴" : "뺏은"} 그 순간 자리에서 이어져요. 옆 선택지로 다음 움직임을 골라요.
              </p>
            </div>
          ) : locked ? (
            <p className="rounded-xl bg-pitch-soft px-3 py-2 text-sm">
              <span className="font-semibold">
                {sitLabel} 포메이션 {formationsFor(board.players).find((f) => f.key === formOf(board, simSit))?.label ?? ""} · 간격{" "}
                {spacing.label}
              </span>
              <span className="block text-xs text-muted">
                {style!.coach}형으로 고정 · <span className="text-pitch">좋은 점</span> {SPACING_TEXT[shapeSit(simSit)]![spacing.key].good}
              </span>
            </p>
          ) : (
            <>
              {/* 포메이션 (인원에 맞는 것만). 상황마다 따로: 공격과 수비 모양을 다르게 */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">
                  <span className="font-semibold">{SITUATIONS.find((t) => t.key === simSit)!.label} 포메이션</span>
                  <span className="text-xs text-muted"> · 상황마다 따로 정해요</span>
                </span>
              </div>
              {/* 간격: 좁게·보통·넓게 + 특징 한 줄. 전환은 몇 초짜리 순간이라 따로 고르지 않는다 (공격·수비 간격이 그대로 이어진다) */}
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
                  <span className="text-pitch">좋은 점</span> {SPACING_TEXT[shapeSit(simSit)]![spacing.key].good} ·{" "}
                  <span className="text-danger">약한 점</span> {SPACING_TEXT[shapeSit(simSit)]![spacing.key].risk}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {formationsFor(board.players).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFormation(f.key)}
                    aria-pressed={formOf(board, simSit) === f.key}
                    className={`min-h-12 rounded-xl border px-1 py-1 text-center ${formOf(board, simSit) === f.key ? "border-pitch bg-pitch-soft text-pitch" : "border-line bg-card"}`}
                  >
                    <span className="block font-bold tabular-nums">{f.label}</span>
                    <span className="block text-[11px] text-muted">{f.hint}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* 전술 카드: 컨셉을 보여 주는 패턴. 감독을 골랐으면 그 감독 추천 먼저, 나머지는 '다른 전술' */}
          {locked ? null : picks.length + others.length > 0 ? (
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 text-xs text-muted">전술 불러오기</span>
                {picks.map((c: TacticCard) => (
                  <SmallChip
                    key={c.id}
                    on={card?.id === c.id}
                    onClick={() => {
                      update((b) => applyTacticCard(b, c));
                      setSel(null);
                      setArrowMode(false);
                    }}
                  >
                    {c.name}
                  </SmallChip>
                ))}
                {others.length > 0 && (
                  <button type="button" onClick={() => setShowOthers((v) => !v)} className="min-h-10 px-1 text-xs text-muted underline">
                    {showOthers ? "다른 전술 숨기기" : `다른 전술 ${others.length}`}
                  </button>
                )}
              </div>
              {showOthers && others.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {others.map((c: TacticCard) => (
                    <SmallChip
                      key={c.id}
                      on={card?.id === c.id}
                      onClick={() => {
                        update((b) => applyTacticCard(b, c));
                        setSel(null);
                        setArrowMode(false);
                      }}
                    >
                      {c.name}
                    </SmallChip>
                  ))}
                </div>
              )}
              {card && (
                <p className="mt-1 text-xs text-muted">
                  <span className="font-semibold text-foreground">{card.name}</span> · {card.when}..
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted">전술 불러오기는 4명 이상 판에서 쓸 수 있어요.</p>
          )}

          {/* 코트 + 선택지 나란히 (정현님 12/4: 위아래로 오가면 불편) */}
          <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-2">
            <div>
              <div
                ref={pitchRef}
                onClick={onPitchClick}
                className={`relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d] ${arrowMode ? "cursor-crosshair ring-4 ring-yellow-400" : ""}`}
              >
                <PitchLines
                  arrows={[...arrows, ...oppArrows, ...ghostRuns]}
                  passes={[...passes, ...ghostPasses]}
                  grid
                  labels
                  highlight={zone}
                />
                {oppShow.map((o, i) => (
                  <span
                    key={`o${i}`}
                    aria-label={`상대 ${cellName(o)}`}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-700 ease-in-out"
                    style={{ left: `${o.x}%`, top: `${o.y}%` }}
                  >
                    <OppFace />
                  </span>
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
                {/* 공은 발밑 오른쪽 아래로 살짝 (이름을 가리지 않게) */}
                {ballShow && (
                  <BallMark
                    at={{ x: Math.min(97, ballShow.x + 8), y: Math.min(98, ballShow.y + 4) }}
                    className="transition-[left,top] duration-700 ease-in-out"
                  />
                )}
                {/* 선택지 번호: 눌러서 미리 보기 */}
                {markers.map((m) => (
                  <button
                    key={m.o.key}
                    type="button"
                    aria-label={`선택지 ${m.no} ${m.o.name}`}
                    onClick={() => setPick(pick === m.o.key ? null : m.o.key)}
                    className={`absolute z-10 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-bold shadow ${pick === m.o.key ? "border-white bg-yellow-300 text-black" : "border-black/30 bg-yellow-400/90 text-black"}`}
                    style={{ left: `${m.x}%`, top: `${m.y}%` }}
                  >
                    {m.no}
                  </button>
                ))}
              </div>
              {(built > 0 || flowHist.length > 0) && (
                <div className="mt-2 flex gap-1.5">
                  {flowHist.length > 0 && (
                    <button type="button" onClick={stepBack} className="min-h-10 rounded-lg border border-line px-2.5 text-xs">
                      ← 이전 단계로
                    </button>
                  )}
                  <button type="button" onClick={restart} className="min-h-10 rounded-lg border border-line px-2.5 text-xs">
                    ↺ 처음부터 다시
                  </button>
                </div>
              )}
              <p className="mt-1 min-h-4 text-xs text-muted">{caption ?? startText[simSit]}</p>
              {lastWhy.length > 0 && (
                <div className="mt-1">
                  <button type="button" onClick={() => setShowWhy((v) => !v)} className="min-h-10 text-xs text-pitch underline">
                    {showWhy ? "움직임 설명 접기" : "왜 이렇게 움직였나요?"}
                  </button>
                  {showWhy && (
                    <ul className="space-y-1 text-xs">
                      {lastWhy.map((w) => (
                        <li key={w.slot}>
                          <b>{w.text}</b> · {w.why}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {ball.length > 1 && (
                <p className="mt-1 text-center text-xs text-muted tabular-nums">
                  공 {(shot ? ball.slice(0, -1) : ball).map(cellName).join(" → ")}
                  {shot && " → 슛"}
                </p>
              )}
              {arrowMode && (
                <p className="mt-1 text-center text-xs font-semibold text-pitch">
                  {chainMode ? "누를 때마다 앞 화살표 끝에서 이어져요" : "누를 때마다 선수 자리에서 화살표가 나가요"} (최대 {MAX_MOVES}개)
                </p>
              )}
              {zone && <ZoneCard cell={zone} />}
            </div>
            {/* 선택지: 공 가진 선수 → 실제 2~3인 움직임. 번호를 누르면 판에 미리 보기 */}
            {buildPanel}
          </div>

          {/* 포지션별 옵션: 지금 상황에서 각 자리가 할 일 (정현님 12/4). 자리를 누르면 그 자리만 크게 */}
          {!selSpot && (
            <section className="rounded-xl border border-line p-3">
              <h2 className="text-sm font-semibold">
                포지션별 역할 · <span className="text-muted">{SITUATIONS.find((t) => t.key === simSit)!.label}</span>
                {style && <span className="ml-1 text-pitch">★ {style.coach}형</span>}
              </h2>
              <ul className="mt-2 space-y-3">
                {POSITIONS.filter((p) => board.spots.some((s) => s.position === p.value)).map((p) => {
                  const names = board.spots
                    .filter((s) => s.position === p.value && s.player_id)
                    .map((s) => byId.get(s.player_id!)?.name)
                    .filter(Boolean);
                  return (
                    <li key={p.value}>
                      <p className="text-sm font-semibold">
                        {p.label}
                        {names.length > 0 && <span className="ml-1 font-normal text-muted">{names.join(", ")}</span>}
                      </p>
                      <PositionGuide position={p.value} sit={simSit} coach={style?.id} />
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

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
              <div className="rounded-lg bg-pitch-soft/60 px-3 py-2">
                {lastWhy.find((w) => w.slot === selSpot.slot) && (
                  <p className="mb-1 rounded-lg bg-pitch-soft px-2 py-1 text-xs">
                    <b>방금 {lastWhy.find((w) => w.slot === selSpot.slot)!.text}</b> · {lastWhy.find((w) => w.slot === selSpot.slot)!.why}
                  </p>
                )}
                <p className="text-xs text-muted">{SITUATIONS.find((t) => t.key === simSit)!.label}에서 할 일</p>
                <PositionGuide position={selSpot.position} sit={simSit} coach={style?.id} coachName={style?.coach} />
              </div>
              {selSpot.slot !== 0 && !locked && (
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
                  onChange={(e) => setSpot(selSpot.slot, { role: e.target.value })}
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
                {locked ? null : arrowMode ? (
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
                        {chain
                          ? "→ 이어서"
                          : `↗ ${selMoves.length ? "자리에서" : `${SITUATIONS.find((t) => t.key === sit)!.label} 움직임`}`}{" "}
                        ({selMoves.length}/{MAX_MOVES})
                      </button>
                    ))}
                  </>
                )}
                {selMoves.length > 0 && !locked && (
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
        </>
      )}

      {/* 작전 설명 + 판 설정 */}
      <section className="space-y-3 rounded-xl border border-line p-3">
        <h2 className="font-semibold">작전 설명</h2>
        <textarea
          value={board.note}
          maxLength={500}
          rows={3}
          onChange={(e) => update((b) => ({ ...b, note: e.target.value }))}
          placeholder="예) 공 뺏기면 가까운 2명이 5초 압박, 나머지는 가운데 막기"
          className="input"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={board.title}
            maxLength={20}
            onChange={(e) => update((b) => ({ ...b, title: e.target.value }))}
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

/** 한 포지션의 옵션. 감독을 골랐으면 그 감독형 한두 줄만, 아니면 기본 세 줄: 움직임 · 패스(막기) · 드리블(뺏으면) */
function PositionGuide({ position, sit, coach, coachName }: { position: Position; sit: Situation; coach?: string; coachName?: string }) {
  // 감독을 골랐으면 그 감독형 역할 한두 줄로 바꾼다 (정현님 12/7)
  const lines = coach ? COACH_ROLE[coach]?.[position]?.[sit] : undefined;
  if (lines?.length)
    return (
      <div className="mt-1 text-xs">
        {coachName && <p className="font-semibold text-pitch">★ {coachName}형</p>}
        <ul className="mt-0.5 space-y-0.5">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
    );
  const g = POSITION_GUIDE[position][sit];
  const [l1, l2, l3] = POSITION_LABELS[ourBall(sit) ? "ours" : "theirs"];
  return (
    <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
      <dt className="font-semibold text-pitch">{l1}</dt>
      <dd>{g.move}</dd>
      <dt className="font-semibold text-pitch">{l2}</dt>
      <dd>{g.ball}</dd>
      <dt className="font-semibold text-pitch">{l3}</dt>
      <dd>{g.extra}</dd>
    </dl>
  );
}
