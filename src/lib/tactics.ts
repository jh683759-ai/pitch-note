import type { Position } from "@/lib/players";

/**
 * 작전판. 인원은 경기마다 다르다 (GK 포함 5~11명, 기본 풋살 5명).
 * 좌표는 코트 기준 % — x: 왼쪽 0 → 오른쪽 100, y: 상대 골문 0 → 우리 골문 100 (위로 공격).
 * 포메이션은 뒤에서 앞으로 줄마다 필드 인원 ('1-2-1', '2-3-1'). 합 = 인원 - 1.
 */
export type Formation = string;

/** 움직임 한 칸 (코트 %). 자리에서 시작해 순서대로 이어진다 */
/** 상황: 화살표마다 붙인다. 칩을 누르면 그 상황 화살표만 보인다 */
/** transition = 수비 전환 (공격 중 뺏겼을 때), counter = 공격 전환 (수비 중 뺏었을 때). 정현님 12/4 */
export type Situation = "attack" | "defend" | "transition" | "counter";
export const SITUATIONS: { key: Situation; label: string; color: string }[] = [
  { key: "attack", label: "공격", color: "#ffffff" },
  { key: "defend", label: "수비", color: "#7dd3fc" },
  { key: "transition", label: "수비 전환", color: "#fdba74" },
  { key: "counter", label: "공격 전환", color: "#c4b5fd" },
];
export const situationOf = (m: { sit?: string | null }): Situation =>
  m.sit === "defend" || m.sit === "transition" || m.sit === "counter" ? m.sit : "attack";
/** 상황 칩 아래 한 줄 */
export const SITUATION_HINT: Record<Situation, string> = {
  attack: "우리 공일 때",
  defend: "상대 공일 때",
  transition: "공격하다 뺏긴 순간 (공격 → 수비)",
  counter: "수비하다 뺏은 순간 (수비 → 공격)",
};

/** chain = 앞 움직임 끝에서 이어서 (없으면 선수 자리에서 출발) */
export type Move = { x: number; y: number; sit?: Situation; chain?: boolean };
/** 상황마다 이어진 움직임 최대 개수 */
export const MAX_MOVES = 4;
export const MAX_MOVES_TOTAL = MAX_MOVES * SITUATIONS.length;

export type Spot = {
  slot: number; // 0 = GK
  position: Position;
  player_id: string | null;
  /** 같은 자리를 함께 맡는 선수들 (player_id 다음 순서, 교체 로테이션). 정현님 12/9 */
  subs?: string[];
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
  /** 공·상대·팀 스타일 (판 단위로 통째 저장) */
  extras: Extras;
};

/** 상황마다 칸 좌표 목록 */
export type BySit = Partial<Record<Situation, Move[]>>;
export type Extras = {
  /** 공: 첫 칸 = 공 위치, 다음 칸들 = 패스 경로 (실선) */
  ball: BySit;
  /** 상대 선수 위치 */
  opp: BySit;
  /** 감독이 고른 팀 스타일 (COACH_STYLES id) */
  style?: string | null;
  /** 수비·전환 포메이션 (없으면 공격 = 판 포메이션과 같다) */
  forms?: Partial<Record<Situation, Formation>>;
  /** 상황마다 간격 (없으면 보통) */
  spacing?: Partial<Record<Situation, Spacing>>;
  /** 상황마다 지금 쓰고 있는 전술 카드 id (칩에 선택 표시) */
  cards?: Partial<Record<Situation, string>>;
  /** 수비·전환 시뮬레이션: 단계마다 상대 자리 (상대가 우리 선택에 반응한 것) */
  oppPath?: Partial<Record<Situation, Move[][]>>;
  /** 흐름에서 넘어온 상황의 시작 자리 (슬롯 순서). 뺏고 뺏긴 그 자리에서 이어 간다 */
  from?: Partial<Record<Situation, Move[]>>;
  /** 흐름에서 넘어오기 직전 마지막 패스 (두 점). 넘어오자마자 같은 전환을 또 하지 않게 */
  prevPass?: BySit;
  /** 수비 시뮬레이션: 막힌 상대가 어려운 슛을 찬 단계 (공 경로 길이 at일 때만 유효). far = 먼 거리, wide = 측면 좁은 각도 */
  oppShot?: Partial<Record<Situation, { at: number; kind: "far" | "wide" }>>;
  /** 수비 시뮬레이션: 상대가 직접 몰고 들어온 단계 (공 경로 길이 at). 몰고 들어오기는 한 번까지 */
  oppCarry?: Partial<Record<Situation, { at: number }>>;
};

/** 선수 사이 간격. 정현님 12/4: 수비는 좁게 등 상황마다 고른다 */
export type Spacing = "narrow" | "normal" | "wide";
export const SPACINGS: { key: Spacing; label: string; scale: number }[] = [
  { key: "narrow", label: "좁게", scale: 0.65 },
  { key: "normal", label: "보통", scale: 1 },
  { key: "wide", label: "넓게", scale: 1.2 },
];

/** 간격마다 좋은 점·약한 점. 상황(공격·수비·전환)마다 뜻이 다르다 */
export const SPACING_TEXT: Partial<Record<Situation, Record<Spacing, { good: string; risk: string }>>> = {
  attack: {
    narrow: { good: "가까워서 짧은 패스·원투가 쉽다", risk: "상대도 가운데로 모여 막기 쉽고, 측면 공간을 못 쓴다" },
    normal: { good: "기본 간격. 짧게도 길게도 줄 수 있다", risk: "특별히 상대를 흔들지는 못한다" },
    wide: { good: "상대 수비를 양쪽으로 벌려 사이 공간이 생긴다", risk: "뺏기면 우리 선수 사이가 멀어 역습에 약하다" },
  },
  defend: {
    narrow: { good: "가운데·골문 앞이 단단하고 서로 도와주기 쉽다", risk: "측면과 반대편이 빈다. 크로스·방향 전환에 약하다" },
    normal: { good: "기본 간격. 가운데와 측면을 고르게 막는다", risk: "강하게 막는 곳이 따로 없다" },
    wide: { good: "측면까지 붙어서 막는다. 1:1로 맞서기 좋다", risk: "선수 사이가 벌어져 가운데로 뚫리기 쉽고 많이 뛰어야 한다" },
  },
};
export const MAX_BALL = 6;
export const emptyExtras = (): Extras => ({ ball: {}, opp: {} });

/**
 * 전환은 포메이션·간격을 따로 두지 않는다 (정현님 12/4). 뺏긴 순간은 공격 자리 그대로, 뺏은 순간은 수비 자리 그대로 시작한다.
 */
export const shapeSit = (sit: Situation): "attack" | "defend" => (sit === "transition" ? "attack" : sit === "counter" ? "defend" : sit);
export const isTransition = (sit: Situation) => sit === "transition" || sit === "counter";

/** 전환에서 어떻게 플레이하나 (아마추어용 핵심 3줄) */
export const TRANSITION_GUIDE: Record<"transition" | "counter", { title: string; points: string[] }> = {
  transition: {
    title: "뺏긴 순간 (공격 → 수비)",
    points: [
      "가장 가까운 1~2명이 바로 공 가진 선수에게 (5초)",
      "나머지는 가운데·골문 쪽으로 먼저 뛰어 복귀",
      "무리하게 뺏으러 들어가지 말고 앞으로 못 오게 방향만 막기",
    ],
  },
  counter: {
    title: "뺏은 순간 (수비 → 공격)",
    points: [
      "첫 패스는 되도록 앞으로 (빈 사람에게)",
      "양쪽으로 넓게 벌리며 같이 뛰기",
      "3~4번 패스 안에 슛. 안 되면 무리하지 말고 다시 공 지키기",
    ],
  },
};

/** 이 상황의 포메이션 */
export const formOf = (b: Pick<Board, "formation" | "extras">, sit: Situation): Formation => {
  const k = shapeSit(sit);
  return k === "attack" ? b.formation : (b.extras.forms?.[k] ?? b.formation);
};

/**
 * 상황마다 자리: 그 상황 포메이션으로 다시 놓고, '간격 좁게'면 가운데로 모은다.
 * 선수·역할·움직임은 자리 번호(slot)로 그대로 따라간다.
 */
export function placeFor<T extends { slot: number; x: number; y: number; position: string }>(
  spots: T[],
  base: Formation,
  e: Extras | null | undefined,
  sit: Situation,
): T[] {
  const k = shapeSit(sit);
  const f = k === "attack" ? base : (e?.forms?.[k] ?? base);
  const pos = f === base ? null : layout(f);
  let out = pos ? spots.map((s) => (pos[s.slot] ? { ...s, position: pos[s.slot][0], x: pos[s.slot][1], y: pos[s.slot][2] } : s)) : spots;
  const sp = SPACINGS.find((t) => t.key === e?.spacing?.[k]);
  if (sp && sp.scale !== 1) {
    const field = out.filter((s) => s.slot !== 0);
    const cy = field.reduce((a, s) => a + s.y, 0) / Math.max(1, field.length);
    const k = sp.scale;
    // 좁게는 가로를 더 모으고(0.6), 넓게는 가로를 더 벌린다. 세로는 같은 비율
    const kx = k < 1 ? 0.6 : 1.25;
    out = out.map((s) => (s.slot === 0 ? s : { ...s, x: clampPct(50 + (s.x - 50) * kx), y: clampPct(cy + (s.y - cy) * k) }));
  }
  return out;
}

/** 상황 하나의 포메이션을 바꾼다. 그 상황 움직임·공만 지우고 다른 상황은 그대로 둔다 */
export function withFormation(b: Board, sit: Situation, f: Formation): Board {
  const others = (s: Spot) => s.moves.filter((m) => situationOf(m) !== sit);
  const ball = { ...b.extras.ball };
  delete ball[sit];
  if (sit !== "attack") {
    return {
      ...b,
      spots: b.spots.map((s) => ({ ...s, moves: others(s) })),
      extras: { ...b.extras, ball, forms: { ...b.extras.forms, [sit]: f } },
    };
  }
  // 공격(판 포메이션)을 바꿀 때: 따로 정하지 않은 상황에 그려 둔 게 있으면 그 상황은 예전 포메이션으로 묶어 둔다
  const forms = { ...b.extras.forms };
  for (const t of SITUATIONS) {
    if (t.key === "attack" || forms[t.key]) continue;
    const drawn = b.spots.some((s) => s.moves.some((m) => situationOf(m) === t.key)) || !!b.extras.ball[t.key]?.length;
    if (drawn) forms[t.key] = b.formation;
  }
  const spots = presetSpots(f, b.spots).map((s) => ({ ...s, moves: others(b.spots.find((o) => o.slot === s.slot) ?? s) }));
  return { ...b, formation: f, spots, extras: { ...b.extras, ball, forms } };
}

/** 우리 공인 상황 (공격·공격 전환): 공·슛을 우리가 가진다 */
export const ourBall = (sit: Situation) => sit === "attack" || sit === "counter";

/**
 * 재생할 공 경로 (정현님 12/4: 공·상대는 자동으로, 마지막엔 슛까지).
 * 카드로 정해 둔 공이 있으면 그것, 없으면 우리 공일 때 '가장 뒤 선수 → 가장 앞으로 가는 선수'.
 * 공격 진영에서 끝나면 골문으로 슛을 더한다.
 */
export function playBall(
  stored: Move[] | undefined,
  view: { slot: number; x: number; y: number; moves: Move[] }[],
  sit: Situation,
  opp: Move[] = [],
): { path: Move[]; shot: boolean } {
  let path = stored?.length ? stored : [];
  // 상대 공(수비·수비 전환): 상대 뒤쪽 선수 → 우리 골문에 가장 가까운 상대에게
  if (!path.length && !ourBall(sit) && opp.length > 2) {
    const field = opp.slice(1);
    const from = field.reduce((a, b) => (b.y < a.y ? b : a));
    const to = field.reduce((a, b) => (b.y > a.y ? b : a));
    path = [from, to];
  }
  if (!path.length && ourBall(sit)) {
    const field = view.filter((s) => s.slot !== 0);
    const movers = field
      .map((s) => ({ s, last: s.moves.filter((m) => situationOf(m) === sit).at(-1) }))
      .filter((m): m is { s: (typeof field)[number]; last: Move } => !!m.last);
    if (movers.length) {
      const target = movers.reduce((a, b) => (b.last.y < a.last.y ? b : a));
      const from = field.filter((s) => s.slot !== target.s.slot).reduce((a, b) => (b.y > a.y ? b : a), target.s);
      path = [
        { x: from.x, y: from.y },
        { x: target.last.x, y: target.last.y },
      ];
    }
  }
  const last = path.at(-1);
  // 선택해서 만든 판은 '슛'을 골대 칸(맨 위)으로 저장한다 → 그대로 슛
  if (last && last.y <= 4 && path.length > 1) return { path: [...path.slice(0, -1), GOAL], shot: true };
  const shot = ourBall(sit) && !!last && canShoot(last, view.length);
  return { path: shot ? [...path, GOAL] : path, shot };
}
/**
 * 재생 중 상대 움직임 (상대 공일 때): 공 가진 상대만 공을 따라가고 나머지는 조금 앞으로.
 * 우리 공일 때는 oppTrack을 쓴다.
 */
export function oppShift(opp: Move[], ballAt: Move | undefined, sit: Situation, ours: Move[] = []): Move[] {
  if (!ballAt) return opp;
  return keepApart(oppMove(opp, ballAt, sit), [...ours, ballAt]);
}

/** 우리 공 시뮬레이션 한 단계: 공 자리 + 우리 필드 선수(GK 빼고) 자리 */
export type TrackFrame = { ball: Move; field: Move[] };

/**
 * 우리 공일 때 상대 수비 — 단계마다 이어서 움직인다 (정현님 12/10: "제자리면 굳이 움직이지 않는다,
 * 상대도 효율적으로 막아야 하고 쉽게 열어 주면 안 된다").
 * 근거: FIFA 풋살 WC 2021 분석(미드블록이 가장 흔함, 사람 마크 + 도움·커버, 엇갈리면 넘겨주기, 반대편 윙이 커버,
 *   피보에게 가는 공은 미리 읽기), FIFA Training Centre 미드블록 훈련(가운데 두 구역에 서고, 공이 자기 진영에
 *   들어와야 내려선다, 받는 선수에게 패스 순간 붙는다), 압박·커버·균형(FIFA Talent Coach 지역 수비).
 * - 블록: 미드블록 대형(blockShape)이 한 덩어리로 공 쪽 옆으로 옮겨 가고, 공이 자기 진영 깊이 오면 뒤로 내려선다
 * - 블록 앞(우리 진영 깊이) 선수는 따라 나오지 않는다. 블록 안에 들어온 선수만 가까운 수비가 맡는다
 * - 맡은 선수는 웬만하면 계속 맡는다(엇갈려 멀어질 때만 넘겨준다). 맡은 선수와 골문 사이·공 쪽에 선다
 * - 공 가진 선수가 블록 가까이 오면 가장 가까운 수비가 누른다(첫 수비). 우리 진영 깊이 공이 있으면 누르지 않고 기다린다
 * - 할 일이 거의 안 바뀌면 그 자리에 그대로 있는다. 한 단계에 갈 수 있는 거리도 정해져 있어
 *   멀리 뛰어 나간 선수는 그 단계엔 빠져나온다
 * - [판단] 거리 숫자(블록 높이·옆 이동·한 단계 거리)는 판(가로 100) 위에서 눈으로 맞춘 값
 * - GK는 골문 앞에서 공 쪽으로만 옆걸음
 */
/**
 * 상대 미드블록 대형 (필드 선수 n명): 하프라인 바로 위(y 46)부터 골문 앞(y 18~24)까지 두세 줄.
 * 풋살 4명은 2-2 박스(FIFA WC 2021: 리투아니아 지역 2-2), 5명은 2-1-2, 그 이상은 세 줄로 나눈다. [판단] 줄 높이·간격
 */
export function blockShape(n: number): Move[] {
  const row = (k: number, y: number, w = 32) =>
    Array.from({ length: k }, (_, i) => ({ x: k === 1 ? 50 : Math.round(50 - w + (2 * w * i) / (k - 1)), y }));
  if (n <= 1) return row(n, 30);
  if (n === 2) return row(2, 32, 14);
  if (n === 3) return [...row(1, 46), ...row(2, 26, 16)];
  if (n === 4) return [...row(2, 44, 14), ...row(2, 24, 14)];
  if (n === 5) return [...row(2, 46, 16), ...row(1, 33), ...row(2, 20, 16)];
  const back = Math.ceil(n / 3);
  const front = Math.floor(n / 3);
  return [...row(front, 46, 30), ...row(n - back - front, 32, 34), ...row(back, 18, 30)];
}

export function oppTrack(start: Move[], frames: TrackFrame[], settled: boolean): Move[] {
  const goal = { x: 50, y: 0 };
  const dist = (a: Move, b: Move) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5);
  const defs = start.map((_, i) => i).slice(1);
  // 블록 자리: 지금 상대 자리에서 가장 가까운 대형 자리를 하나씩 (공격 전환 때 흩어져 있어도 가까운 자리로 돌아간다)
  const shape = blockShape(defs.length);
  const home: Move[] = [start[0]];
  {
    const free = shape.map((_, j) => j);
    for (const d of [...defs].sort((a, b) => start[a].y - start[b].y)) {
      const j = free.reduce((x, y) => (dist(shape[y], start[d]) < dist(shape[x], start[d]) ? y : x));
      free.splice(free.indexOf(j), 1);
      home[d] = shape[j];
    }
  }
  const frontOf = (anchors: Move[]) => Math.max(...defs.map((d) => anchors[d].y));
  let pos = start;
  let pair = new Map<number, number>(); // 상대 index → 우리 field index
  frames.forEach((f, k) => {
    const { ball, field } = f;
    // 1) 블록: 공 쪽으로 옆 이동(조금 좁히며), 공이 자기 진영(y<55) 깊이 오면 내려선다
    // 공이 우리 진영 깊이 있으면 덜 옮긴다 (아직 위험하지 않다)
    const near = Math.max(0.3, Math.min(1, (70 - ball.y) / 30));
    const sx = Math.max(-12, Math.min(12, (ball.x - 50) * 0.3 * near));
    const drop = ball.y < 55 ? (55 - ball.y) * 0.3 : 0;
    const anchors = home.map((o, i) =>
      i === 0 ? o : { x: clampPct(50 + (o.x - 50) * 0.85 + sx), y: clampPct(Math.max(8, o.y - drop)) },
    );
    const front = frontOf(anchors);
    // 2) 맡을 선수: 블록 안이나 바로 앞(front+10)까지 들어온 선수만
    const inBlock = field.map((p, i) => ({ p, i })).filter(({ p }) => p.y < front + 10);
    const holder = field.findIndex((p) => dist(p, ball) < 8);
    // 짝짓기: 거리 합이 가장 작게, 이미 맡던 선수는 덜 비싸게(웬만하면 계속 맡는다), 너무 멀면 안 맡는다
    const cost = (d: number, a: number) => dist(anchors[d], field[a]) - (pair.get(d) === a ? 12 : 0);
    // 맡을 수 있는 거리: 골문 가까이 파고든 선수(피보)는 멀어도 꼭 맡는다
    const reach = (a: number) => 32 + Math.max(0, Math.min(24, (front - field[a].y) * 0.8));
    const next = new Map<number, number>();
    const targets = inBlock.map((t) => t.i);
    let best = Infinity;
    const choice: number[] = [];
    const walk = (ti: number, used: Set<number>, sum: number) => {
      if (sum >= best) return;
      if (ti === targets.length) {
        best = sum;
        next.clear();
        choice.forEach((d, j) => d >= 0 && next.set(d, targets[j]));
        return;
      }
      const a = targets[ti];
      // 아무도 안 맡는 것도 선택지 (멀거나 수비가 모자랄 때): 블록 깊이 들어온 선수일수록 비싸다
      choice[ti] = -1;
      walk(ti + 1, used, sum + 30 + Math.max(0, front - field[a].y) * 1.5);
      for (const d of defs) {
        if (used.has(d) || dist(anchors[d], field[a]) > reach(a)) continue;
        used.add(d);
        choice[ti] = d;
        walk(ti + 1, used, sum + cost(d, a));
        used.delete(d);
      }
      choice.length = ti;
    };
    if (targets.length <= 6 && defs.length <= 6) walk(0, new Set(), 0);
    else
      for (const a of targets) {
        const d = defs.filter((x) => ![...next.keys()].includes(x)).sort((x, y) => cost(x, a) - cost(y, a))[0];
        if (d != null && dist(anchors[d], field[a]) <= reach(a)) next.set(d, a);
      }
    pair = next;
    // 공 가진 선수가 블록 안이 아니어도 블록 바로 앞까지 왔으면 가장 가까운 빈 수비(없으면 가장 가까운 수비)가 누른다
    let presser = [...pair.entries()].find(([, a]) => a === holder)?.[0];
    if (presser == null && holder >= 0 && field[holder].y < front + 14) {
      presser = defs.reduce((x, y) => (dist(anchors[y], ball) < dist(anchors[x], ball) ? y : x));
      pair.set(presser, holder);
    }
    // 3) 서야 할 자리
    const target = start.map((o, i) => {
      if (i === 0) return { x: clampPct(50 + Math.max(-12, Math.min(12, (ball.x - 50) * 0.3))), y: o.y };
      const a = pair.get(i);
      const an = anchors[i];
      if (a == null) {
        // 맡은 선수 없음: 블록 자리. 공에서 먼 쪽은 안쪽으로 좁혀 덮는다(균형)
        const far = Math.max(0, Math.min(1, (dist(an, ball) - 30) / 40));
        return { x: clampPct(an.x + (ball.x - an.x) * 0.2 * far), y: an.y };
      }
      const p = field[a];
      const dx = goal.x - p.x;
      const dy = (goal.y - p.y) * 1.5;
      const len = Math.hypot(dx, dy) || 1;
      if (i === presser) return { x: clampPct(p.x + (dx / len) * 6), y: clampPct(p.y + (dy / len) * 4) };
      // 맡은 선수와 골문 사이, 공 쪽으로 조금 (공과 사람을 같이 본다). 블록 자리로 조금 끌려 간격 유지
      let x = p.x + (dx / len) * 9;
      let y = p.y + (dy / len) * 6;
      x += (ball.x - x) * 0.12;
      x += (an.x - x) * 0.2;
      y += (an.y - y) * 0.2;
      return { x: clampPct(x), y: clampPct(y) };
    });
    // 4) 움직임: 처음 단계는 바로 그 자리(이미 자리 잡은 수비). 그 뒤로는 조금 바뀌면 그대로, 한 단계 최대 거리까지만
    pos = pos.map((o, i) => {
      const t = target[i];
      if (k === 0 && settled) return t;
      if (k === 0) return o;
      const d = dist(o, t);
      if (d < 9) return o;
      const step = Math.min(d, i === 0 ? 20 : 28) / d;
      return { x: clampPct(o.x + (t.x - o.x) * step), y: clampPct(o.y + (t.y - o.y) * step) };
    });
  });
  return pos;
}

/**
 * 상대 GK는 골문 앞(자기 페널티 구역 안)을 떠나지 않는다 (정현님 12/11: "골키퍼가 이렇게 나와 있으면 안되지").
 * 옆으로는 골대 폭 조금 넘게(x 36~64), 앞으로는 y 12까지. [판단] 숫자는 판 위 페널티 구역(y≈17)에 맞춘 값
 */
export function oppGKHome(opp: Move[]): Move[] {
  if (!opp.length) return opp;
  const g = opp[0];
  const x = Math.min(64, Math.max(36, g.x));
  const y = Math.min(12, g.y);
  return x === g.x && y === g.y ? opp : [{ x, y }, ...opp.slice(1)];
}

/**
 * 지금 화면에 그려지는 상대 자리 (board-editor oppNow와 같은 계산). 상대 공이면 고른 반응대로(oppAt),
 * 우리 공이면 미드블록으로 단계마다 이어서 움직인 자리(oppTrack). 12/11: 공격 선택지가 시작 자리(oppAt)를 보고 있어서
 * 화면의 ✕ 위로 드리블·패스가 지나갔다
 */
export function oppNowFor(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[]): Move[] {
  const n = builtSteps(b, sit);
  if (isOppSim(sit)) return oppAt(b, sit, n);
  const opp = b.extras.opp[sit]?.length ? b.extras.opp[sit]! : autoOpp(b.players, sit);
  const ball = b.extras.ball[sit] ?? [];
  if (!ball.length) return opp;
  const fieldView = view.filter((v) => v.slot !== 0);
  return oppTrack(
    opp,
    Array.from({ length: n + 1 }, (_, k) => ({
      ball: ball[Math.min(k, ball.length - 1)],
      field: fieldView.map((v) => endPos(view, b, sit, v.slot, k)),
    })),
    // 흐름에서 이어진 공격(4단계 뒤·GK 세이브 뒤)은 상대가 지금 자리에서 움직인다 (12/11: 경계에서 한 번에 블록 자리로 뛰던 것)
    sit === "attack" && !b.extras.from?.[sit],
  );
}

/** 상대가 우리 선수·공 위에 겹쳐 그려지지 않게 조금 비켜 선다 (붙어서 막는 느낌은 남긴다) */
export function keepApart(opp: Move[], ours: Move[], min = 16): Move[] {
  const placed: Move[] = [];
  return opp.map((o, i) => {
    if (i === 0) {
      // GK는 골문 앞에서 옆으로만 비킨다 (우리 선수 이름이 ✕에 가려지지 않게)
      const hit = ours.find((p) => Math.hypot(o.x - p.x, (o.y - p.y) * 1.5) < min * 0.8);
      const g = hit ? { x: Math.min(64, Math.max(36, hit.x + (o.x <= hit.x ? -min * 0.8 : min * 0.8))), y: o.y } : o;
      placed.push(g);
      return g;
    }
    let { x, y } = o;
    // 우리 선수·공, 그리고 먼저 선 상대(GK 포함)와도 겹치지 않게.
    // 한 명을 피하다 다른 선수 위로 갈 수 있어서 몇 번 다시 본다 (정현님 12/8: 이름이 가려지지 않게)
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const p of [...ours, ...placed]) {
        const dx = x - p.x;
        const dy = (y - p.y) * 1.5;
        const d = Math.hypot(dx, dy);
        if (d >= min - 0.01) continue;
        // 같은 자리면 상대 골문 쪽(위)으로 비킨다
        const [ux, uy] = d < 0.5 ? (p.y < 12 ? [1, 0] : [0, -1]) : [dx / d, dy / d];
        x = clampPct(p.x + ux * min);
        y = clampPct(p.y + (uy * min) / 1.5);
        moved = true;
      }
      if (!moved) break;
    }
    placed.push({ x, y });
    return { x, y };
  });
}

function oppMove(opp: Move[], ballAt: Move, sit: Situation): Move[] {
  let near = -1;
  let best = Infinity;
  opp.forEach((o, i) => {
    if (i === 0) return; // GK는 그대로
    const d = Math.hypot(o.x - ballAt.x, (o.y - ballAt.y) * 1.5);
    if (d < best) [best, near] = [d, i];
  });
  return opp.map((o, i) => {
    if (i === 0) return { x: clampPct(o.x + (ballAt.x - o.x) * 0.15), y: o.y };
    if (ourBall(sit)) {
      if (i === near) return { x: clampPct(o.x + (ballAt.x - o.x) * 0.7), y: clampPct(o.y + (ballAt.y - o.y) * 0.7 - 3) };
      return { x: clampPct(o.x + (ballAt.x - o.x) * 0.25), y: clampPct(o.y + (ballAt.y - o.y) * 0.12) };
    }
    if (i === near) return { x: clampPct(ballAt.x), y: clampPct(ballAt.y - 3) };
    return { x: o.x, y: clampPct(o.y + 4) };
  });
}

/** 상대 골문 가운데 (슛) */
export const GOAL: Move = { x: 50, y: 1 };

/** 상대 기본 배치: 같은 인원의 기본 포메이션을 뒤집어 놓는다. 우리가 공격이면 상대는 자기 진영에 모여 있다 */
export function autoOpp(players: number, sit: Situation): Move[] {
  return presetSpots(defaultFormation(players)).map((s) => {
    const x = 100 - s.x;
    let y = 100 - s.y;
    // 우리 공(공격·수비 전환 직전): 상대는 자기 진영에 모여 있다. 상대 공(수비·공격 전환 직전): 우리 진영으로 올라와 있다
    const ours = sit === "attack" || sit === "transition";
    if (s.slot !== 0) y = ours ? 8 + (y - 8) * 0.6 : Math.min(90, y + 12);
    // 우리 선수와 딱 겹치지 않게 살짝 비킨다
    return { x: clampPct(s.slot === 0 ? x : x + (x < 50 ? 7 : -7)), y: clampPct(y) };
  });
}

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
  /** 같은 자리를 함께 맡는 선수 이름 (첫 선수 name 다음) */
  more?: string[];
  me?: boolean;
  warn?: boolean; // 못 가요라고 답한 선수
};

