import type { Position } from "@/lib/players";

/**
 * 작전판 (풋살 5명: GK + 필드 4명).
 * 좌표는 코트 기준 % — x: 왼쪽 0 → 오른쪽 100, y: 상대 골문 0 → 우리 골문 100 (위로 공격).
 */
export type Formation = "1-2-1" | "2-2" | "3-1" | "4-0";

export type Spot = {
  slot: number; // 0 = GK
  position: Position;
  player_id: string | null;
  role: string;
  x: number;
  y: number;
  arrow_x: number | null;
  arrow_y: number | null;
};

export type Board = {
  title: string;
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
  name: string | null;
  jersey: number | null;
  me?: boolean;
  warn?: boolean; // 못 가요라고 답한 선수
};

type Preset = { label: string; hint: string; spots: [Position, number, number][] };

const GK: [Position, number, number] = ["GK", 50, 92];

export const FORMATIONS: Record<Formation, Preset> = {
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

export const FORMATION_KEYS = Object.keys(FORMATIONS) as Formation[];

export const MAX_BOARDS = 3;
export const BOARD_TITLES = ["기본", "2조", "킥인", "코너", "수비", "5:4"];

/** 포지션마다 자주 쓰는 역할. 눌러서 넣고 고쳐 쓴다. */
export const ROLE_PRESETS: Record<Position, string[]> = {
  GK: ["빌드업 시작", "킥 길게", "5:4 필드 참여"],
  FIXO: ["마지막 수비", "빌드업 시작", "뺏기면 먼저 복귀"],
  ALA: ["측면 넓게", "뒷공간 침투", "역압박 1번"],
  PIVO: ["등지고 버티기", "세컨볼", "첫 압박"],
};
export const COMMON_ROLES = ["킥인 전담", "코너 키커", "상대 에이스 마크"];

export function presetSpots(f: Formation, keep: Spot[] = []): Spot[] {
  return FORMATIONS[f].spots.map(([position, x, y], slot) => {
    const prev = keep.find((s) => s.slot === slot);
    return { slot, position, x, y, player_id: prev?.player_id ?? null, role: prev?.role ?? "", arrow_x: null, arrow_y: null };
  });
}

export function emptyBoard(title = "기본", f: Formation = "1-2-1"): Board {
  return { title, formation: f, note: "", visibility: "team", spots: presetSpots(f) };
}

export const clampPct = (v: number) => Math.round(Math.min(96, Math.max(4, v)));
