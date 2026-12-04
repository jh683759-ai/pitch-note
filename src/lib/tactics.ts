import type { Position } from "@/lib/players";

/**
 * 작전판. 인원은 경기마다 다르다 (GK 포함 3~11명, 기본 풋살 5명).
 * 좌표는 코트 기준 % — x: 왼쪽 0 → 오른쪽 100, y: 상대 골문 0 → 우리 골문 100 (위로 공격).
 * 포메이션은 뒤에서 앞으로 줄마다 필드 인원 ('1-2-1', '2-3-1'). 합 = 인원 - 1.
 */
export type Formation = string;

/** 움직임 한 칸 (코트 %). 자리에서 시작해 순서대로 이어진다 */
export type Move = { x: number; y: number };
export const MAX_MOVES = 4;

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
export function moveSegments(s: { x: number; y: number; moves?: Move[] | null; arrow_x?: number | null; arrow_y?: number | null }) {
  const pts = s.moves?.length ? s.moves : s.arrow_x != null && s.arrow_y != null ? [{ x: s.arrow_x, y: s.arrow_y }] : [];
  return pts.map((p, i) => ({ x: i ? pts[i - 1].x : s.x, y: i ? pts[i - 1].y : s.y, ax: p.x, ay: p.y }));
}

/** DB의 moves(jsonb) + 예전 arrow_x/arrow_y → 움직임 목록 */
export function readMoves(moves: unknown, ax: number | null, ay: number | null): Move[] {
  const list = Array.isArray(moves)
    ? moves.filter((m): m is Move => !!m && typeof m.x === "number" && typeof m.y === "number").slice(0, MAX_MOVES)
    : [];
  if (list.length) return list.map((m) => ({ x: m.x, y: m.y }));
  return ax != null && ay != null ? [{ x: ax, y: ay }] : [];
}