type Preset = { label: string; hint: string; spots: [Position, number, number][] };

const GK: [Position, number, number] = ["GK", 50, 92];

/** 정현님 12/10: 작전판 인원은 5~11명 (감독·선수 화면 모두). DB 검사는 3~11 그대로, 운영에 5명 미만 판 없음 */
export const MIN_PLAYERS = 5;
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
  GK: ["빌드업 시작", "킥 길게", "GK도 나와 5:4로 공격"],
  FIXO: ["마지막 수비", "빌드업 시작", "뺏기면 먼저 복귀"],
  ALA: ["측면 넓게", "뒷공간 침투", "역압박 먼저"],
  PIVO: ["등지고 버티기", "세컨볼 따내기", "첫 압박"],
};
export const COMMON_ROLES = ["킥인 전담", "코너 키커", "상대 에이스 마크"];

/**
 * 포지션별 옵션 (정현님 12/4): 상황마다 어디서 어떻게 움직이고, 어떤 패스·드리블을 하나. 한 줄씩, 아마추어가 바로 따라 하게.
 * 우리 공(공격·공격 전환) = 움직임·패스·드리블, 상대 공(수비·수비 전환) = 움직임·막기·뺏으면.
 * 근거: FIFA Training Centre 풋살 (3-1 시스템의 피보 역할, 피보로 압박 넘기기, 마지막 1/3에서 피보 쓰기), FIFA 풋살 코칭 매뉴얼.
 */
export type PositionOption = { move: string; ball: string; extra: string };
export const POSITION_LABELS: Record<"ours" | "theirs", [string, string, string]> = {
  ours: ["움직임", "패스", "드리블"],
  theirs: ["움직임", "막기", "뺏으면"],
};
export const POSITION_GUIDE: Record<Position, Record<Situation, PositionOption>> = {
  GK: {
    attack: {
      move: "골문에서 한 걸음 나와 받을 각도를 만든다",
      ball: "가까운 픽소·아라에게 굴려 준다. 막히면 피보에게 길게",
      extra: "하지 않는다. 받으면 4초 안에 내준다",
    },
    defend: {
      move: "공 쪽으로 각을 좁혀 앞에 선다",
      ball: "1:1은 먼저 눕지 말고 끝까지 서서 막는다",
      extra: "잡으면 반대편 빈 선수에게 바로 던진다",
    },
    transition: { move: "골문 가운데로 바로 돌아간다", ball: "우리 수비가 모자라면 서서 시간을 끈다", extra: "잡으면 서두르지 말고 다시 세운다" },
    counter: { move: "앞으로 나와 던질 곳을 본다", ball: "앞쪽 빈 선수에게 바로 던진다 (첫 패스가 역습)", extra: "하지 않는다" },
  },
  FIXO: {
    attack: {
      move: "가운데 뒤, 늘 공보다 뒤에 남는다",
      ball: "측면 아라에게. 피보 앞이 비면 바로 피보에게",
      extra: "앞이 비면 가운데로 몰고 올라가 한 명을 끌어낸다",
    },
    defend: { move: "골문 앞 가운데를 지킨다", ball: "상대 피보 등 뒤에 붙어 돌아서지 못하게", extra: "뺏으면 측면으로 빨리 넘긴다" },
    transition: {
      move: "가장 먼저 가운데로 돌아간다",
      ball: "덤비지 말고 공 가진 사람 앞에서 늦춘다",
      extra: "뺏으면 안전하게 GK나 측면으로",
    },
    counter: {
      move: "공 뒤에 남아 다시 뺏길 때를 대비한다",
      ball: "앞으로 달리는 아라에게 첫 패스",
      extra: "앞이 비면 가운데로 몰고 간다",
    },
  },
  ALA: {
    attack: {
      move: "측면 줄에 넓게 서고, 패스하면 뒷공간으로 달린다",
      ball: "피보에게 넣거나 반대편 아라에게 넘긴다",
      extra: "측면 1:1이면 안쪽으로 치고 들어가 슛",
    },
    defend: {
      move: "측면 상대를 마크, 공 반대편이면 안쪽으로 좁힌다",
      ball: "안쪽 길을 막고 바깥으로 몬다",
      extra: "뺏으면 반대편 아라·피보를 보고 바로 앞으로",
    },
    transition: {
      move: "공 가까운 아라는 5초 압박, 반대 아라는 가운데로 복귀",
      ball: "공 가진 사람의 앞 패스 길을 막는다",
      extra: "다시 뺏으면 바로 슛이나 피보에게",
    },
    counter: { move: "측면으로 넓게 전력 질주", ball: "가운데 들어오는 선수에게 낮고 빠르게", extra: "앞이 비면 골문 쪽으로 몰고 간다" },
  },
  PIVO: {
    attack: {
      move: "상대 골문 앞에서 등지고 서고, 공 쪽으로 짧게 내려온다",
      ball: "등지고 받아 달려드는 아라에게 내준다",
      extra: "수비가 떨어져 있으면 돌아서서 슛",
    },
    defend: {
      move: "가장 앞에서 상대 픽소 쪽 패스 길을 막는다",
      ball: "공을 한쪽 측면으로 몬다 (첫 압박)",
      extra: "뺏으면 바로 슛이나 아라에게",
    },
    transition: { move: "공 가진 상대에게 가장 먼저 붙는다", ball: "앞으로 가는 패스 길을 막는다", extra: "뺏으면 바로 슛" },
    counter: { move: "가장 앞으로 달려 골문 앞에 선다", ball: "받아서 따라오는 아라에게 내준다", extra: "1:1이면 바로 슛까지" },
  },
};

export const MAX_BOARDS = 8;
export const QUARTERS = [1, 2, 3, 4];
export const quarterTitle = (q: number) => `${q}쿼터`;
/** 판 이름 고르기 (쿼터 판은 쿼터를 고르면 이름이 따라간다) */
export const BOARD_TITLES = ["기본", "킥인", "코너", "수비", "2조", "5:4"];

export function presetSpots(f: Formation, keep: Spot[] = []): Spot[] {
  return layout(f).map(([position, x, y], slot) => {
    const prev = keep.find((s) => s.slot === slot);
    return { slot, position, x, y, player_id: prev?.player_id ?? null, subs: prev?.subs ?? [], role: prev?.role ?? "", moves: [] };
  });
}

export function emptyBoard(title = "기본", players = DEFAULT_PLAYERS): Board {
  const f = defaultFormation(players);
  return { title, players, quarter: null, formation: f, note: "", visibility: "team", spots: presetSpots(f), extras: emptyExtras() };
}

export const clampPct = (v: number) => Math.round(Math.min(96, Math.max(4, v)));

/** 그릴 화살표: 자리 → 1번 → 2번 … 이어서 */
export function moveSegments(
  s: { x: number; y: number; moves?: Move[] | null; arrow_x?: number | null; arrow_y?: number | null },
  only?: Situation,
) {
  const all: Move[] = s.moves?.length ? s.moves : s.arrow_x != null && s.arrow_y != null ? [{ x: s.arrow_x, y: s.arrow_y }] : [];
  // 화살표는 선수 자리에서 출발하거나(위아래로 움직여 = 위·아래 화살표 둘), 앞 화살표 끝에서 이어진다 (정현님 12/4)
  return SITUATIONS.filter((t) => !only || t.key === only).flatMap((t) => {
    const pts = all.filter((m) => situationOf(m) === t.key);
    return pts
      .map((p, i) => {
        const from = p.chain && i > 0 ? pts[i - 1] : s;
        return { x: from.x, y: from.y, ax: p.x, ay: p.y, color: t.color, step: i + 1 };
      })
      .filter((a) => Math.abs(a.x - a.ax) + Math.abs(a.y - a.ay) > 0.5); // 제자리(그 단계엔 안 움직임)는 안 그린다
  });
}

/** DB의 moves(jsonb) + 예전 arrow_x/arrow_y → 움직임 목록 */
export function readMoves(moves: unknown, ax: number | null, ay: number | null): Move[] {
  const list = Array.isArray(moves)
    ? moves.filter((m): m is Move => !!m && typeof m.x === "number" && typeof m.y === "number").slice(0, MAX_MOVES_TOTAL)
    : [];
  if (list.length) return list.map((m) => ({ x: m.x, y: m.y, sit: situationOf(m), ...(m.chain ? { chain: true } : {}) }));
  return ax != null && ay != null ? [{ x: ax, y: ay }] : [];
}

// ----- 공·상대 -----
const readPts = (v: unknown, max: number): Move[] =>
  Array.isArray(v)
    ? v
        .filter((m): m is Move => !!m && typeof m.x === "number" && typeof m.y === "number")
        .slice(0, max)
        .map((m) => ({ x: clampPct(m.x), y: clampPct(m.y) }))
    : [];

/** DB의 extras(jsonb) → 공·상대·스타일. 모르는 값은 버린다 */
export function readExtras(v: unknown): Extras {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const bySit = (x: unknown, max: number): BySit => {
    const r = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
    const out: BySit = {};
    for (const t of SITUATIONS) {
      const pts = readPts(r[t.key], max);
      if (pts.length) out[t.key] = pts;
    }
    return out;
  };
  const sid = typeof o.style === "string" ? (COACH_MERGED[o.style] ?? o.style) : null;
  const style = sid && COACH_STYLES.some((c) => c.id === sid) ? sid : null;
  const f = o.forms && typeof o.forms === "object" ? (o.forms as Record<string, unknown>) : {};
  const sp = o.spacing && typeof o.spacing === "object" ? (o.spacing as Record<string, unknown>) : {};
  // 예전 저장값 narrow: {defend: true}
  const n = o.narrow && typeof o.narrow === "object" ? (o.narrow as Record<string, unknown>) : {};
  const forms: Extras["forms"] = {};
  const spacing: Extras["spacing"] = {};
  const c = o.cards && typeof o.cards === "object" ? (o.cards as Record<string, unknown>) : {};
  const cards: Extras["cards"] = {};
  for (const t of SITUATIONS) {
    const id = c[t.key];
    if (typeof id === "string" && id.length <= 40 && /^[\w-]+$/.test(id)) cards[t.key] = id;
  }
  for (const t of SITUATIONS) {
    const v = f[t.key];
    if (t.key === "defend" && typeof v === "string" && /^\d{1,2}(-\d{1,2}){0,3}$/.test(v)) forms[t.key] = v;
    if (t.key === "transition" || t.key === "counter") continue; // 전환은 간격을 따로 두지 않는다
    const v2 = sp[t.key] ?? (n[t.key] === true ? "narrow" : null);
    if (v2 === "narrow" || v2 === "wide") spacing[t.key] = v2;
  }
  const op = o.oppPath && typeof o.oppPath === "object" ? (o.oppPath as Record<string, unknown>) : {};
  const oppPath: Extras["oppPath"] = {};
  for (const t of SITUATIONS) {
    const steps = op[t.key];
    if (!Array.isArray(steps)) continue;
    const list = steps.slice(0, MAX_MOVES).map((st) => readPts(st, MAX_PLAYERS));
    if (list.length && list.every((l) => l.length)) oppPath[t.key] = list;
  }
  return {
    ball: bySit(o.ball, MAX_BALL),
    opp: bySit(o.opp, MAX_PLAYERS),
    style,
    forms,
    spacing,
    cards,
    oppPath,
    from: bySit(o.from, MAX_PLAYERS),
    prevPass: bySit(o.prevPass, 2),
  };
}

/** 패스 경로: 공 위치 → 다음 칸 → … (실선) */
export function passSegments(ball: Move[] = []) {
  return ball.slice(1).map((p, i) => ({ x: ball[i].x, y: ball[i].y, ax: p.x, ay: p.y }));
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


/**
 * 칸을 말로 (12/11 정현님: 판 아래 'D6·C3' 같은 칸 이름만으로는 바로 안 읽힌다).
 * 열: A = 왼쪽 측면, B·C = 가운데, D = 오른쪽 측면. 줄: 1 우리 골문 앞, 2 우리 진영, 3·4 하프라인 근처, 5 상대 진영, 6 상대 골문 앞
 */
export function placeWords(p: Move): string {
  const c = cellOf(p);
  const side = c.col === 0 ? "왼쪽 측면" : c.col === GRID_COLS - 1 ? "오른쪽 측면" : "가운데";
  const depth = c.row >= GRID_ROWS ? "상대 골문 앞" : c.row === GRID_ROWS - 1 ? "상대 진영" : c.row >= 3 ? "하프라인 근처" : c.row === 2 ? "우리 진영" : "우리 골문 앞";
  return `${side} ${depth}`;
}
/** 받침에 맞춘 '로/으로' (ㄹ 받침은 '로') */
export const toward = (w: string) => {
  const code = w.charCodeAt(w.length - 1) - 0xac00;
  const jong = code >= 0 && code < 11172 ? code % 28 : 0;
  return `${w}${jong === 0 || jong === 8 ? "로" : "으로"}`;
};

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
          attack: "빌드업 때 공을 받는 자리. 넓게 서서 GK·픽소의 짧은 패스를 받는다.",
          defend: "여기서 뺏기면 바로 위기. 무리한 드리블 말고 안전하게.",
        }
      : { title: t, attack: "GK가 짧게 시작하고 픽소가 뒤를 받친다.", defend: "골문 앞. 피보를 놓치지 말고 슈팅 각을 막는다." };
  if (c.row <= 4)
    return wide
      ? { title: t, attack: "2:2가 자주 생기는 곳. 오버래핑, 안으로 파고들기.", defend: "중간에서 기다리다가, 측면으로 온 공 가진 선수에게 바로 붙는다." }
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

// ----- 감독 스타일 -----
// 팀 방향은 감독이 정한다. 유명 감독의 축구를 '아마추어가 따라 할 수 있는 것'만 남겨 고르게 한다.
// 고른 스타일에 맞는 전술 카드만 먼저 보인다 (tags가 겹치는 카드).
// 근거: 시메오네·알론소는 pitch-note 프로 분석 1·2편(StatsBomb 오픈 데이터). 나머지는 널리 알려진 특징 요약
//       (Coaches' Voice, Premier League 4-4-2 해설, Irish Times 'Klopp·Guardiola 혼합' 등).
export type CardTag = "possession" | "press" | "block" | "counter" | "wide" | "direct";
export const TAG_LABEL: Record<CardTag, string> = {
  possession: "점유",
  press: "압박",
  block: "지키기",
  counter: "역습",
  wide: "측면",
  direct: "직선",
};

export type CoachStyle = {
  id: string;
  /** 축구 유형 이름. 칩·설명은 감독 이름 대신 이걸로 (정현님 12/9) */
  kind: string;
  /** 대표 감독 (한 줄로만 보여 준다) */
  coach: string;
  team: string;
  /** 한 줄 철학 */
  idea: string;
  /** 당시 팀 특징 하나 (분석 데이터가 있으면 숫자로) */
  teamNote: string;
  /** 이런 팀에 맞아요 (한 줄) */
  fits: string;
  /** 아마추어가 따라 할 것 하나 */
  amateur: string;
  tags: CardTag[];
  /** 우리 경기 컨셉: 상황마다 핵심 한 줄 (패턴보다 이걸 먼저 이해한다) */
  concept: Record<Situation, string>;
  /** 상황마다 추천 카드 종류 (앞에 있을수록 먼저) */
  recipe: Record<Situation, CardKind[]>;
  /** 추천 간격 (공격·수비) */
  spacing: { attack: Spacing; defend: Spacing };
  /** 전환에서 어떻게 하나 (감독별 3줄) */
  guide: { transition: string[]; counter: string[] };
  /**
   * 정현님 12/15: 유형 움직임이 막혀 기본 선택지로 풀 때의 현실적인 타협 한 줄 (실패가 아니라 철학의 우선순위).
   * 근거는 위 감독별 근거 자료, 문장은 [판단]
   */
  fallback: string;
};

/** 카드 종류. 인원마다 같은 종류가 있어서 감독 추천을 인원과 상관없이 고를 수 있다 */
export type CardKind = "build" | "wide" | "direct" | "block" | "press" | "5s" | "recover" | "counter" | "keep";

// 감독별 근거 (정현님 12/8: 공식·신뢰할 자료로 확인)
// - 시메오네: UEFA 퍼포먼스 인사이트(25 아틀레티코, 수비-미드 간격 8m, 깊게 뺏어도 공을 잃지 않기)
//   https://uefa.com/uefachampionsleague/news/0297-1d4cff4faf46-df5ce08baebd-1000--champions-league-performance-insights-how-clever-atletico
// - 알론소: Bundesliga.com 전술 분석(수비 5-2-3, 공 있을 때 4-2-3-1, 빠른 공격수에게 곧게)
//   https://www.bundesliga.com/en/bundesliga/news/tactics-how-xabi-alonso-s-bayer-leverkusen-neutralised-thomas-tuchel-s-bayern-munich-26233
// - 펩: Coaches' Voice 포지셔널 플레이(칸마다 한 명, 윙어가 넓게, 높은 곳에서 되찾기)
//   https://learning.coachesvoice.com/cv/positional-play-football-tactics-explained-guardiola-cruyff-manchester-city/
// - 클롭: 리버풀 공식(높은 곳 뺏기 240회, 되찾고 빠른 득점, 풀백이 보조 플레이메이커)
//   https://www.liverpoolfc.com/news/features/402474-liverpool-premier-league-champions-tactics
// - 무리뉴: 본인 설명(인테르 09/10 — 한 덩어리로 좁게 막고, 상대 측면이 비운 공간을 4~5명으로 역습)
//   https://www.calciomercato.com/en/news/mourinho-reveals-how-he-stopped-guardiola-and-messi-at-inter-86151
// - 퍼거슨: 프리미어리그 공식 4-4-2 해설(측면 미드가 수비 줄 바깥으로 돌아 크로스, 풀백은 늦게 오버랩, 중간 블록 뒤 빠른 역습)
//   https://www.premierleague.com/news/4243787
// - 안첼로티: Sky Sports(공 없을 때 좁고 단단하게는 양보 없음, 공 있을 때는 선수 창의성에 맡김)
//   https://www.skysports.com/football/news/11095/13144511/how-ancelotti-bucked-the-trend-to-become-europe-s-most-successful-coach
const ALL_COACH_STYLES: CoachStyle[] = [
  {
    id: "simeone",
    kind: "실리 축구",
    coach: "시메오네·무리뉴",
    team: "아틀레티코 15/16",
    idea: "적게 주고 먼저 넣기 (실리)",
    teamNote: "먼저 넣은 30경기 중 26경기 안 짐, 무실점 24/38 (StatsBomb 15/16 분석)",
    fits: "선수끼리 실력 차가 크고 실점이 많은 팀, 강한 상대를 자주 만나는 팀",
    amateur: "두 줄로 가운데를 닫고, 먼저 넣으면 지킨다",
    tags: ["block", "counter", "direct"],
    concept: {
      attack: "적은 패스로 빨리 앞으로. 세트피스로 한 골",
      defend: "두 줄로 가운데를 닫고 기다린다",
      transition: "뺏기면 먼저 우리 진영으로 돌아온다",
      counter: "뺏으면 바로 앞으로 길게",
    },
    recipe: { attack: ["direct", "wide"], defend: ["block"], transition: ["recover"], counter: ["counter"] },
    spacing: { attack: "normal", defend: "narrow" },
    guide: {
      transition: [
        "가장 가까운 한 명만 늦추고 나머지는 전력으로 복귀",
        "가운데부터 두 줄을 다시 세운다",
        "파울로 끊어야 하면 상대 진영에서",
      ],
      counter: ["뺏으면 첫 패스는 앞으로 길게", "공격수 둘이 바로 뒷공간으로", "나머지는 무리하게 올라가지 않는다"],
    },
    fallback: "앞이 막혔어요. 실리 축구도 이럴 땐 짧게 지키고 다음 기회를 봐요.",
  },
  {
    id: "alonso",
    kind: "압박형 점유 축구",
    coach: "알론소",
    team: "레버쿠젠 23/24",
    idea: "공을 갖고, 뺏기면 5초 안에 되찾기",
    teamNote: "뺏긴 뒤 5초 안 되찾기 27% (상대 팀들 21%), 되찾고 15초 안 슈팅 18% (23/24 분석)",
    fits: "기본 패스가 되고, 다 같이 5초는 뛸 체력이 있는 팀",
    amateur: "뺏긴 직후 5초만 가까운 2명이 바로 압박",
    tags: ["possession", "press", "wide"],
    concept: {
      attack: "짧게 돌리다 측면으로 벌리고 가운데로 들어간다",
      defend: "상대 진영부터 같이 누른다",
      transition: "뺏기면 5초 안에 그 자리에서 되찾는다",
      counter: "뺏으면 빠르고 넓게 달린다",
    },
    recipe: { attack: ["build", "wide"], defend: ["press"], transition: ["5s"], counter: ["counter"] },
    spacing: { attack: "wide", defend: "normal" },
    guide: {
      transition: ["가까운 2명이 5초 안에 공 가진 선수를 덮친다", "나머지는 패스길을 막을 자리로 좁힌다", "5초가 지나면 물러서 자리 잡기"],
      counter: ["뺏으면 측면이 먼저 넓게 달린다", "가운데로 한 번, 측면으로 한 번", "빠르게 안 되면 다시 짧게 돌리기"],
    },
    fallback: "곧게 갈 길이 막혔어요. 이럴 땐 한 번 뒤로 돌려 상대를 끌어낸 뒤 다시 앞을 봐요.",
  },
  {
    id: "pep",
    kind: "점유 축구",
    coach: "펩 과르디올라",
    team: "바르셀로나·맨시티",
    idea: "자리를 잘 잡아 공을 오래 지킨다 (점유)",
    teamNote: "17/18 맨시티: 리그 18연승, 첼시전 한 경기 패스 902개 성공 (FourFourTwo)",
    fits: "패스·볼 터치가 좋은 선수가 많고, 고정 멤버가 자주 모이는 팀",
    amateur: "같은 칸에 둘이 겹치지 않고, 공 가진 사람 옆에 두 명이 각을 만든다",
    tags: ["possession", "press"],
    concept: {
      attack: "칸마다 한 명. 짧게 주고 빈 사람을 찾는다",
      defend: "높이 올라가 상대 패스길을 막는다",
      transition: "뺏긴 자리에서 바로 되찾는다",
      counter: "뺏으면 서두르지 말고 먼저 공을 지킨다",
    },
    recipe: { attack: ["build"], defend: ["press"], transition: ["5s"], counter: ["keep"] },
    spacing: { attack: "wide", defend: "normal" },
    guide: {
      transition: [
        "뺏긴 자리 가까이 있던 선수들이 바로 되찾는다",
        "공 근처에 늘 2~3명이 가까이 서 있게",
        "못 뺏으면 파울로라도 역습을 끊는다",
      ],
      counter: ["서두르지 말고 옆 사람에게 먼저", "넓게 벌려 다시 공을 돌릴 자리 잡기", "빈 사람이 생기면 그때 앞으로"],
    },
    fallback: "앞으로 갈 칸이 막혔어요. 점유 축구는 이럴 때 서두르지 않고 옆·뒤로 돌리며 빈 칸을 기다려요.",
  },
  {
    id: "klopp",
    kind: "게겐프레싱",
    coach: "클롭",
    team: "도르트문트·리버풀",
    idea: "압박이 최고의 플레이메이커 (게겐프레싱)",
    teamNote: "19/20 리버풀: 상대 진영에서 뺏기 240번(전 시즌 195), 거기서 나온 슛 51번 (시즌 중반, LFC 분석)",
    fits: "젊고 많이 뛸 수 있는 팀, 교체 인원이 넉넉한 팀",
    amateur: "뺏긴 쪽 가까운 2명이 먼저 뛰고, 되찾으면 3번 패스 안에 슈팅",
    tags: ["press", "counter", "direct"],
    concept: {
      attack: "되찾으면 몇 번 안에 골문으로",
      defend: "다 같이 앞에서 덮친다",
      transition: "뺏기면 물러서지 않고 바로 압박",
      counter: "되찾으면 3번 패스 안에 슛",
    },
    recipe: { attack: ["direct"], defend: ["press"], transition: ["5s"], counter: ["counter"] },
    spacing: { attack: "normal", defend: "normal" },
    guide: {
      transition: ["물러서지 않고 그 자리에서 바로 압박", "공 쪽으로 다 같이 몰아 가둔다", "되찾으면 바로 골문으로"],
      counter: ["되찾으면 세 번 안에 슛", "가장 빠른 길로 곧게", "앞에 둘 이상이 같이 뛴다"],
    },
    fallback: "바로 찰 길이 막혔어요. 이럴 땐 짧게 풀고, 뺏기면 그 자리에서 바로 다시 뺏으러 가요.",
  },
  {
    id: "mourinho",
    kind: "실리 축구",
    coach: "무리뉴",
    team: "포르투·첼시·인테르",
    idea: "상대 장점을 막고 전환으로 이긴다",
    teamNote: "04/05 첼시: 38경기 15실점, 승점 95 (11v11)",
    fits: "상대마다 실력 차가 크고, 이기는 게 중요한 경기가 많은 팀",
    amateur: "상대 에이스 한 명만 정해 막고, 뺏으면 바로 앞으로",
    tags: ["block", "counter"],
    concept: {
      attack: "상대 약점 한 곳을 빠르게 찌른다",
      defend: "간격을 좁혀 상대 에이스를 막는다",
      transition: "뺏기면 먼저 자리부터 잡는다",
      counter: "뺏는 순간이 가장 좋은 공격 기회",
    },
    recipe: { attack: ["direct"], defend: ["block"], transition: ["recover"], counter: ["counter"] },
    spacing: { attack: "normal", defend: "narrow" },
    guide: {
      transition: ["뺏기면 먼저 자리부터: 가운데·골문 앞", "공 가진 선수는 한 명만 늦추기", "상대 에이스는 정해 둔 사람이 붙는다"],
      counter: ["뺏는 순간 상대가 가장 약하다. 바로 앞으로", "미리 정해 둔 한 명에게 길게", "두세 명만 공격하고 나머지는 지킨다"],
    },
    fallback: "역습할 길이 막혔어요. 이럴 땐 무리하지 않고 공을 지키며 공간이 생길 때까지 기다려요.",
  },
  {
    id: "ferguson",
    kind: "측면 축구",
    coach: "퍼거슨·안첼로티",
    team: "맨체스터 유나이티드",
    idea: "측면으로 빠르게, 끝까지 공격",
    teamNote:
      "98/99 챔스 결승 추가시간 2골로 역전. 다만 리그 90분 이후 결승골은 16번으로 리버풀(24)보다 적다 (PL 분석, '퍼기 타임'은 과장)",
    fits: "발 빠른 측면 선수가 있고, 끝까지 포기 안 하는 팀",
    amateur: "측면에 한 명은 늘 넓게, 마지막 5분은 앞으로",
    tags: ["wide", "counter", "direct"],
    concept: {
      attack: "측면으로 벌려 1:1과 크로스",
      defend: "두 줄로 누르거나, 중간에서 기다렸다 뺏으면 바로 역습",
      transition: "뺏기면 빠르게 돌아와 버틴다",
      counter: "뺏으면 측면이 빠르게 치고 나간다",
    },
    recipe: { attack: ["wide"], defend: ["block"], transition: ["recover"], counter: ["counter"] },
    spacing: { attack: "wide", defend: "normal" },
    guide: {
      transition: ["빠르게 돌아와 측면을 먼저 막는다", "가운데는 둘이 버틴다", "다시 뺏으면 바로 측면으로"],
      counter: ["뺏으면 측면 선수가 곧장 치고 나간다", "반대편은 골문 앞으로 같이 뛴다", "끝까지 크로스와 슛"],
    },
    fallback: "측면으로 돌아 나갈 길이 막혔어요. 이럴 땐 반대쪽으로 돌리거나 가운데로 짧게 풀어요.",
  },
  {
    id: "ancelotti",
    kind: "측면 축구",
    coach: "안첼로티",
    team: "밀란·레알 마드리드",
    idea: "선수에게 맞춘 단순한 틀",
    teamNote: "21/22 레알: 챔스 토너먼트에서 PSG·첼시·맨시티를 연달아 뒤집고 우승",
    fits: "선수마다 장점이 뚜렷하고, 매번 나오는 사람이 바뀌는 팀",
    amateur: "선수마다 잘하는 것 하나씩 역할로 적어 준다",
    tags: ["possession", "counter", "wide"],
    concept: {
      attack: "잘하는 선수에게 공을 모은다",
      defend: "단순하게 두 줄로 버틴다",
      transition: "급하게 쫓지 말고 자리부터",
      counter: "빠르게 갈 수 있으면 가고, 아니면 지킨다",
    },
    recipe: { attack: ["build", "wide"], defend: ["block"], transition: ["recover"], counter: ["counter", "keep"] },
    spacing: { attack: "normal", defend: "narrow" },
    guide: {
      transition: ["급하게 쫓지 말고 자리부터", "가장 가까운 한 명만 압박", "버티면 기회는 다시 온다"],
      counter: ["갈 수 있으면 빠르게, 아니면 지킨다", "잘하는 선수에게 먼저 공을 준다", "무리한 패스보다 공 지키기"],
    },
    fallback: "정해 둔 길이 막혔어요. 이럴 땐 선수가 보이는 대로 풀게 맡겨요.",
  },
];

