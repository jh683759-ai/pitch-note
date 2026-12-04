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
  applyCoachStyle,
  oppShift,
  ourBall,
  autoOpp,
  playBall,
  formOf,
  placeFor,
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
  startBuild,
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
  const [shownAt, setShownAt] = useState({ key: "", n: 1 });
  const [showAll, setShowAll] = useState(false);
  // 선택해서 만들기 (공 가진 선수가 패스·드리블·슛을 고르면 한 단계씩 생긴다)
  const [build, setBuild] = useState(false);
  // 미리 보는 선택지
  const [pick, setPick] = useState<string | null>(null);
  const [moreOpts, setMoreOpts] = useState(false);
  // 지금 보고 그리는 상황 (공격·수비·전환). 다른 상황 화살표는 숨긴다
  const [sit, setSit] = useState<Situation>("attack");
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
  // 공·상대는 자동: 카드로 정한 것이 있으면 그것, 없으면 기본 배치·자동 경로 (정현님 12/4)
  const opp = board.extras.opp[sit]?.length ? board.extras.opp[sit]! : autoOpp(board.players, sit);
  const auto = playBall(board.extras.ball[sit], view, sit, opp);
  // 만드는 중엔 자동 슛을 미리 그리지 않는다 (슛은 직접 고른다)
  const raw = board.extras.ball[sit] ?? [];
  const pre = build && ourBall(sit) && !((raw.at(-1)?.y ?? 100) <= 4);
  const ball = pre ? raw : auto.path;
  const shot = pre ? false : auto.shot;
  const style = coachStyle(board.extras.style);
  const { picks, others } = cardsFor(board.players, sit, board.extras.style);
  // 지금 상황에 쓰고 있는 전술 카드 (판에 저장된다. 감독 자동 추천도 여기 들어간다)
  const card = [...picks, ...others].find((c) => c.id === board.extras.cards?.[sit]) ?? null;
  const [showOthers, setShowOthers] = useState(false);
  /** 팀 스타일은 이 경기 모든 판에 같이. 고르면 지금 판을 그 감독 추천(포메이션·간격·상황별 전술)으로 채운다 */
  const setStyle = (id: string | null) => {
    remember();
    setBoards((bs) => bs.map((b, i) => (id && i === active ? applyCoachStyle(b, id) : { ...b, extras: { ...b.extras, style: id } })));
    setSel(null);
    setArrowMode(false);
    setShowStyle(false);
    touch();
  };
  const refill = () => {
    if (!board.extras.style) return;
    update((b) => applyCoachStyle(b, b.extras.style!));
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

  // ----- 단계: 움직임과 공을 한 단계씩 (재생 버튼 없이 ◀ ▶만, 정현님 12/4) -----
  const steps = Math.max(0, ...view.map((s) => ofSit(s.moves).length), ball.length - 1);
  // 단계별 보기 (정현님 12/4): 화살표를 한 번에 다 보여 주지 않고 한 단계씩. 지난 단계는 흐리게, 다음 단계는 숨김
  // 판이나 상황을 바꾸면 1단계부터
  const shownKey = `${active}-${sit}`;
  const cur = Math.min(Math.max(shownAt.key === shownKey ? shownAt.n : 1, 1), Math.max(steps, 1));
  const goStep = (n: number) => {
    setShownAt({ key: shownKey, n: Math.min(Math.max(n, 1), steps) });
    setShowAll(false);
    setSel(null);
    setArrowMode(false);
  };
  // 선수를 고르거나 그릴 때·'전체'일 때는 화살표를 다 보여 준다
  const building = build && ourBall(sit);
  const built = builtSteps(board, sit);
  const focus = building ? built + 1 : showAll || sel != null || arrowMode || steps === 0 ? null : cur;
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
  const oppNow = (focus ?? 1) > 1 ? oppShift(opp, ballAt, sit, view.map(posAt)) : opp;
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
    return `${n}/${steps} · ${parts.join(" · ")}`;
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
  const arrows = view
    .flatMap((s) => moveSegments(s, sit))
    .filter((a) => focus == null || a.step <= focus)
    .map((a) => (focus != null && a.step < (building ? built : focus) ? { ...a, faded: true } : a));
  const passes = passSegments(ball)
    .map((p, i) => ({ ...p, step: i + 1 }))
    .filter((p) => focus == null || p.step <= focus)
    .map((p) => (focus != null && p.step < (building ? built : focus) ? { ...p, faded: true } : p));
  const hasPlanned = roster.some((p) => p.planned);

  // ----- 선택해서 만들기 -----
  const nameOf = (slot: number) => {
    const s = board.spots[slot];
    return (s.player_id && byId.get(s.player_id)?.name) || positionLabel(s.position);
  };
  const holder = building ? ballHolder(view, board, sit) : null;
  const storedBall = board.extras.ball[sit] ?? [];
  const shotDone = (storedBall.at(-1)?.y ?? 100) <= 4;
  const holderAt = holder != null ? endPos(view, board, sit, holder, built) : null;
  const atLimit = built >= MAX_MOVES || storedBall.length > MAX_BALL - 2;
  // 공 가진 선수 기준 선택지 = 실제 2~3인 움직임. 감독다운 것이 앞에
  const allOptions =
    building && holder != null && !shotDone
      ? buildOptions(board, sit, view, board.extras.style).filter((o) => !atLimit || o.key === "shot")
      : [];
  // 아마추어에겐 많으면 헷갈린다: 슛 + 감독다운 것 위주 4개만 먼저, 나머지는 '다른 선택지'
  const MAIN = 4 + (allOptions[0]?.key === "shot" ? 1 : 0);
  const options = moreOpts ? allOptions : allOptions.slice(0, MAIN);
  const preview = options.find((o) => o.key === pick) ?? null;
  const choose = (o: BuildOption) => {
    update((b) => applyBuildOption(b, sit, view, o));
    setPick(null);
    setMoreOpts(false);
  };
  // 판 위 선택지 화살표 (번호를 눌러 미리 보기 → '이걸로')
  const ghostPasses = holderAt
    ? options.map((o) => ({ x: holderAt.x, y: holderAt.y, ax: o.ball.x, ay: o.ball.y, faded: preview ? preview.key !== o.key : true }))
    : [];
  const ghostRuns = preview
    ? Object.entries(preview.moves).map(([slot, m]) => {
        const from = endPos(view, board, sit, Number(slot), built);
        return { x: from.x, y: from.y, ax: m.x, ay: m.y };
      })
    : [];
  // 번호는 화살표 끝(선수 이름)이 아니라 화살표 중간쯤에. 같은 곳으로 가는 선택지는 거리를 달리하고, 번호끼리 겹치면 조금씩 민다
  const markers = (() => {
    const placed: { x: number; y: number }[] = [];
    const tokens = building ? view.map((v) => endPos(view, board, sit, v.slot, built)) : [];
    const far = (x: number, y: number) =>
      !placed.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.5) < 8) && !tokens.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.5) < 10);
    return options.map((o, i) => {
      const from = holderAt ?? o.ball;
      const dx = o.ball.x - from.x;
      const dy = (o.ball.y - from.y) * 1.5;
      const len = Math.hypot(dx, dy) || 1;
      // 화살표를 따라 몇 군데, 안 되면 화살표 옆으로 비켜 본다 (선수 이름·다른 번호를 가리지 않게)
      const tries: [number, number][] = [];
      for (const t of [0.6, 0.75, 0.45, 0.9, 0.3]) for (const side of [0, 7, -7, 12, -12]) tries.push([t, side]);
      let best = { x: from.x + dx * 0.6, y: from.y + (dy * 0.6) / 1.5 };
      for (const [t, side] of tries) {
        const x = from.x + dx * t + (-dy / len) * side;
        const y = from.y + (dy * t + (dx / len) * side) / 1.5;
        if (x < 5 || x > 95 || y < 4 || y > 96) continue;
        if (far(x, y)) {
          best = { x, y };
          break;
        }
      }
      placed.push(best);
      return { o, no: i + 1, x: best.x, y: best.y };
    });
  })();
  const buildPanel = (
    <section className="space-y-3 rounded-xl border-2 border-pitch p-3">
      {holder == null || shotDone ? (
        <div>
          <p className="text-sm font-semibold">{shotDone ? "슛으로 끝났어요. 처음부터 다시 만들려면" : "누가 공을 갖고 시작하나요?"}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {view.map((s) => (
              <SmallChip key={s.slot} on={false} onClick={() => update((b) => startBuild(b, sit, view, s.slot))}>
                {nameOf(s.slot)} · {cellName(s)}
              </SmallChip>
            ))}
          </div>
          {built > 0 && !shotDone && (
            <p className="mt-1 text-xs text-muted">고르면 이 상황 움직임을 비우고 처음부터 만들어요. 되돌리기로 취소돼요.</p>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm">
            <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-white align-middle ring-2 ring-black/40" />
            <b>{nameOf(holder)}</b> 공 · {cellName(holderAt!)} <span className="text-xs text-muted">({built}단계까지 만듦)</span>
          </p>
          {style && (
            <p className="rounded-lg bg-pitch-soft/60 px-3 py-2 text-xs">
              <b className="text-pitch">{style.coach}형 컨셉</b> {COACH_WHY[style.id]}
            </p>
          )}
          <p className="text-xs text-muted">
            판 위 번호를 누르거나 아래에서 골라 보세요. 먼저 미리 보여 주고, &apos;이걸로&apos;를 누르면 한 단계가 생겨요.
          </p>
          <ol className="space-y-1.5">
            {options.map((o, i) => {
              const on = preview?.key === o.key;
              const mine = isCoachMove(board.extras.style, o.key);
              return (
                <li key={o.key}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPick(on ? null : o.key)}
                    className={`flex min-h-10 w-full items-center gap-2 rounded-lg border px-2.5 text-left text-sm ${on ? "border-pitch bg-pitch-soft" : "border-line"}`}
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yellow-400 text-xs font-bold text-black">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 font-semibold">
                      {o.name}
                      {o.receiver != null && o.receiver !== holder && (
                        <span className="ml-1 font-normal text-muted">→ {nameOf(o.receiver)}</span>
                      )}
                    </span>
                    {mine && style && (
                      <span className="shrink-0 rounded bg-pitch px-1.5 py-0.5 text-[10px] font-semibold text-white dark:text-black">
                        {style.coach}형
                      </span>
                    )}
                  </button>
                  {on && (
                    <div className="mt-1 space-y-1 rounded-lg bg-card px-3 py-2 text-xs">
                      <p>
                        <b className="text-pitch">어떻게</b> {o.how}
                      </p>
                      <p>
                        <b className="text-pitch">왜</b> {MOVE_WHY[o.key]}
                      </p>
                      {mine && style && (
                        <p>
                          <b className="text-pitch">{style.coach}형인 이유</b> {COACH_MOVE_WHY[style.id]?.[o.key] ?? COACH_WHY[style.id]}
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
          {allOptions.length > MAIN && (
            <button type="button" onClick={() => setMoreOpts((v) => !v)} className="min-h-10 text-xs text-muted underline">
              {moreOpts ? "다른 선택지 접기" : `다른 선택지 ${allOptions.length - MAIN}`}
            </button>
          )}
          {atLimit && <p className="text-xs text-muted">단계는 {MAX_MOVES}개까지예요. 슛하거나 여기서 끝내요.</p>}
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
        {(showStyle || !style) && (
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
            <div className="flex items-center justify-between gap-2 pt-1">
              <p className="text-xs text-muted">
                이 판의 포메이션·간격·상황별 전술을 {style.coach}형 추천으로 채웠어요. 마음에 안 들면 되돌리기.
              </p>
              <button type="button" onClick={refill} className="min-h-10 shrink-0 px-1 text-xs text-pitch underline">
                이 판 다시 채우기
              </button>
            </div>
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
      {/* 우리 경기 컨셉: 패턴보다 먼저 이해할 핵심 한 줄 (정현님 12/4) */}
      {style ? (
        <div className="rounded-xl border-2 border-pitch px-3 py-2">
          <p className="text-xs text-muted">
            우리 경기 컨셉 · {style.coach}형 {SITUATIONS.find((t) => t.key === sit)!.label}
          </p>
          <p className="font-semibold">{style.concept[sit]}</p>
        </div>
      ) : (
        <p className="text-xs text-muted">위에서 팀 스타일을 고르면 상황마다 &lsquo;우리 경기 컨셉&rsquo; 한 줄과 맞는 전술이 나와요.</p>
      )}

      {isTransition(sit) ? (
        /* 전환: 포메이션·간격은 따로 없다. 어떻게 플레이하나만 */
        <div className="rounded-xl bg-pitch-soft p-3 text-sm">
          <p className="font-semibold text-pitch">{TRANSITION_GUIDE[sit as "transition" | "counter"].title}</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            {(style ? style.guide[sit as "transition" | "counter"] : TRANSITION_GUIDE[sit as "transition" | "counter"].points).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <p className="mt-1.5 text-xs text-muted">
            자리는 {sit === "transition" ? "공격" : "수비"} 포메이션 그대로 시작해요. 아래 카드나 화살표로 누가 어디로 뛸지 정해요.
          </p>
        </div>
      ) : (
        <>
          {/* 포메이션 (인원에 맞는 것만). 상황마다 따로: 공격과 수비 모양을 다르게 */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm">
              <span className="font-semibold">{SITUATIONS.find((t) => t.key === sit)!.label} 포메이션</span>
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
              <span className="text-pitch">좋은 점</span> {SPACING_TEXT[shapeSit(sit)]![spacing.key].good} ·{" "}
              <span className="text-danger">약한 점</span> {SPACING_TEXT[shapeSit(sit)]![spacing.key].risk}
            </p>
          </div>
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
        </>
      )}

      {/* 전술 카드: 컨셉을 보여 주는 패턴. 감독을 골랐으면 그 감독 추천 먼저, 나머지는 '다른 전술' (되돌리기로 취소) */}
      {picks.length + others.length > 0 ? (
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 text-xs text-muted">{style ? `${style.coach}형 추천` : "전술 불러오기"}</span>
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
          className={`relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d] ${arrowMode ? "cursor-crosshair ring-4 ring-yellow-400" : ""}`}
        >
          <PitchLines arrows={[...arrows, ...ghostRuns]} passes={[...passes, ...ghostPasses]} grid labels highlight={zone} />
          {oppNow.map((o, i) => (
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
          {ballAt && <BallMark at={ballAt} className="transition-[left,top] duration-700 ease-in-out" />}
          {/* 선택지 번호: 눌러서 미리 보기 */}
          {markers.map((m) => (
            <button
              key={m.o.key}
              type="button"
              aria-label={`선택지 ${m.no} ${m.o.name}`}
              onClick={() => setPick(pick === m.o.key ? null : m.o.key)}
              className={`absolute z-10 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-xs font-bold shadow ${pick === m.o.key ? "border-white bg-yellow-300 text-black" : "border-black/30 bg-yellow-400/90 text-black"}`}
              style={{ left: `${m.x}%`, top: `${m.y}%` }}
            >
              {m.no}
            </button>
          ))}
        </div>
        {/* 단계별 보기: ◀ ▶로 한 단계씩 */}
        <div className="mt-2 flex items-center gap-1.5">
          {ourBall(sit) && (
            <button
              type="button"
              aria-pressed={build}
              onClick={() => {
                setBuild((v) => !v);
                setSel(null);
                setArrowMode(false);
                setShowAll(false);
              }}
              className={`min-h-10 rounded-lg border px-2.5 text-xs font-semibold ${build ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
            >
              {build ? "만들기 끝" : "선택해서 만들기"}
            </button>
          )}
          {!building && steps > 1 && (
            <>
              <button
                type="button"
                aria-label="이전 단계"
                onClick={() => goStep(focus == null ? 1 : cur - 1)}
                disabled={focus != null && cur <= 1}
                className="min-h-10 min-w-10 rounded-lg border border-line text-sm disabled:opacity-30"
              >
                ◀
              </button>
              <span className="min-w-10 text-center text-sm font-semibold tabular-nums">{focus != null ? `${cur}/${steps}` : "전체"}</span>
              <button
                type="button"
                aria-label="다음 단계"
                onClick={() => goStep(focus == null ? 1 : cur + 1)}
                disabled={focus != null && cur >= steps}
                className="min-h-10 min-w-10 rounded-lg border border-line text-sm disabled:opacity-30"
              >
                ▶
              </button>
              <button
                type="button"
                aria-pressed={showAll}
                onClick={() => setShowAll((v) => !v)}
                className={`ml-auto min-h-10 rounded-lg border px-2.5 text-xs disabled:opacity-30 ${showAll ? "border-pitch bg-pitch-soft text-pitch" : "border-line text-muted"}`}
              >
                전체 보기
              </button>
            </>
          )}
        </div>
        <p className="mt-1 min-h-4 text-xs text-muted">
          {caption ??
            (steps
              ? `${SITUATIONS.find((t) => t.key === sit)!.label} 움직임 ${steps}단계. ◀ ▶로 한 단계씩 봐요`
              : "선수 움직임을 그리거나 전술 카드를 부르면 단계별로 볼 수 있어요. 공·상대는 자동으로 나와요")}
        </p>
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

      {/* 선택해서 만들기 (정현님 12/4): 공 가진 선수 → 패스·드리블·슛. 다른 선수는 추천 오프더볼이 자동으로 */}
      {building && buildPanel}

      {/* 포지션별 옵션: 지금 상황에서 각 자리가 할 일 (정현님 12/4). 자리를 누르면 그 자리만 크게 */}
      {!selSpot && (
        <section className="rounded-xl border border-line p-3">
          <h2 className="text-sm font-semibold">
            포지션별 역할 · <span className="text-muted">{SITUATIONS.find((t) => t.key === sit)!.label}</span>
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
                  <PositionGuide position={p.value} sit={sit} />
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
            <p className="text-xs text-muted">{SITUATIONS.find((t) => t.key === sit)!.label}에서 할 일</p>
            <PositionGuide position={selSpot.position} sit={sit} />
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

/** 한 포지션의 옵션 세 줄: 움직임 · 패스(막기) · 드리블(뺏으면) */
function PositionGuide({ position, sit }: { position: Position; sit: Situation }) {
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
