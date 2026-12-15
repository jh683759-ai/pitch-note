"use client";

import { useEffect, useRef, useState } from "react";
import { positionLabel } from "@/lib/players";
import {
  BOARD_TITLES,
  defaultFormation,
  emptyBoard,
  formationsFor,
  MAX_BOARDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  DEFAULT_PLAYERS,
  presetSpots,
  cellName,
  placeWords,
  toward,
  MAX_MOVES,
  situationOf,
  SITUATIONS,
  cardsFor,
  oppTrack,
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
  PLAYERS_EVENT,
  type BoardPlayersEvent,
  coachStyle,
  passSegments,
  applyTacticCard,
  type TacticCard,
  type Move,
  type Situation,
  moveSegments,
  oppShootsNow,
  oppShotKind,
  gkSaveToAttack,
  QUARTERS,
  quarterTitle,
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
  oppAt,
  simWon,
  type DefOption,
  applyCoachShape,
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
 * 작전판. 두 가지로 쓴다 (정현님 12/10: 축구 유형은 팀에 하나, 홈에서 고른다).
 * - match (경기 전): 팀 유형의 포메이션 자리에 누구를 넣을지만. 선수 칩을 끌어 놓거나, 자리를 누르고 선수를 누른다.
 *   저장은 화면 아래 '저장' 하나로 계획과 함께 한다.
 * - sim (홈·선수 화면): 팀 유형 시뮬레이션만 (경기 흐름·선택지). 이름 없이, 저장 없이.
 */
export function BoardEditor({
  initialBoards,
  roster = [],
  previous = null,
  onChange,
  mode = "match",
  teamStyle = null,
  teamPlayers = DEFAULT_PLAYERS,
  viewOnly = false,
}: {
  initialBoards: Board[];
  roster?: RosterPlayer[];
  previous?: BoardPrevious | null;
  /** 고칠 때마다 지금 판 전체를 알린다 */
  onChange: (boards: Board[]) => void;
  mode?: "match" | "sim";
  /** 팀 축구 유형 (홈에서 고른 것). 판의 포메이션·간격·선택지가 이 유형으로 정해진다 */
  teamStyle?: string | null;
  /** 팀 기본 인원 (홈에서 저장). 새 판은 이 인원으로 시작한다 */
  teamPlayers?: number;
  /** 선수 화면 (정현님 12/10): 인원·경기 흐름·상황·컨셉·전술 카드 없이 판 시뮬레이션과 선택지만 */
  viewOnly?: boolean;
}) {
  const sim = mode === "sim";
  // 판 유형이 팀 유형과 다르면 팀 유형 모양으로 맞춘다 (선수 자리는 그대로)
  const [boards, setBoards] = useState<Board[]>(() => {
    const bs = initialBoards.length ? initialBoards : [{ ...emptyBoard(quarterTitle(1), teamPlayers), quarter: 1 }];
    return teamStyle ? bs.map((b) => (b.extras.style === teamStyle ? b : applyCoachShape(b, teamStyle))) : bs;
  });
  const [active, setActive] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  // 움직임 그리기: 선수 자리에서 출발(false) / 앞 화살표 끝에서 이어서(true)
  // 넘겨 보는 단계 (1부터). '전체'를 켜면 화살표를 한 번에
  // 미리 보는 선택지
  const [pick, setPick] = useState<string | null>(null);
  const [moreOpts, setMoreOpts] = useState(false);
  // 지금 보고 그리는 상황 (공격·수비·전환). 다른 상황 화살표는 숨긴다
  const [sit, setSit] = useState<Situation>("attack");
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
  // 자리마다 선수 여러 명 (첫 선수 player_id + 함께 맡는 subs). 정현님 12/9
  const membersOf = (s: Spot) => [...(s.player_id ? [s.player_id] : []), ...(s.subs ?? [])];
  const placed = new Set(board.spots.flatMap(membersOf));
  const filled = board.spots.filter((s) => s.player_id).length;
  const going = roster.filter((p) => p.rsvp === "yes").length;
  const noGo = board.spots.flatMap(membersOf).filter((id) => byId.get(id)?.rsvp === "no");
  const selSpot = sel != null ? board.spots[sel] : null;
  // 지금 상황의 자리 (수비·전환 포메이션, 간격 좁게)
  const view = flowView(board, sit);
  const ofSit = (moves: Move[]) => moves.filter((m) => situationOf(m) === sit);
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
  // 아래 세트피스 판 인원·선수 이름도 작전판 그대로, 쿼터(판)마다 (정현님 12/10: 쿼터를 고르면 그 쿼터 이름)
  const setPieceKey = JSON.stringify({
    boards: boards.map((bd) => ({
      label: bd.title,
      players: bd.players,
      spots: bd.spots.slice(0, bd.players).map((sp) => ({ position: sp.position, name: (sp.player_id && byId.get(sp.player_id)?.name) || null })),
    })),
  } satisfies BoardPlayersEvent);
  useEffect(() => {
    if (!sim) window.dispatchEvent(new CustomEvent(PLAYERS_EVENT, { detail: JSON.parse(setPieceKey) }));
  }, [setPieceKey, sim]);

  // 끌어서 바꾼 것도 '저장 안 한 내용'으로 잡히게 (입력칸이 아니라서 직접 알린다)
  // 시뮬레이션(sim)은 보기만 하는 판이라 알리지 않는다 (정현님 12/11: 시뮬레이션만 만졌는데 '저장 안 한 내용' 경고)
  const touch = () => {
    touched.current = true;
    if (!sim) rootRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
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

  /** 자리에서 선수를 뺀다. 첫 선수를 빼면 함께 맡던 다음 선수가 첫 선수가 된다. */
  const without = (s: Spot, playerId: string): Spot => {
    if (s.player_id === playerId) {
      const [next = null, ...rest] = s.subs ?? [];
      return { ...s, player_id: next, subs: rest };
    }
    return s.subs?.includes(playerId) ? { ...s, subs: s.subs.filter((id) => id !== playerId) } : s;
  };
  /**
   * 선수를 자리에 놓는다. 다른 자리에 있었으면 거기서 빼고,
   * 놓을 자리에 이미 선수가 있으면 그 자리를 함께 맡는 선수로 더한다 (정현님 12/9: 한 포지션에 여러 명).
   */
  const assign = (playerId: string, slot: number) =>
    update((b) => ({
      ...b,
      spots: b.spots.map((s0) => {
        if (s0.slot === slot && membersOf(s0).includes(playerId)) return s0;
        const s = without(s0, playerId);
        if (s.slot !== slot) return s;
        return s.player_id ? { ...s, subs: [...(s.subs ?? []), playerId] } : { ...s, player_id: playerId };
      }),
    }));
  const unassign = (playerId: string) => update((b) => ({ ...b, spots: b.spots.map((s) => without(s, playerId)) }));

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
      setSel((cur) => (cur === d.slot ? null : d.slot));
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
    const onBoard = board.spots.find((s) => membersOf(s).includes(p.id));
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

  // 판 빈 곳을 누르면 선택만 푼다 (정현님 12/10: 공간 설명 카드는 뺐다)
  const onPitchClick = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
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
  };

  /** 지금 상황(공격·수비·전환)의 포메이션만 바꾼다. 그 상황 움직임·공만 새로 */
  const setFormation = (f: Formation) => {
    update((b) => withFormation(b, sit, f));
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
  // 정현님 12/7: 선수·칸을 눌러도 지금 단계 그대로 (전으로 돌아가지 않게)
  const focus = built + 1;
  const posAt = (s: Spot) => {
    const ms = ofSit(s.moves);
    if (focus == null || ms.length === 0) return s;
    // 이 단계 화살표가 시작하는 곳에 서 있다 (끝난 선수는 마지막 칸에)
    const i = focus - 1;
    if (ms[i]) return ms[i].chain && i > 0 ? ms[i - 1] : s;
    return ms[ms.length - 1];
  };
  const ballAt = focus != null ? ball[Math.min(focus - 1, ball.length - 1)] : ball[0];
  // 수비·수비 전환은 상대가 공을 가진 시뮬레이션: 상대 자리는 고른 선택지의 반응대로
  // 우리 공(공격·공격 전환): 상대는 미드블록으로 막는다. 처음부터 지금 단계까지 이어서 움직여서
  // 할 일이 안 바뀌면 제자리, 멀리 뛰어 나간 선수는 그 단계엔 빠져나온다 (12/10, oppTrack).
  // 공격 전환은 막 뺏은 순간이라 처음엔 그 자리에서 돌아오기 시작한다
  const fieldView = view.filter((v) => v.slot !== 0);
  const oppNow = oppSim
    ? oppAt(bb, sit, built)
    : !ball.length
      ? opp
      : oppTrack(
          opp,
          Array.from({ length: built + 1 }, (_, k) => ({
            ball: ball[Math.min(k, ball.length - 1)],
            field: fieldView.map((v) => endPos(view, bb, sit, v.slot, k)),
          })),
          // 흐름에서 이어진 공격은 지금 자리에서 움직인다 (tactics.ts oppNowFor와 같게)
          sit === "attack" && !bb.extras.from?.[sit],
        );
  // 화면에 그릴 때만: 상대 ✕가 우리 선수 이름을 가리지 않게 비켜 그린다. 공 가진 상대는 공과 같이 그대로 (12/8 맥 화면 점검)
  const oursShown = view.map((v) => endPos(view, bb, sit, v.slot, built));
  const oppBallAt = oppSim ? storedBall.at(-1) : undefined;
  // 겹침이 가장 적은 가까운 자리를 고른다 (반지름: 선수 12.5, 상대 10.5, 공 7 — 판 가로 100 기준, 세로는 ×1.5)
  const oppShow = (() => {
    // 우리 공 시뮬레이션은 겹친 그대로 그린다 (정현님 12/10: 겹치는 건 자연스럽다). 우리 선수가 ✕ 위에 그려져 이름은 보인다
    if (!oppSim) return oppNow;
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
          // 상대 화살표는 가장 크게 움직인 한 명만 (12/10)
          .sort((a, z) => Math.hypot(z.ax - z.x, z.ay - z.y) - Math.hypot(a.ax - a.x, a.ay - a.y))
          .slice(0, 1)
      : [];
  const describe = (n: number) => {
    const parts: string[] = [];
    // 12/11: 칸 이름(D6·C3) 대신 말로. 선수 자리는 판에 보이니 누가 움직였는지만
    if (n < ball.length) parts.push(shot && n === ball.length - 1 ? "슛!" : `공이 ${toward(placeWords(ball[n]))}`);
    const movers: string[] = [];
    for (const s of view) {
      const ms = ofSit(s.moves);
      const m = ms[n - 1];
      if (!m) continue;
      const from = m.chain && n > 1 ? ms[n - 2] : s;
      if (Math.abs(from.x - m.x) + Math.abs(from.y - m.y) < 0.5) continue; // 제자리
      const nm = s.player_id ? (byId.get(s.player_id)?.name ?? positionLabel(s.position)) : positionLabel(s.position);
      movers.push(nm);
    }
    if (movers.length) parts.push(`움직인 선수: ${movers.join("·")}`);
    return `${flowBase + n}단계 · ${parts.join(" · ")}`;
  };
  const caption = building ? (built > 0 ? describe(built) : null) : focus != null ? describe(focus) : null;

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
    const more = (s.subs ?? []).map((id) => byId.get(id)?.name).filter((n): n is string => !!n);
    return { ...s, arrow_x: null, arrow_y: null, name: p?.name ?? null, jersey: p?.jersey ?? null, more, warn: p?.rsvp === "no" };
  };
  const arrows = view
    .flatMap((s) => moveSegments(s, sit))
    // 정현님 12/8: 화살표는 방금 움직인 단계만. 다음 단계로 가면 지운다 (직접 그릴 때만 다 보여 줌)
    .filter((a) => focus == null || a.step === built)
    // 정현님 12/10: 화살표가 너무 많다 → 시뮬레이션은 크게 움직인 두 명만 (나머지는 미끄러지는 걸로 보인다)
    .filter((a) => !sim || Math.hypot(a.ax - a.x, (a.ay - a.y) * 1.5) > 10)
    .sort((a, z) => (sim ? Math.hypot(z.ax - z.x, (z.ay - z.y) * 1.5) - Math.hypot(a.ax - a.x, (a.ay - a.y) * 1.5) : 0))
    .slice(0, sim ? 2 : undefined);
  // 수비 시뮬레이션의 패스는 상대 패스 (빨간색). 마지막에 우리가 뺏은 것만 노란색
  const wonNow = oppSim && simWon(view, bb, sit) != null;
  // 상대가 골문 앞까지 와서 슛하는 순간 (판에 빨간 슛 선 → GK가 잡으면 공격으로)
  const oppShot = oppSim && !wonNow && oppShootsNow(bb, sit);
  const shotKind = oppShot ? oppShotKind(bb, sit) : null;
  // 12/14: 골문 앞 슛이라도 우리 선수가 붙어 있으면(18 안) 각을 좁힌 어려운 슛
  const shotMarked =
    shotKind === "close" &&
    !!storedBall.length &&
    bb.spots.some((s) => {
      if (s.slot === 0) return false;
      const p = endPos(view, bb, sit, s.slot, built);
      const q = storedBall.at(-1)!;
      return Math.hypot(p.x - q.x, (p.y - q.y) * 1.5) < 18;
    });
  const passes = passSegments(ball)
    .map((p, i, all) => ({ ...p, step: i + 1, ...(oppSim && !(wonNow && i === all.length - 1) ? { color: "#ef4444" } : {}) }))
    .filter((p) => focus == null || p.step === built)
    .concat(
      oppShot && storedBall.length
        ? [
            {
              x: storedBall.at(-1)!.x,
              y: storedBall.at(-1)!.y,
              // 측면 좁은 각도 슛은 골대 옆으로 빗나간다
              ax: shotKind === "wide" ? (storedBall.at(-1)!.x < 50 ? 64 : 36) : 50,
              ay: 99,
              step: built + 1,
              color: "#ef4444",
            },
          ]
        : [],
    );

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
    /** 끊길 자리 (막힌 길). 12/11 정현님: 고르면 그냥 연결된다 (표시만) */
    risk?: Move;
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
            risk: o.risk,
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
  // 상대 슛 순간에는 선택지 없음 (판의 번호도 안 보이게)
  const styleFallback = !oppShot && locked && !coachOnly.length && allOptions.length > 0;
  const options = oppShot ? [] : locked ? (coachOnly.length ? coachOnly : allOptions.slice(0, 2)) : moreOpts ? allOptions : allOptions.slice(0, MAIN);
  const preview = options.find((o) => o.key === pick) ?? null;
  const [lastResult, setLastResult] = useState<string | null>(null);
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
    // 상대가 우리 골문 앞까지 오면 슛: 바로 넘기지 않고 판에 슛 선을 보여 준다 (정현님 12/10 "이거 슛한건가")
    if (oppSim && oppShootsNow(next, simSit)) {
      setLastResult(
        oppShotKind(next, simSit) === "close" ? `${o.result ? `${o.result} ` : ""}공이 우리 골문 앞까지 왔어요.` : (o.result ?? null),
      );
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
          ? " · 역습이 멈춰 지공으로"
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
    setLastResult(null);
    setPick(null);
  };
  // 정현님 12/10: 「처음부터 다시」 대신 공격부터·수비부터 둘 (선수 화면은 경기 흐름 칩이 없어 여기서만 수비를 시작한다)
  const restartBtns = (cls: string) => (
    <>
      <button type="button" onClick={() => startFrom("attack")} className={cls}>
        ↺ 공격부터 다시
      </button>
      <button type="button" onClick={() => startFrom("defend")} className={cls}>
        ↺ 수비부터 다시
      </button>
    </>
  );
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
    setLastResult(`${placeWords(at)}에서 뺏김 (${nameOf(holder!)})`);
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
    // 12/10: 고르기 전 선택지마다 흐린 화살표는 뺐다 (번호만). 고르면 그 선택의 움직임만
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
      </div>
    </div>
  );
  const buildPanel = (
    <section className="space-y-2 rounded-xl border-2 border-pitch p-2">
      {oppShot ? (
        doneBox(
          shotKind === "wide"
            ? "좁은 각도에서 찬 슛이 빗나갔어요. 골킥, 우리 GK 공이에요."
            : shotKind === "far"
              ? "먼 거리 슛, 우리 GK가 잡았어요. 골문 앞을 닫아 어려운 슛만 내줬어요."
              : shotMarked
                ? "골문 앞 슛, 붙어 있던 우리 수비가 각을 좁혀 GK가 잡았어요."
                : "상대가 슛했어요! 우리 GK가 잡았어요.",
          <button
            type="button"
            onClick={() => {
              snap();
              update((b) => gkSaveToAttack(b, simSit));
              setFlowBase((f) => f + built);
              setSit("attack");
              setLastResult("GK가 잡고 바로 공격");
              setPick(null);
            }}
            className="min-h-10 w-full rounded-lg bg-pitch text-sm font-semibold text-white dark:text-black"
          >
            GK 공으로 공격 시작
          </button>,
        )
      ) : won != null ? (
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
          {/* 정현님 12/9: 이전 단계로는 상황이 끝나기 전에도 어느 단계에서든 (선택지 바로 위) */}
          <button
            type="button"
            onClick={stepBack}
            disabled={flowHist.length === 0}
            className="min-h-10 w-full rounded-lg border border-line text-xs disabled:opacity-40"
          >
            ← 이전 단계로
          </button>
          {oppSim ? (
            <p className="text-xs">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" />
              <b className="text-sm">상대 공</b> · {oppBall ? `${placeWords(oppBall)} (${cellName(oppBall)})` : ""}
            </p>
          ) : (
            <p className="text-xs">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-white align-middle ring-2 ring-black/40" />
              <b className="text-sm">{nameOf(holder!)}</b> 공 · {placeWords(holderAt!)} ({cellName(holderAt!)})
            </p>
          )}
          {lastResult && !preview && <p className="rounded-lg bg-card px-2 py-1.5 text-[11px] leading-snug">{lastResult}</p>}
          {/* 정현님 12/10: 선택지 위 「★ 유형 한 줄」도 뺐다 */}
          {/* 12/11: 유형 움직임이 이 자리에서 다 막혀 기본 선택지를 보여 줄 때는 그렇다고 알린다. 12/15 정현님: 실패가 아니라 유형마다 현실적인 타협 한 줄 */}
          {styleFallback && (
            <p className="text-[11px] leading-snug text-muted">
              <b className="text-foreground">현실적인 타협</b> · {style!.fallback}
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
                      {o.risk && <span className="ml-1 rounded bg-danger/10 px-1 text-[10px] font-semibold text-danger">끊길 위험</span>}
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
                      {o.risk && (
                        <p className="text-danger">
                          <b>끊길 위험</b> 길에 상대가 서 있어요. 정확하게 차거나 잘 몰아야 통해요
                        </p>
                      )}
                      {/* 정현님 12/10: 선택지 설명은 어떻게·왜만 (「○○ 축구인 이유」는 뺐다) */}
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
      {!sim && showPrev && previous && (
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
      {!sim && (
      <p className="text-sm">
        <span className="font-semibold">갈게요 {going}명</span>
        <span className="text-muted">
          {" "}
          · 이 판에 {filled}/{board.players}자리
          {placed.size > filled && ` · 함께 ${placed.size - filled}명`}
        </span>
        {noGo.length > 0 && <span className="text-danger"> · 못 간다는 선수 {noGo.length}명이 판에 있어요</span>}
      </p>
      )}

      {/* 판 고르기 */}
      {!sim && (
      <div className="flex flex-wrap items-center gap-1.5">
        {boards.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setActive(i);
              setFlowHist([]);
              setSel(null);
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

      )}

      {!sim && boards.length > 1 && (
        <div className="flex justify-end">
          <button type="button" onClick={removeBoard} className="min-h-10 px-1 text-sm text-danger">
            &lsquo;{board.title || "기본"}&rsquo; 판 빼기
          </button>
        </div>
      )}

      {/* 우리 팀 스타일: 홈에서 팀에 하나 정한다 (정현님 12/10). 경기 전 작전판은 한 줄만 */}
      {!sim && (
        <p className="text-sm">
          <span className="font-semibold">팀 축구 유형</span>
          <span className="text-muted"> · {style ? `${style.kind} (홈에서 바꿔요)` : "홈에서 먼저 골라요"}</span>
        </p>
      )}
      {/* 인원 (경기마다 다르다) + 쿼터 나누기. 선수 화면에서는 못 바꾼다 */}
      {!viewOnly && (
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
      )}

      {/* 정현님 12/8: 감독을 반드시 고른다. 고르기 전에는 판을 보여 주지 않는다 (수동 설정 없음) */}
      {!style ? (
        <p className="rounded-xl bg-pitch-soft px-3 py-4 text-center text-sm">
          {sim ? "축구 유형을 고르면 그 유형으로 시뮬레이션해요." : "홈에서 우리 팀 축구 유형을 먼저 골라요. 그 유형의 포메이션으로 작전판이 열려요."}
        </p>
      ) : (
        <>
          {/* 시뮬레이션(경기 흐름·상황·컨셉·전술 카드)은 홈에서만. 선수 화면은 판과 선택지만 (정현님 12/10) */}
          {sim && !viewOnly && (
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
                우리 경기 컨셉 · {style.kind} {SITUATIONS.find((t) => t.key === simSit)!.label}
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
                {style!.kind}로 고정 · <span className="text-pitch">좋은 점</span> {SPACING_TEXT[shapeSit(simSit)]![spacing.key].good}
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

            </>
          )}

          {/* 코트 + 선택지 나란히 (정현님 12/4: 위아래로 오가면 불편) */}
          <div className={sim ? "grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-2" : "mx-auto w-full max-w-72"}>
            <div>
              <div
                ref={pitchRef}
                onClick={onPitchClick}
                className={`relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d]`}
              >
                <PitchLines
                  arrows={sim ? [...arrows, ...oppArrows, ...ghostRuns] : []}
                  passes={sim ? [...passes, ...ghostPasses] : []}
                  grid
                  labels
                />
                {sim && oppShow.map((o, i) => (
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
                    // 경기 전(match)은 포메이션 자리 그대로, 시뮬레이션은 지금 단계 자리
                    style={{ left: `${(sim ? posAt(s) : s).x}%`, top: `${(sim ? posAt(s) : s).y}%` }}
                  >
                    <TokenFace s={draw(s)} selected={sel === s.slot} />
                  </button>
                ))}
                {/* 공은 발밑 오른쪽 아래로 살짝 (이름을 가리지 않게) */}
                {sim && ballShow && (
                  <BallMark
                    at={{ x: Math.min(97, ballShow.x + 8), y: Math.min(98, ballShow.y + 4) }}
                    className="transition-[left,top] duration-700 ease-in-out"
                  />
                )}
                {/* 선택지 번호: 눌러서 미리 보기 */}
                {sim && markers.map((m) => (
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
              {sim && (
                <>
              {/* 정현님 12/10: 판 아래는 다시 시작 두 개만 (이전 단계는 선택지 위에 있다) */}
              <div className="mt-2 flex flex-wrap gap-1.5">{restartBtns("min-h-10 rounded-lg border border-line px-2.5 text-xs")}</div>
              <p className="mt-1 min-h-4 text-xs text-muted">{caption ?? startText[simSit]}</p>
                </>
              )}
            </div>
            {/* 선택지: 공 가진 선수 → 실제 2~3인 움직임. 번호를 누르면 판에 미리 보기 */}
            {sim && buildPanel}
          </div>

          {!sim && (
            <>
          {/* 고른 자리: 이름 넣기·빼기만 (역할·움직임 카드는 12/9 뺌). 한 자리에 여러 명 */}
          {selSpot ? (
            <div className="space-y-1.5 text-sm">
              <p>
                <span className="font-semibold">{positionLabel(selSpot.position)} 자리</span>{" "}
                <span className="text-muted">
                  · {membersOf(selSpot).length ? "아래에서 선수를 더 누르면 함께 맡아요" : "아래에서 선수를 누르세요"}
                </span>
              </p>
              {membersOf(selSpot).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {membersOf(selSpot).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => unassign(id)}
                      aria-label={`${byId.get(id)?.name ?? "선수"} 빼기`}
                      className="min-h-10 rounded-lg border border-pitch bg-pitch-soft px-2.5 text-sm text-pitch"
                    >
                      {byId.get(id)?.name ?? "?"} <span className="text-muted">✕</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-xs text-muted">선수를 끌어 자리에 놓거나, 자리를 누른 뒤 선수를 누르세요. 한 자리에 여러 명 넣을 수 있어요.</p>
          )}

          {/* 선수 (갈게요 → 미응답 → 못 가요) */}
          <section className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">선수</h2>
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
        </>
      )}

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