/**
 * 정현님 12/8: 겹치는 감독 정리 → 5명. 무리뉴는 시메오네(좁게 막고 역습)와 같은 유형, 안첼로티는 판에 그릴 고유한 틀이 약해서 뺀다.
 * 예전에 저장된 판은 가장 가까운 감독으로 읽는다 (안첼로티 레알의 측면 1:1·안으로 치고 들어오기 → 퍼거슨형).
 */
export const COACH_MERGED: Record<string, string> = { mourinho: "simeone", ancelotti: "ferguson" };
/** 작전판에서 축구 유형을 고르면 window에 알리는 이벤트 (detail = 유형 id). 아래 세트피스 약속이 따라온다 */
export const STYLE_EVENT = "pitchnote:style";
/** 작전판 인원(GK 포함)·자리별 선수가 바뀌면 알리는 이벤트. 세트피스 판 인원·이름이 따라온다 */
export const PLAYERS_EVENT = "pitchnote:players";
export type SetPieceBoard = { label: string; players: number; spots: { position: string; name: string | null }[] };
/** 작전판 판마다(쿼터마다) 인원·선수 이름 → 세트피스 약속 쿼터 칩 (정현님 12/10) */
export type BoardPlayersEvent = { boards: SetPieceBoard[] };
export const COACH_STYLES: CoachStyle[] = ALL_COACH_STYLES.filter((c) => !(c.id in COACH_MERGED));
export const coachStyle = (id: string | null | undefined) => COACH_STYLES.find((c) => c.id === id) ?? null;

// ----- 전술 카드 -----
// 보편적인 전술을 판에 한 번에 그린다. 인원(4~11명)마다 따로. 8명 이상은 축구 기본형(측면·직선·블록·압박·전환)을 같은 틀로. 포메이션 + 지금 상황 화살표 + 공 경로 + 설명.
// 아마추어가 바로 할 수 있게 카드마다 움직이는 사람은 2~3명만.
// 근거: futsal.tech (3-1 공격·8자 로테이션, 하프코트 블록, Y 프레스), FIFA Training Centre (하이블록·프레스, 피보 활용),
//       The FA (2인 플레이), US Soccer·Soccer Coach Weekly (7인제 2-3-1), 6인제 2-2-1·2-1-2 (teamstats·renderfoot).
//       화살표는 칸 이름으로 적는다 (A~D 열, 1~6 줄). 자리 번호(slot)는 포메이션 배치 순서 (0 = GK, 뒤에서 앞, 왼쪽에서 오른쪽).
export type TacticCard = {
  id: string;
  name: string;
  /** GK 포함 인원 */
  players: number;
  sit: Situation;
  formation: Formation;
  tags: CardTag[];
  /** 언제 쓰나 (한 줄) */
  when: string;
  /** 작전 설명에 넣을 문장 */
  note: string;
  /** 자리 번호(slot) → 지나갈 칸 */
  paths: Record<number, string[]>;
  /** 공: 시작 칸 → 패스 받는 칸들 */
  ball?: string[];
  /** 카드 종류 (없으면 id로 정한다) */
  kind?: CardKind;
};

export const TACTIC_CARDS: TacticCard[] = [
  // ----- 4명 (GK + 3) -----
  {
    id: "t4-rotate",
    name: "삼각형 돌기",
    players: 4,
    sit: "attack",
    formation: "2-1",
    tags: ["possession"],
    when: "셋이 짧게 주고받을 수 있을 때",
    note: "패스한 사람이 삼각형의 다음 자리로 뛴다. 셋이 늘 삼각형을 유지.",
    paths: { 1: ["B4", "C5"], 3: ["D3"], 2: ["B2"] },
    ball: ["A2", "D3", "C5"],
  },
  {
    id: "t4-long",
    name: "앞으로 길게",
    players: 4,
    sit: "attack",
    formation: "2-1",
    tags: ["direct", "counter"],
    when: "앞 선수가 버텨 줄 수 있을 때",
    note: "뒤에서 앞 선수에게 바로 길게. 버티면 가까운 한 명만 따라 올라간다.",
    paths: { 1: ["B4"], 3: ["C6"] },
    ball: ["C1", "C6", "B4"],
  },
  {
    id: "t4-wide",
    name: "측면으로 벌려 크로스",
    players: 4,
    sit: "attack",
    formation: "1-2",
    tags: ["wide", "direct"],
    when: "앞 둘 중 측면 1:1이 되는 선수가 있을 때",
    note: "앞 둘이 양쪽으로 넓게. 한쪽이 측면 끝까지 가서 올리면 반대쪽이 골문 앞으로.",
    paths: { 2: ["A6"], 3: ["C6"] },
    ball: ["C2", "A6", "C6"],
  },
  {
    id: "t4-block",
    name: "골문 앞 지키기",
    players: 4,
    sit: "defend",
    formation: "2-1",
    tags: ["block"],
    when: "셋이면 공간이 넓다. 실점을 줄일 때",
    note: "앞 하나는 방향만 막고, 뒤 둘은 골문 앞 가운데를 지킨다.",
    paths: { 3: ["C4"], 1: ["B2"], 2: ["C2"] },
  },
  {
    id: "t4-man",
    name: "1:1 맨투맨 압박",
    players: 4,
    sit: "defend",
    formation: "1-2",
    tags: ["press"],
    when: "상대 진영에서 시작할 때, 체력이 남았을 때",
    note: "앞 둘이 각자 한 명씩, 뒤 하나가 남은 한 명과 뒷공간.",
    paths: { 2: ["B6"], 3: ["D6"], 1: ["C4"] },
  },
  {
    id: "t4-5s",
    name: "뺏긴 직후 5초 압박",
    players: 4,
    sit: "transition",
    formation: "2-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가장 가까운 한 명이 바로 압박, 나머지 둘은 가운데로 좁힌다.",
    paths: { 3: ["C6"], 2: ["C3"], 1: ["B2"] },
  },
  {
    id: "t4-counter",
    name: "뺏으면 바로 슈팅",
    players: 4,
    sit: "counter",
    formation: "2-1",
    tags: ["counter", "direct"],
    when: "공을 뺏은 바로 그때",
    note: "수비도 적다. 두 번 안에 슈팅, 한 명은 반드시 뒤에 남는다.",
    paths: { 3: ["C6"], 2: ["D4", "D5"] },
    ball: ["C2", "D4", "D5", "C6"],
  },

  // ----- 5명 (GK + 4, 풋살) -----
  {
    id: "parallel",
    name: "3-1 평행 침투",
    players: 5,
    sit: "attack",
    formation: "3-1",
    tags: ["possession", "wide"],
    when: "상대가 공 가진 선수를 세게 누르지 않을 때",
    note: "알라에게 주고 측면 따라 앞으로. 나머지는 한 칸씩 돌아 3-1을 지킨다.",
    paths: { 2: ["A4", "A5"], 1: ["A3"], 3: ["C3"] },
    ball: ["C2", "A3", "A5"],
  },
  {
    id: "eight",
    name: "3-1 8자 로테이션",
    players: 5,
    sit: "attack",
    formation: "3-1",
    tags: ["possession"],
    when: "처음 맞추는 로테이션. 단순하지만 읽히기 쉽다",
    note: "공 준 쪽으로 돌아 8자를 그린다. 픽소가 알라 자리로, 알라가 픽소 자리로.",
    paths: { 1: ["B4", "A3"], 2: ["B2"], 3: ["C2"] },
    ball: ["C2", "B2", "A3"],
  },
  {
    id: "pivot",
    name: "피보 내주기 + 침투",
    players: 5,
    sit: "attack",
    formation: "3-1",
    tags: ["direct", "counter"],
    when: "피보가 등지고 버틸 수 있을 때",
    note: "피보에게 넣고, 내주면 뒤로 들어간 알라가 마무리. 반대 알라는 먼 골대 쪽.",
    paths: { 4: ["C4"], 2: ["B5", "B6"], 3: ["D5"] },
    ball: ["C2", "C4", "B6"],
  },
  {
    id: "wide-cross",
    name: "측면 돌파 + 먼 골대",
    players: 5,
    sit: "attack",
    formation: "1-2-1",
    tags: ["wide", "direct"],
    when: "측면 1:1에 자신 있는 선수가 있을 때",
    note: "알라가 측면으로 끝까지, 피보는 가까운 골대, 반대 알라는 먼 골대로.",
    paths: { 2: ["A5", "A6"], 4: ["B6"], 3: ["D6"] },
    ball: ["C2", "A5", "A6", "D6"],
  },
  {
    id: "half-block",
    name: "하프코트 다이아몬드",
    players: 5,
    sit: "defend",
    formation: "1-2-1",
    tags: ["block"],
    when: "가장 흔한 수비. 실점을 줄이고 버틸 때",
    note: "하프라인 넘어오기 전엔 누르지 않는다. 앞·가운데 줄이 피보로 가는 길을 끊는다.",
    paths: { 4: ["B3"], 2: ["A2"], 3: ["D2"] },
  },
  {
    id: "y-press",
    name: "Y 전방 압박",
    players: 5,
    sit: "defend",
    formation: "1-2-1",
    tags: ["press"],
    when: "상대 GK 재시작·킥인처럼 상대 진영에서 시작할 때",
    note: "1번은 공 가진 선수, 2번은 알라→알라 패스길, 3번은 뒤에서 덮으며 '버텨'라고 외친다.",
    paths: { 4: ["C6"], 2: ["B5"], 1: ["C4"] },
  },
  {
    id: "counterpress",
    name: "뺏긴 직후 5초 압박",
    players: 5,
    sit: "transition",
    formation: "1-2-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫아 역습 길을 막는다.",
    paths: { 4: ["C6"], 2: ["B5"], 1: ["B3"] },
  },
  {
    id: "counter",
    name: "뺏으면 넓게 역습",
    players: 5,
    sit: "counter",
    formation: "1-2-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "뺏으면 바로 앞으로. 양쪽 알라가 넓게 벌려 2:1을 만든다.",
    paths: { 2: ["A4", "A5"], 3: ["D4", "D5"], 4: ["C6"] },
    ball: ["C2", "D4", "D5", "C6"],
  },

  // ----- 6명 (GK + 5) -----
  {
    id: "t6-overlap",
    name: "측면 오버래핑",
    players: 6,
    sit: "attack",
    formation: "2-2-1",
    tags: ["wide", "possession"],
    when: "측면에서 2:1을 만들고 싶을 때",
    note: "측면 미드에게 주고, 같은 쪽 수비가 바깥으로 돌아 올라간다. 공격수는 먼 골대.",
    paths: { 1: ["A3", "A5"], 3: ["B5"], 5: ["C6"] },
    ball: ["A2", "B5", "A5", "C6"],
  },
  {
    id: "t6-two",
    name: "투톱 엇갈려 뛰기",
    players: 6,
    sit: "attack",
    formation: "2-1-2",
    tags: ["direct", "counter"],
    when: "앞에 둘을 두고 빠르게 갈 때",
    note: "한 명은 받으러 내려오고 한 명은 뒷공간. 가운데 미드가 사이로 찔러 준다.",
    paths: { 4: ["B4"], 5: ["C6"], 3: ["C5"] },
    ball: ["A2", "B4", "C6"],
  },
  {
    id: "t6-mid",
    name: "2-2-1 중간에서 기다리기",
    players: 6,
    sit: "defend",
    formation: "2-2-1",
    tags: ["block"],
    when: "하프라인 근처에서 기다릴 때",
    note: "두 줄 간격을 좁게, 가운데부터 닫는다. 공격수는 상대 수비 사이 패스만 막는다.",
    paths: { 3: ["B3"], 4: ["C3"], 5: ["C4"] },
  },
  {
    id: "t6-high",
    name: "1-2-2 전방 압박",
    players: 6,
    sit: "defend",
    formation: "1-2-2",
    tags: ["press"],
    when: "상대 골킥·킥인처럼 상대 진영에서 시작할 때",
    note: "앞 둘이 상대 수비 둘에, 미드 둘이 다음 패스길, 뒤 하나가 뒷공간 정리.",
    paths: { 4: ["B6"], 5: ["C6"], 2: ["A5"], 3: ["D5"], 1: ["C3"] },
  },
  {
    id: "t6-5s",
    name: "뺏긴 직후 5초 압박",
    players: 6,
    sit: "transition",
    formation: "2-2-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데로 모여 역습 길을 막는다.",
    paths: { 5: ["C6"], 4: ["D5"], 1: ["B3"], 2: ["C2"] },
  },
  {
    id: "t6-counter",
    name: "뺏으면 넓게 역습",
    players: 6,
    sit: "counter",
    formation: "2-2-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "미드 둘이 측면으로 넓게, 공격수는 가운데 앞으로.",
    paths: { 3: ["A5", "A6"], 4: ["D5", "D6"], 5: ["C6"] },
    ball: ["C4", "A5", "A6", "C6"],
  },

  // ----- 7명 (GK + 6) -----
  {
    id: "t7-wide",
    name: "2-3-1 측면 넓게",
    players: 7,
    sit: "attack",
    formation: "2-3-1",
    tags: ["wide", "possession"],
    when: "상대 가운데가 촘촘할 때",
    note: "윙이 터치라인까지 넓게. 측면으로 보내고 크로스 때 공격수+반대 윙이 박스로.",
    paths: { 3: ["A5", "A6"], 6: ["C6"], 5: ["D5"] },
    ball: ["C4", "A5", "A6", "C6"],
  },
  {
    id: "t7-direct",
    name: "3-1-2 투톱에게 바로",
    players: 7,
    sit: "attack",
    formation: "3-1-2",
    tags: ["direct", "counter"],
    when: "수비를 안전하게 두고 빠르게 갈 때",
    note: "수비 셋이 안전하게, 투톱에게 바로 넣고 미드가 세컨볼을 줍는다.",
    paths: { 5: ["B6"], 6: ["C5"], 4: ["B5"] },
    ball: ["C2", "C5", "B6"],
  },
  {
    id: "t7-low",
    name: "3-2-1 내려서 지키기",
    players: 7,
    sit: "defend",
    formation: "3-2-1",
    tags: ["block"],
    when: "앞서 있을 때, 강한 상대일 때",
    note: "수비 셋이 골문 앞 폭을 지키고, 미드 둘이 그 앞을 막는다. 공격수는 가운데 패스만 막는다.",
    paths: { 4: ["B3"], 5: ["C3"], 6: ["C4"] },
  },
  {
    id: "t7-press",
    name: "2-3-1 전방 압박",
    players: 7,
    sit: "defend",
    formation: "2-3-1",
    tags: ["press"],
    when: "상대가 뒤에서 짧게 시작할 때",
    note: "공격수가 한쪽으로 몰고, 그쪽 윙이 측면을 덮는다. 가운데 미드는 다음 패스길.",
    paths: { 6: ["B6"], 3: ["A6"], 4: ["B5"], 5: ["C5"], 2: ["C3"] },
  },
  {
    id: "t7-5s",
    name: "뺏긴 직후 5초 압박",
    players: 7,
    sit: "transition",
    formation: "2-3-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫는다.",
    paths: { 6: ["C6"], 4: ["C5"], 5: ["D5"], 1: ["B3"] },
  },
  {
    id: "t7-counter",
    name: "뺏으면 넓게 역습",
    players: 7,
    sit: "counter",
    formation: "2-3-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "양쪽 윙이 넓게 뛰고 공격수는 가운데로.",
    paths: { 3: ["A5", "A6"], 5: ["D5", "D6"], 6: ["C6"] },
    ball: ["C4", "D5", "D6", "C6"],
  },

  // ----- 8명 (GK + 7) -----
  {
    id: "t8-wide",
    name: "3-3-1 측면 넓게",
    players: 8,
    sit: "attack",
    formation: "3-3-1",
    tags: ["wide", "possession"],
    when: "상대 가운데가 촘촘할 때",
    note: "측면 선수가 터치라인까지 넓게. 측면으로 보내고 크로스 때 공격수와 반대편이 골문 앞으로.",
    paths: { 4: ["A5", "A6"], 7: ["C6"], 6: ["D5"] },
    ball: ["C2", "A5", "A6", "C6"],
  },
  {
    id: "t8-direct",
    name: "2-3-2 앞으로 바로",
    players: 8,
    sit: "attack",
    formation: "2-3-2",
    tags: ["direct", "counter"],
    when: "수비를 안전하게 두고 빠르게 갈 때",
    note: "뒤에서 공격수에게 바로 넣고, 한 명은 뒷공간, 미드가 세컨볼을 줍는다.",
    paths: { 6: ["B6"], 7: ["C5"], 4: ["B5"] },
    ball: ["A2", "C5", "B6"],
  },
  {
    id: "t8-block",
    name: "3-3-1 두 줄 수비",
    players: 8,
    sit: "defend",
    formation: "3-3-1",
    tags: ["block"],
    when: "앞서 있을 때, 강한 상대일 때",
    note: "두 줄 간격을 좁게, 가운데부터 닫는다. 공격수는 가운데 패스만 막는다.",
    paths: { 4: ["B3"], 6: ["C3"], 7: ["C4"] },
  },
  {
    id: "t8-press",
    name: "3-3-1 전방 압박",
    players: 8,
    sit: "defend",
    formation: "3-3-1",
    tags: ["press"],
    when: "상대가 뒤에서 짧게 시작할 때",
    note: "공격수가 한쪽으로 몰고 그쪽 측면이 덮는다. 가운데는 다음 패스길을 막는다.",
    paths: { 7: ["C6"], 4: ["A6"], 6: ["D6"], 5: ["C5"] },
  },
  {
    id: "t8-5s",
    name: "뺏긴 직후 5초 압박",
    players: 8,
    sit: "transition",
    formation: "3-3-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫는다.",
    paths: { 7: ["C6"], 5: ["C5"], 6: ["D5"] },
  },
  {
    id: "t8-counter",
    name: "뺏으면 넓게 역습",
    players: 8,
    sit: "counter",
    formation: "3-3-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "양쪽 측면이 넓게 뛰고 공격수는 가운데로.",
    paths: { 4: ["A5", "A6"], 6: ["D5", "D6"], 7: ["C6"] },
    ball: ["C4", "D5", "D6", "C6"],
  },

  // ----- 9명 (GK + 8) -----
  {
    id: "t9-wide",
    name: "3-4-1 측면 넓게",
    players: 9,
    sit: "attack",
    formation: "3-4-1",
    tags: ["wide", "possession"],
    when: "상대 가운데가 촘촘할 때",
    note: "측면 선수가 터치라인까지 넓게. 측면으로 보내고 크로스 때 공격수와 반대편이 골문 앞으로.",
    paths: { 4: ["A5", "A6"], 8: ["C6"], 7: ["D5"] },
    ball: ["C2", "A5", "A6", "C6"],
  },
  {
    id: "t9-direct",
    name: "3-3-2 앞으로 바로",
    players: 9,
    sit: "attack",
    formation: "3-3-2",
    tags: ["direct", "counter"],
    when: "수비를 안전하게 두고 빠르게 갈 때",
    note: "뒤에서 공격수에게 바로 넣고, 한 명은 뒷공간, 미드가 세컨볼을 줍는다.",
    paths: { 7: ["B6"], 8: ["C5"], 5: ["B5"] },
    ball: ["C2", "C5", "B6"],
  },
  {
    id: "t9-block",
    name: "4-3-1 두 줄 수비",
    players: 9,
    sit: "defend",
    formation: "4-3-1",
    tags: ["block"],
    when: "앞서 있을 때, 강한 상대일 때",
    note: "두 줄 간격을 좁게, 가운데부터 닫는다. 공격수는 가운데 패스만 막는다.",
    paths: { 5: ["B3"], 7: ["C3"], 8: ["C4"] },
  },
  {
    id: "t9-press",
    name: "3-4-1 전방 압박",
    players: 9,
    sit: "defend",
    formation: "3-4-1",
    tags: ["press"],
    when: "상대가 뒤에서 짧게 시작할 때",
    note: "공격수가 한쪽으로 몰고 그쪽 측면이 덮는다. 가운데는 다음 패스길을 막는다.",
    paths: { 8: ["C6"], 4: ["A6"], 7: ["D6"], 6: ["C5"] },
  },
  {
    id: "t9-5s",
    name: "뺏긴 직후 5초 압박",
    players: 9,
    sit: "transition",
    formation: "3-4-1",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫는다.",
    paths: { 8: ["C6"], 6: ["C5"], 5: ["B5"] },
  },
  {
    id: "t9-counter",
    name: "뺏으면 넓게 역습",
    players: 9,
    sit: "counter",
    formation: "3-4-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "양쪽 측면이 넓게 뛰고 공격수는 가운데로.",
    paths: { 4: ["A5", "A6"], 7: ["D5", "D6"], 8: ["C6"] },
    ball: ["C4", "D5", "D6", "C6"],
  },

  // ----- 10명 (GK + 9) -----
  {
    id: "t10-wide",
    name: "3-4-2 측면 넓게",
    players: 10,
    sit: "attack",
    formation: "3-4-2",
    tags: ["wide", "possession"],
    when: "상대 가운데가 촘촘할 때",
    note: "측면 선수가 터치라인까지 넓게. 측면으로 보내고 크로스 때 공격수와 반대편이 골문 앞으로.",
    paths: { 4: ["A5", "A6"], 8: ["B6"], 9: ["C6"] },
    ball: ["C2", "A5", "A6", "B6"],
  },
  {
    id: "t10-direct",
    name: "4-3-2 앞으로 바로",
    players: 10,
    sit: "attack",
    formation: "4-3-2",
    tags: ["direct", "counter"],
    when: "수비를 안전하게 두고 빠르게 갈 때",
    note: "뒤에서 공격수에게 바로 넣고, 한 명은 뒷공간, 미드가 세컨볼을 줍는다.",
    paths: { 8: ["B6"], 9: ["C5"], 6: ["B5"] },
    ball: ["B2", "C5", "B6"],
  },
  {
    id: "t10-block",
    name: "4-4-1 두 줄 수비",
    players: 10,
    sit: "defend",
    formation: "4-4-1",
    tags: ["block"],
    when: "앞서 있을 때, 강한 상대일 때",
    note: "두 줄 간격을 좁게, 가운데부터 닫는다. 공격수는 가운데 패스만 막는다.",
    paths: { 6: ["B3"], 7: ["C3"], 9: ["C4"] },
  },
  {
    id: "t10-press",
    name: "3-3-3 전방 압박",
    players: 10,
    sit: "defend",
    formation: "3-3-3",
    tags: ["press"],
    when: "상대가 뒤에서 짧게 시작할 때",
    note: "공격수가 한쪽으로 몰고 그쪽 측면이 덮는다. 가운데는 다음 패스길을 막는다.",
    paths: { 8: ["C6"], 7: ["A6"], 9: ["D6"], 5: ["C5"] },
  },
  {
    id: "t10-5s",
    name: "뺏긴 직후 5초 압박",
    players: 10,
    sit: "transition",
    formation: "3-4-2",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫는다.",
    paths: { 8: ["B6"], 9: ["C6"], 6: ["B5"] },
  },
  {
    id: "t10-counter",
    name: "뺏으면 넓게 역습",
    players: 10,
    sit: "counter",
    formation: "4-4-1",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "양쪽 측면이 넓게 뛰고 공격수는 가운데로.",
    paths: { 5: ["A5", "A6"], 8: ["D5", "D6"], 9: ["C6"] },
    ball: ["B4", "D5", "D6", "C6"],
  },

  // ----- 11명 (GK + 10) -----
  {
    id: "t11-wide",
    name: "4-3-3 측면 넓게",
    players: 11,
    sit: "attack",
    formation: "4-3-3",
    tags: ["wide", "possession"],
    when: "상대 가운데가 촘촘할 때",
    note: "측면 선수가 터치라인까지 넓게. 측면으로 보내고 크로스 때 공격수와 반대편이 골문 앞으로.",
    paths: { 1: ["A3", "A4"], 8: ["A6"], 9: ["C6"], 10: ["D6"] },
    ball: ["B2", "A4", "A6", "C6"],
  },
  {
    id: "t11-direct",
    name: "4-4-2 앞으로 바로",
    players: 11,
    sit: "attack",
    formation: "4-4-2",
    tags: ["direct", "counter"],
    when: "수비를 안전하게 두고 빠르게 갈 때",
    note: "뒤에서 공격수에게 바로 넣고, 한 명은 뒷공간, 미드가 세컨볼을 줍는다.",
    paths: { 9: ["B6"], 10: ["C5"], 6: ["B5"] },
    ball: ["B2", "C5", "B6"],
  },
  {
    id: "t11-block",
    name: "4-4-2 두 줄 수비",
    players: 11,
    sit: "defend",
    formation: "4-4-2",
    tags: ["block"],
    when: "앞서 있을 때, 강한 상대일 때",
    note: "두 줄 간격을 좁게, 가운데부터 닫는다. 공격수는 가운데 패스만 막는다.",
    paths: { 6: ["B3"], 7: ["C3"], 9: ["B4"], 10: ["C4"] },
  },
  {
    id: "t11-press",
    name: "4-3-3 전방 압박",
    players: 11,
    sit: "defend",
    formation: "4-3-3",
    tags: ["press"],
    when: "상대가 뒤에서 짧게 시작할 때",
    note: "공격수가 한쪽으로 몰고 그쪽 측면이 덮는다. 가운데는 다음 패스길을 막는다.",
    paths: { 9: ["C6"], 8: ["A6"], 10: ["D6"], 6: ["C5"] },
  },
  {
    id: "t11-5s",
    name: "뺏긴 직후 5초 압박",
    players: 11,
    sit: "transition",
    formation: "4-3-3",
    tags: ["press"],
    when: "공을 뺏긴 바로 그때",
    note: "가까운 2명이 바로 압박, 나머지는 가운데를 닫는다.",
    paths: { 9: ["C6"], 6: ["C5"], 5: ["B4"] },
  },
  {
    id: "t11-counter",
    name: "뺏으면 넓게 역습",
    players: 11,
    sit: "counter",
    formation: "4-4-2",
    tags: ["counter"],
    when: "공을 뺏은 바로 그때",
    note: "양쪽 측면이 넓게 뛰고 공격수는 가운데로.",
    paths: { 5: ["A5", "A6"], 8: ["D5", "D6"], 9: ["B6"], 10: ["C6"] },
    ball: ["B4", "A5", "A6", "B6"],
  },
];

const KIND_BY_ID: Record<string, CardKind> = {
  "t4-rotate": "build",
  "t4-long": "direct",
  "t4-block": "block",
  "t4-man": "press",
  parallel: "wide",
  eight: "build",
  pivot: "direct",
  "wide-cross": "wide",
  "half-block": "block",
  "y-press": "press",
  counterpress: "5s",
  counter: "counter",
  "t6-overlap": "wide",
  "t6-two": "direct",
  "t6-mid": "block",
  "t6-high": "press",
  "t7-low": "block",
};
export function kindOf(c: TacticCard): CardKind {
  if (c.kind) return c.kind;
  if (KIND_BY_ID[c.id]) return KIND_BY_ID[c.id];
  const suf = c.id.split("-").pop() as string;
  return (["wide", "direct", "block", "press", "5s", "counter"].includes(suf) ? suf : "build") as CardKind;
}

/**
 * 인원마다 같은 종류를 채워 넣는 카드: 공 지키며 빌드업(6명 이상), 뺏기면 먼저 복귀, 뺏으면 먼저 지키기.
 * 그 인원 기본 포메이션 자리에서 칸 이름을 계산해 만든다.
 */
