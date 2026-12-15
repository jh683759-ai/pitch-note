import { positionLabel } from "@/lib/players";
import {
  GRID_COLS,
  GRID_ROWS,
  moveSegments,
  passSegments,
  placeFor,
  situationOf,
  SITUATIONS,
  type DrawSpot,
  type Extras,
  type Move,
} from "@/lib/tactics";

/**
 * 풋살 코트 (세로, 위로 공격). 좌표는 %, 코트 비율은 2:3으로 줄여 휴대폰 한 화면에 들어오게.
 * 서버·클라이언트 어디서든 쓰는 그림 전용. 끌어서 놓기는 작전판 편집 화면이 이 위에 얹는다.
 */
/** 화살표 끝을 선수 표시 앞에서 멈춘다 (12/15 정현님: 머리가 선수 원·✕ 밑에 가려 방향이 거꾸로 보였음). 화면 좌표(y × 1.5) 기준 */
function tip(a: { x: number; y: number; ax: number; ay: number }) {
  const dx = a.ax - a.x;
  const dy = (a.ay - a.y) * 1.5;
  const len = Math.hypot(dx, dy);
  const cut = len > 0 ? Math.min(6, len * 0.35) / len : 0;
  return { x2: a.ax - dx * cut, y2: a.ay * 1.5 - dy * cut };
}

