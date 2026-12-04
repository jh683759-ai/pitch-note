import type { Position } from "@/lib/players";

/**
 * 작전판. 인원은 경기마다 다르다 (GK 포함 3~11명, 기본 풋살 5명).
 * 좌표는 코트 기준 % — x: 왼쪽 0 → 오른쪽 100, y: 상대 골문 0 → 우리 골문 100 (위로 공격).
 * 포메이션은 뒤에서 앞으로 줄마다 필드 인원 ('1-2-1', '2-3-1'). 합 = 인원 - 1.
 */
export type Formation = string;

/** 움직임 한 칸 (코트 %). 자리에서 시작해 순서대로 이어진다 */
/** 상황: 화살표마다 붙인다. 칩을 누르면 그 상황 화살표만 보인다 */
export type Situation = "attack" | "defend" | "transition";
export const SITUATIONS: { key: Situation; label: string; color: string }[] = [
  { key: "attack", label: "공격", color: "#ffffff" },
  { key: "defend", label: "수비", color: "#7dd3fc" },
  { key: "transition", label: "전환", color: "#fdba74" },
];
export const situationOf = (m: { sit?: string | null }): Situation => (m.sit === "defend" || m.sit === "transition" ? m.sit : "attack");

export type Move = { x: number; y: number; sit?: Situation };
/** 상황마다 이어진 움직임 최대 개수 */
export const MAX_MOVES = 4;
export const MAX_MOVES_TOTAL = MAX_MOVES * SITUATIONS.length;

export type Spot = {
  slot: number; // 0 = GK
  position: Position;
  player_id: string | null;
  role: string;
  x: number;
  y: number;
  moves: Move[];
};

export type Board = {
  title: string;
  /** GK 포함 인원 */
  players: number;
  /** 1~4쿼터, null = 쿼터 상관없는 판 */
  quarter: number | null;
  formation: Formation;
  note: string;
  visibility: "team" | "coach";
  spots: Spot[];
};

/** 화면에 그릴 때 쓰는 자리 (선수 이름까지 붙인 것) */
export type DrawSpot = {
  slot: number;
  position: string;
  role: string | null;
  x: number;
  y: number;
  arrow_x: number | null;
  arrow_y: number | null;
  /** 움직임 여러 개 (없으면 arrow_x/arrow_y 하나) */
  moves?: Move[];
  name: string | null;
  jersey: number | null;
  me?: boolean;
  warn?: boolean; // 못 가요라고 답한 선수
};

type Preset = { label: string; hint: string; spots: [Position, number, number][] };

const GK: [Position, number, number] = ["GK", 50, 92];

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 11;
export const DEFAULT_PLAYERS = 5;

/** 풋살 5명은 손으로 다듬은 배치 그대로 */
const FUTSAL: Record<string, Preset> = {
  "1-2-1": {
    label: "1-2-1",
    hint: "다이아몬드. 기본",
    spots: [GK, ["FIXO", 50, 72], ["ALA", 18, 50], ["ALA", 82, 50], ["PIVO", 50, 24]],
  },
  "2-2": {
    label: "2-2",
    hint: "박스. 수비 안정",
    spots: [GK, ["FIXO", 30, 68], ["ALA", 70, 68], ["ALA", 30, 34], ["PIVO", 70, 34]],
  },
  "3-1": {
    label: "3-1",
    hint: "피보에게 길게",
    spots: [GK, ["FIXO", 50, 68], ["ALA", 16, 60], ["ALA", 84, 60], ["PIVO", 50, 24]],
  },
  "4-0": {
    label: "4-0",
    hint: "로테이션",
    spots: [GK, ["ALA", 12, 50], ["FIXO", 37, 58], ["ALA", 63, 58], ["ALA", 88, 50]],
  },
};

/** 인원마다 고를 수 있는 포메이션 (필드 인원 기준) */
const BY_FIELD: Record<number, [string, string][]> = {
  2: [
    ["1-1", "앞뒤"],
    ["2-0", "나란히"],
  ],
  3: [
    ["1-1-1", "일자"],
    ["2-1", "수비 둘"],
    ["1-2", "공격 둘"],
  ],
  4: [
    ["1-2-1", "다이아몬드. 기본"],
    ["2-2", "박스. 수비 안정"],
    ["3-1", "피보에게 길게"],
    ["4-0", "로테이션"],
  ],
  5: [
    ["2-1-2", "균형"],
    ["2-2-1", "중원 둘"],
    ["1-2-2", "공격 둘"],
    ["3-2", "수비 셋"],
  ],
  6: [
    ["2-3-1", "기본"],
    ["3-2-1", "수비 셋"],
    ["2-2-2", "균형"],
    ["3-1-2", "투톱"],
  ],
  7: [
    ["3-3-1", "기본"],
    ["2-3-2", "투톱"],
    ["3-2-2", "수비 셋"],
    ["2-4-1", "중원 넷"],
  ],
  8: [
    ["3-3-2", "기본"],
    ["3-4-1", "중원 넷"],
    ["4-3-1", "수비 넷"],
    ["2-4-2", "공격형"],
  ],
  9: [
    ["3-4-2", "기본"],
    ["4-3-2", "수비 넷"],
    ["3-3-3", "스리톱"],
    ["4-4-1", "원톱"],
  ],
  10: [
    ["4-4-2", "기본"],
    ["4-3-3", "스리톱"],
    ["3-5-2", "중원 다섯"],
    ["4-2-3-1", "원톱"],
  ],
};