function generatedCards(): TacticCard[] {
  const out: TacticCard[] = [];
  for (let n = 4; n <= MAX_PLAYERS; n++) {
    const f = defaultFormation(n);
    const field = presetSpots(f).filter((s) => s.slot !== 0);
    const cell = (s: { x: number; y: number }) => cellAt(s.x, s.y);
    const nm = (col: number, row: number) => cellCenterName(Math.min(3, Math.max(0, col)), Math.min(6, Math.max(1, row)));
    const front = field.reduce((a, b) => (b.y < a.y ? b : a));
    const back = field.reduce((a, b) => (b.y > a.y ? b : a));
    const wideOnes = field.filter((s) => s.slot !== front.slot && s.slot !== back.slot && (s.x < 30 || s.x > 70)).slice(0, 2);
    if (n >= 6) {
      const w = wideOnes[0];
      const paths: Record<number, string[]> = { [front.slot]: [nm(cell(front).col, cell(front).row - 1)] };
      if (w) paths[w.slot] = [nm(cell(w).col, cell(w).row + 1)];
      out.push({
        id: `t${n}-build`,
        kind: "build",
        name: "짧게 돌리며 빈 사람 찾기",
        players: n,
        sit: "attack",
        formation: f,
        tags: ["possession"],
        when: "상대가 세게 누르지 않을 때",
        note: "뒤에서 짧게 시작. 앞 선수가 한 칸 내려와 받고, 받으면 바로 옆·앞의 빈 사람에게.",
        paths,
        ball: [cell(back).name, ...(w ? [nm(cell(w).col, cell(w).row + 1)] : []), nm(cell(front).col, cell(front).row - 1)],
      });
    }
    // 뺏기면 먼저 복귀: 가장 앞 선수는 그 자리에서 앞을 막고(움직임 없음), 다음 셋이 우리 진영 쪽으로 내려온다
    const rec: Record<number, string[]> = {};
    [...field]
      .sort((a, b) => a.y - b.y)
      .slice(1)
      .filter((s) => cell(s).row >= 2)
      .slice(0, 3)
      .forEach((s) => (rec[s.slot] = [nm(cell(s).col, cell(s).row - (cell(s).row >= 3 ? 2 : 1))]));
    out.push({
      id: `t${n}-recover`,
      kind: "recover",
      name: "뺏기면 먼저 복귀",
      players: n,
      sit: "transition",
      formation: f,
      tags: ["block"],
      when: "상대 역습이 빠르거나 우리 수가 적을 때",
      note: "공 가까운 한 명은 앞을 막아 늦추고, 나머지는 우리 진영 가운데로 먼저 돌아온다.",
      paths: rec,
    });
    // 뺏으면 먼저 지키기: 앞쪽 둘이 한 칸 내려와(가운데면 바깥으로) 받을 각을 만든다
    const keep: Record<number, string[]> = {};
    const offer = [...field].sort((a, b) => a.y - b.y).slice(0, 2);
    for (const s of offer) {
      const c = cell(s);
      keep[s.slot] = [nm(c.col === 1 ? 0 : c.col === 2 ? 3 : c.col, Math.max(1, c.row - 1))];
    }
    out.push({
      id: `t${n}-keep`,
      kind: "keep",
      name: "뺏으면 먼저 지키기",
      players: n,
      sit: "counter",
      formation: f,
      tags: ["possession"],
      when: "앞이 막혀 있거나 지쳐 있을 때",
      note: "서두르지 말고 옆·뒤로 주며 공을 지킨다. 양쪽이 벌려 받을 각을 만든다.",
      paths: keep,
      ball: [cell(back).name, keep[offer[0].slot][0]],
    });
  }
  return out;
}
const cellCenterName = (col: number, row: number) => `${"ABCD"[col]}${row}`;

let ALL_CARDS: TacticCard[] | null = null;
export const allCards = () => (ALL_CARDS ??= [...TACTIC_CARDS, ...generatedCards()]);

/** 이 판(인원·상황)에 맞는 카드. 감독을 골랐으면 그 감독 추천 종류를 먼저, 나머지는 '다른 전술' */
export function cardsFor(players: number, sit: Situation, styleId?: string | null) {
  const all = allCards().filter((c) => c.players === players && c.sit === sit);
  const st = coachStyle(styleId);
  if (!st) return { picks: all, others: [] as TacticCard[] };
  const order = st.recipe[sit];
  const picks = all.filter((c) => order.includes(kindOf(c))).sort((a, b) => order.indexOf(kindOf(a)) - order.indexOf(kindOf(b)));
  return { picks, others: all.filter((c) => !picks.includes(c)) };
}

const cellFromName = (n: string): Cell => {
  const col = "ABCD".indexOf(n[0]);
  const row = Number(n.slice(1));
  return { col, row, name: n };
};
const at = (n: string) => cellCenter(cellFromName(n));

/** 칸에 우리 선수가 있으면 그 선수 자리로 (공이 사람 발밑에 가게), 없으면 칸 가운데 */
export function snapToSpot(spots: { x: number; y: number }[], c: Cell): Move {
  const s = spots.find((p) => cellAt(p.x, p.y).name === c.name);
  return s ? { x: s.x, y: s.y } : cellCenter(c);
}

/** 전술 카드를 판에 그린다: 그 상황 포메이션·화살표·공을 카드 것으로, 상대가 없으면 기본 배치로. 다른 상황은 그대로 */
export function applyTacticCard(b: Board, card: TacticCard): Board {
  const fits = formationFits(card.formation, b.players);
  // 전환 카드는 포메이션을 바꾸지 않는다 (공격·수비 자리에서 시작)
  const next = fits && !isTransition(card.sit) && formOf(b, card.sit) !== card.formation ? withFormation(b, card.sit, card.formation) : b;
  const view = placeFor(next.spots, next.formation, next.extras, card.sit);
  const ball = { ...next.extras.ball };
  if (card.ball?.length) ball[card.sit] = card.ball.map((n) => snapToSpot(view, cellFromName(n)));
  else delete ball[card.sit];
  const opp = { ...next.extras.opp };
  if (!opp[card.sit]?.length) opp[card.sit] = autoOpp(b.players, card.sit);
  return {
    ...next,
    note: next.note.trim() ? next.note : card.note,
    extras: { ...next.extras, ball, opp, cards: { ...next.extras.cards, [card.sit]: card.id } },
    spots: next.spots.map((s) => {
      const keep = s.moves.filter((m) => situationOf(m) !== card.sit);
      // 카드 경로는 이어진 움직임 (첫 칸은 자리에서, 다음 칸부터 이어서)
      const path = (card.paths[s.slot] ?? []).map((n, i) => ({ ...at(n), sit: card.sit, ...(i ? { chain: true } : {}) }));
      return { ...s, moves: [...keep, ...path] };
    }),
  };
}

/**
 * 감독 스타일대로 판을 한 번에 채운다 (정현님 12/4): 상황마다 추천 카드(포메이션·움직임·공·상대) + 공격·수비 간격.
 * 선수 배치와 역할은 그대로. 되돌리기로 취소할 수 있다.
 */
export function applyCoachStyle(b: Board, styleId: string): Board {
  const st = coachStyle(styleId);
  if (!st) return { ...b, extras: { ...b.extras, style: null } };
  let next: Board = { ...b, extras: { ...b.extras, style: st.id, spacing: { attack: st.spacing.attack, defend: st.spacing.defend } } };
  for (const t of SITUATIONS) {
    const pick = cardsFor(b.players, t.key, st.id).picks[0];
    if (pick) next = applyTacticCard({ ...next, extras: { ...next.extras, opp: { ...next.extras.opp, [t.key]: [] } } }, pick);
  }
  // 간격 '보통'은 저장하지 않는다
  const spacing = { ...next.extras.spacing };
  for (const k of ["attack", "defend"] as const) if (spacing[k] === "normal") delete spacing[k];
  return { ...next, extras: { ...next.extras, spacing } };
}

// ----- 선택해서 만들기 (정현님 12/4) -----
// 공 가진 선수가 패스·드리블·슛 중 하나를 고르면 한 단계가 생긴다. 다른 선수는 포지션마다 추천 오프더볼이 자동으로 붙고, 눌러서 바꿀 수 있다.
// 저장은 지금과 같은 움직임(moves)·공(ball) 그대로라서 ◀ ▶ 단계 보기·카드와 섞어 쓸 수 있다.

export type OffBall = { key: string; label: string; to: Move };
export type BallChoice = { kind: "pass"; slot: number; to: Move } | { kind: "dribble"; label: string; to: Move } | { kind: "shot" };

const near = (a: Move, b: Move) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1;
const shiftCell = (c: Cell, dc: number, dr: number): Cell | null => {
  const col = c.col + dc;
  const row = c.row + dr;
  if (col < 0 || col >= GRID_COLS || row < 1 || row > GRID_ROWS) return null;
  return { col, row, name: `${"ABCD"[col]}${row}` };
};
/** 가운데 쪽으로 한 칸 (A·B → 오른쪽, C·D → 왼쪽) */
const inward = (c: Cell) => (c.col < GRID_COLS / 2 ? 1 : -1);

/** 오프더볼 선택지: 포지션 × 지금 자리 × 공 위치. 첫 번째가 추천 */
export function offBallOptions(pos: Position, p: Move, ball?: Move): OffBall[] {
  const c = cellAt(p.x, p.y);
  const bc = ball ? cellAt(ball.x, ball.y) : null;
  const opt = (key: string, label: string, cell: Cell | null): OffBall | null => (cell ? { key, label, to: cellCenter(cell) } : null);
  const stay = (label: string): OffBall => ({ key: "stay", label, to: { x: p.x, y: p.y } });
  const toBall = bc ? Math.sign(bc.col - c.col) : 0;
  let list: (OffBall | null)[];
  if (pos === "ALA") {
    const run = opt("run", "뒷공간 침투", shiftCell(c, 0, 2) ?? shiftCell(c, 0, 1));
    const inside = opt("in", "안쪽으로 들어가기", shiftCell(c, inward(c), 1) ?? shiftCell(c, inward(c), 0));
    const wide =
      c.col !== 0 && c.col !== GRID_COLS - 1 ? opt("wide", "넓게 벌리기", { ...c, col: inward(c) > 0 ? 0 : GRID_COLS - 1 }) : null;
    // 이미 앞(5·6줄)에 있으면 서서 받는 게 먼저
    list = c.row >= 5 ? [stay("그대로 서기"), inside, wide] : [run, inside, wide, stay("그대로 서기")];
  } else if (pos === "PIVO") {
    const short = opt("short", "짧게 내려오기", shiftCell(c, toBall, -1));
    const spin = opt("spin", "반대로 돌아 뛰기", shiftCell(c, -toBall || inward(c), 1) ?? shiftCell(c, -toBall || inward(c), 0));
    // 공이 멀리 뒤에 있고 피보가 앞에 있을 때만 내려온다
    list = bc && c.row >= 5 && bc.row <= 3 ? [short, stay("등지고 버티기"), spin] : [stay("등지고 버티기"), spin, short];
  } else if (pos === "FIXO") {
    const up = opt("up", "따라 올라가기", shiftCell(c, 0, 1));
    const mid = opt("mid", "가운데로", shiftCell(c, c.col <= 1 ? 1 - c.col : 2 - c.col, 0));
    // 공이 두 줄 넘게 앞에 있으면 따라 올라가 받쳐 준다 (그래도 공보다 뒤)
    list = bc && bc.row - c.row >= 2 ? [up, stay("공 뒤에 남기"), mid] : [stay("공 뒤에 남기"), up, mid];
  } else list = [stay("골문 지키기")];
  const out: OffBall[] = [];
  for (const o of list) if (o && !out.some((x) => cellName(x.to) === cellName(o.to))) out.push(o);
  return out;
}

/** 공 가진 선수의 드리블 선택지 (앞 · 안쪽 · 바깥) */
export function dribbleOptions(p: Move): { label: string; to: Move }[] {
  const c = cellAt(p.x, p.y);
  const out = [
    { label: "앞으로", cell: shiftCell(c, 0, 1) },
    { label: "안쪽으로", cell: shiftCell(c, inward(c), 1) },
    { label: "바깥으로", cell: shiftCell(c, -inward(c), 1) },
  ];
  // 맨 앞줄이면 옆으로 (골문 쪽 가운데로)
  if (c.row === GRID_ROWS) out.push({ label: "골문 쪽으로", cell: c.col === 1 || c.col === 2 ? null : shiftCell(c, inward(c), 0) });
  return out.filter((o): o is { label: string; cell: Cell } => !!o.cell).map((o) => ({ label: o.label, to: cellCenter(o.cell) }));
}

/** 슛 거리: 상대 진영 (공 칸 4줄 이상) */
/**
 * 슛을 고를 수 있는 자리 (12/11 정현님: 하프라인 근처에서도 슛이 떴다. 예전엔 y 45 = 골문에서 18m 안이면 다 슛).
 * 근거: 인도네시아 풋살 리그 슛 분석 — 골이 된 슛 평균 5.3m, 안 된 슛 11.4m
 *   https://dialnet.unirioja.es/descarga/articulo/9021577.pdf
 *   FA 여자 풋살 WC 2025 분석 — 골 45%가 가운데 반원(6m) 안 https://community.thefa.com/coaching/b/insights-analysis-blogs/posts/what-can-futsal-teach-us-about-goalscoring
 * → 골문에서 12m 안(풋살), 그리고 끝줄 가까운 측면 구석(각도 없음)은 뺀다 [판단: 12m·각도]
 * 7·9·11명은 축구장이라 더 길다: 골은 대부분 페널티 박스(16.5m) 안 → 박스 앞 아크까지(9명 20m·11명 22m) [판단]. 경기장 크기는 대한축구협회 유소년 기준 근사 [판단]
 */
const FIELD_M = (n: number) => (n <= 6 ? { w: 20, l: 40, r: 12 } : n <= 7 ? { w: 35, l: 55, r: 16 } : n <= 9 ? { w: 50, l: 70, r: 20 } : { w: 68, l: 105, r: 22 });
export const canShoot = (p: Move, n = 5) => {
  const f = FIELD_M(n);
  const dx = (Math.abs(p.x - 50) * f.w) / 100;
  const dy = (p.y * f.l) / 100;
  return Math.hypot(dx, dy) <= f.r && dx <= dy * 1.5 + f.w * 0.15;
};

/** 지금까지 만든 단계 수 (움직임·저장된 공 기준. 자동 슛은 빼고) */
export function builtSteps(b: Board, sit: Situation) {
  const ball = b.extras.ball[sit] ?? [];
  return Math.max(0, ...b.spots.map((s) => s.moves.filter((m) => situationOf(m) === sit).length), ball.length - 1);
}

/** 단계 n이 끝났을 때 자리 (그 상황 시작 자리 = view) */
export function endPos(view: { slot: number; x: number; y: number }[], b: Board, sit: Situation, slot: number, n: number): Move {
  const ms = b.spots[slot].moves.filter((m) => situationOf(m) === sit);
  const v = view.find((x) => x.slot === slot)!;
  return n === 0 || !ms.length ? { x: v.x, y: v.y } : ms[Math.min(n, ms.length) - 1];
}

/** 지금 공 가진 선수: 마지막 공 위치에 서 있는 선수 */
export function ballHolder(view: { slot: number; x: number; y: number }[], b: Board, sit: Situation): number | null {
  const ball = b.extras.ball[sit] ?? [];
  const last = ball.at(-1);
  if (!last || last.y <= 4) return null;
  const n = builtSteps(b, sit);
  return b.spots.find((s) => near(endPos(view, b, sit, s.slot, n), last))?.slot ?? null;
}

/** 처음 공 가진 선수를 정한다 (그 상황 움직임·공을 비우고 시작) */
export function startBuild(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[], slot: number): Board {
  const v = view.find((x) => x.slot === slot)!;
  return {
    ...b,
    extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [{ x: v.x, y: v.y }] }, cards: { ...b.extras.cards, [sit]: undefined } },
    spots: b.spots.map((s) => ({ ...s, moves: s.moves.filter((m) => situationOf(m) !== sit) })),
  };
}

/**
 * 공 가진 선수의 선택으로 한 단계를 더한다. 다른 선수는 추천 오프더볼(또는 고른 것)로 움직인다.
 * 패스는 받는 선수가 이번 단계에 도착하는 곳으로 간다 (침투하는 선수에게 앞으로 찔러 주기).
 */
export function addBuildStep(
  b: Board,
  sit: Situation,
  view: { slot: number; x: number; y: number }[],
  choice: BallChoice,
  picks: Record<number, string> = {},
): Board {
  const holder = ballHolder(view, b, sit);
  const n = builtSteps(b, sit);
  const ball = [...(b.extras.ball[sit] ?? [])];
  if (holder == null || !ball.length) return b;
  if (choice.kind === "shot") return { ...b, extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [...ball, { x: 50, y: 4 }] } } };
  if (n >= MAX_MOVES || ball.length > MAX_BALL - 2) return b;
  const cur = ball.at(-1)!;
  const nextOf = (s: Spot): Move => {
    const p = endPos(view, b, sit, s.slot, n);
    if (s.slot === holder) return choice.kind === "dribble" ? choice.to : p;
    const opts = offBallOptions(s.position, p, cur);
    return (opts.find((o) => o.key === picks[s.slot]) ?? opts[0]).to;
  };
  const next = new Map(b.spots.map((s) => [s.slot, nextOf(s)]));
  const to = choice.kind === "pass" ? next.get(choice.slot)! : choice.to;
  // 받는 선수와 다른 선수가 같은 칸이면 다른 선수는 그대로 선다
  for (const s of b.spots)
    if (s.slot !== holder && (choice.kind !== "pass" || s.slot !== choice.slot) && cellName(next.get(s.slot)!) === cellName(to))
      next.set(s.slot, endPos(view, b, sit, s.slot, n));
  while (ball.length < n + 1) ball.push(ball.at(-1)!);
  return {
    ...b,
    extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [...ball, to] }, cards: { ...b.extras.cards, [sit]: undefined } },
    spots: b.spots.map((s) => {
      const keep = s.moves.filter((m) => situationOf(m) !== sit);
      const mine = s.moves.filter((m) => situationOf(m) === sit);
      // 단계 수를 맞춘다: 안 움직인 단계는 제자리
      while (mine.length < n) mine.push({ ...endPos(view, b, sit, s.slot, mine.length), sit, ...(mine.length ? { chain: true } : {}) });
      const t = next.get(s.slot)!;
      return { ...s, moves: [...keep, ...mine, { x: t.x, y: t.y, sit, ...(n > 0 ? { chain: true } : {}) }] };
    }),
  };
}

/** 이번 단계에서 바꾼 한 선수의 오프더볼: 마지막 단계 그 선수 움직임만 고친다 (받는 선수면 공도 따라간다) */
export function changeOffBall(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[], slot: number, to: Move): Board {
  const n = builtSteps(b, sit);
  if (n === 0) return b;
  const ball = [...(b.extras.ball[sit] ?? [])];
  const before = endPos(view, b, sit, slot, n);
  if (ball.length === n + 1 && near(ball[n], before)) ball[n] = to;
  return {
    ...b,
    extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: ball } },
    spots: b.spots.map((s) => {
      if (s.slot !== slot) return s;
      const keep = s.moves.filter((m) => situationOf(m) !== sit);
      const mine = s.moves.filter((m) => situationOf(m) === sit);
      if (mine.length !== n) return s;
      return { ...s, moves: [...keep, ...mine.slice(0, -1), { ...mine[n - 1], x: to.x, y: to.y }] };
    }),
  };
}

// ----- 선택지 = 실제 풋살 2~3인 움직임 (정현님 12/4: 감독 개성이 보이게, 더 자연스럽게) -----
// 근거: The FA 풋살 2인 움직임(대각 패스+직선 침투, 직선 패스+대각 침투, 벽패스, 오버랩, 패스하고 따라가기)·3인 움직임(3번째 선수 침투),
// FIFA Training Centre (평행·대각 패스와 삼각형, 같은 공간에 두 명이 들어가지 않기, 피보로 넣고 내주기).

export type MoveKey =
  | "short"
  | "diag"
  | "straight"
  | "wall"
  | "follow"
  | "overlap"
  | "pivot3"
  | "long"
  | "switch"
  | "reset"
  | "carry"
  | "cut"
  | "farpost"
  | "shot";

export type BuildOption = {
  key: MoveKey;
  name: string;
  /** 어떻게: 한 줄 */
  how: string;
  /** 공이 가는 곳 (슛이면 골문) */
  ball: Move;
  /** 이번 단계에 움직이는 선수 → 도착 칸 (안 적힌 선수는 제자리, 픽소는 공을 받쳐 준다) */
  moves: Record<number, Move>;
  receiver: number | null;
  /** 길에 상대가 서 있어 끊길 자리 (12/11 정현님: 막힌 길도 빼지 않고 '끊길 위험'으로 보여 준다. 고르면 그냥 연결) */
  risk?: Move;
};

/**
 * 감독마다 즐겨 쓰는 움직임 (앞일수록 그 감독다운 것). 조사한 팀 특징에서:
 * 시메오네 = 적게 주고 빨리 (피보에게 길게, 측면 크로스, 직선 침투) · 알론소 = 윙백 오버랩·3번째 선수 · 펩 = 짧게 주고 따라가 삼각형, 막히면 뒤로·반대로 ·
 * 클롭 = 빠른 수직 (직선 패스+대각 침투, 피보에 넣고 3번째) · 무리뉴 = 안전하게, 기회면 운반·반대 전환 역습 · 퍼거슨 = 측면 돌파와 먼 포스트 · 안첼로티 = 개인 기술(1:1)과 벽패스
 */
export const COACH_MOVES: Record<string, MoveKey[]> = {
  simeone: ["long", "farpost", "diag", "carry"],
  // 12/8 추가: 알론소 carry(비르츠가 미드 사이 공간으로 몰고 감, Bundesliga.com), 퍼거슨 carry(측면 1:1 돌파, PL 4-4-2 해설), 안첼로티 reset(역습이 안 되면 지킨다)
  alonso: ["overlap", "pivot3", "diag", "switch", "short", "carry"],
  // 12/11: 펩 윙어는 넓게 서서 1:1 (Coaches' Voice 포지셔널 플레이). 측면 끝까지 가서 슛 각도가 없을 때 안쪽으로 파고든다
  pep: ["short", "wall", "follow", "reset", "switch", "cut"],
  klopp: ["straight", "pivot3", "diag", "carry"],
  mourinho: ["short", "reset", "carry", "switch", "long"],
  ferguson: ["overlap", "farpost", "cut", "switch", "diag", "carry"],
  ancelotti: ["cut", "wall", "diag", "carry", "reset"],
};

/** 이 감독다운 움직임인가 */
export const isCoachMove = (styleId: string | null | undefined, k: MoveKey) => !!styleId && (COACH_MOVES[styleId] ?? []).includes(k);

const cellOf = (m: Move) => cellAt(m.x, m.y);
const at2 = (c: Cell | null) => (c ? cellCenter(c) : null);
const cellAtCR = (col: number, row: number): Cell | null =>
  col < 0 || col >= GRID_COLS || row < 1 || row > GRID_ROWS ? null : { col, row, name: `${"ABCD"[col]}${row}` };