export function PitchLines({
  arrows = [],
  passes = [],
  grid = false,
  labels = false,
  highlight,
}: {
  /** faded = 지난 단계 (흐리게) */
  arrows?: { x: number; y: number; ax: number; ay: number; me?: boolean; color?: string; faded?: boolean }[];
  /** 패스 경로 (실선, 노랑). 사람 움직임(점선)과 구분 */
  passes?: { x: number; y: number; ax: number; ay: number; faded?: boolean; color?: string }[];
  /** 칸 나누기 (4열 × 6줄) */
  grid?: boolean;
  /** 칸 이름 (A1…D6) */
  labels?: boolean;
  /** 강조할 칸 */
  highlight?: { col: number; row: number } | null;
}) {
  const cw = 100 / GRID_COLS;
  const rh = 150 / GRID_ROWS;
  // viewBox 100 x 150 = 화면 비율 2:3 그대로라서 화살표가 찌그러지지 않는다
  return (
    <svg viewBox="0 0 100 150" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        {[...new Set(["#ffffff", "#facc15", ...arrows.map((x) => x.color ?? "#ffffff"), ...passes.map((x) => x.color ?? "#facc15")])].map(
          (c) => (
            <marker
              key={c}
              id={`tp-head-${c.slice(1)}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="4"
              markerHeight="4"
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5L0 10z" fill={c} />
            </marker>
          ),
        )}
      </defs>
      <g fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7">
        <rect x="2" y="2" width="96" height="146" rx="1" />
        <line x1="2" y1="75" x2="98" y2="75" />
        <circle cx="50" cy="75" r="11" />
        {/* 페널티 구역 (6m 반원) */}
        <path d="M24 2 Q24 26 50 26 Q76 26 76 2" />
        <path d="M24 148 Q24 124 50 124 Q76 124 76 148" />
        {/* 골대 */}
        <rect x="42" y="0.5" width="16" height="1.5" />
        <rect x="42" y="148" width="16" height="1.5" />
      </g>
      {grid && (
        <g stroke="#fff" strokeOpacity="0.22" strokeWidth="0.4" strokeDasharray="1.2 1.2">
          {Array.from({ length: GRID_COLS - 1 }, (_, i) => (
            <line key={`c${i}`} x1={cw * (i + 1)} y1="2" x2={cw * (i + 1)} y2="148" />
          ))}
          {Array.from({ length: GRID_ROWS - 1 }, (_, i) => (
            <line key={`r${i}`} x1="2" y1={rh * (i + 1)} x2="98" y2={rh * (i + 1)} />
          ))}
        </g>
      )}
      {highlight && (
        <rect x={highlight.col * cw} y={(GRID_ROWS - highlight.row) * rh} width={cw} height={rh} fill="#facc15" fillOpacity="0.22" />
      )}
      {labels &&
        Array.from({ length: GRID_COLS * GRID_ROWS }, (_, i) => {
          const col = i % GRID_COLS;
          const row = GRID_ROWS - Math.floor(i / GRID_COLS);
          return (
            <text key={i} x={col * cw + 1.6} y={(GRID_ROWS - row) * rh + 4.2} fontSize="3" fill="#fff" fillOpacity="0.45">
              {"ABCD"[col]}
              {row}
            </text>
          );
        })}
      <g fill="#fff" fillOpacity="0.55">
        <circle cx="50" cy="75" r="0.9" />
        <circle cx="50" cy="31" r="0.7" />
        <circle cx="50" cy="119" r="0.7" />
      </g>
      {arrows.map((a, i) => {
        const c = a.me ? "#facc15" : (a.color ?? "#ffffff");
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y * 1.5}
            {...tip(a)}
            stroke={c}
            strokeOpacity={a.faded ? 0.3 : 1}
            strokeWidth="1.1"
            strokeDasharray="2.4 1.6"
            markerEnd={`url(#tp-head-${c.slice(1)})`}
          />
        );
      })}
      {passes.map((a, i) => (
        <line
          key={`p${i}`}
          x1={a.x}
          y1={a.y * 1.5}
          {...tip(a)}
          stroke={a.color ?? "#facc15"}
          strokeOpacity={a.faded ? 0.3 : 1}
          strokeWidth="1.3"
          markerEnd={`url(#tp-head-${(a.color ?? "#facc15").slice(1)})`}
        />
      ))}
    </svg>
  );
}

/** 동그라미 가운데가 좌표에 오도록 (이름표는 아래로) */
export const TOKEN_OFFSET = "-translate-x-1/2 -translate-y-[22px]";

export function TokenFace({ s, selected = false, small = false }: { s: DrawSpot; selected?: boolean; small?: boolean }) {
  const empty = !s.name;
  const ring = s.me ? "ring-4 ring-yellow-400" : selected ? "ring-4 ring-white" : s.warn ? "ring-4 ring-red-500" : "";
  const fill = empty
    ? "border-2 border-dashed border-white/80 bg-white/10 text-white"
    : s.position === "GK"
      ? "bg-amber-300 text-black"
      : "bg-white text-[#0f5132]";
  return (
    <span className="flex flex-col items-center">
      <span
        className={`flex items-center justify-center rounded-full font-bold shadow-md tabular-nums ${small ? "h-7 w-7 text-xs" : "h-11 w-11 text-sm"} ${fill} ${ring}`}
      >
        {empty ? positionLabel(s.position).slice(0, 2) : (s.jersey ?? s.name!.slice(0, 1))}
      </span>
      {!empty && (
        <span
          className={`mt-0.5 max-w-[5.5rem] truncate rounded px-1 font-semibold leading-tight text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] ${small ? "text-[10px]" : "text-xs"}`}
        >
          {s.name}
          {s.warn ? " (못 가요)" : ""}
        </span>
      )}
      {/* 같은 자리를 함께 맡는 선수: 이름 줄줄이 (정현님 12/9) */}
      {s.more?.map((n) => (
        <span
          key={n}
          className={`max-w-[5.5rem] truncate px-1 leading-tight text-white/90 [text-shadow:0_1px_2px_rgb(0_0_0/0.6)] ${small ? "text-[9px]" : "text-[11px]"}`}
        >
          {n}
        </span>
      ))}
    </span>
  );
}

/** 공 (좌표가 공 가운데) */
export function BallMark({ at, small = false, className = "" }: { at: Move; small?: boolean; className?: string }) {
  return (
    <span
      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow ring-2 ring-black/70 ${small ? "h-2.5 w-2.5" : "h-4 w-4"} ${className}`}
      style={{ left: `${at.x}%`, top: `${at.y}%` }}
      aria-label="공"
    />
  );
}

/** 상대 선수 (빨간 세모 대신 빨간 동그라미 X) */
export function OppFace({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`flex items-center justify-center rounded-full border-2 border-white/90 bg-red-600 font-bold text-white shadow-md ${small ? "h-4 w-4 text-[9px]" : "h-8 w-8 text-sm"}`}
    >
      ✕
    </span>
  );
}

/** 미리보기에서 보여 줄 상황: 공·상대가 있는 첫 상황 (공격 먼저) */
export function previewSit(e?: Extras | null) {
  return SITUATIONS.find((t) => e?.ball[t.key]?.length || e?.opp[t.key]?.length)?.key ?? null;
}

/** 읽기 전용 작전판: 감독 경기 화면 미리보기, 선수 다음 경기 카드 */
export function TacticPitch({
  spots: base,
  extras,
  formation,
  small = false,
  className = "",
}: {
  spots: DrawSpot[];
  /** 있으면 상황 하나만 그린다 (공·상대·그 상황 포메이션). 없으면 예전처럼 모든 화살표 */
  extras?: Extras | null;
  formation?: string;
  small?: boolean;
  className?: string;
}) {
  // 보여 줄 상황: 공·상대가 있는 상황 → 움직임이 있는 상황 → 공격
  const sit = extras
    ? (previewSit(extras) ?? SITUATIONS.find((t) => base.some((s) => s.moves?.some((m) => situationOf(m) === t.key)))?.key ?? "attack")
    : null;
  const spots = sit && formation ? placeFor(base, formation, extras, sit) : base;
  const arrows = spots.flatMap((s) => moveSegments(s, sit ?? undefined).map((a) => ({ ...a, me: s.me })));
  const ball = sit ? (extras?.ball[sit] ?? []) : [];
  const opp = sit ? (extras?.opp[sit] ?? []) : [];
  return (
    <div className={className}>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#1f7a4d]">
        <PitchLines arrows={arrows} passes={passSegments(ball)} grid />
        {opp.map((o, i) => (
          <span key={`o${i}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${o.x}%`, top: `${o.y}%` }}>
            <OppFace small={small} />
          </span>
        ))}
        {spots.map((s) => (
          <span
            key={s.slot}
            className={`absolute -translate-x-1/2 ${small ? "-translate-y-[14px]" : "-translate-y-[22px]"}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <TokenFace s={s} small={small} />
          </span>
        ))}
        {ball[0] && <BallMark at={ball[0]} small={small} />}
      </div>
    </div>
  );
}

/** 판 아래 역할 목록: 역할이 있는 자리만, 내 자리를 맨 위로 */
export function RoleList({ spots }: { spots: DrawSpot[] }) {
  const rows = spots.filter((s) => s.role).sort((a, b) => Number(!!b.me) - Number(!!a.me));
  if (rows.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm">
      {rows.map((s) => (
        <li key={s.slot} className={`flex gap-2 ${s.me ? "font-semibold" : ""}`}>
          <span className="w-16 shrink-0 truncate text-muted">{s.me ? "나" : (s.name ?? positionLabel(s.position))}</span>
          <span className="flex-1">{s.role}</span>
        </li>
      ))}
    </ul>
  );
}