const parse = (f: string) => f.split("-").map((n) => Number(n));

/** 이 인원에 맞는 포메이션인지 (줄 인원 합 = 인원 - 1) */
export function formationFits(f: string, players: number) {
  if (!/^\d{1,2}(-\d{1,2}){0,3}$/.test(f)) return false;
  return parse(f).reduce((a, b) => a + b, 0) === players - 1;
}

export function formationsFor(players: number): { key: string; label: string; hint: string }[] {
  return (BY_FIELD[players - 1] ?? []).map(([key, hint]) => ({ key, label: key, hint }));
}

export function defaultFormation(players: number) {
  return formationsFor(players)[0]?.key ?? String(players - 1);
}

/** 줄마다 고르게 펼친 배치. 맨 뒷줄 픽소, 맨 앞줄 피보, 가운데 알라 */
function layout(f: string): [Position, number, number][] {
  if (FUTSAL[f]) return FUTSAL[f].spots;
  const lines = parse(f);
  const out: [Position, number, number][] = [GK];
  lines.forEach((n, i) => {
    const y = lines.length === 1 ? 50 : Math.round(74 - (i * (74 - 22)) / (lines.length - 1));
    const pos: Position = lines.length === 1 ? "ALA" : i === 0 ? "FIXO" : i === lines.length - 1 ? "PIVO" : "ALA";
    for (let k = 0; k < n; k++) out.push([pos, n === 1 ? 50 : Math.round(12 + (k * 76) / (n - 1)), y]);
  });
  return out;
}

/** 포지션마다 자주 쓰는 역할. 눌러서 넣고 고쳐 쓴다. */
export const ROLE_PRESETS: Record<Position, string[]> = {
  GK: ["빌드업 시작", "킥 길게", "5:4 필드 참여"],
  FIXO: ["마지막 수비", "빌드업 시작", "뺏기면 먼저 복귀"],
  ALA: ["측면 넓게", "뒷공간 침투", "역압박 1번"],
  PIVO: ["등지고 버티기", "세컨볼", "첫 압박"],
};
export const COMMON_ROLES = ["킥인 전담", "코너 키커", "상대 에이스 마크"];

export const MAX_BOARDS = 8;
export const QUARTERS = [1, 2, 3, 4];
export const quarterTitle = (q: number) => `${q}쿼터`;
/** 판 이름 고르기 (쿼터 판은 쿼터를 고르면 이름이 따라간다) */
export const BOARD_TITLES = ["기본", "킥인", "코너", "수비", "2조", "5:4"];

export function presetSpots(f: Formation, keep: Spot[] = []): Spot[] {
  return layout(f).map(([position, x, y], slot) => {
    const prev = keep.find((s) => s.slot === slot);
    return { slot, position, x, y, player_id: prev?.player_id ?? null, role: prev?.role ?? "", moves: [] };
  });
}

export function emptyBoard(title = "기본", players = DEFAULT_PLAYERS): Board {
  const f = defaultFormation(players);
  return { title, players, quarter: null, formation: f, note: "", visibility: "team", spots: presetSpots(f) };
}

export const clampPct = (v: number) => Math.round(Math.min(96, Math.max(4, v)));

/** 그릴 화살표: 자리 → 1번 → 2번 … 이어서 */
export function moveSegments(
  s: { x: number; y: number; moves?: Move[] | null; arrow_x?: number | null; arrow_y?: number | null },
  only?: Situation,
) {
  const all: Move[] = s.moves?.length ? s.moves : s.arrow_x != null && s.arrow_y != null ? [{ x: s.arrow_x, y: s.arrow_y }] : [];
  // 상황마다 자리에서 따로 시작하는 경로
  return SITUATIONS.filter((t) => !only || t.key === only).flatMap((t) => {
    const pts = all.filter((m) => situationOf(m) === t.key);
    return pts.map((p, i) => ({ x: i ? pts[i - 1].x : s.x, y: i ? pts[i - 1].y : s.y, ax: p.x, ay: p.y, color: t.color }));
  });
}