/** 공 가진 선수 기준 선택지. 감독 스타일이 있으면 그 감독다운 것을 앞으로 */
export function buildOptions(
  b: Board,
  sit: Situation,
  view: { slot: number; x: number; y: number }[],
  styleId?: string | null,
): BuildOption[] {
  const holder = ballHolder(view, b, sit);
  if (holder == null) return [];
  const n = builtSteps(b, sit);
  const pos = new Map(b.spots.map((s) => [s.slot, endPos(view, b, sit, s.slot, n)]));
  const hp = pos.get(holder)!;
  const H = cellOf(hp);
  const hIsGK = holder === 0;
  const field = b.spots.filter((s) => s.slot !== 0 && s.slot !== holder);
  const c = (slot: number) => cellOf(pos.get(slot)!);
  const dist = (a: Cell, z: Cell) => Math.abs(a.col - z.col) + Math.abs(a.row - z.row);
  const used = new Set([...pos.values()].map((p) => cellOf(p).name));
  const free = (cl: Cell | null) => !!cl && !used.has(cl.name);
  // 드리블은 상대가 서 있는 칸으로 들고 가지 않는다 (상대 GK·수비 위로 몰고 가는 그림 막기)
  // 12/11: 상대 자리는 화면과 같은 자리(oppNowFor). 예전엔 시작 자리(oppAt)라 움직인 ✕ 위로 지나갔다
  const opps = oppNowFor(b, sit, view);
  const oppCells = new Set(opps.map((p) => cellOf(p).name));
  const open = (cl: Cell | null) => free(cl) && !oppCells.has(cl!.name);
  // 땅볼 패스·드리블 길 한가운데 상대가 서 있으면 그 길은 없다 (롱킥·슛은 띄우니 뺀다). [판단] 6·0.12~0.9
  // 길 한가운데(0.12~0.9)에서 가장 가까운 상대까지 거리
  const laneHit = (a: Move, z: Move) => {
    const vx = z.x - a.x;
    const vy = (z.y - a.y) * 1.5;
    const L = vx * vx + vy * vy;
    let g = 99;
    let at: Move | null = null;
    if (L < 36) return { g, at };
    for (const o of opps) {
      const wx = o.x - a.x;
      const wy = (o.y - a.y) * 1.5;
      const t = (vx * wx + vy * wy) / L;
      const d = Math.hypot(wx - t * vx, wy - t * vy);
      if (t > 0.12 && t < 0.9 && d < g) {
        g = d;
        at = { x: o.x, y: o.y };
      }
    }
    return { g, at };
  };
  const laneGap = (a: Move, z: Move) => laneHit(a, z).g;
  const laneBlocked = (a: Move, z: Move) => laneGap(a, z) < 6;
  // 12/11: 한 단계에 뛸 수 있는 거리 (수비 34와 같게). 대각 침투 등에서 하프라인 아래에서 상대 GK 옆까지 한 번에 뛰던 것
  const RUN = 34;
  const capRun = (slot: number, t: Move): Move => {
    const f = pos.get(slot)!;
    const dd = Math.hypot(t.x - f.x, (t.y - f.y) * 1.5);
    return dd <= RUN ? t : { x: clampPct(f.x + ((t.x - f.x) * RUN) / dd), y: clampPct(f.y + ((t.y - f.y) * RUN) / dd) };
  };
  // 뛰어 들어간 자리가 제자리에 있는 동료와 겹치면 옆으로 비켜 선다 (12/11: 3번째 선수가 피보 위에 겹쳐 이름이 가려졌다)
  const clear = (slot: number, t: Move, moving: Set<number>): Move => {
    const still = [...pos.entries()].filter(([k]) => k !== slot && !moving.has(k)).map(([, m]) => m);
    const hit = still.find((m) => Math.hypot(t.x - m.x, (t.y - m.y) * 1.5) < 14);
    if (!hit) return t;
    const dx = t.x >= hit.x ? 1 : -1;
    const side = { x: clampPct(hit.x + dx * 15), y: t.y };
    return still.some((m) => Math.hypot(side.x - m.x, (side.y - m.y) * 1.5) < 14) ? { x: clampPct(hit.x - dx * 15), y: t.y } : side;
  };
  const out: BuildOption[] = [];
  // 길이 막혀 뺀 선택지 (다 막혔을 때 가장 덜 막힌 하나는 남긴다)
  const blocked: { o: BuildOption; gap: number }[] = [];
  // 넣었으면 true. 막혀서 못 넣으면 false → 대각·직선 침투는 다음 동료로 다시 찾는다 (12/11: 첫 동료 길이 막히면 그 유형 선택지가 통째로 사라져 실리 축구에 펩 선택지만 뜨던 것)
  const add = (o: Omit<BuildOption, "ball"> & { ball: Move | null }): boolean => {
    if (!o.ball) return false;
    if (out.some((x) => x.key === o.key)) return false;
    const moving = new Set(Object.keys(o.moves).map(Number));
    const moves = Object.fromEntries(Object.entries(o.moves).map(([k, m]) => [k, clear(Number(k), capRun(Number(k), m), moving)]));
    // 받는 사람이 이번 단계에 움직이면 공은 그 사람이 도착하는 곳으로 (공이 혼자 남지 않게)
    const ball = o.receiver != null && moves[o.receiver] ? moves[o.receiver] : o.ball;
    const opt = { ...o, moves, ball } as BuildOption;
    if (o.key !== "long" && o.key !== "shot" && laneBlocked(hp, ball)) {
      const hit = laneHit(hp, ball);
      blocked.push({ o: { ...opt, risk: hit.at ?? ball }, gap: hit.g });
      return false;
    }
    out.push(opt);
    return true;
  };
  const ahead = field.filter((s) => c(s.slot).row >= H.row);
  const byNear = (a: Spot, z: Spot) => dist(c(a.slot), H) - dist(c(z.slot), H);
  const side = H.col < GRID_COLS / 2 ? 0 : GRID_COLS - 1;
  const pivot = field.find((s) => s.position === "PIVO" && c(s.slot).row > H.row);

  // GK·뒤에서 짧게: 가장 가까운 동료에게 굴려 준다
  // 12/8: GK만. 받는 사람은 옆·앞으로 한 칸 빠져 앞을 보고 받는다 (FA 풋살 원칙 '늘 동료의 선택지가 되게, 공간을 비우고 채운다')
  //   https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal
  if (hIsGK) {
    const t = [...field].filter((s) => c(s.slot).row >= H.row).sort(byNear)[0];
    if (t) {
      const tc = c(t.slot);
      const out = [cellAtCR(tc.col === 1 ? 0 : tc.col === 2 ? 3 : tc.col, tc.row), cellAtCR(tc.col, tc.row + 1)].find((cl) => free(cl));
      const to = out ? cellCenter(out) : pos.get(t.slot)!;
      add({
        key: "short",
        name: "짧게 굴려 주기",
        how: "가까운 동료가 옆으로 빠져 앞을 보고 받는다. 거기로 짧게 굴린다",
        ball: to,
        moves: out ? { [t.slot]: to } : {},
        receiver: t.slot,
      });
    }
  }
  // 대각 패스 + 직선 침투: 다른 레인 동료가 앞으로 곧게 뛰고, 그 앞에 대각으로 넣는다
  for (const t of [...ahead].filter((s) => c(s.slot).col !== H.col).sort(byNear)) {
    const run = cellAtCR(c(t.slot).col, Math.min(GRID_ROWS, c(t.slot).row + 2));
    if (run && run.row > c(t.slot).row && free(run)) {
      const to = cellCenter(run);
      if (
        add({
          key: "diag",
          name: "대각 패스 + 직선 침투",
          how: "동료가 라인 따라 곧게 뛰고, 그 앞으로 대각 패스",
          ball: to,
          moves: { [t.slot]: to },
          receiver: t.slot,
        })
      )
        break;
    }
  }
  // 직선 패스 + 대각 침투: 동료가 내 레인 앞으로 대각으로 파고들고, 나는 곧게 찔러 준다
  if (!hIsGK)
    for (const t of field.filter((s) => c(s.slot).col !== H.col).sort(byNear)) {
      const run = cellAtCR(H.col, Math.min(GRID_ROWS, Math.max(H.row + 2, c(t.slot).row + 1)));
      if (run && free(run)) {
        const to = cellCenter(run);
        if (
          add({
            key: "straight",
            name: "직선 패스 + 대각 침투",
            how: "동료가 내 앞쪽으로 대각으로 파고들고, 나는 곧게 찔러 준다",
            ball: to,
            moves: { [t.slot]: to },
            receiver: t.slot,
          })
        )
          break;
      }
    }
  // 벽패스 (2:1): 옆·앞 가까운 동료에게 주고 수비 뒤로 달려 돌려받는다
  let wallCell: Cell | null = null;
  if (!hIsGK) {
    const t = [...ahead].sort(byNear)[0];
    // 12/8: 픽소는 주고 한 칸만 올라간다 (상대 골 앞까지 가면 뒤가 빈다. FA '균형 유지')
    const holderIsFixo = b.spots.find((s) => s.slot === holder)?.position === "FIXO";
    const run = cellAtCR(H.col, Math.min(holderIsFixo ? GRID_ROWS - 2 : GRID_ROWS, H.row + (holderIsFixo ? 1 : 2)));
    if (t && run && run.row > H.row && free(run) && dist(c(t.slot), H) <= 2 && (wallCell = run))
      add({
        key: "wall",
        name: "벽패스 (주고 뛰기)",
        how: "가까운 동료에게 주고 바로 수비 뒤로 뛴다. 다음 단계에 돌려받기",
        ball: pos.get(t.slot)!,
        moves: { [holder]: cellCenter(run) },
        receiver: t.slot,
      });
  }
  // 패스하고 따라가기: 주고 받은 사람 뒤 대각으로 가서 다시 받을 각도를 만든다 (삼각형)
  if (!hIsGK) {
    const t = [...ahead].sort(byNear)[0];
    if (t) {
      const tc = c(t.slot);
      // 12/11: 받은 사람 한 줄 뒤로 가면 옆 동료에게 줄 때 내가 뒤로 물러났다 (뒤로 12 넘게 7천여 장면) → 내 줄보다 뒤로는 안 간다.
      //   패스하고 새 패스 길로 움직인다(앞·옆). 그 자리가 내 칸이면 받은 사람 옆 칸으로 [판단]
      const sc = tc.col + (H.col < tc.col ? -1 : H.col > tc.col ? 1 : inward(tc));
      // 12/16 정현님: 벽패스와 같은 칸(내 앞 수비 뒤)으로 가면 두 선택지가 똑같았다 → 벽패스 칸은 빼고, 받은 동료 바로 뒤 칸도 후보 (받쳐 주는 각도) [판단]
      const sup =
        [cellAtCR(sc, Math.max(H.row, tc.row - 1)), cellAtCR(sc, Math.max(H.row, tc.row)), cellAtCR(tc.col, Math.max(H.row, tc.row - 1))].find(
          (cl) => cl && free(cl) && cl.name !== H.name && cl.name !== tc.name && cl.name !== wallCell?.name,
        ) ?? null;
      if (sup)
        add({
          key: "follow",
          name: "패스하고 따라가기",
          how: "주고 받은 동료 뒤 대각으로 따라가 다시 받을 삼각형을 만든다",
          ball: pos.get(t.slot)!,
          moves: { [holder]: cellCenter(sup) },
          receiver: t.slot,
        });
    }
  }
  // 오버랩: 같은 쪽 측면 동료에게 주고 그 바깥으로 돌아 뛴다 (동료는 안쪽으로)
  if (!hIsGK) {
    const t = field.find((s) => c(s.slot).col === side && c(s.slot).row >= H.row);
    if (t) {
      const tc = c(t.slot);
      const outRun = cellAtCR(side, Math.min(GRID_ROWS, tc.row + 1));
      const tIn = cellAtCR(tc.col + inward(tc), tc.row);
      if (outRun && tIn && free(outRun) && outRun.name !== tc.name)
        add({
          key: "overlap",
          name: "오버랩",
          how: "측면 동료에게 주고 그 바깥으로 돌아 뛴다. 동료는 안쪽으로 몰고 들어간다",
          ball: pos.get(t.slot)!,
          moves: { [holder]: cellCenter(outRun), [t.slot]: cellCenter(tIn) },
          receiver: t.slot,
        });
    }
  }
  // 피보에게 넣고 3번째 침투: 피보가 등지고 받고, 아라가 피보 옆으로 파고든다 (다음 단계에 내주기)
  if (pivot) {
    const pc = c(pivot.slot);
    const third = field
      .filter((s) => s.slot !== pivot.slot && s.position === "ALA")
      .sort((a, z) => dist(c(a.slot), pc) - dist(c(z.slot), pc))[0];
    if (third) {
      const tc = c(third.slot);
      const run = cellAtCR(pc.col + (tc.col <= pc.col ? -1 : 1), Math.min(GRID_ROWS, pc.row + 1));
      if (run && free(run))
        add({
          key: "pivot3",
          name: "피보에게 넣고 3번째 침투",
          how: "피보가 등지고 받는 사이 아라가 피보 옆으로 파고든다. 다음 단계에 내주기",
          ball: pos.get(pivot.slot)!,
          moves: { [third.slot]: cellCenter(run) },
          receiver: pivot.slot,
        });
    }
  }
  // 피보에게 길게: 우리 진영(1~3줄)에서 한 번에. 아라들은 세컨볼 자리로 한 줄 올라간다
  // 12/11: 1·2줄만이라 하프라인 근처 픽소가 공을 잡으면 실리 축구다운 선택지가 없었다 [판단: 하프라인까지는 롱볼 거리]
  // 12/11 정현님 '이거 실리 맞아?': 피보가 둘이면 첫 피보로 가서 반대편 피보에게 상대 셋을 가로질러 찼다.
  //   길이 트인 피보(상대가 길에서 먼), 같으면 가까운 피보에게
  const longTo = field
    .filter((s) => s.position === "PIVO" && c(s.slot).row > H.row + 1)
    .map((s) => ({ s, gap: Math.min(6, laneGap(hp, pos.get(s.slot)!)), d: dist(c(s.slot), H) }))
    .sort((a, z) => z.gap - a.gap || a.d - z.d)[0]?.s;
  if (longTo && H.row <= 3) {
    const pivot = longTo;
    const moves: Record<number, Move> = {};
    for (const s of field)
      if (s.position === "ALA") {
        const up = cellAtCR(c(s.slot).col, c(s.slot).row + 1);
        if (up && free(up)) moves[s.slot] = cellCenter(up);
      }
    add({
      key: "long",
      name: "피보에게 길게",
      how: "뒤에서 한 번에 피보에게. 아라는 한 줄 올라가 세컨볼을 노린다",
      ball: pos.get(pivot.slot)!,
      moves,
      receiver: pivot.slot,
    });
  }
  let switchFallback: Spot | null = null;
  // 반대 전환: 반대편 측면 동료에게 길게 (그쪽은 비어 있다), 받는 사람은 한 줄 올라가며 받는다
  if (!hIsGK) {
    // 12/8: 반대 '측면'(A↔D)으로만. FIFA '한쪽으로 끌어당긴 뒤 반대 측면의 빈 공간으로'
    //   https://fifatrainingcentre.com/en/game/game-analysis/in-possession/switch-of-play.php
    const farCol = H.col < GRID_COLS / 2 ? GRID_COLS - 1 : 0;
    // 방금 반대 전환으로 받았으면 바로 다시 전환하지 않는다 (핑퐁 방지)
    // 상황이 막 넘어왔으면 넘어오기 직전 패스로 본다 (12/8: 전환 두 번 연속 29건)
    const bp0 = b.extras.ball[sit] ?? [];
    const bp = bp0.length >= 2 ? bp0 : (b.extras.prevPass?.[sit] ?? []);
    const prev = bp.length >= 2 ? [cellOf(bp[bp.length - 2]), cellOf(bp[bp.length - 1])] : null;
    // 직전 패스가 반대쪽 절반에서 측면 끝으로 온 것도 전환으로 본다
    const justSwitched =
      !!prev && (prev[1].col === 0 || prev[1].col === GRID_COLS - 1) && prev[0].col < GRID_COLS / 2 !== prev[1].col < GRID_COLS / 2;
    // 12/11: 상대 골문 앞까지 와서 반대편 한참 뒤 동료에게 길게 돌리던 것 → 한 줄 넘게 뒤에 있는 동료에게는 전환하지 않는다 [판단]
    const far = field.filter((s) => c(s.slot).col === farCol).sort((a, z) => c(z.slot).row - c(a.slot).row);
    switchFallback = far[0] && !justSwitched ? far[0] : null;
    const t = far.filter((s) => c(s.slot).row >= H.row - 1)[0];
    if (t && !justSwitched) {
      const up = cellAtCR(c(t.slot).col, Math.min(GRID_ROWS - 1, c(t.slot).row + 1));
      const to = up && free(up) ? cellCenter(up) : pos.get(t.slot)!;
      add({
        key: "switch",
        name: "반대 전환",
        how: "공 쪽에 몰린 수비를 두고 반대편으로 길게. 받는 사람은 올라가며 받는다",
        ball: to,
        moves: up && free(up) ? { [t.slot]: to } : {},
        receiver: t.slot,
      });
    }
  }
  // 뒤로 돌리기: 막히면 픽소·GK에게 돌려 다시 시작 (점유)
  if (!hIsGK) {
    // 12/8: GK는 이번 공격에서 이미 공을 내줬으면 다시 받지 않는다 (풋살 Law 12: 자기 진영에서 동료가 일부러 준 공을 GK가 다시 만지면 간접 프리킥)
    //   https://www.thefa.com/football-rules-governance/lawsandrules/laws/futsal/law-12---fouls-and-misconduct
    const gp = pos.get(0);
    const gkHadIt = !!gp && (b.extras.ball[sit] ?? []).some((p) => Math.hypot(p.x - gp.x, p.y - gp.y) < 6);
    const t = b.spots
      .filter((s) => s.slot !== holder && c(s.slot).row < H.row && !(s.slot === 0 && gkHadIt))
      .sort((a, z) => c(z.slot).row - c(a.slot).row)[0];
    if (t)
      add({
        key: "reset",
        name: "뒤로 돌리기",
        how: "앞이 막히면 뒤로 돌려 빈 쪽을 다시 찾는다",
        ball: pos.get(t.slot)!,
        moves: {},
        receiver: t.slot,
      });
  }
  // 드리블 운반: 앞이 비면 몰고 올라간다 (GK는 하지 않는다)
  if (!hIsGK) {
    const run = cellAtCR(H.col, Math.min(GRID_ROWS, H.row + (H.row <= 3 ? 2 : 1)));
    if (run && run.row > H.row && open(run))
      add({
        key: "carry",
        name: "몰고 올라가기",
        how: "앞이 비면 공을 몰고 올라가 수비 한 명을 끌어낸다",
        ball: cellCenter(run),
        moves: { [holder]: cellCenter(run) },
        receiver: holder,
      });
  }
  // 1:1 안쪽으로: 측면에서 안쪽으로 치고 들어가 슛 각도. 반대편은 먼 포스트로
  if ((H.col === 0 || H.col === GRID_COLS - 1) && H.row >= 3) {
    const inC = cellAtCR(H.col + inward(H), Math.min(GRID_ROWS, H.row + 1));
    if (inC && free(inC)) {
      const moves: Record<number, Move> = { [holder]: cellCenter(inC) };
      // 먼 포스트는 슛이 도착할 때 같이 도착해야 한다 → 먼 포스트에 가장 가까운 앞쪽 선수(대개 피보). 픽소는 뒤에 남는다.
      // 반대편 아라가 뒤에 있으면 끝까지 뛰지 않고 한 줄만 올라와 흘러나온 공을 노린다 (정현님 12/8)
      // 근거: FIFA 25 여자 풋살 월드컵 '좋은 피보는 리바운드를 예측하고 박스와 먼 포스트를 책임진다'
      //   https://www.fifatrainingcentre.com/en/game/tournaments/ffwwc/2025/the-pivot-a-teams-focal-point-for-progression.php
      // 리바운드 훈련 '세 번째 선수는 슛이 도착할 때 먼 포스트에 도착' https://sportsessionplanner.com/s/0kff/3-Player-weave.html
      const fpCell = cellAtCR(H.col < GRID_COLS / 2 ? 2 : 1, GRID_ROWS);
      const fp = at2(fpCell);
      const distFp = (s: Spot) => (fp ? Math.hypot(pos.get(s.slot)!.x - fp.x, pos.get(s.slot)!.y - fp.y) : 99);
      const runner = field
        .filter((s) => s.slot !== holder && s.position !== "FIXO" && Math.abs(c(s.slot).col - H.col) >= 1 && c(s.slot).row >= GRID_ROWS - 2)
        .sort((a, z) => distFp(a) - distFp(z) + (a.position === "PIVO" ? -10 : 0) - (z.position === "PIVO" ? -10 : 0))[0];
      let who = "";
      if (runner && fp && (free(cellOf(fp)) || c(runner.slot).name === cellOf(fp).name)) {
        if (c(runner.slot).name !== cellOf(fp).name) moves[runner.slot] = fp;
        who = runner.position === "PIVO" ? "피보" : "아라";
      }
      const oppAla = field.find(
        (s) => s.slot !== holder && s.slot !== runner?.slot && s.position === "ALA" && Math.abs(c(s.slot).col - H.col) >= 2,
      );
      if (oppAla && c(oppAla.slot).row < GRID_ROWS - 1) {
        const up = cellAtCR(c(oppAla.slot).col, Math.min(GRID_ROWS - 1, c(oppAla.slot).row + 1));
        const t = at2(up);
        if (t && free(cellOf(t)) && !(fp && cellOf(t).name === cellOf(fp).name)) moves[oppAla.slot] = t;
      }
      add({
        key: "cut",
        name: "1:1 안쪽으로",
        how: `측면에서 안쪽으로 치고 들어가 슛 각도를 만든다.${who ? ` ${who}는 먼 포스트로,` : ""} 반대편 아라는 한 줄 올라와 흘러나온 공 자리`,
        ball: cellCenter(inC),
        moves,
        receiver: holder,
      });
    }
  }
  // 먼 포스트: 측면 깊은 곳에서 반대편 골대 쪽으로 낮게. 반대편 선수가 먼 포스트로 뛴다
  // 12/11 정현님: 측면 중간 높이(골문에서 13~20m)에서도 크로스가 떴다 → 골문에서 10m 안 측면만 [판단: 10m]
  //   FIFA 풋살 측면 공격 '측면 선수가 두 번 터치 안에 슛하거나, 반대편에서 먼 포스트로 뛰는 동료에게' https://fifatrainingcentre.com/media/native/test/futsal_shots_from_wide_areas.pdf
  if ((H.col === 0 || H.col === GRID_COLS - 1) && H.row >= 5 && hp.y <= 25) {
    const fp = cellAtCR(H.col < GRID_COLS / 2 ? 2 : 1, GRID_ROWS);
    // 먼 골대 = 반대편에서 가장 앞에 있는 공격수 (보통 피보, 다음 반대편 아라의 백도어). 픽소는 로테이션으로 이미 상대 진영에 올라와 있을 때만 (정현님 12/7, FIFA Training Centre·futsal.tech)
    const far = (s: Spot) => Math.abs(c(s.slot).col - H.col);
    const score = (s: Spot) =>
      c(s.slot).row * 2 + far(s) + (s.position === "PIVO" ? 3 : s.position === "ALA" ? 1 : s.position === "FIXO" ? -6 : 0);
    const t = field
      .filter((s) => s.slot !== holder && far(s) >= 1 && (s.position !== "FIXO" || c(s.slot).row >= 4))
      .sort((a, z) => score(z) - score(a))[0];
    if (fp && t && free(fp))
      add({
        key: "farpost",
        name: "먼 포스트 크로스",
        how: `측면 깊은 곳에서 반대편 골대 쪽으로 낮게. 반대편 ${t.position === "PIVO" ? "피보가 먼 포스트에 미리 서 있다가" : t.position === "FIXO" ? "앞까지 올라온 픽소가" : "아라가 수비 뒤로 파고들어"} 마무리`,
        ball: cellCenter(fp),
        moves: { [t.slot]: cellCenter(fp) },
        receiver: t.slot,
      });
  }
  // 다른 선택지가 하나도 없으면 반대편 동료에게라도 넘긴다 (12/11: 뒤로 긴 전환을 막았더니 멈추는 판이 생겼다)
  if (!out.length && !blocked.length && switchFallback) {
    const t = switchFallback;
    add({ key: "switch", name: "반대 전환", how: "막혔으면 반대편 동료에게 넘겨 다시 시작한다", ball: pos.get(t.slot)!, moves: {}, receiver: t.slot });
  }
  // 그래도 없으면 가장 가까운 동료에게 짧게 (모두 앞으로 올라가 뒤로 돌릴 사람도 없을 때. 12/11 멈춤 2~3%)
  if (!out.length && !blocked.length) {
    const t = field.filter((s) => s.slot !== holder).sort(byNear)[0];
    if (t) add({ key: "short", name: "가까운 동료에게 짧게", how: "막혔으면 가장 가까운 동료에게 짧게 주고 다시 찾는다", ball: pos.get(t.slot)!, moves: {}, receiver: t.slot });
  }
  // 12/11 정현님: 막힌 길을 빼니 선택지가 너무 줄었다 → 빼지 않고 '끊길 위험'으로 남긴다 (같은 움직임은 가장 덜 막힌 것 하나)
  for (const x of [...blocked].sort((a, z) => z.gap - a.gap)) if (!out.some((o) => o.key === x.o.key)) out.push(x.o);
  if (canShoot(hp, b.spots.length)) out.push({ key: "shot", name: "슛", how: "골문 가까이 왔으면 망설이지 말고 슛", ball: GOAL, moves: {}, receiver: null });

  const pref = (styleId && COACH_MOVES[styleId]) || [];
  const rank = (k: MoveKey) => (k === "shot" ? -1 : pref.includes(k) ? pref.indexOf(k) : 10);
  // 12/16 정현님: 이름만 다르고 움직임이 같은 선택지(같은 받는 사람·같은 공 자리·같은 선수가 같은 곳으로)는 하나만 — 유형에 맞는 이름을 남긴다
  const near8 = (a: Move, z: Move) => Math.hypot(a.x - z.x, (a.y - z.y) * 1.5) <= 8;
  const sameMove = (a: BuildOption, z: BuildOption) =>
    a.receiver === z.receiver &&
    near8(a.ball, z.ball) &&
    Object.keys(a.moves).sort().join() === Object.keys(z.moves).sort().join() &&
    Object.entries(a.moves).every(([k, m]) => near8(m, z.moves[Number(k)]));
  // 안전한 길 먼저, 끊길 위험은 뒤로
  return out
    .map((o, i) => ({ o, i }))
    .sort((a, z) => Number(!!a.o.risk) - Number(!!z.o.risk) || rank(a.o.key) - rank(z.o.key) || a.i - z.i)
    .map((x) => x.o)
    .filter((o, i, all) => !all.slice(0, i).some((p) => sameMove(p, o)));
}

/** 선택지로 한 단계 더하기. 안 움직이는 선수는 제자리, 픽소는 공이 세 줄 넘게 앞서면 한 줄 따라 올라간다 */
/**
 * 우리 선수 둘이 한 자리에 겹치지 않게 (정현님 12/8: 이름이 가려지지 않게). keep에 든 선수(공 가진·받는·압박하는 선수)는 그대로,
 * 나머지는 가까운 빈 곳으로 조금 비킨다.
 */
export function spreadOurs(pos: Map<number, Move>, keep: Set<number>): Map<number, Move> {
  const out = new Map<number, Move>();
  // 화면에서 선수 원(지름 약 16%)이 겹치지 않을 만큼 (12/8 맥 화면 점검)
  const clash = (p: Move) => [...out.values()].some((q) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.5) < 15);
  const order = [...pos.keys()].sort((a, z) => Number(keep.has(z)) - Number(keep.has(a)) || a - z);
  for (const slot of order) {
    const p = pos.get(slot)!;
    if (keep.has(slot) || !clash(p)) {
      // 지켜야 하는 선수라도 GK 바로 위에 서면 한 줄 앞으로 (GK·픽소 겹침)
      const gk = out.get(0);
      out.set(slot, slot !== 0 && gk && Math.hypot(p.x - gk.x, (p.y - gk.y) * 1.5) < 15 ? { x: p.x, y: clampPct(gk.y - 11) } : p);
      continue;
    }
    const tries = [
      [0, 10],
      [-16, 0],
      [16, 0],
      [0, -10],
      [-16, 10],
      [16, 10],
      [-16, -10],
      [16, -10],
      [0, 20],
      [-32, 0],
      [32, 0],
    ];
    const t = tries.map(([dx, dy]) => ({ x: clampPct(p.x + dx), y: clampPct(p.y + dy) })).find((q) => !clash(q));
    out.set(slot, t ?? p);
  }
  return out;
}

export function applyBuildOption(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[], o: BuildOption): Board {
  if (o.key === "shot") return addBuildStep(b, sit, view, { kind: "shot" });
  const n = builtSteps(b, sit);
  const ball = [...(b.extras.ball[sit] ?? [])];
  if (!ball.length || n >= MAX_MOVES || ball.length > MAX_BALL - 2) return b;
  while (ball.length < n + 1) ball.push(ball.at(-1)!);
  const ends = new Map(b.spots.map((s) => [s.slot, endPos(view, b, sit, s.slot, n)]));
  const taken = new Set(Object.values(o.moves).map((m) => cellName(m)));
  const next = (s: Spot): Move => {
    if (o.moves[s.slot]) return o.moves[s.slot];
    const p = ends.get(s.slot)!;
    if (s.position === "FIXO" && cellOf(o.ball).row - cellOf(p).row >= 3) {
      const up = cellAtCR(cellOf(p).col, cellOf(p).row + 1);
      if (up && !taken.has(up.name)) return cellCenter(up);
    }
    return p;
  };
  const holdNow = ballHolder(view, b, sit);
  const spread = spreadOurs(
    new Map(b.spots.map((s) => [s.slot, next(s)])),
    new Set([0, ...(o.receiver != null ? [o.receiver] : []), ...(holdNow != null ? [holdNow] : []), ...Object.keys(o.moves).map(Number)]),
  );
  return {
    ...b,
    extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [...ball, o.ball] }, cards: { ...b.extras.cards, [sit]: undefined } },
    spots: b.spots.map((s) => {
      const keep = s.moves.filter((m) => situationOf(m) !== sit);
      const mine = s.moves.filter((m) => situationOf(m) === sit);
      while (mine.length < n) mine.push({ ...endPos(view, b, sit, s.slot, mine.length), sit, ...(mine.length ? { chain: true } : {}) });
      const t = spread.get(s.slot) ?? next(s);
      return { ...s, moves: [...keep, ...mine, { x: t.x, y: t.y, sit, ...(n > 0 ? { chain: true } : {}) }] };
    }),
  };
}

/**
 * 왜 이 선택인가 (정현님 12/4: 선수가 핵심 컨셉을 이해해야 한다). 무엇을 노리는지 한 줄.
 * 근거: The FA 2인 움직임 설명, FIFA Training Centre (수비를 끌어내 공간 만들기, 대각·평행 패스와 삼각형, 피보로 수비 등지기).
 */
export const MOVE_WHY: Record<MoveKey, string> = {
  short: "뒤에서 길게 차면 반은 뺏긴다. 가까운 사람에게 짧게 주면 우리 공을 지키면서 시작할 수 있다",
  diag: "대각 패스는 수비가 몸을 돌려야 막을 수 있어서 받는 사람이 앞을 보고 받는다",
  straight: "대각으로 파고들면 수비 둘 사이가 벌어지고, 그 틈으로 곧게 넣으면 바로 골문을 본다",
  wall: "수비는 공을 보느라 내 뒤 움직임을 놓친다. 주고 뛰면 2:1이 되어 한 명이 자동으로 빠진다",
  follow: "받은 동료 옆에 바로 받을 사람이 있어야 뺏기지 않는다. 늘 삼각형을 만들면 패스 길이 둘이 된다",
  overlap: "측면 수비 한 명이 공 가진 사람과 바깥으로 뛰는 사람 둘을 막아야 해서 하나는 빈다",
  pivot3: "피보가 등지고 받으면 수비가 피보 쪽으로 몰린다. 그때 옆으로 파고드는 3번째 사람은 아무도 안 본다",
  long: "짧게 돌리다 뺏기면 바로 실점이다. 한 번에 피보로 보내고, 떨어지는 공을 여럿이 노리는 게 아마추어에겐 안전하다",
  switch: "수비는 공 쪽으로 몰린다. 반대편은 비어 있어서 한 번에 넘기면 1:1이 생긴다",
  reset: "막혔는데 억지로 앞으로 주면 뺏긴다. 뒤로 돌리면 수비가 다시 움직이고 빈 곳이 보인다",
  carry: "앞이 비어 있으면 패스보다 몰고 가는 게 빠르다. 수비 한 명이 나오면 그 뒤가 빈다",
  cut: "측면에서는 슛 각도가 없다. 안쪽으로 한 칸만 들어가도 골문이 보이고, 수비가 붙으면 반대편이 빈다",
  farpost: "골키퍼와 수비는 공 쪽(가까운 골대)으로 쏠린다. 반대편 먼 골대는 비어 있다",
  shot: "슛을 해야 골이 난다. 막혀도 코너·리바운드가 생긴다",
};

/** 이 감독이 왜 이 움직임을 좋아하나 (컨셉과 연결). 감독다운 선택지에만 붙인다 */
export const COACH_WHY: Record<string, string> = {
  simeone: "적게 주고 빨리 끝낸다. 뺏길 위험이 큰 짧은 패스보다 한 번에 앞으로",
  alonso: "윙백(아라)이 높이 올라가 측면에 사람을 늘리고, 3번째 사람이 빈 곳으로",
  pep: "짧게 주고 바로 다음 각도를 만든다. 막히면 서두르지 않고 뒤로·반대로",
  klopp: "뺏자마자, 받자마자 앞으로. 수비가 자리 잡기 전에 끝낸다",
  mourinho: "먼저 안전하게. 상대가 앞으로 나오면 그 뒤를 빠르게 친다",
  ferguson: "측면을 넓게 쓰고 크로스. 먼 골대에 사람이 들어간다",
  ancelotti: "선수의 장점을 믿는다. 잘하는 선수에게 1:1과 짧은 콤비를 맡긴다",
};

/** 감독다운 움직임마다 왜 그 감독이 좋아하나 (선택지마다 다르게, 정현님 12/4) */
export const COACH_MOVE_WHY: Record<string, Partial<Record<MoveKey, string>>> = {
  simeone: {
    shot: "찬스는 적다. 슛 각이 나오면 망설이지 말고 바로. 한 골이면 지킬 수 있다",
    long: "아틀레티코는 패스를 적게 하고 먼저 넣었다. 뒤에서 뺏길 위험 없이 한 번에 앞으로",
    farpost: "세트피스·크로스로 한 골을 만드는 팀. 먼 골대에 한 명이 꼭 들어간다",
    diag: "받는 사람이 앞을 보고 받아야 두세 번 만에 슛까지 간다",
    carry: "앞이 비면 패스보다 빠르게. 상대가 자리 잡기 전에 끝낸다",
  },
  alonso: {
    shot: "측면에서 안으로 들어와 만든 기회. 앞을 보고 받았으니 바로 때린다",
    short: "레버쿠젠은 뒤에서 짧게 주고받으며 상대를 끌어낸 뒤 측면으로 벌렸다",
    overlap: "레버쿠젠은 윙백이 높이 올라가 측면에서 2:1을 만들었다",
    pivot3: "최전방이 내려와 받으면 2선이 그 뒤로 뛰어든다. 3번째 사람이 핵심",
    diag: "측면 높이 올라간 아라에게 대각으로 넣어 앞을 보고 받게 한다",
    switch: "한쪽에 사람을 모은 뒤 반대편 아라에게 넘겨 빈 쪽을 친다",
    carry: "비르츠처럼 미드 사이 빈 공간이 보이면 직접 몰고 들어간다",
  },
  pep: {
    shot: "패스로 수비를 다 끌어낸 끝. 빈 곳이 보이면 그때 정확하게 넣는다",
    short: "공을 지키는 게 먼저. 뒤에서부터 짧게 연결해 상대를 끌어낸다",
    wall: "주고 바로 뛰어 2:1. 짧은 패스로 수비 한 명을 제친다",
    follow: "받은 동료 옆에 늘 각도를 만든다. 삼각형이 끊기지 않게",
    reset: "막히면 서두르지 않고 뒤로. 빈 곳이 보일 때까지 돌린다",
    switch: "한쪽으로 끌어당긴 뒤 반대편 1:1을 만든다",
  },
  klopp: {
    shot: "되찾고 몇 번 안에 슛까지. 수비가 자리 잡기 전에 끝낸다",
    straight: "받자마자 앞으로. 수비 둘 사이로 곧게 찌른다",
    pivot3: "최전방이 버티는 사이 여럿이 빠르게 뛰어든다",
    diag: "공을 뺏은 직후 가장 빨리 앞으로 가는 길",
    carry: "앞이 비면 바로 몰고 간다. 상대가 돌아오기 전에",
  },
  mourinho: {
    shot: "상대 약점을 찔러 만든 한 번의 기회. 놓치지 말고 마무리",
    short: "먼저 안전하게. 뒤에서 뺏기는 실점을 막는다",
    reset: "무리하지 않는다. 상대가 앞으로 나오게 기다린다",
    carry: "상대가 나온 뒤 생긴 빈 공간을 몰고 친다",
    switch: "상대가 한쪽으로 쏠리면 반대편으로 빠르게 역습",
    long: "압박을 피해 한 번에 앞으로, 역습의 시작",
  },
  ferguson: {
    shot: "측면 1:1과 크로스 끝은 슛. 먼 골대까지 들어가 끝까지 노린다",
    diag: "맨유는 골키퍼가 측면 윙어에게 바로 던져 1:1을 만들었다. 측면이 먼저다",
    overlap: "측면에 둘을 붙여 크로스 기회를 만든다",
    farpost: "측면에서 올리고 먼 골대에 들어간다. 맨유의 기본 공식",
    cut: "측면 선수가 안으로 치고 들어오면 수비가 따라와 바깥이 빈다",
    switch: "넓게 벌려 반대편 측면에 1:1을 만든다",
    carry: "측면 선수는 수비 줄 바깥으로 직접 돌아 들어간다. 그다음 크로스",
  },
  ancelotti: {
    shot: "잘하는 선수가 편하게 받았다. 판단은 선수에게, 보이면 찬다",
    cut: "잘하는 선수가 1:1을 하도록 맡긴다. 안으로 들어오면 슛 각도",
    wall: "기술 좋은 둘이 짧게 주고받아 수비를 벗긴다",
    diag: "선수 판단을 믿고 앞을 보는 패스",
    carry: "자신 있는 선수는 몰고 가도 좋다",
    reset: "빠르게 갈 수 없으면 서두르지 않고 지킨다. 그다음 잘하는 선수에게",
  },
};

/**
 * 감독을 고르면: 그 감독 포메이션(공격 = 첫 추천 카드 포메이션, 수비)·간격만 맞추고, 움직임은 비운다.
 * 정현님 12/4: 판은 늘 골키퍼가 공을 잡은 상태에서 시작해 감독다운 선택지로 만들어 간다.
 */
export function applyCoachShape(b: Board, styleId: string): Board {
  const filled = applyCoachStyle(b, styleId);
  return {
    ...filled,
    extras: { ...filled.extras, ball: {}, cards: {} },
    spots: filled.spots.map((s) => ({ ...s, moves: [] })),
  };
}

/** 공이 없으면 골키퍼가 잡은 상태로 (그 상황 자리 기준) */
export function withKeeperBall(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[]): Board {
  if (b.extras.ball[sit]?.length) return b;
  const gk = view.find((v) => v.slot === 0) ?? view[0];
  return { ...b, extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [{ x: gk.x, y: gk.y }] } } };
}

// ----- 수비·전환 시뮬레이션 (정현님 12/4) -----
// 수비 = 상대 공에서 시작. 우리가 수비 선택지를 고르면 상대가 반응한다 (패스·몰고 가기·뺏김).
// 수비 전환 = 공격하다 뺏긴 순간. 공격 전환 = 수비하다 뺏은 순간 (뺏은 선수부터 역습 선택지).
// 근거: FIFA Training Centre 풋살 수비 원칙(공 가진 사람 압박, 패스 길 막기, 측면으로 몰기, 블록), The FA(측면에서 가두기, 골문 쪽에 서기, 5초 압박).

export const isOppSim = (sit: Situation) => sit === "defend" || sit === "transition";

export type DefKey = "press" | "trap" | "cover" | "force" | "block" | "intercept" | "counterpress" | "delay" | "recover";

export type DefOption = {
  key: DefKey;
  name: string;
  how: string;
  /** 이번 단계 우리 선수 → 도착 칸 */
  ours: Record<number, Move>;
  /** 판 위 화살표로 보여 줄 대표 움직임 */
  main: number;
  /** 상대 반응 뒤 상대 자리 */
  opp: Move[];
  /** 상대 반응 뒤 공 (뺏으면 우리 선수 발밑) */
  ball: Move;
  won: boolean;
  /** 상대가 어떻게 반응했나 한 줄 */
  result: string;
  /** 막힌 상대가 어려운 슛을 찼다 (12/14) */
  shot?: "far" | "wide";
  /** 상대가 직접 몰고 들어왔다 (12/14) */
  carry?: boolean;
};

export const DEF_WHY: Record<DefKey, string> = {
  press: "생각할 시간을 뺏으면 실수가 나온다. 적어도 앞으로 못 보게 만든다",
  trap: "측면은 줄이 수비 한 명 몫을 한다. 둘이 가두면 빠져나갈 곳이 없다",
  cover: "공 가진 사람보다 받을 사람이 더 위험하다. 패스 길을 몸으로 막으면 앞으로 못 준다",
  force: "가운데를 내주면 슛·패스 길이 여러 개다. 바깥으로 몰면 선택지가 하나로 줄어든다",
  block: "앞 공간은 내주고 골문 앞을 닫는다. 실력 차가 클 때 실점을 줄이는 가장 쉬운 방법",
  intercept: "받기 전에 끊으면 바로 역습이다. 대신 실패하면 내 뒤가 빈다",
  counterpress: "뺏긴 직후 상대는 아직 자리를 못 잡았다. 5초 안에 다시 뺏는 게 가장 쉽다",
  delay: "우리 수비가 모자랄 때 덤비면 한 번에 뚫린다. 앞에서 늦추는 동안 동료가 돌아온다",
  recover: "공보다 골문 쪽에 먼저 서야 한다. 공을 쫓지 말고 가운데부터 닫는다",
};

/** 감독마다 즐겨 쓰는 수비 (앞일수록 그 감독다운 것) */
export const COACH_DEF: Record<string, DefKey[]> = {
  simeone: ["block", "force", "trap", "recover"],
  alonso: ["press", "trap", "intercept", "counterpress"],
  pep: ["counterpress", "press", "cover", "trap"],
  klopp: ["counterpress", "press", "trap", "intercept"],
  mourinho: ["block", "delay", "recover", "cover", "intercept"],
  ferguson: ["delay", "press", "force", "recover", "trap"],
  ancelotti: ["cover", "delay", "block", "recover", "intercept"],
};
export const COACH_DEF_WHY: Record<string, Partial<Record<DefKey, string>>> = {
  simeone: {
    block: "아틀레티코는 두 줄로 가운데를 닫고 기다렸다. 15/16 38경기 중 24경기 무실점",
    force: "가운데는 절대 안 준다. 바깥으로 몰아 크로스만 허용",
    trap: "측면으로 몬 뒤 둘이 가둬 뺏는다",
    recover: "뺏기면 전원이 먼저 골문 앞으로",
  },
  alonso: {
    press: "높은 곳에서 압박해 상대 빌드업을 끊는다",
    trap: "측면에서 측면 아라와 함께 가둔다",
    intercept: "패스 길을 읽고 앞으로 나가 끊는다",
    counterpress: "뺏기면 바로 그 자리에서 다시 압박",
  },
  pep: {
    counterpress: "맨시티는 뺏기면 5초 안에 다시 뺏는다. 공을 오래 가지는 팀의 수비법",
    press: "상대 진영에서 공을 뺏으면 골문이 가깝다",
    cover: "가운데 패스 길을 먼저 막고 측면으로 보내게 한다",
    trap: "몰아서 가둔다",
  },
  klopp: {
    counterpress: "게겐프레싱: 뺏긴 순간이 다시 뺏을 가장 좋은 순간",
    press: "리버풀은 높은 곳에서 공을 많이 뺏었다(240회, 2위 195회)",
    trap: "여럿이 한 번에 가둔다",
    intercept: "앞으로 나가 끊고 바로 역습",
  },
  mourinho: {
    block: "첼시 04/05는 38경기 15실점. 먼저 골문 앞을 닫는다",
    delay: "덤비지 않고 늦추는 동안 우리 수비 숫자를 맞춘다",
    recover: "전원이 공보다 먼저 골문 쪽으로",
    cover: "위험한 패스 길만 막는다",
    intercept: "길을 막아 두고 무리한 패스가 오면 끊어 바로 역습",
  },
  ferguson: {
    delay: "늦추며 우리 수비 숫자를 맞춘 뒤 측면 역습으로",
    press: "앞에서 강하게 붙는다",
    force: "바깥으로 몰아 크로스 싸움으로",
    recover: "뺏기면 빨리 돌아온다",
    trap: "측면으로 몬 뒤 둘이 붙어 뺏는다. 뺏으면 바로 측면 역습",
  },
  ancelotti: {
    cover: "무리하지 않고 패스 길만 막는다. 선수 판단을 믿는다",
    delay: "우리 수비 숫자가 맞을 때까지 기다린다",
    block: "앞서면 내려서 지킨다",
    recover: "가운데부터 돌아와 닫는다",
    intercept: "패스 길을 막아 두면 상대가 무리하게 찬다. 그때 끊는다",
  },
};
export const isCoachDef = (styleId: string | null | undefined, k: DefKey) => !!styleId && (COACH_DEF[styleId] ?? []).includes(k);

/** 시뮬레이션 시작: 수비 = 상대 GK 공 (상대는 자기 진영), 수비 전환 = 우리 공격 자리에서 상대가 막 뺏은 상태 */
export function oppSimStart(
  b: Board,
  sit: Situation,
  view: { slot: number; x: number; y: number }[],
  lossAt?: Move,
): { opp: Move[]; ball: Move } {
  if (sit === "defend") {
    const opp = autoOpp(b.players, "attack"); // 상대가 자기 진영에서 빌드업 시작
    return { opp, ball: opp[0] };
  }
  // 수비 전환: 상대는 우리 진영 쪽으로 흩어져 있고, 우리 가장 앞 아라 근처 상대가 공을 뺏었다
  const opp = autoOpp(b.players, "transition");
  // 공격하다 뺏긴 자리가 있으면 거기서, 없으면 가장 앞 선수 자리에서
  const front = lossAt ?? view.filter((v) => v.slot !== 0).reduce((a, z) => (z.y < a.y ? z : a));
  const winner = opp
    .slice(1)
    .reduce((a, z) => (Math.hypot(z.x - front.x, z.y - front.y) < Math.hypot(a.x - front.x, a.y - front.y) ? z : a));
  const i = opp.indexOf(winner);
  const moved = opp.map((o, k) => (k === i ? { x: clampPct(front.x + (front.x < 50 ? 8 : -8)), y: clampPct(front.y + 4) } : o));
  return { opp: moved, ball: moved[i] };
}

/** 공이 없으면 시작 상태를 넣는다 (그리기·선택지용, 저장은 고를 때) */
export function withSimStart(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[]): Board {
  if (b.extras.ball[sit]?.length) return b;
  if (!isOppSim(sit)) {
    // 공격 = GK 공, 공격 전환 = 방금 뺏은 픽소(없으면 첫 필드 선수) 공
    const slot = sit === "counter" ? (b.spots.find((s) => s.position === "FIXO")?.slot ?? 1) : 0;
    const v = view.find((x) => x.slot === slot) ?? view[0];
    return { ...b, extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [{ x: v.x, y: v.y }] } } };
  }
  const st = oppSimStart(b, sit, view);
  // 우리 선수와 겹치지 않게 비켜 세우고, 공은 공 가진 상대 발밑 그대로
  const bi = st.opp.findIndex((o) => near(o, st.ball));
  const opp = keepApart(st.opp, view);
  return {
    ...b,
    extras: { ...b.extras, ball: { ...b.extras.ball, [sit]: [opp[bi] ?? st.ball] }, opp: { ...b.extras.opp, [sit]: opp } },
  };
}

/** 공격하다 이 자리에서 뺏겼다 → 수비 전환을 그 자리에서 시작 (정현님 12/4: 전환은 경기 흐름 속에서) */
export function startTransitionAt(b: Board, ours: Move[], oppNow: Move[], at: Move): Board {
  const r = resetSim(b, "transition");
  // 가장 가까운 상대가 그 자리에서 공을 뺏었다. 우리·상대 모두 뺏긴 순간 자리 그대로
  const wi = oppNow.reduce(
    (best, o, i) =>
      i !== 0 && (best < 0 || Math.hypot(o.x - at.x, o.y - at.y) < Math.hypot(oppNow[best].x - at.x, oppNow[best].y - at.y)) ? i : best,
    -1,
  );
  const moved = oppNow.map((o, i) => (i === wi ? { x: clampPct(at.x + (at.x < 50 ? 8 : -8)), y: clampPct(at.y + 4) } : o));
  const opp = keepApart(moved, ours);
  return {
    ...r,
    extras: {
      ...r.extras,
      from: { ...r.extras.from, transition: ours },
      ball: { ...r.extras.ball, transition: [opp[wi] ?? at] },
      opp: { ...r.extras.opp, transition: opp },
    },
  };
}

/** 수비하다 이 선수가 뺏었다 → 공격 전환을 그 자리에서 시작 */
export function startCounterAt(b: Board, ours: Move[], oppNow: Move[], slot: number): Board {
  const r = resetSim(b, "counter");
  return {
    ...r,
    extras: {
      ...r.extras,
      from: { ...r.extras.from, counter: ours },
      ball: { ...r.extras.ball, counter: [ours[slot]] },
      opp: { ...r.extras.opp, counter: oppNow },
    },
  };
}

/** 흐름에서 넘어온 상황이면 그 자리에서 (아니면 포메이션 자리) */
export function flowView(b: Board, sit: Situation) {
  const base = placeFor(b.spots, b.formation, b.extras, sit);
  const from = b.extras.from?.[sit];
  return from ? base.map((v) => (from[v.slot] ? { ...v, x: from[v.slot].x, y: from[v.slot].y } : v)) : base;
}

/** 처음부터 다시 (그 상황 움직임·공·상대 반응 비우기) */
export function resetSim(b: Board, sit: Situation): Board {
  const ball = { ...b.extras.ball };
  delete ball[sit];
  const oppPath = { ...b.extras.oppPath };
  delete oppPath[sit];
  const from = { ...b.extras.from };
  delete from[sit];
  const prevPass = { ...b.extras.prevPass };
  delete prevPass[sit];
  const opp = { ...b.extras.opp };
  if (isOppSim(sit) || b.extras.from?.[sit]) delete opp[sit];
  return {
    ...b,
    extras: { ...b.extras, ball, oppPath, opp, from, prevPass, cards: { ...b.extras.cards, [sit]: undefined } },
    spots: b.spots.map((s) => ({ ...s, moves: s.moves.filter((m) => situationOf(m) !== sit) })),
  };
}

/** 단계 n이 끝났을 때 상대 자리 */
export function oppAt(b: Board, sit: Situation, n: number): Move[] {
  const path = b.extras.oppPath?.[sit] ?? [];
  return n > 0 && path.length ? path[Math.min(n, path.length) - 1] : (b.extras.opp[sit] ?? autoOpp(b.players, sit));
}

/**
 * 단계가 다 찼는데 아직 못 뺏었으면: 지금 우리·상대·공 자리 그대로 '수비'로 이어 간다 (정현님 12/7: 뺏을 때까지 계속).
 * 수비 전환도 단계가 다 차면 5초가 지난 것 → 자리 잡은 수비.
 */
export function continueSim(b: Board, sit: Situation, to: Situation = "defend"): Board {
  const view = flowView(b, sit);
  const n = builtSteps(b, sit);
  const ours: Move[] = [];
  for (const s of b.spots) ours[s.slot] = endPos(view, b, sit, s.slot, n);
  // 12/11: 우리 공이면 화면에 보이던(미드블록으로 움직인) 상대 자리 그대로 이어 간다 (예전엔 시작 자리로 되돌아갔다)
  const opp = oppNowFor(b, sit, view);
  const bl = b.extras.ball[sit] ?? [];
  const last = bl.at(-1);
  const r = resetSim(resetSim(b, sit), to);
  return {
    ...r,
    extras: {
      ...r.extras,
      from: { ...r.extras.from, [to]: ours },
      opp: { ...r.extras.opp, [to]: opp },
      ball: { ...r.extras.ball, [to]: last ? [last] : [] },
      prevPass: { ...r.extras.prevPass, [to]: bl.length >= 2 ? bl.slice(-2) : [] },
    },
  };
}

/** 수비에서 뺏었으면 그 자리 그대로 공격 전환을 시작한다 (정현님 12/7: 버튼 없이 바로). 못 뺏었으면 null */
export function wonToCounter(b: Board, sit: Situation): { board: Board; slot: number } | null {
  const view = flowView(b, sit);
  const slot = simWon(view, b, sit);
  if (slot == null) return null;
  const n = builtSteps(b, sit);
  const ours: Move[] = [];
  for (const s of b.spots) ours[s.slot] = endPos(view, b, sit, s.slot, n);
  return { board: startCounterAt(b, ours, oppAt(b, sit, n), slot), slot };
}

/** 시뮬레이션이 끝났나: 우리가 뺏었다 (공이 우리 선수 발밑) */
export function simWon(view: { slot: number; x: number; y: number }[], b: Board, sit: Situation): number | null {
  const ball = b.extras.ball[sit] ?? [];
  if (ball.length < 2) return null;
  const n = builtSteps(b, sit);
  const last = ball.at(-1)!;
  return b.spots.find((s) => s.slot !== 0 && near(endPos(view, b, sit, s.slot, n), last))?.slot ?? null;
}

/**
 * 우리 수비 블록 자리 (정현님 12/10: "저렇게 아래로 내려갈 필요는 없다", 우리 수비도 자연스럽게).
 * 근거: FIFA 풋살 WC 2021 — 미드블록이 가장 흔하고, 공을 잃으면 공 뒤(골문 쪽)에 있는 선수들이 미드블록으로 선다.
 *   FIFA Training Centre 미드블록 — 가운데 두 구역에 서고, 공이 우리 진영 깊이 와야 내려선다. 공 쪽으로 한 덩어리로 옮긴다.
 * - 줄 높이는 공 기준: 첫 줄이 공보다 한 칸(10) 골문 쪽, 하프라인 조금 위(40)보다 높이 가지 않고, 낮은 블록(low)이면 더 내려선다
 * - 상대 블록 대형(blockShape)을 뒤집어 쓰고, 공 쪽으로 옆 이동
 * - 우리 선수는 지금 자리에서 가장 가까운 블록 자리로 (이동 합이 가장 짧게) → 같은 선택을 반복해도 더 내려가지 않는다
 * - [판단] 줄 간격·옆 이동 숫자
 */
/**
 * 축구 유형별 수비 블록 (정현님 12/10: "똑같이 하면 안 되고 각 축구에 맞게").
 * minFront = 첫 줄이 올라갈 수 있는 가장 높은 곳(작을수록 높다), gap = 공과 첫 줄 거리, space = 줄 간격 배율,
 * width = 폭 배율(작을수록 가운데로 좁다), deep = 가장 깊은 줄, slide = 공 쪽 옆 이동 배율
 * 근거 (숫자는 모두 [판단], 11인제 분석을 풋살 5~6명으로 옮김):
 * - simeone: 아주 좁고 촘촘한 미드~로우블록 4-4-2, 앞 둘은 누르지 않고 패스 길에 선다, 측면에서 터치라인을 끼고 누른다 (Breaking The Lines·Total Football Analysis, UEFA: 미드블록 49%)
 * - klopp: 높은 라인으로 중원을 좁혀 떼로 사냥, 뺏긴 즉시 게겐프레스 (FourFourTwo·Liverpool FC)
 * - pep: 5초 동안 패스 길 중심 즉시 압박, 못 뺏으면 자기 대형으로 돌아간다 (Premier League·Spielverlagerung)
 * - alonso: 높이 누를 땐 사람 대 사람, 상대가 빠져나가면 공간 수비로, 평소 촘촘한 미드블록 (Coaches' Voice·Bundesliga)
 * - mourinho: 골문 가까이 좁고 깊은 로우블록, 공 뒤에 다 모여 역습 (FourFourTwo low block·90min Inter 2010)
 * - ferguson: 납작한 두 줄 4-4-2, 가운데를 잡고 상대가 빌드업할 때 촘촘하게 (Coaches' Voice·Premier League 4-4-2)
 * - ancelotti: 좁고 촘촘한 4-4-2 미드블록, 필요하면 로우블록까지 (UEFA performance insights·Coaches' Voice)
 */
type BlockStyle = { minFront: number; gap: number; space: number; width: number; deep: number; slide: number };
const BLOCK_BASE: BlockStyle = { minFront: 40, gap: 10, space: 0.6, width: 0.85, deep: 84, slide: 0.3 };
export const STYLE_BLOCK: Record<string, BlockStyle> = {
  simeone: { minFront: 48, gap: 10, space: 0.5, width: 0.65, deep: 84, slide: 0.4 },
  klopp: { minFront: 22, gap: 6, space: 0.5, width: 0.75, deep: 78, slide: 0.35 },
  pep: { minFront: 26, gap: 8, space: 0.55, width: 0.85, deep: 80, slide: 0.3 },
  alonso: { minFront: 34, gap: 8, space: 0.55, width: 0.8, deep: 82, slide: 0.3 },
  mourinho: { minFront: 58, gap: 12, space: 0.5, width: 0.65, deep: 88, slide: 0.35 },
  ferguson: { minFront: 42, gap: 10, space: 0.65, width: 0.9, deep: 84, slide: 0.3 },
  ancelotti: { minFront: 44, gap: 10, space: 0.55, width: 0.72, deep: 86, slide: 0.35 },
};