/** DB의 moves(jsonb) + 예전 arrow_x/arrow_y → 움직임 목록 */
export function readMoves(moves: unknown, ax: number | null, ay: number | null): Move[] {
  const list = Array.isArray(moves)
    ? moves.filter((m): m is Move => !!m && typeof m.x === "number" && typeof m.y === "number").slice(0, MAX_MOVES_TOTAL)
    : [];
  if (list.length) return list.map((m) => ({ x: m.x, y: m.y, sit: situationOf(m) }));
  return ax != null && ay != null ? [{ x: ax, y: ay }] : [];
}

// ----- 공간 (칸) -----
// 체스판처럼 코트를 칸으로 나눈다. 화살표는 칸 가운데로 붙어서 "B3에서 C5로"처럼 말할 수 있다.
// 가로 4열: 코트 폭 20m를 5m씩 (A·D = 측면, B·C = 가운데 10m). 세로 6줄: 1/3 구역을 둘씩 (1 = 우리 골문 쪽, 6 = 상대 골문 앞).
// 근거: FIFA Training Centre 풋살 자료 (1/3 구역으로 나눠 전진, 측면 5m·가운데 10m 레인, 미드블록) · The FA (높은·중간·깊은 수비).
export const GRID_COLS = 4;
export const GRID_ROWS = 6;
const COL_NAMES = ["A", "B", "C", "D"];

export type Cell = { col: number; row: number; name: string };

/** 코트 % 좌표 → 칸 (row 1 = 우리 골문 쪽) */
export function cellAt(x: number, y: number): Cell {
  const col = Math.min(GRID_COLS - 1, Math.max(0, Math.floor((x / 100) * GRID_COLS)));
  const row = Math.min(GRID_ROWS, Math.max(1, GRID_ROWS - Math.floor((y / 100) * GRID_ROWS)));
  return { col, row, name: `${COL_NAMES[col]}${row}` };
}

export function cellCenter(c: Cell): Move {
  return { x: Math.round(((c.col + 0.5) * 100) / GRID_COLS), y: Math.round(100 - ((c.row - 0.5) * 100) / GRID_ROWS) };
}

export const cellName = (m: Move) => cellAt(m.x, m.y).name;

/** 칸이 어떤 공간인지: 구역(1/3) × 레인(측면/가운데). 지금 할 것 위주로 짧게 */
export function zoneInfo(c: Cell): { title: string; attack: string; defend: string } {
  const third = c.row <= 2 ? "수비 1/3" : c.row <= 4 ? "가운데 1/3" : "공격 1/3";
  const wide = c.col === 0 || c.col === GRID_COLS - 1;
  const lane = wide ? "측면" : "가운데";
  const t = `${third} · ${lane}`;
  if (c.row <= 2)
    return wide
      ? {
          title: t,
          attack: "빌드업 출구. 넓게 서서 GK·픽소의 짧은 패스를 받는다.",
          defend: "여기서 뺏기면 바로 위기. 무리한 드리블 말고 안전하게.",
        }
      : { title: t, attack: "GK가 짧게 시작하고 픽소가 뒤를 받친다.", defend: "골문 앞. 피보를 놓치지 말고 슈팅 각을 막는다." };
  if (c.row <= 4)
    return wide
      ? { title: t, attack: "2:2가 자주 생기는 곳. 오버래핑, 안으로 파고들기.", defend: "미드블록: 측면에서 공 가진 선수에게 바로 붙는다." }
      : {
          title: t,
          attack: "숫자 우위(4:3)를 만드는 곳. 페인트와 빈 곳 움직임으로 패스길을 연다.",
          defend: "둘이 가운데를 닫는다. 상대가 우리 진영에 오기 전엔 물러서지 않는다.",
        };
  return wide
    ? {
        title: t,
        attack: "피보에게 넣고 따라 들어간다. 반대편은 먼 골대 쪽으로 침투.",
        defend: "공 쪽 측면 압박, 반대편 알라가 안쪽을 덮는다.",
      }
    : { title: t, attack: "피보 자리. 등지고 받아 버티기·돌아서기·내주기.", defend: "뺏기면 역습 위험. 가까운 2명이 바로 압박." };
}

// ----- 전술 카드 -----
// 보편적인 풋살 전술을 판에 한 번에 그린다 (5명 판). 포메이션 + 지금 상황 화살표 + 설명.
// 근거: futsal.tech (3-1 공격·8자 로테이션, 하프코트 블록, Y 프레스), FIFA Training Centre (하이블록·프레스, 피보 활용),
//       The FA (2인 플레이). 화살표는 칸 이름으로 적는다 (A~D 열, 1~6 줄).
export type TacticCard = {
  id: string;
  name: string;
  sit: Situation;
  formation: Formation;
  /** 언제 쓰나 (한 줄) */
  when: string;
  /** 작전 설명에 넣을 문장 */
  note: string;
  /** 자리 번호(slot) → 지나갈 칸 */
  paths: Record<number, string[]>;
};