export function ourBlockTargets(
  field: { slot: number; at: Move }[],
  ball: Move,
  mode: boolean | "high" = false,
  styleId?: string | null,
): Record<number, Move> {
  const shape = blockShape(field.length);
  if (!shape.length) return {};
  const st = (styleId && STYLE_BLOCK[styleId]) || BLOCK_BASE;
  const low = mode === true;
  const top = Math.max(...shape.map((p) => p.y));
  // high: 압박하는 순간은 상대 진영에서도 공 뒤로 바짝 붙어 블록을 올린다 (유형 기본보다 높게)
  const minFront = low ? Math.min(72, Math.max(58, st.minFront + 10)) : mode === "high" ? Math.min(st.minFront, 28) : st.minFront;
  const front = Math.min(low ? 82 : 76, Math.max(minFront, ball.y + (mode === "high" ? Math.min(st.gap, 7) : st.gap)));
  const sx = Math.max(-14, Math.min(14, (ball.x - 50) * st.slide));
  const spots = shape.map((p) => ({
    x: clampPct(50 + (p.x - 50) * st.width + sx),
    y: clampPct(Math.min(st.deep, front + (top - p.y) * st.space)), // 줄 사이 좁게 (풋살 블록은 촘촘)
  }));
  // 12/10 버그: 너무 촘촘하면 선수 원이 겹쳐 spreadOurs가 한 명을 측면 끝으로 밀어냈다 → 자리끼리(GK 포함) 16 이상 띄운다
  const SPACE = 16;
  const gk = { x: 50, y: 92 };
  for (let it = 0; it < 12; it++) {
    let moved = false;
    for (let i = 0; i < spots.length; i++) {
      for (let j = -1; j < spots.length; j++) {
        if (j === i) continue;
        const a = spots[i];
        const z = j < 0 ? gk : spots[j];
        const dx = a.x - z.x;
        const dy = (a.y - z.y) * 1.5;
        const d = Math.hypot(dx, dy);
        if (d >= SPACE) continue;
        // 같은 줄이면 옆으로, 아니면 서로 반대쪽으로 (GK에게선 혼자 비킨다)
        const [ux, uy] = d < 0.5 ? [i % 2 ? 1 : -1, 0] : [dx / d, dy / d];
        const push = (SPACE - d) / (j < 0 ? 1 : 2);
        a.x = clampPct(a.x + ux * push);
        a.y = clampPct(a.y + (uy * push) / 1.5);
        if (j >= 0) {
          z.x = clampPct(z.x - ux * push);
          z.y = clampPct(z.y - (uy * push) / 1.5);
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  // 제곱 거리: 한 명이 멀리 뛰는 것보다 다 같이 조금씩 옮기는 쪽을 고른다
  const d = (a: Move, z: Move) => (a.x - z.x) ** 2 + ((a.y - z.y) * 1.5) ** 2;
  const out: Record<number, Move> = {};
  if (field.length <= 6) {
    let best = Infinity;
    let pick: number[] = [];
    const perm: number[] = [];
    const walk = (sum: number) => {
      if (sum >= best) return;
      if (perm.length === field.length) {
        best = sum;
        pick = [...perm];
        return;
      }
      for (let j = 0; j < spots.length; j++) {
        if (perm.includes(j)) continue;
        perm.push(j);
        walk(sum + d(field[perm.length - 1].at, spots[j]));
        perm.pop();
      }
    };
    walk(0);
    pick.forEach((j, k) => (out[field[k].slot] = spots[j]));
  } else {
    const free = spots.map((_, j) => j);
    for (const f of field) {
      const j = free.reduce((a, z) => (d(f.at, spots[z]) < d(f.at, spots[a]) ? z : a));
      free.splice(free.indexOf(j), 1);
      out[f.slot] = spots[j];
    }
  }
  // 조금만 옮기면 되는 선수는 제자리 (효율적으로, 상대 수비와 같은 규칙)
  for (const f of field) if (out[f.slot] && Math.hypot(out[f.slot].x - f.at.x, (out[f.slot].y - f.at.y) * 1.5) < 6) delete out[f.slot];
  return out;
}

/** 수비 선택지: 지금 공 가진 상대 기준 */
export function defendOptions(
  b: Board,
  sit: Situation,
  view: { slot: number; x: number; y: number }[],
  styleId?: string | null,
): DefOption[] {
  const n = builtSteps(b, sit);
  const ball = b.extras.ball[sit] ?? [];
  const B = ball.at(-1);
  if (!B || simWon(view, b, sit) != null) return [];
  const opp = oppAt(b, sit, n);
  const hi = opp.findIndex((o) => near(o, B));
  if (hi < 0) return [];
  const ours = new Map(b.spots.map((s) => [s.slot, endPos(view, b, sit, s.slot, n)]));
  const field = b.spots.filter((s) => s.slot !== 0);
  const d = (a: Move, z: Move) => Math.hypot(a.x - z.x, (a.y - z.y) * 1.5);
  const byBall = [...field].sort((a, z) => d(ours.get(a.slot)!, B) - d(ours.get(z.slot)!, B));
  const p1 = byBall[0];
  const p2 = byBall[1];
  const Bc = cellOf(B);
  // 골문 쪽(아래)으로 한 칸 앞에 서기
  const goalSide = (m: Move, dx = 0): Move => ({ x: clampPct(m.x + dx), y: clampPct(m.y + 9) });
  // 12/14 정현님: 우리 진영에서 압박받은 상대는 뒤로 돌릴 이유가 없다 → 앞(옆)으로 넣거나, 길이 없으면 슛.
  // 수비는 매번 뺏을 수 없으니 슛은 내주되 어려운 슛(먼 거리·측면 좁은 각도)만 내준다.
  // 근거: FIFA Training Centre 로우블록 '상대를 측면으로, 골문에서 멀리' https://fifatrainingcentre.com/en/practice/futsal/block-3/defensive-low-block.php
  //       FIFA 미드블록 원칙(가운데를 닫고 앞에 둔다) https://fifatrainingcentre.com/en/practice/futsal/block-3/defending-in-a-mid-block.php
  //       FIFA GK 측면 슛·중거리 슛 막기 https://www.fifatrainingcentre.com/en/practice/futsal/block-6/defending-shots-from-out-wide.php
  //       https://fifatrainingcentre.com/en/practice/futsal/block-6/defending-mid-range-shots.php
  //       FA 풋살 수비 기본기(앞에 두고 골문 쪽에 선다) https://community.thefa.com/coaching/futsal/b/resources/posts/futsals-core-skills-defending-
  // [판단] 우리 진영 = y 50 아래(뒤로 안 돌림), 슛을 생각하는 곳 = y 62 아래(골문에서 약 15m 안), 비어 있다 = 우리 선수와 12 넘게, 측면 = x 22 밖
  const inOurHalf = B.y >= 50;
  const shootZone = B.y >= 62;
  // 슛 거리 밖인데 줄 곳이 없으면 직접 몰고 들어온다 (몸으로 버티며 한 걸음)
  const carryIn: Move = { x: clampPct(B.x + (50 - B.x) * 0.15), y: clampPct(B.y + 6) };
  const freeOf = (o: Move, exclude: Move[]) => Math.min(...[...ours.values(), ...exclude].map((m) => d(m, o)));
  // 상대 반응용: 가장 덜 막힌, 우리 골문에 가까운 받을 사람. 우리 진영에서는 공보다 뒤에 있는 선수는 안 본다
  const openOf = (exclude: Move[], need = 0, skip = -1) => {
    const cands = opp
      .map((o, i) => ({ o, i }))
      // 12/14 정현님(수비는 상대를 계속 불리하게): 골문 앞(약 15m 안, y 60 아래)으로 가는 패스 길은 우리 블록이 닫고 있다 → 그 안의 선수에게는 못 준다
      .filter(({ i, o }) => i !== hi && i !== 0 && i !== skip && (!inOurHalf || (o.y >= B.y - 4 && o.y < 60)))
      .filter(({ o }) => freeOf(o, exclude) >= need);
    const score = ({ o }: { o: Move }) => freeOf(o, exclude) + o.y * 0.3;
    return cands.sort((a, z) => score(z) - score(a))[0];
  };
  const shotKind = (): "far" | "wide" => (B.x < 22 || B.x > 78 ? "wide" : "far");
  const shotText = (why: string) =>
    shotKind() === "wide" ? `${why} 측면 좁은 각도에서 억지로 슛했다` : `${why} 먼 거리에서 슛했다`;
  const stepUp = (m: Move, dy = 8): Move => ({ x: m.x, y: clampPct(m.y + dy) });
  // 12/10: 한두 명이 붙을 때 나머지도 공(새 위치) 쪽으로 블록째 옮긴다 (예전엔 그대로 서 있었다)
  const restBlock = (busy: number[], at: Move, mode: boolean | "high" = false) =>
    ourBlockTargets(
      field.filter((s) => !busy.includes(s.slot)).map((s) => ({ slot: s.slot, at: ours.get(s.slot)! })),
      at,
      mode,
      styleId,
    );
  const pressing = ["counterpress", "press", "trap"].includes((styleId && COACH_DEF[styleId]?.[0]) || "");
  // 알론소: 높이 누를 때는 사람 대 사람 — 나머지가 가까운 상대의 골문 쪽에 붙는다. 우리 진영에서는 공간 수비(블록) (Coaches' Voice)
  const manRest = (busy: number[]): Record<number, Move> => {
    const free = opp.map((o, i) => ({ o, i })).filter(({ i }) => i !== hi && i !== 0);
    const out: Record<number, Move> = {};
    for (const s of field.filter((f) => !busy.includes(f.slot))) {
      const m = ours.get(s.slot)!;
      if (!free.length) break;
      const k = free.reduce((a, z, j) => (d(m, z.o) < d(m, free[a].o) ? j : a), 0);
      const t = free.splice(k, 1)[0].o;
      out[s.slot] = { x: clampPct(t.x + (50 - t.x) * 0.1), y: clampPct(t.y + 6) };
    }
    return out;
  };
  const restFor = (busy: number[], at: Move) =>
    styleId === "alonso" && B.y < 50 ? manRest(busy) : restBlock(busy, at, pressing ? "high" : false);
  // 공 없는 상대는 공 쪽으로 조금씩 올라오되 공보다 30 넘게 앞서 가지 않는다. 너무 멀리 간 선수는 돌아온다
  // (12/11 정현님: 반복하면 상대가 우리 골대 옆 구석까지 흩어졌다 — 매 단계 무조건 +3이 쌓였음) [판단] 30·36
  const shiftOpp = (moves: Record<number, Move>) =>
    opp.map(
      (o, i) =>
        moves[i] ??
        // 공 가진 상대는 공과 같이 제자리 (12/11: 같이 밀려 공만 남으면 다음 선택지가 안 나와 멈췄다)
        (i === 0 || i === hi
          ? o
          : o.y > B.y + 36
            ? { x: o.x, y: clampPct(Math.max(B.y + 30, o.y - 8)) }
            : o.y + 3 <= B.y + 30
              ? { x: o.x, y: clampPct(o.y + 3) }
              : o),
    );
  // 우리 필드 선수 중 가장 앞(상대 골문 쪽) 줄. 그 앞 공간은 내려서 지킬 때 내주는 곳
  const ourFront = Math.min(...field.map((s) => ours.get(s.slot)!.y));
  // 내준 앞 공간으로 올라온다: 우리 블록 한 줄 앞까지 (한 번에 최대 20)
  const intoFront = (o: Move): Move => ({ x: o.x, y: clampPct(Math.max(o.y + 4, Math.min(ourFront - 10, o.y + 20))) });
  // 바로 전 단계에 상대가 이미 뒤로 돌렸나 (12/11: 백패스만 끝없이 반복되던 것)
  const seq = [...(b.extras.prevPass?.[sit] ?? []), ...ball];
  // 12/14: 바로 전 단계에 상대가 몰고 들어왔나. 몰고 들어오기는 한 번까지, 또 몰면 붙어 있던 선수가 뺏는다
  const prevB = seq.length >= 2 ? seq[seq.length - 2] : null;
  const carriedBefore =
    b.extras.oppCarry?.[sit]?.at === ball.length ||
    (!!prevB && B.y - prevB.y >= 4 && B.y - prevB.y <= 8 && Math.abs(B.x - prevB.x) < 8);
  const stealAt: Move = { x: B.x, y: clampPct(B.y + 3) };
  const backedUp = seq.length >= 2 && seq[seq.length - 1].y < seq[seq.length - 2].y - 3;
  const out: DefOption[] = [];
  const wide = Bc.col === 0 || Bc.col === GRID_COLS - 1;
  const inward = B.x < 50 ? 1 : -1;
  // 이미 내려와 있나 (필드 선수 평균이 우리 진영 깊숙이)
  const low = field.length > 0 && field.reduce((a, s) => a + ours.get(s.slot)!.y, 0) / field.length >= 55;

  // 전환은 첫 순간(5초)만. 그 뒤는 자리 잡은 수비와 같다
  if (sit === "transition" && n === 0) {
    // 5초 즉시 압박: 가까운 둘이 바로 붙는다 → 가까우면 다시 뺏는다
    if (p1 && p2) {
      const close = d(ours.get(p1.slot)!, B) < 28 && d(ours.get(p2.slot)!, B) < 40;
      const r = openOf([]);
      const ourMoves = {
        ...restBlock([p1.slot, p2.slot], B, pressing ? "high" : false),
        [p1.slot]: goalSide(B, -4),
        [p2.slot]: { x: clampPct(B.x + inward * 9), y: clampPct(B.y + 2) },
      };
      out.push({
        key: "counterpress",
        name: "5초 즉시 압박",
        how: "뺏긴 자리에서 가까운 둘이 바로 붙는다. 나머지는 패스 길을 막으며 한 줄 내려온다",
        ours: ourMoves,
        main: p1.slot,
        opp: close || !r ? shiftOpp({}) : shiftOpp({ [r.i]: stepUp(r.o, 10) }),
        ball: close ? ourMoves[p1.slot] : r ? stepUp(r.o, 10) : B,
        won: close || !r,
        result: close ? "둘이 붙자 상대가 다시 흘렸다. 다시 우리 공" : "상대가 압박 전에 앞으로 빼냈다",
      });
    }
    // 늦추며 복귀: 가장 가까운 한 명이 앞을 막고, 나머지는 골문 쪽으로
    if (p1 && hi !== 0) {
      // 나머지는 공 뒤 블록 자리로 (12/10: 무조건 한참 내려가지 않는다)
      const rest = field.filter((s) => s.slot !== p1.slot).map((s) => ({ slot: s.slot, at: ours.get(s.slot)! }));
      const ourMoves: Record<number, Move> = { ...ourBlockTargets(rest, B, false, styleId), [p1.slot]: goalSide(B) };
      const carried = stepUp(B, 7);
      out.push({
        key: "delay",
        name: "늦추며 복귀",
        how: "가장 가까운 한 명이 덤비지 않고 앞을 막는다. 나머지는 공보다 골문 쪽으로 돌아가 자리를 잡는다",
        ours: ourMoves,
        main: p1.slot,
        opp: shiftOpp({ [hi]: carried }),
        ball: carried,
        won: false,
        result: "상대가 몰고 왔지만 그 사이 우리 수비 숫자가 맞춰졌다",
      });
    }
    // 가운데부터 복귀: 공 쫓지 말고 골문 앞 가운데로
    {
      // 공 뒤(골문 쪽) 미드블록 자리로. 공이 상대 진영이면 하프라인 근처까지만 (12/10)
      const ourMoves = ourBlockTargets(
        field.map((s) => ({ slot: s.slot, at: ours.get(s.slot)! })),
        B,
        false,
        styleId,
      );
      const r = openOf(Object.values(ourMoves));
      out.push({
        key: "recover",
        name: "가운데부터 복귀",
        how: "공을 쫓지 말고 모두 공보다 골문 쪽으로 돌아가 가운데부터 자리를 잡는다",
        ours: ourMoves,
        main: p1?.slot ?? 1,
        opp: r ? shiftOpp({ [r.i]: stepUp(r.o, 8) }) : shiftOpp({}),
        ball: r ? stepUp(r.o, 8) : B,
        won: false,
        result: "상대가 측면으로 돌렸다. 가운데는 닫혀 있다",
      });
    }
  } else {
    // 공 가진 사람 압박
    // 12/10: 내려서 지키는 유형(시메오네·무리뉴·안첼로티·퍼거슨)은 자기 블록 앞 멀리(상대 GK 근처)까지 혼자 누르지 않는다
    const blockFront = ((styleId && STYLE_BLOCK[styleId]) || BLOCK_BASE).minFront;
    const pressFar = blockFront < 40 || B.y >= blockFront - 20;
    if (p1 && pressFar) {
      // 우리 진영: 앞에 비어 있는 받을 사람이 없으면 슛 (뒤로 돌리지 않는다)
      const r = openOf([goalSide(B)], inOurHalf ? 12 : 0);
      // 12/14: 줄 곳 없이 몰고 들어오면 붙은 선수도 같이 물러나며 앞을 막는다 (뚫리지 않고 골문 쪽에 선다)
      const carry = !r && inOurHalf && !shootZone;
      const ours0 = { ...restFor([p1.slot], carry ? carryIn : B), [p1.slot]: goalSide(carry ? carryIn : B) };
      // 12/11: 압박받아 급하게 준 패스가 우리 선수 바로 앞(18 안)으로 가면 그 선수가 끊는다
      // (압박만 계속 반복되던 것 — 퍼거슨 6명 절반이 압박 5번 넘게 연속) [판단] 18
      const to = r ? stepUp(r.o, 6) : null;
      const cutter = to
        ? field
            .filter((s) => s.slot !== p1.slot)
            .map((s) => ({ s, m: ours0[s.slot] ?? ours.get(s.slot)! }))
            // 12/14: 끊으려면 공 쪽(패스 길)에 있어야 한다. 받는 사람 뒤(골문 쪽)에 붙은 사람 마크는 뒤·옆 패스(압박 신호)일 때만 받는 순간 뺏는다.
            // 앞으로 준 패스는 등지고 받아 버틴다 → 사람 대 사람 압박도 매번 성공하지 않는다 (정현님: 알론소가 늘 뺏고 끝남)
            // 근거: 압박 신호 = 뒤로 준 패스·등지고 받는 선수 (Sportplan pressing triggers) https://www.sportplan.net/drills/Football/trends/pressing-triggers-winning-ball-back-2025-01.jsp
            .filter(({ s, m }) => {
              const lane = { x: to.x + (B.x - to.x) * 0.25, y: to.y + (B.y - to.y) * 0.25 };
              return (d(m, lane) < 10 || (d(m, to) < 9 && to.y <= B.y + 4)) && d(ours.get(s.slot)!, to) < 34;
            })
            .sort((a, z) => d(a.m, to) - d(z.m, to))[0]
        : undefined;
      const cut0 = cutter && to ? { x: clampPct(to.x + (B.x - to.x) * 0.25), y: clampPct(to.y + (B.y - to.y) * 0.25) } : null;
      // 12/14 정현님(수비 끝은 어려운 슛이거나 뺏거나, 상대를 계속 불리하게): 줄 곳이 없는 상대에게
      // ① 가까이(16 안) 두 번째 선수가 있으면 둘이 같이 붙어 뺏는다 (2대1) ② 방금 한 번 몰고 들어온 상대가 또 몰면 붙어 있던 선수가 뺏는다.
      // 몰고 들어오기는 한 번까지 — 상대가 단계마다 나아지지 않게 [판단] 16·한 번
      // 근거: FIFA Training Centre 미드블록 압박(공 가까운 쪽 수적 우위) https://fifatrainingcentre.com/en/practice/futsal/block-3/defending-in-a-mid-block.php
      const second = !r && inOurHalf ? field.filter((s) => s.slot !== p1.slot).find((s) => d(ours.get(s.slot)!, B) < 16) : undefined;
      const steal = !r && inOurHalf && (second || carriedBefore) ? stealAt : null;
      const cut = cut0 ?? steal;
      if (steal) {
        ours0[p1.slot] = steal;
        if (second) ours0[second.slot] = { x: clampPct(B.x + inward * 8), y: clampPct(B.y + 2) };
      }
      out.push({
        key: "press",
        name: "공 가진 사람 압박",
        how: "가장 가까운 한 명이 상대와 우리 골문 사이에 서서 붙는다. 앞으로 못 오게 막는 것. 나머지는 공 쪽으로 한 칸씩 좁힌다",
        ours: cutter && cut ? { ...ours0, [cutter.s.slot]: cut } : ours0,
        main: cutter && cut ? cutter.s.slot : p1.slot,
        opp: r && !cut ? shiftOpp({ [r.i]: to! }) : !cut && !r && inOurHalf && !shootZone ? shiftOpp({ [hi]: carryIn }) : shiftOpp({}),
        ball: cut ?? to ?? (inOurHalf && !shootZone ? carryIn : B),
        won: !!cut,
        shot: !cut && !r && shootZone ? shotKind() : undefined,
        carry: !cut && !r && inOurHalf && !shootZone,
        result: steal
          ? second
            ? "줄 곳이 없는 상대에게 둘이 같이 붙어 뺏었다"
            : "또 몰고 들어오던 상대를 붙어 있던 선수가 뺏었다"
          : cut
            ? "압박을 받아 급하게 준 패스를 우리가 끊었다"
            : !r
            ? shootZone
              ? shotText("앞이 막히자 상대가")
              : inOurHalf
                ? "줄 곳이 없자 상대가 압박을 버티며 직접 몰고 들어왔다"
                : "압박을 받은 상대가 공을 지켰다"
            : r.o.y > B.y + 25
              ? "압박을 받자 상대가 앞으로 길게 찼다"
              : r.o.y < B.y - 4
                ? "압박을 받자 상대가 뒤로 돌렸다"
                : "압박을 받자 상대가 옆으로 넘겼다",
      });
    }
    // 바깥으로 몰기 (가운데 쪽에서 붙어 측면으로)
    // 12/10: 멀리 있으면 몰기·가두기는 못 한다 (한 번에 상대 구석까지 순간이동하던 것)
    const reach = (sl: { slot: number } | undefined, lim: number) => !!sl && d(ours.get(sl.slot)!, B) < lim;
    // 12/11: 공 가진 상대가 GK면 몰고 나오지 않는다 (GK는 패스로 시작)
    if (p1 && hi !== 0 && !wide && reach(p1, 34)) {
      const carried = { x: clampPct(B.x - inward * 22), y: clampPct(B.y + 6) };
      out.push({
        key: "force",
        name: "구석으로 몰기",
        how: "가운데 쪽에서 비스듬히 붙어 측면 구석으로만 가게 만든다",
        ours: { ...restFor([p1.slot], carried), [p1.slot]: { x: clampPct(B.x + inward * 8), y: clampPct(B.y + 8) } },
        main: p1.slot,
        opp: shiftOpp({ [hi]: carried }),
        ball: carried,
        won: false,
        result: "상대가 측면으로 몰고 갔다. 이제 가둘 차례",
      });
    }
    // 측면에서 둘이 가두기 → 뺏는다
    if (p1 && p2 && wide && reach(p1, 30) && reach(p2, 40)) {
      const a = goalSide(B, inward * 4);
      const c = { x: clampPct(B.x + inward * 10), y: clampPct(B.y - 2) };
      out.push({
        key: "trap",
        // 12/8: 실제로 구석(맨 앞·맨 뒤 줄)일 때만 '구석', 아니면 측면+하프라인을 같이 쓰는 '측면' 가두기
        name: (() => {
          const ac = cellAt(a.x, a.y);
          const side = ac.col === 0 || ac.col === GRID_COLS - 1;
          return side && (ac.row === 1 || ac.row === GRID_ROWS) ? "구석에 둘이 가두기" : side ? "측면에 둘이 가두기" : "둘이 가두기";
        })(),
        how: "한 명은 앞을, 한 명은 안쪽을 막아 줄 쪽으로 몰아넣는다",
        ours: { ...restFor([p1.slot, p2.slot], B), [p1.slot]: a, [p2.slot]: c },
        main: p1.slot,
        opp: shiftOpp({}),
        ball: a,
        won: true,
        result: "갈 곳이 없어진 상대가 공을 뺏겼다",
      });
    }
    // 패스 길 막기
    {
      const r = openOf([]);
      if (r) {
        const guard = [...field].sort((a, z) => d(ours.get(a.slot)!, r.o) - d(ours.get(z.slot)!, r.o))[0];
        const mid = { x: clampPct(B.x + (r.o.x - B.x) * 0.65), y: clampPct(B.y + (r.o.y - B.y) * 0.65) };
        const back = { x: clampPct(B.x - inward * 14), y: clampPct(B.y - 6) };
        const bi = opp
          .map((o, i) => ({ o, i }))
          // 12/11: GK는 백패스 받으러 골문을 떠나지 않는다 (정현님: 상대 GK가 중원까지 나와 있었다)
          .filter(({ i }) => i !== hi && i !== r.i && i !== 0)
          .sort((a, z) => a.o.y - z.o.y)[0];
        // 12/10: 패스 길까지 너무 멀면 한 번에 못 간다 (반쯤만 간다)
        const far = d(ours.get(guard.slot)!, mid) > 30;
        if (far) {
          const g0 = ours.get(guard.slot)!;
          mid.x = clampPct(g0.x + (mid.x - g0.x) * 0.5);
          mid.y = clampPct(g0.y + (mid.y - g0.y) * 0.5);
        }
        // 상대 반응 (12/11): 처음엔 뒤로 돌린다. 너무 뒤면 GK에게(GK는 제자리). 이미 한 번 돌렸으면 다시 앞으로 올라온다
        const up = r.o.y < ourFront ? intoFront(r.o) : null;
        // 최근 몇 단계에 몇 번 뒤로 돌렸나. 두 번 넘게 돌렸는데도 막혀 있으면 상대가 억지로 앞으로 넣는다 → 가까우면 끊는다
        // (12/11: 뒤로 돌리기·다시 올라오기만 20번 넘게 번갈아 나오던 것) [판단] 두 번·34
        const backs = seq.slice(-5).reduce((k, p, j, a) => (j > 0 && p.y < a[j - 1].y - 3 ? k + 1 : k), 0);
        const cutAt = { x: clampPct(r.o.x + (B.x - r.o.x) * 0.3), y: clampPct(r.o.y + (B.y - r.o.y) * 0.3) };
        // 12/14: 우리 진영이면 뒤로 돌리지 않는다 — 다른 앞쪽 빈 선수에게, 없으면 슛
        const r2 = inOurHalf ? openOf([mid], 12, r.i) : undefined;
        const react: { opp: Move[]; ball: Move; result: string; won?: boolean; shot?: "far" | "wide"; taker?: number; carry?: boolean } =
          backs >= 2 && d(ours.get(guard.slot)!, cutAt) < 34
            ? { opp: shiftOpp({}), ball: cutAt, result: "계속 막히자 상대가 억지로 넣은 패스를 끊었다", won: true }
            : inOurHalf
              ? r2
                ? { opp: shiftOpp({ [r2.i]: stepUp(r2.o, 4) }), ball: stepUp(r2.o, 4), result: "막힌 길을 피해 상대가 앞쪽 다른 선수에게 넣었다" }
                : shootZone
                  ? { opp: shiftOpp({}), ball: B, result: shotText("줄 곳이 없자 상대가"), shot: shotKind() }
                  : carriedBefore && p1
                    ? { opp: shiftOpp({}), ball: stealAt, result: "또 몰고 들어오던 상대를 붙어 있던 선수가 뺏었다", won: true, taker: p1.slot }
                    : { opp: shiftOpp({ [hi]: carryIn }), ball: carryIn, result: "줄 곳이 없자 상대가 직접 몰고 들어왔다", carry: true }
            : backedUp || backs >= 2
              ? up
                ? { opp: shiftOpp({ [r.i]: up }), ball: up, result: "뒤로 돌려도 길이 없자 상대가 다시 우리 앞까지 올라왔다" }
                : { opp: shiftOpp({ [r.i]: stepUp(r.o, 4) }), ball: stepUp(r.o, 4), result: "막힌 길을 피해 상대가 다른 선수에게 넣었다" }
              : bi && back.y >= 16
                ? { opp: shiftOpp({ [bi.i]: back }), ball: back, result: "앞 길이 막히자 상대가 뒤로 돌렸다" }
                : hi !== 0
                  ? { opp: shiftOpp({}), ball: opp[0], result: "앞 길이 막히자 상대가 GK까지 돌렸다" }
                  : { opp: shiftOpp({ [r.i]: stepUp(r.o, 4) }), ball: stepUp(r.o, 4), result: "막힌 길을 피해 상대가 다른 선수에게 넣었다" };
        out.push({
          key: "cover",
          name: "패스 길 막기",
          how: "가장 위험한 받을 사람과 공 사이에 선다. 앞으로 못 주게",
          ours:
            react.taker != null
              ? { ...restBlock([react.taker], react.ball), [react.taker]: react.ball }
              : react.won
                ? { ...restBlock([guard.slot], cutAt), [guard.slot]: cutAt }
                : { ...restBlock([guard.slot], react.ball), [guard.slot]: mid },
          main: react.taker ?? guard.slot,
          opp: react.opp,
          ball: react.ball,
          won: !!react.won,
          shot: react.shot,
          carry: react.carry,
          result: react.result,
        });
        // 가로채기: 받을 사람이 우리 선수와 가까우면
        // 내려와 있으면 상대가 우리 블록 앞으로 패스를 넣어야 해서 끊을 기회가 온다
        if (d(ours.get(guard.slot)!, r.o) < (low ? 34 : 26)) {
          const cut = { x: clampPct(r.o.x + (B.x - r.o.x) * 0.2), y: clampPct(r.o.y + (B.y - r.o.y) * 0.2) };
          // 12/14: 공 쪽에서 출발해야 먼저 닿는다. 받는 사람 뒤에서 나가면 상대가 한발 먼저 받아 돌아선다 (늘 끊던 것) [판단] 12
          const g0 = ours.get(guard.slot)!;
          const first = d(g0, cut) < 12 && d(g0, B) <= d(r.o, B) + 4;
          const recv = stepUp(r.o, 4);
          out.push({
            key: "intercept",
            name: "가로채기 노리기",
            how: "받을 사람 앞으로 먼저 나가 패스를 끊는다",
            ours: first ? { [guard.slot]: cut } : { ...restBlock([guard.slot], recv), [guard.slot]: cut },
            main: guard.slot,
            opp: first ? shiftOpp({}) : shiftOpp({ [r.i]: recv }),
            ball: first ? cut : recv,
            won: first,
            result: first ? "패스를 끊었다. 바로 역습" : "먼저 나갔지만 상대가 한발 먼저 받아 돌아섰다. 나머지가 뒤를 받친다",
          });
        }
      }
    }
    // 내려서 지키기: 이미 내려와 있으면 더 내려가지 않는다. 이제는 구석으로 몰아 뺏을 때 (정현님 12/7)
    if (!low) {
      // 낮은 블록 자리로 (공 기준, 같은 선택을 반복해도 더 내려가지 않는다)
      const ourMoves = ourBlockTargets(
        field.map((s) => ({ slot: s.slot, at: ours.get(s.slot)! })),
        B,
        true,
        styleId,
      );
      // 12/11: 앞 공간을 내주면 상대가 그 공간으로 올라온다 (예전엔 가장 뒤 상대에게 돌려 끝없이 제자리였다).
      // 우리 블록 앞에 있는 상대 중 가장 앞선 선수가 블록 한 줄 앞까지 받으러 온다
      const side = opp
        .map((o, i) => ({ o, i }))
        .filter(({ i, o }) => i !== hi && i !== 0 && o.y < ourFront)
        .sort((a, z) => z.o.y - a.o.y)[0];
      // 12/14: 이미 한 번 몰고 들어온 상대가 또 오면 블록 앞줄(가장 가까운 선수)이 붙어 뺏는다
      const blockSteal = inOurHalf && !shootZone && carriedBefore && !!p1;
      if (blockSteal) out.push({
        key: "block",
        name: "내려서 지키기",
        how: "모두 한 줄 내려와 가운데를 좁힌다. 앞 공간은 내준다",
        ours: { ...ourMoves, [p1!.slot]: stealAt },
        main: p1!.slot,
        opp: shiftOpp({}),
        ball: stealAt,
        won: true,
        result: "또 몰고 들어오던 상대를 블록 앞줄이 붙어 뺏었다",
      });
      else out.push({
        key: "block",
        name: "내려서 지키기",
        how: "모두 한 줄 내려와 가운데를 좁힌다. 앞 공간은 내준다",
        ours: ourMoves,
        main: p1?.slot ?? 1,
        // 12/14: 이미 우리 진영이면 내준 앞 공간에서 먼 거리 슛 (골문 앞은 닫혀 있어서)
        // 우리 진영(슛 거리 밖)이면 뒤 선수에게 돌리지 않고 공 가진 상대가 내준 공간으로 몰고 들어온다
        opp: shootZone ? shiftOpp({}) : inOurHalf ? shiftOpp({ [hi]: carryIn }) : side ? shiftOpp({ [side.i]: intoFront(side.o) }) : shiftOpp({}),
        ball: shootZone ? B : inOurHalf ? carryIn : side ? intoFront(side.o) : B,
        won: false,
        shot: shootZone ? shotKind() : undefined,
        carry: !shootZone && inOurHalf,
        result: shootZone
          ? shotText("골문 앞이 닫히자 상대가 우리 수비 줄 앞에서")
          : inOurHalf
            ? "앞 공간을 내주자 상대가 직접 몰고 들어왔다. 골문 앞은 닫혀 있다"
            : "앞 공간을 내주자 상대가 우리 수비 줄 바로 앞까지 올라왔다. 골문 앞은 닫혀 있다",
      });
    }
  }
  const pref = (styleId && COACH_DEF[styleId]) || [];
  const rank = (k: DefKey) => (pref.includes(k) ? pref.indexOf(k) : 10);
  return out
    .map((o, i) => ({ o, i }))
    .sort((a, z) => rank(a.o.key) - rank(z.o.key) || a.i - z.i)
    .map((x) => x.o);
}

/** 수비 선택지로 한 단계 */
export function applyDefOption(b: Board, sit: Situation, view: { slot: number; x: number; y: number }[], o: DefOption): Board {
  const n = builtSteps(b, sit);
  const ball = [...(b.extras.ball[sit] ?? [])];
  if (!ball.length || n >= MAX_MOVES || ball.length > MAX_BALL - 1) return b;
  while (ball.length < n + 1) ball.push(ball.at(-1)!);
  const path = [...(b.extras.oppPath?.[sit] ?? [])];
  // 12/11: 상대도 한 단계에 갈 수 있는 거리가 있다 (우리 34와 같게). 공 받는 상대가 덜 오면 공도 거기까지
  // (멀리 있던 상대가 한 번에 공 옆까지 오던 것, 5~7명 전수 검사 207건) [판단] 34
  const prevOpp = path.at(-1) ?? b.extras.opp[sit] ?? autoOpp(b.players, sit);
  const OPP_STEP = 34;
  const oppCapped = o.opp.map((t, i) => {
    const f = prevOpp[i];
    if (i === 0 || !f) return t;
    const dd = Math.hypot(t.x - f.x, (t.y - f.y) * 1.5);
    return dd <= OPP_STEP ? t : { x: clampPct(f.x + ((t.x - f.x) * OPP_STEP) / dd), y: clampPct(f.y + ((t.y - f.y) * OPP_STEP) / dd) };
  });
  const recv = o.won ? -1 : o.opp.findIndex((p) => near(p, o.ball));
  const oBall = recv > 0 ? oppCapped[recv] : o.ball;
  const opp = oppGKHome(
    keepApart(
      oppCapped,
      Object.values({ ...Object.fromEntries(b.spots.map((s) => [s.slot, endPos(view, b, sit, s.slot, n)])), ...o.ours }),
    ),
  );
  const ballTo = o.won ? o.ball : (opp.find((p) => near(p, oBall)) ?? opp[oppCapped.findIndex((p) => near(p, oBall))] ?? oBall);
  // 12/10: 한 단계에 갈 수 있는 거리 제한 (상대 수비 28과 비슷하게 34, 판의 절반을 한 번에 뛰던 것).
  // 뺏는 선택(won)의 주인공은 이미 가까울 때만 나오니 그대로. 필드 선수는 골문 앞(GK 자리)까지는 안 내려간다
  const STEP = 34;
  const capped = new Map(
    b.spots.map((s) => {
      const from = endPos(view, b, sit, s.slot, n);
      const t = o.ours[s.slot];
      if (!t || s.slot === 0) return [s.slot, t ?? from];
      const goal = { x: t.x, y: Math.min(t.y, 88) };
      const dd = Math.hypot(goal.x - from.x, (goal.y - from.y) * 1.5);
      if ((o.won && s.slot === o.main) || dd <= STEP) return [s.slot, goal];
      const k = STEP / dd;
      return [s.slot, { x: clampPct(from.x + (goal.x - from.x) * k), y: clampPct(from.y + (goal.y - from.y) * k) }];
    }),
  );
  // 12/14 정현님: GK와 1대1(아무도 안 붙은 골문 앞 슛)은 수비 실패. 공이 골문 앞(아래 두 줄)으로 오는데 아무도 붙어 있지 않으면
  // 가장 가까운 필드 선수가 같이 뛰어 공과 골문 사이에 선다 (뒷공간 뛰는 선수는 따라간다). 같이 뛰는 거라 한 단계 50까지 [판단] 붙어 있다 = 18 안, 50
  // 근거: FA 풋살 수비 기본기(공과 골문 사이, 앞에 둔다) https://community.thefa.com/coaching/futsal/b/resources/posts/futsals-core-skills-defending-
  const tracker = (() => {
    if (o.won || ballTo.y < (100 * (GRID_ROWS - 2)) / GRID_ROWS) return null;
    const field = b.spots.filter((s) => s.slot !== 0);
    const dist = (p: Move) => Math.hypot(p.x - ballTo.x, (p.y - ballTo.y) * 1.5);
    if (field.some((s) => dist(capped.get(s.slot)!) < 18)) return null;
    const goalSideAt = { x: clampPct(ballTo.x + (50 - ballTo.x) * 0.3), y: Math.min(88, ballTo.y + 7) };
    const pick = [...field].sort((a, z) => dist(endPos(view, b, sit, a.slot, n)) - dist(endPos(view, b, sit, z.slot, n)))[0];
    if (!pick) return null;
    const from = endPos(view, b, sit, pick.slot, n);
    const dd = Math.hypot(goalSideAt.x - from.x, (goalSideAt.y - from.y) * 1.5);
    const k = dd <= 50 ? 1 : 50 / dd;
    capped.set(pick.slot, { x: clampPct(from.x + (goalSideAt.x - from.x) * k), y: clampPct(from.y + (goalSideAt.y - from.y) * k) });
    return pick.slot;
  })();
  // 압박하는 선수·뺏는 선수는 그대로, 나머지 우리 선수끼리 겹치면 비킨다
  const spreadDef = spreadOurs(
    capped,
    new Set([
      0,
      o.main,
      ...(tracker != null ? [tracker] : []),
      ...b.spots.filter((s) => o.ours[s.slot] && near(o.ours[s.slot], ballTo)).map((s) => s.slot),
    ]),
  );
  const fin = new Map<number, Move>(
    b.spots.map((s) => {
      const t0 = spreadDef.get(s.slot) ?? capped.get(s.slot) ?? endPos(view, b, sit, s.slot, n);
      // 겹침 비키기로 더 밀려도 한 단계 거리는 넘지 않게 (조금 겹치는 쪽이 순간이동보다 낫다)
      const from = endPos(view, b, sit, s.slot, n);
      const dd = Math.hypot(t0.x - from.x, (t0.y - from.y) * 1.5);
      const t1 =
        s.slot === 0 || (o.won && s.slot === o.main) || s.slot === tracker || dd <= STEP + 4
          ? t0
          : { x: clampPct(from.x + ((t0.x - from.x) * (STEP + 4)) / dd), y: clampPct(from.y + ((t0.y - from.y) * (STEP + 4)) / dd) };
      // 12/11: 겹침 비키기로 밀려도 필드 선수는 골문 앞(y 88 아래)까지 안 간다. GK 바로 위면 한 줄 앞
      const t = s.slot === 0 || t1.y <= 88 ? t1 : { x: t1.x, y: Math.abs(t1.x - 50) < 12 ? 81 : 88 };
      return [s.slot, t];
    }),
  );
  // 12/14 정현님: 앞에서 누르다 롱볼 한 번에 픽소 혼자 남는 1대1(공 가진 상대 앞 우리 수비 1명 이하)은 없게.
  // ① 마지막 줄: 우리 필드 선수 중 가장 깊은 선수는 상대 필드 선수 가운데 가장 깊은 선수보다 늘 골문 쪽에 (픽소는 뒷공간을 지킨다)
  // ② 공이 하프라인 근처(y 40)보다 내려오면 공보다 골문 쪽에 최소 두 명 (압박하는 한 명 + 받쳐 주는 한 명).
  //    모자라면 가장 가까운 선수가 같이 뛰어 돌아온다 (롱볼은 공이 나는 동안 같이 뛴다 → 한 단계 50까지)
  // 근거: FA 풋살 원칙(수비는 압박·받쳐 주기·균형, 깊이) https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal
  //       픽소 = 마지막 선수, 뒤에서 균형 https://www.5-a-side.com/tactics/futsal-formations/
  //       FIFA 높은 압박도 뒤에 남는 선수로 롱볼에 대비 https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-high-block-and-high-press.php
  // [판단] 마지막 줄 6, 공보다 4 골문 쪽, 두 명, 50
  if (!o.won) {
    const fieldSlots = b.spots.filter((s) => s.slot !== 0).map((s) => s.slot);
    const runTo = (slot: number, goal: Move) => {
      const from = endPos(view, b, sit, slot, n);
      const g = { x: clampPct(goal.x), y: Math.min(88, goal.y) };
      const dd = Math.hypot(g.x - from.x, (g.y - from.y) * 1.5);
      fin.set(slot, dd <= 50 ? g : { x: clampPct(from.x + ((g.x - from.x) * 50) / dd), y: clampPct(from.y + ((g.y - from.y) * 50) / dd) });
    };
    const deepOpp = opp.filter((_, i) => i !== 0).sort((a, z) => z.y - a.y)[0];
    if (deepOpp && fieldSlots.length) {
      const last = [...fieldSlots].sort((a, z) => fin.get(z)!.y - fin.get(a)!.y)[0];
      if (fin.get(last)!.y < deepOpp.y + 6) runTo(last, { x: deepOpp.x + (50 - deepOpp.x) * 0.4, y: deepOpp.y + 6 });
    }
    if (ballTo.y >= 40) {
      const need = Math.min(2, fieldSlots.length);
      const behind = (sl: number) => fin.get(sl)!.y >= ballTo.y + 4;
      const rest = fieldSlots.filter((sl) => !behind(sl)).sort((a, z) => fin.get(z)!.y - fin.get(a)!.y);
      let have = fieldSlots.length - rest.length;
      for (const sl of rest) {
        if (have >= need) break;
        const side = have === 0 ? 0 : ballTo.x < 50 ? 14 : -14;
        runTo(sl, { x: ballTo.x + (50 - ballTo.x) * 0.4 + side, y: ballTo.y + 9 + have * 4 });
        // 너무 멀어 못 돌아오면 다음 선수가 간다
        if (behind(sl)) have++;
      }
    }
  }
  return {
    ...b,
    extras: {
      ...b.extras,
      ball: { ...b.extras.ball, [sit]: [...ball, ballTo] },
      oppPath: { ...b.extras.oppPath, [sit]: [...path, opp] },
      cards: { ...b.extras.cards, [sit]: undefined },
      oppShot: { ...b.extras.oppShot, [sit]: o.shot && !o.won ? { at: ball.length + 1, kind: o.shot } : undefined },
      oppCarry: { ...b.extras.oppCarry, [sit]: o.carry && !o.won ? { at: ball.length + 1 } : undefined },
    },
    spots: b.spots.map((s) => {
      const keep = s.moves.filter((m) => situationOf(m) !== sit);
      const mine = s.moves.filter((m) => situationOf(m) === sit);
      while (mine.length < n) mine.push({ ...endPos(view, b, sit, s.slot, mine.length), sit, ...(mine.length ? { chain: true } : {}) });
      const t = fin.get(s.slot)!;
      return { ...s, moves: [...keep, ...mine, { x: t.x, y: t.y, sit, ...(n > 0 ? { chain: true } : {}) }] };
    }),
  };
}

/**
 * 감독형마다 포지션 역할 한두 줄 (상황 4개 각각). 감독을 고르면 포지션별 역할은 이 줄만 보여 준다 (정현님 12/7).
 * 감독 컨셉(concept)·전환 가이드(guide)와 같은 말을 쓴다. 감독을 안 골랐으면 기본 POSITION_GUIDE 세 줄.
 */
export type CoachRoleLines = Record<Situation, string[]>;
export const COACH_ROLE: Record<string, Record<Position, CoachRoleLines>> = {
  simeone: {
    GK: {
      attack: ["짧게 돌리지 말고 앞쪽 피보에게 길게 던진다"],
      defend: ["두 줄 뒤에서 말로 줄 간격을 맞춘다"],
      transition: ["골문 가운데로 돌아가 뒷공간부터 막는다"],
      counter: ["잡으면 바로 앞쪽 피보에게 길게"],
    },
    FIXO: {
      attack: ["올라가지 않는다. 공 뒤에서 역습을 막는다"],
      defend: ["뒷줄 가운데. 절대 앞으로 끌려 나가지 않는다"],
      transition: ["가장 먼저 골문 앞 가운데로 전력 복귀"],
      counter: ["따라 올라가지 않고 뒤를 지킨다"],
    },
    ALA: {
      attack: ["공이 오면 바로 앞으로", "패스 세 번 안에 슛까지"],
      defend: ["앞줄로 내려와 가운데를 좁힌다. 측면만 내준다"],
      transition: ["가장 가까운 한 명만 늦추고 나머지는 전력 복귀"],
      counter: ["공 쪽 아라는 뒷공간으로 달린다", "반대편 아라는 무리하게 올라가지 않는다"],
    },
    PIVO: {
      attack: ["등지고 버텨 긴 패스를 받아 준다", "크로스가 오면 먼 포스트로"],
      defend: ["상대 픽소 앞에서 가운데 패스만 막는다"],
      transition: ["끊어야 하면 상대 진영에서 파울로 끊는다"],
      counter: ["바로 뒷공간으로 달려 긴 패스를 받는다"],
    },
  },
  alonso: {
    GK: {
      attack: ["픽소 옆에 붙어 빌드업을 같이 한다"],
      defend: ["높이 올라온 줄 뒤 공간을 먼저 나와 막는다"],
      transition: ["앞으로 나와 수비 줄 뒷공간을 막는다"],
      counter: ["잡으면 넓게 달리는 아라에게 빨리"],
    },
    FIXO: {
      attack: ["짧게 받아 측면 아라에게", "가운데가 비면 피보에게 바로"],
      defend: ["앞줄과 거리를 좁혀 같이 올라간다"],
      transition: ["5초 동안 앞으로 가는 패스 길을 막는다", "5초가 지나면 물러서 자리 잡기"],
      counter: ["가운데로 한 번 받아 측면으로 뿌린다"],
    },
    ALA: {
      attack: ["측면 줄까지 넓게. 공이 오면 안쪽으로 들어간다"],
      defend: ["상대 측면 패스를 노려 앞으로 나간다"],
      transition: ["공 가까우면 5초 안에 덮친다"],
      counter: ["측면으로 넓고 빠르게 먼저 달린다"],
    },
    PIVO: {
      attack: ["내려와 받아 주고 측면으로 다시 뿌린다"],
      defend: ["상대 GK·픽소부터 누른다"],
      transition: ["공 가진 선수에게 가장 먼저 붙는다"],
      counter: ["가운데에서 받아 측면으로 한 번에 연결"],
    },
  },
  pep: {
    GK: {
      attack: ["발로 받아 빈 사람에게. 길게 차지 않는다"],
      defend: ["높이 올라선 우리 수비 뒷공간을 넓게 막아 준다"],
      transition: ["앞으로 나와 뒷공간을 막는다"],
      counter: ["잡으면 서두르지 말고 가까운 픽소에게"],
    },
    FIXO: {
      attack: ["칸마다 한 명이 되게 자리 잡고 짧게 준다"],
      defend: ["높이 올라가 상대 패스 길을 막는다"],
      transition: ["바로 앞으로 나와 패스 길을 막는다", "못 막으면 파울로라도 역습을 끊는다"],
      counter: ["옆 사람에게 먼저. 다시 돌릴 자리를 만든다"],
    },
    ALA: {
      attack: ["넓게 서서 빈 칸을 만든다", "주고 다시 받는다"],
      defend: ["측면 패스 길에 미리 서 있는다"],
      transition: ["뺏긴 자리 가까우면 5초 안에 덮친다"],
      counter: ["넓게 벌려 공을 다시 돌릴 자리를 잡는다"],
    },
    PIVO: {
      attack: ["벽이 되어 원투로 돌려 준다"],
      defend: ["상대 뒷선이 앞으로 못 보게 붙는다"],
      transition: ["공 근처에 있으면 바로 되찾으러 간다"],
      counter: ["빈 사람이 생기면 그때 앞으로 뛴다"],
    },
  },
  klopp: {
    GK: {
      attack: ["되찾으면 가장 앞에 있는 사람에게 바로"],
      defend: ["앞으로 나와 압박하러 나간 동료 뒷공간을 막는다"],
      transition: ["압박하러 나간 동료 뒷공간을 먼저 나와 막는다"],
      counter: ["잡으면 가장 앞에 있는 사람에게 바로 던진다"],
    },
    FIXO: {
      attack: ["공을 받으면 곧게 앞으로 넣는다"],
      defend: ["압박하는 앞줄 바로 뒤까지 따라 올라간다"],
      transition: ["물러서지 않고 앞줄 바로 뒤를 막는다"],
      counter: ["첫 패스는 곧게 앞으로"],
    },
    ALA: {
      attack: ["공보다 먼저 골문 쪽으로 달린다"],
      defend: ["상대가 뒤로 돌리거나 공을 놓치면 그때 다 같이 공 쪽으로 덮친다"],
      transition: ["그 자리에서 바로 압박", "공 쪽으로 몰아 가둔다"],
      counter: ["앞에 둘 이상 같이 뛴다", "세 번 안에 슛"],
    },
    PIVO: {
      attack: ["받으면 돌아서 바로 슛을 노린다"],
      defend: ["압박을 시작하는 사람. 가장 먼저 공 가진 사람에게"],
      transition: ["가장 먼저 공 가진 사람에게 붙는다"],
      counter: ["가장 빠른 길로 골문 앞에 선다"],
    },
  },
  mourinho: {
    GK: {
      attack: ["정해 둔 한 명에게 빠르게"],
      defend: ["골문 앞을 지키며 줄 간격을 좁게 말해 준다"],
      transition: ["골문 앞 자리부터 잡으라고 말해 준다"],
      counter: ["잡으면 미리 정해 둔 한 명에게 길게"],
    },
    FIXO: {
      attack: ["공 뒤에 남는다. 공격은 두세 명만"],
      defend: ["상대 에이스 근처 가운데를 막는다"],
      transition: ["먼저 가운데·골문 앞 자리로"],
      counter: ["올라가지 않고 뒤를 지킨다"],
    },
    ALA: {
      attack: ["상대 약한 쪽 한 곳으로 빠르게 찌른다"],
      defend: ["정해 둔 상대를 끝까지 따라간다"],
      transition: ["공 가까우면 한 명만 늦추고 나머지는 자리부터"],
      counter: ["뺏는 순간 바로 앞으로 달린다"],
    },
    PIVO: {
      attack: ["등지고 받아 약한 쪽으로 내준다"],
      defend: ["내려와 수비 숫자를 맞춘다"],
      transition: ["정해 둔 상대 에이스에게 붙는다"],
      counter: ["뺏는 순간 바로 뒷공간으로"],
    },
  },
  ferguson: {
    GK: {
      attack: ["측면 아라에게 빨리 던진다"],
      defend: ["크로스는 먼저 나와 잡는다"],
      transition: ["측면부터 막으라고 말해 준다"],
      counter: ["잡으면 측면 아라에게 바로"],
    },
    FIXO: {
      attack: ["측면으로 벌려 주고 뒤를 받친다"],
      defend: ["가운데에서 버티고 측면으로 몰아낸다"],
      transition: ["가운데에서 둘이 버틴다"],
      counter: ["측면으로 바로 벌려 준다"],
    },
    ALA: {
      attack: ["측면에서 1:1로 치고 나가 크로스·슛"],
      defend: ["빨리 돌아와 측면부터 막는다"],
      transition: ["빠르게 돌아와 측면을 먼저 막는다"],
      counter: ["공 쪽 아라는 곧장 치고 나간다", "반대편 아라는 골문 앞으로"],
    },
    PIVO: {
      attack: ["크로스가 오면 먼 쪽 골대로 뛰어든다"],
      defend: ["공 가진 사람을 바깥으로 몬다"],
      transition: ["공 가진 사람을 측면으로 몰며 늦춘다"],
      counter: ["골문 앞으로 달려 크로스를 기다린다"],
    },
  },
  ancelotti: {
    GK: {
      attack: ["가장 잘하는 선수에게 먼저 준다"],
      defend: ["두 줄 뒤에서 차분하게 지킨다"],
      transition: ["급하지 않게 자리부터 말해 준다"],
      counter: ["잡으면 잘하는 선수에게 먼저"],
    },
    FIXO: {
      attack: ["무리하지 않고 잘하는 선수에게 연결"],
      defend: ["가운데를 지키고 가장 가까운 사람만 나간다"],
      transition: ["급하게 쫓지 말고 가운데 자리부터"],
      counter: ["갈 수 있으면 앞으로, 아니면 공을 지킨다"],
    },
    ALA: {
      attack: ["잘하는 선수가 편하게 받게 자리를 비켜 준다"],
      defend: ["자리부터 잡고 급하게 쫓지 않는다"],
      transition: ["가장 가까운 한 명만 압박한다"],
      counter: ["잘하는 선수에게 먼저 공을 준다"],
    },
    PIVO: {
      attack: ["공이 오면 자유롭게. 판단은 선수에게"],
      defend: ["내려와 두 줄을 맞춘다"],
      transition: ["내려와 자리부터 맞춘다"],
      counter: ["빠르게 갈 수 있으면 바로 뒷공간으로"],
    },
  },
};

/**
 * 방금 단계에서 이 선수가 왜 거기로 움직였나 한 줄 (정현님 12/8: 다른 선수 움직임도 이유가 보이게).
 * 화살표 모양(어디서 어디로, 공은 어디서 어디로)만 보고 정한다. y는 위(0)가 상대 골문.
 */
export function moveWhy(a: {
  ourBall: boolean;
  position: Position;
  from: Move;
  to: Move;
  ballFrom?: Move | null;
  ballTo?: Move | null;
}): string {
  const { ourBall, position, from, to, ballFrom, ballTo } = a;
  const d = (p: Move, q: Move) => Math.hypot(p.x - q.x, p.y - q.y);
  const close = (p: Move, q?: Move | null) => !!q && d(p, q) < 8;
  const toBall = ballTo ? d(from, ballTo) - d(to, ballTo) : 0;
  const back = to.y - from.y; // +면 우리 골문 쪽
  const wider = Math.abs(to.x - 50) - Math.abs(from.x - 50);
  if (position === "GK") return ourBall ? "앞으로 나와 뒤로 돌릴 패스를 받아 준다" : "공 쪽으로 옮겨 가까운 골대를 막는다";
  // 앞뒤 움직임이 옆 움직임보다 크면 앞뒤로 본다 (가운데에서 한 줄 올라간 걸 '넓게 벌린다'로 적지 않게)
  const fwd = from.y - to.y;
  const sideways = Math.abs(wider) > Math.abs(fwd);
  if (ourBall) {
    if (close(from, ballFrom) && close(to, ballTo)) return "공을 몰고 간다. 앞 칸이 비어 있어서 직접 들고 간다";
    if (close(to, ballTo)) return "패스를 받는 자리. 수비 사이 빈 곳으로 들어가 공을 받는다";
    // 먼 포스트는 골대 앞(가운데 두 열)일 때만. 구석(A6·D6)으로 뛰는 건 측면 침투
    if (to.y <= 12 && to.x >= 25 && to.x <= 75 && ballTo && Math.abs(to.x - ballTo.x) >= 25)
      return "먼 포스트로. 슛이 막혀 흘러나오거나 낮은 패스가 오면 마무리";
    if (to.y <= 12 && (to.x < 25 || to.x > 75) && fwd > 6) return "측면 끝까지 뛰어 수비를 끌고 간다. 안쪽이 비고, 크로스 각도가 생긴다";
    if (back > 6) return "뒤로 받친다. 뺏겨도 바로 역습을 막고, 다시 돌릴 패스 길이 된다";
    // 픽소는 공을 따라 한 줄 올라가도 공보다 뒤에 남는다 (균형·뒤 받침).
    // 근거: FA 풋살 원칙(넓이·길이·깊이) https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal
    //       픽소 = 마지막 선수, 뒤에서 균형 https://www.5-a-side.com/tactics/futsal-formations/
    if (position === "FIXO" && fwd > 4) return "공과 거리를 맞춰 한 줄 따라 올라간다. 공보다 뒤에 남아 뺏기면 가장 먼저 막는다";
    if (wider > 6 && sideways) return "넓게 벌린다. 상대 수비 사이가 벌어져 가운데가 열린다";
    if (to.y < from.y - 6 && toBall <= 4) return "앞으로 뛰어 수비를 끌고 간다. 그 자리가 비어 동료가 쓴다";
    if (toBall > 4) return "공 가까이 와서 다음 패스 길을 하나 더 만든다";
    return "옆으로 옮겨 패스 길을 연다";
  }
  if (ballTo && d(to, ballTo) < 14) return "공 가진 상대에게 붙어 앞을 막는다";
  // 공 쪽으로 크게 다가가면 (뒤로 내려오더라도) 압박에 가담하는 것
  if (ballTo && toBall > 10 && d(to, ballTo) < 26) return "공 쪽으로 같이 몰려가 빠져나갈 길을 막는다";
  // 근거: 뺏기면 모두 공과 골문 사이로 먼저 돌아온다 (FIFA 풋살 월드컵 분석 Recovery)
  //       https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/recovery.php
  if (back > 6) return "공보다 골문 쪽으로 먼저 돌아와 가운데와 뒷공간을 지킨다";
  if (toBall > 4) return "공 쪽으로 좁혀 가까운 패스 길을 막는다";
  if (wider > 6 && sideways) return "옆으로 벌려 측면 패스를 받을 상대를 지킨다";
  return "다음 패스를 받을 상대 앞에 선다";
}

/**
 * 상대가 우리 골문 앞(1·2줄)까지 공을 가져오면 슛한다 → 우리 GK가 잡고 그 자리에서 공격 (정현님 12/8: 수비가 끝없이 이어지지 않게).
 * 근거: FA 풋살 가이드 '역습은 공을 뺏어 골문으로 시도하는 것', FIFA '공격이 끝나면 수비하던 팀이 공격으로 바꾼다'.
 * https://community.thefa.com/coaching/futsal/b/game-guide/posts/counter-attacking-in-futsal
 * https://fifatrainingcentre.com/media/native/test/futsal_Defending%20counter-attacks%20as%20a%20team-ES.pdf
 */
export function oppShotKind(b: Board, sit: Situation): "close" | "far" | "wide" | null {
  if (!isOppSim(sit) || builtSteps(b, sit) < 1) return null;
  const ball = b.extras.ball[sit] ?? [];
  const last = ball.at(-1);
  if (!last) return null;
  // 12/14: 막혀서 찬 어려운 슛 (먼 거리·측면 좁은 각도)
  const s = b.extras.oppShot?.[sit];
  if (s && s.at === ball.length) return s.kind;
  return last.y >= (100 * (GRID_ROWS - 2)) / GRID_ROWS ? "close" : null;
}
export function oppShootsNow(b: Board, sit: Situation): boolean {
  return oppShotKind(b, sit) != null;
}

/** 상대 슛을 우리 GK가 잡았다 → 지금 자리 그대로, GK 공으로 공격 시작 */
export function gkSaveToAttack(b: Board, sit: Situation): Board {
  const r = continueSim(b, sit, "attack");
  const gk = r.extras.from?.attack?.[0];
  return gk ? { ...r, extras: { ...r.extras, ball: { ...r.extras.ball, attack: [{ x: gk.x, y: gk.y }] } } } : r;
}