export const TACTIC_CARDS: TacticCard[] = [
  {
    id: "parallel",
    name: "3-1 평행 침투",
    sit: "attack",
    formation: "3-1",
    when: "상대가 공 가진 선수를 세게 누르지 않을 때",
    note: "알라에게 주고 측면 따라 앞으로. 나머지는 한 칸씩 돌아 3-1을 지킨다.",
    paths: { 2: ["A4", "A5"], 1: ["A3"], 3: ["C3"] },
  },
  {
    id: "eight",
    name: "3-1 8자 로테이션",
    sit: "attack",
    formation: "3-1",
    when: "처음 맞추는 로테이션. 단순하지만 읽히기 쉽다",
    note: "공 준 쪽으로 돌아 8자를 그린다. 픽소가 알라 자리로, 알라가 픽소 자리로.",
    paths: { 1: ["B4", "A3"], 2: ["B2"], 3: ["C2"] },
  },
  {
    id: "pivot",
    name: "피보 내주기 + 침투",
    sit: "attack",
    formation: "3-1",
    when: "피보가 등지고 버틸 수 있을 때",
    note: "피보에게 넣고, 내주면 뒤로 들어간 알라가 마무리. 반대 알라는 먼 골대 쪽.",
    paths: { 4: ["C4"], 2: ["B5", "B6"], 3: ["D5"] },
  },
  {
    id: "half-block",
    name: "하프코트 다이아몬드",
    sit: "defend",
    formation: "1-2-1",
    when: "가장 흔한 수비. 실점을 줄이고 버틸 때",
    note: "하프라인 넘어오기 전엔 누르지 않는다. 앞·가운데 줄이 피보로 가는 길을 끊는다.",
    paths: { 4: ["B3"], 2: ["A2"], 3: ["D2"] },
  },
  {
    id: "y-press",
    name: "Y 하이프레스",
    sit: "defend",
    formation: "1-2-1",
    when: "상대 GK 재시작·킥인처럼 상대 진영에서 시작할 때",
    note: "1번은 공 가진 선수, 2번은 알라→알라 패스길, 3번은 뒤에서 덮으며 '버텨' 콜.",
    paths: { 4: ["C6"], 2: ["B5"], 1: ["C4"] },
  },
  {
    id: "counterpress",
    name: "뺏긴 직후 5초 압박",
    sit: "transition",
    formation: "1-2-1",
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫아 역습 길을 막는다.",
    paths: { 4: ["C5"], 2: ["B5"], 1: ["B3"] },
  },
  {
    id: "counter",
    name: "뺏으면 넓게 역습",
    sit: "transition",
    formation: "1-2-1",
    when: "공을 뺏은 바로 그때",
    note: "뺏으면 바로 앞으로. 양쪽 알라가 넓게 벌려 2:1을 만든다.",
    paths: { 2: ["A4", "A5"], 3: ["D4", "D5"], 4: ["C6"] },
  },
];

const cellFromName = (n: string): Cell => {
  const col = "ABCD".indexOf(n[0]);
  const row = Number(n.slice(1));
  return { col, row, name: n };
};

/** 전술 카드를 판에 그린다: 포메이션 바꾸고(선수는 그대로, 다른 상황 화살표가 있으면 안 바꿈), 그 상황 화살표만 카드 것으로 */
export function applyTacticCard(b: Board, card: TacticCard): Board {
  // 다른 상황 화살표가 이미 있으면 포메이션은 그대로 (자리가 바뀌면 그 화살표 출발점이 어긋난다)
  const others = b.spots.some((s) => s.moves.some((m) => situationOf(m) !== card.sit));
  const formation = others ? b.formation : card.formation;
  const spots = b.formation === formation ? b.spots : presetSpots(formation, b.spots);
  return {
    ...b,
    formation,
    note: b.note.trim() ? b.note : card.note,
    spots: spots.map((s) => {
      // 다른 상황 화살표는 그대로 둔다 (포메이션이 바뀌어도)
      const keep = (b.spots.find((o) => o.slot === s.slot)?.moves ?? []).filter((m) => situationOf(m) !== card.sit);
      const path = (card.paths[s.slot] ?? []).map((n) => ({ ...cellCenter(cellFromName(n)), sit: card.sit }));
      return { ...s, moves: [...keep, ...path] };
    }),
  };
}
