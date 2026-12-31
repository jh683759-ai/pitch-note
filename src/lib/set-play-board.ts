// 세트피스 판 (정현님 12/9): 약속마다 작은 코트에 공·우리·상대를 단계별로 그린다.
// 12/10: 약속은 작전판에서 고른 축구 유형으로 정해진다 (손으로 고치지 않는다). 인원·선수 이름도 작전판을 따른다.
// 단계 0 = 시작 자리, 단계 1·2·3 = 순서 글 1·2·3줄이 끝났을 때 자리. 앞 단계 → 이 단계 움직임을 화살표로 보여 준다.
// 좌표는 작전판과 같다: % (x 왼쪽 0 → 오른쪽 100, y 상대 골문 0 → 우리 골문 100).
// 서버·클라이언트 공용 (기본 배치·읽기·추천 약속).

export type SetSituation = "kick_in" | "corner" | "free_kick";
export type SetSide = "attack" | "defense";

export type SetPos = { x: number; y: number };
/** opp = 상대 (0 = 상대 GK). 12/10 이전에 저장된 판에는 없다 */
export type SetFrame = { ball: SetPos; spots: SetPos[]; opp?: SetPos[] };
/**
 * labels = 자리 이름 (spots와 같은 순서, 0 = GK). 작전판 인원에 맞춰 늘고 준다 (정현님 12/10)
 * names = 그 자리에 넣은 선수 이름 (작전판에서 같은 포지션 자리의 선수). 없으면 자리 이름만
 */
export type SetBoard = { frames: SetFrame[]; labels: string[]; names?: (string | null)[] };

/** 기본 다섯 자리 이름 (0 = GK). 추천 약속은 이 다섯 명으로 짰고, 다른 인원은 fitBoard로 맞춘다 */
export const SET_LABELS = ["GK", "픽소", "아라", "아라", "피보"];
/** 작전판 인원 범위와 같다 (GK 포함) */
export const MIN_SET_PLAYERS = 3;
export const MAX_SET_PLAYERS = 11;
/** 단계는 시작 + 순서 4줄까지 */
export const MAX_FRAMES = 5;

type XY = [number, number];
const pos = ([x, y]: XY): SetPos => ({ x, y });
const frame = (ball: XY, spots: XY[]): SetFrame => ({ ball: pos(ball), spots: spots.map(pos) });

/** 상황마다 기본 시작 자리. 손대기 전 판, 모르는 값이 왔을 때 */
export function defaultFrame(situation: string, side: string): SetFrame {
  const attack = side !== "defense";
  if (situation === "corner") {
    return attack
      ? frame([3, 3], [[50, 92], [50, 36], [6, 5], [72, 18], [42, 14]])
      : frame([3, 97], [[50, 95], [42, 86], [14, 91], [62, 86], [50, 70]]);
  }
  if (situation === "free_kick") {
    return attack
      ? frame([50, 34], [[50, 92], [50, 40], [28, 24], [72, 24], [50, 12]])
      : frame([50, 66], [[50, 95], [45, 78], [55, 78], [26, 86], [72, 86]]);
  }
  return attack
    ? frame([3, 40], [[50, 92], [6, 42], [30, 32], [72, 36], [46, 16]])
    : frame([3, 62], [[50, 95], [38, 78], [14, 62], [58, 66], [30, 52]]);
}
export const defaultSetBoard = (situation: string, side: string, players = SET_LABELS.length): SetBoard =>
  fitBoard({ frames: [defaultFrame(situation, side)], labels: SET_LABELS }, players, side);

// ----- 인원 맞추기 (정현님 12/10: 작전판 인원을 바꾸면 세트피스 인원도) -----
// 줄일 때: 공을 한 번도 안 만지고 덜 움직이는 필드 선수부터 뺀다 (순서 글의 주인공은 남긴다).
// 늘릴 때: 더한 선수는 모든 단계에서 제자리. 공격이면 뒤에서 역습을 막는 자리(픽소), 수비면 골문 앞 자리(아라).
// 이건 내 판단으로 정한 규칙이다 (추천 약속 자체는 풋살 5명 기준 자료로 짰다).
const near = (a: SetPos, b: SetPos, d: number) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < d;
const dist = (a: SetPos, b: SetPos) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
/** 공에 가장 가까운 사람 (0번 GK 빼고) */
const nearestTo = (ps: SetPos[], ball: SetPos) => ps.reduce((best, p, i) => (i > 0 && (best < 0 || dist(p, ball) < dist(ps[best], ball)) ? i : best), -1);
const EXTRA_ATTACK: XY[] = [[50, 62], [26, 70], [74, 70], [50, 78], [14, 56], [86, 56], [38, 52], [62, 52]];
const EXTRA_DEFENSE: XY[] = [[30, 84], [70, 84], [50, 80], [18, 76], [82, 76], [50, 62], [34, 70], [66, 70]];

export function fitBoard(board: SetBoard, players: number, side: string): SetBoard {
  const n = Math.min(MAX_SET_PLAYERS, Math.max(MIN_SET_PLAYERS, Math.round(players)));
  let { frames, labels } = board;
  while (frames[0].spots.length > n) {
    // 뺄 사람: 공 만진 횟수 × 1000 + 움직인 거리가 가장 작은 필드 선수 (같으면 뒤쪽 번호)
    let drop = -1;
    let best = Infinity;
    for (let i = 1; i < frames[0].spots.length; i++) {
      let score = 0;
      frames.forEach((f, k) => {
        if (near(f.spots[i], f.ball, 4)) score += 1000;
        if (k > 0) score += Math.abs(f.spots[i].x - frames[k - 1].spots[i].x) + Math.abs(f.spots[i].y - frames[k - 1].spots[i].y);
      });
      if (score <= best) {
        best = score;
        drop = i;
      }
    }
    frames = frames.map((f) => ({ ...f, spots: f.spots.filter((_, i) => i !== drop) }));
    labels = labels.filter((_, i) => i !== drop);
    // 상대도 한 명: 키커(첫 단계에 공 옆)와 GK는 남기고, 공을 덜 만지고 덜 움직인 사람
    const opp0 = frames[0].opp;
    if (opp0 && opp0.length > frames[0].spots.length) {
      const kicker = nearestTo(opp0, frames[0].ball);
      let od = -1;
      let ob = Infinity;
      for (let i = 1; i < opp0.length; i++) {
        if (i === kicker) continue;
        let score = 0;
        frames.forEach((f, k) => {
          if (near(f.opp![i], f.ball, 4)) score += 1000;
          if (k > 0) score += Math.abs(f.opp![i].x - frames[k - 1].opp![i].x) + Math.abs(f.opp![i].y - frames[k - 1].opp![i].y);
        });
        if (score <= ob) {
          ob = score;
          od = i;
        }
      }
      frames = frames.map((f) => ({ ...f, opp: f.opp!.filter((_, i) => i !== od) }));
    }
  }
  const extras = side === "defense" ? EXTRA_DEFENSE : EXTRA_ATTACK;
  let c = 0;
  while (frames[0].spots.length < n) {
    // 다른 선수·공과 겹치지 않는 다음 자리 (자리가 모자라면 겹쳐도 놓는다)
    let at = pos(extras[c % extras.length]);
    for (let t = 0; t < extras.length; t++) {
      const cand = pos(extras[(c + t) % extras.length]);
      if (!frames.some((f) => near(f.ball, cand, 8) || f.spots.some((s) => near(s, cand, 8)))) {
        at = cand;
        c += t;
        break;
      }
    }
    c++;
    // 상대도 한 명: 더한 우리 선수가 맡는 사람 (상대 공격 방향 = 위쪽으로 조금)
    const mark = { x: at.x, y: Math.max(3, at.y - 6) };
    frames = frames.map((f) => ({ ...f, spots: [...f.spots, at], ...(f.opp ? { opp: [...f.opp, mark] } : {}) }));
    labels = [...labels, side === "defense" ? "아라" : "픽소"];
  }
  return { frames, labels };
}

const pct = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : null);
function readPos(v: unknown, fallback: SetPos): SetPos {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const x = pct(o.x);
  const y = pct(o.y);
  return x == null || y == null ? fallback : { x, y };
}
function readFrame(v: unknown, fallback: SetFrame): SetFrame | null {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  if (!o || !Array.isArray(o.spots) || o.spots.length !== fallback.spots.length) return null;
  const opp =
    Array.isArray(o.opp) && o.opp.length === fallback.spots.length
      ? (o.opp as unknown[]).map((v, i) => readPos(v, fallback.opp?.[i] ?? fallback.spots[i]))
      : undefined;
  return { ball: readPos(o.ball, fallback.ball), spots: fallback.spots.map((f, i) => readPos((o.spots as unknown[])[i], f)), ...(opp ? { opp } : {}) };
}

/** 저장된 판 읽기. 비었거나 모양이 틀리면 그 상황의 기본 시작 자리 한 단계. 인원은 저장된 첫 단계 자리 수 (12/9 판은 5명) */
export function readSetBoard(v: unknown, situation: string, side: string): SetBoard {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  const firstSpots = Array.isArray(o?.frames) ? (o.frames[0] as { spots?: unknown } | undefined)?.spots : o?.spots;
  const count = Array.isArray(firstSpots) && firstSpots.length >= MIN_SET_PLAYERS && firstSpots.length <= MAX_SET_PLAYERS ? firstSpots.length : SET_LABELS.length;
  const base = defaultSetBoard(situation, side, count);
  const d = base.frames[0];
  const rawLabels = Array.isArray(o?.labels) ? (o.labels as unknown[]) : [];
  const labels = base.labels.map((l, i) => (typeof rawLabels[i] === "string" && rawLabels[i] ? String(rawLabels[i]).slice(0, 4) : l));
  if (!o) return base;
  if (Array.isArray(o.frames)) {
    const frames: SetFrame[] = [];
    for (const f of o.frames.slice(0, MAX_FRAMES)) {
      const r = readFrame(f, frames.at(-1) ?? d);
      if (r) frames.push(r);
    }
    return frames.length ? { frames, labels } : base;
  }
  // 12/9 첫 모양 {ball, spots(ax/ay 화살표)} → 시작 + 화살표 끝 두 단계
  const first = readFrame(o, d);
  if (!first) return base;
  const raw = o as { ball?: { ax?: unknown; ay?: unknown }; spots: { ax?: unknown; ay?: unknown }[] };
  const end = (p: SetPos, r?: { ax?: unknown; ay?: unknown }) => {
    const ax = pct(r?.ax);
    const ay = pct(r?.ay);
    return ax != null && ay != null ? { x: ax, y: ay } : p;
  };
  const second = { ball: end(first.ball, raw.ball), spots: first.spots.map((p, i) => end(p, raw.spots[i])) };
  return { frames: JSON.stringify(second) === JSON.stringify(first) ? [first] : [first, second], labels };
}

export const sameBoard = (a: SetBoard, b: SetBoard) => JSON.stringify(a) === JSON.stringify(b);

// ----- 축구 유형별 추천 약속 -----
// 정현님 12/9: 세트피스도 고른 축구 유형에 맞게. 유형마다 킥인 공격·코너 공격·킥인 수비·코너 수비 넷 (판 단계 + 순서 세 줄).
// 12/10 다시 조사해서 근거 약한 것(수비 넷·퍼거슨)을 고쳤다. 원칙: 약속의 뼈대는 풋살 자료, 유형 색은 확인된 것만.
// 유형 자료는 모두 11인제 프로팀이라, 그걸 풋살 약속으로 옮긴 것 자체는 내 판단이다 (각 줄에 [판단] 표시).
//
// 풋살 뼈대
// [F1] FIFA 풋살 월드컵 2021 공격 킥인: 세트피스 골 92/301 (킥인 32·코너 29). 신호 후 4초 안, 목표는 피보,
//      블록 두 가지(바로 막기 / 막고 보여 주기), 판을 짤 시간이 없으면 뒤로 돌려 3-1로 다시
//      https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-kick-ins.php
// [F2] 같은 대회 킥인 수비: 사람 마크와 지역(1-2-1, 2-2) 두 가지. 지역은 가운데가 비고 2:1에 약하다,
//      몸은 공·내 사람·다른 상대가 다 보이게, 서로 불러서 맡을 사람을 바꾼다
//      https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/kick-in--out-of-possession-.php
// [F3] 같은 대회 코너: 먼 포스트로 띄워 발리 / 가까운 포스트 낮고 강하게, 빠른 코너가 잘 먹혔다, 옵션은 2~3개.
//      수비는 3명 블록이 많고, 가장 큰 약점은 반원 밖으로 띄운 공
//      https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/corners.php
// [F4] FIFA 코너 수비 분석 (아르헨티나·레알·알 힐랄): 자리와 사람을 섞고, 한 명은 짧은 코너를 막고,
//      가장 앞 한 명은 역습 출구로 남긴다. 걷어낸 공이 역습 첫 패스, 터치는 적게
//      https://www.fifatrainingcentre.com/en/game/game-analysis/set-plays/set-play-routines/defensive-corners-exploiting-attacking-outlets.php
//
// 유형 색 (확인된 것)
// - 실리(시메오네): 세트피스가 큰 득점원 (리그 약 1/4, 챔스 38%). 세트피스 코치: 상대가 사람인지 지역인지 보고 계획을 바꾼다 — the42.ie/1824223
// - 점유(펩): 빠른 짧은 코너 2:1 (코너 골 7개 중 3개) — premierleague.com/news/2980186.
//   펩: 요즘 수비는 지역보다 사람 마크, 더 공격적 (일반 수비 이야기) — Squawka / AOL. 세컨드볼을 잡아야 한다 (잉글랜드 축구 이야기) — The National
// - 게겐프레싱(클롭): 압박 속으로 빨리 던지지 말고 짧고 정확하게 발로 (그뢰네마르크) — ESPN, Flashscore.
//   코너 수비는 지역+사람 섞은 기본틀 (Ed Ames 2016 분석) — tomkinstimes.com
// - 압박형 점유(알론소): 코너를 돌려서 푼다 (자카가 상대 사이로) — Bundesliga.com. 높이 압박할 땐 사람, 뚫리면 지역으로 — sempremilan.com
// - 측면(퍼거슨): 98/99 베컴 크로스 → 요크·콜·긱스, 결승 두 골이 베컴 코너에서 — manutd.com.
//   퍼거슨 팀의 세트피스 수비 방식은 자료를 못 찾았다 → 수비 둘은 풋살 기본(F2·F3)만
export type SetTemplate = { situation: SetSituation; side: SetSide; title: string; steps: string[]; board: SetBoard };

/** 시작 자리 + 단계마다 움직인 것만 (b = 공, s = 우리 자리 번호별, o = 상대 자리 번호별) */
type Step = { b?: XY; s?: Record<number, XY>; o?: Record<number, XY> };
/** opp를 주면 상대를 직접 그린 약속 (수비 약속), 없으면 autoOpp로 마크맨을 붙인다 (공격 약속) */
function T(situation: SetSituation, side: SetSide, title: string, steps: string[], ball: XY, spots: XY[], moves: Step[], opp?: XY[]): SetTemplate {
  const first: SetFrame = { ...frame(ball, spots), ...(opp ? { opp: opp.map(pos) } : {}) };
  const frames = [first];
  for (const m of moves) {
    const prev = frames.at(-1)!;
    frames.push({
      ball: m.b ? pos(m.b) : prev.ball,
      spots: prev.spots.map((p, i) => (m.s?.[i] ? pos(m.s[i]) : p)),
      ...(prev.opp ? { opp: prev.opp.map((p, i) => (m.o?.[i] ? pos(m.o[i]) : p)) } : {}),
    });
  }
  return { situation, side, title, steps, board: { frames, labels: SET_LABELS } };
}

/**
 * 공격 약속의 상대 (내 판단 규칙, 정현님 12/10 '상대도 그려서 이해하기 쉽게'):
 * 상대 GK는 골문, 키커 앞에 한 명(5m 밖), 나머지는 우리 선수 한 명씩 골문 쪽에 붙는다.
 * 마크맨은 우리 선수를 한 단계 늦게 따라간다 → 우리가 움직여 빈 곳을 만드는 게 보인다.
 */
function autoOpp(board: SetBoard): SetBoard {
  const f0 = board.frames[0];
  const kicker = nearestTo(f0.spots, f0.ball);
  const goalSide = (p: SetPos): SetPos => ({ x: Math.round(p.x + (50 - p.x) * 0.15), y: Math.max(3, p.y - 6) });
  // 키커 앞 한 명: 규칙상 5m 밖 (x 22칸 = 4.4m, y 8칸 = 3.2m → 5.4m), 공과 상대 골문 사이
  const block: SetPos = {
    x: Math.min(97, Math.max(3, f0.ball.x + (f0.ball.x < 50 ? 22 : -22))),
    y: Math.min(97, Math.max(3, f0.ball.y + (f0.ball.y < 15 ? 8 : -8))),
  };
  const frames = board.frames.map((f, k) => {
    const lag = board.frames[Math.max(0, k - 1)];
    return { ...f, opp: f.spots.map((_, i) => (i === 0 ? { x: 50, y: 4 } : i === kicker ? block : goalSide(lag.spots[i]))) };
  });
  // 통하는 약속이니 마크맨이 패스·드리블 길 한가운데 서 있지 않게 옆으로 비켜 세운다 (12/10 정현님 '공이 상대를 뚫고 간다')
  // 한 길에서 비키다 다른 길로 들어갈 수 있어 두 번 돈다
  for (let pass = 0; pass < 2; pass++) for (let k = 1; k < frames.length; k++) {
    const a = frames[k - 1].ball;
    const b = frames[k].ball;
    for (const f of [frames[k - 1], frames[k]]) f.opp = f.opp!.map((o, i) => (i === 0 ? o : offLane(o, a, b)));
  }
  return { ...board, frames };
}

/** 공 길 a→b 가운데에서 1.8m 안이면 길에서 수직으로 1.8m까지 밀어낸다 (미터로 계산: x 1칸 0.2m, y 1칸 0.4m) */
function offLane(o: SetPos, a: SetPos, b: SetPos): SetPos {
  const P = (p: SetPos) => ({ x: p.x * 0.2, y: p.y * 0.4 });
  const [A, B, O] = [P(a), P(b), P(o)];
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1) return o;
  const t = ((O.x - A.x) * dx + (O.y - A.y) * dy) / len2;
  if (t < 0.1 || t > 0.9) return o;
  const cx = A.x + t * dx;
  const cy = A.y + t * dy;
  const d = Math.hypot(O.x - cx, O.y - cy);
  if (d >= 1.8) return o;
  // 길의 어느 쪽으로 밀지: 원래 있던 쪽 (딱 위면 골문에서 먼 쪽 = 위)
  const len = Math.sqrt(len2);
  let nx = -dy / len;
  let ny = dx / len;
  if (d > 0.01 ? (O.x - cx) * nx + (O.y - cy) * ny < 0 : ny > 0) [nx, ny] = [-nx, -ny];
  const c = (v: number) => Math.round(Math.min(97, Math.max(3, v)));
  return { x: c((cx + nx * 1.8) / 0.2), y: c((cy + ny * 1.8) / 0.4) };
}

/** 약속 하나를 인원 n에 맞춰 그린다 (상대 포함) */
export function buildPlay(t: SetTemplate, players: number): SetTemplate {
  const fitted = fitBoard(t.board, players, t.side);
  return { ...t, board: fitted.frames[0].opp ? fitted : autoOpp(fitted) };
}

/** 축구 유형의 약속 4개 (인원 n). 유형이 없으면 빈 목록 */
export const stylePlays = (style: string | null | undefined, players: number): SetTemplate[] =>
  (style && SET_TEMPLATES[style] ? SET_TEMPLATES[style].map((t) => buildPlay(t, players)) : []);

// ----- 약속 고르기 (정현님 12/31): 상황(킥인·코너 × 공격·수비)마다 유형별 약속 5개 중 하나를 감독이 고른다 -----
// 안 고른 상황은 팀 축구 유형의 약속(추천)을 따라간다. 유형을 바꿔도 직접 고른 약속은 남는다.
/** 상황 키 → 약속을 가져올 유형 id. 추천 그대로인 상황은 없다 */
export type SetPicks = Record<string, string>;
export const slotKey = (p: { situation: string; side: string }) => `${p.situation}:${p.side}`;
const templateIn = (style: string, key: string) => (Object.hasOwn(SET_TEMPLATES, style) ? SET_TEMPLATES[style].findIndex((t) => slotKey(t) === key) : -1);

/** 모르는 값과 '추천과 같은 것'은 뺀다 (추천을 고르면 유형을 따라간다는 뜻) */
export function cleanPicks(style: string | null | undefined, picks: SetPicks): SetPicks {
  return Object.fromEntries(Object.entries(picks).filter(([key, from]) => typeof from === "string" && from !== style && templateIn(from, key) >= 0));
}

/** 팀이 쓰는 약속 4개: 고른 게 있으면 그것, 없으면 유형 추천. from·i = SET_TEMPLATES 위치 */
export function teamPlays(style: string | null | undefined, picks: SetPicks, players: number) {
  if (!style || !SET_TEMPLATES[style]) return [];
  const own = cleanPicks(style, picks);
  return SET_TEMPLATES[style].map((t) => {
    const key = slotKey(t);
    const from = own[key] ?? style;
    const i = templateIn(from, key);
    return { ...buildPlay(SET_TEMPLATES[from][i], players), key, from, i, picked: from !== style };
  });
}

/** 한 상황에서 고를 수 있는 약속들 (유형 추천이 맨 앞) */
export const playOptions = (style: string, key: string) =>
  [style, ...Object.keys(SET_TEMPLATES).filter((id) => id !== style)].flatMap((id) => {
    const i = templateIn(id, key);
    return i < 0 ? [] : [{ from: id, title: SET_TEMPLATES[id][i].title }];
  });

/** 세트피스 자리 이름 → 작전판 포지션 */
const LABEL_POS: Record<string, string> = { GK: "GK", 픽소: "FIXO", 아라: "ALA", 피보: "PIVO" };
/** 작전판 자리(포지션·선수 이름)에서 세트피스 자리마다 선수 이름을 고른다: 같은 포지션 자리를 앞에서부터 하나씩 */
export function namesFor(labels: string[], spots: { position: string; name: string | null }[]): (string | null)[] {
  const used = new Set<number>();
  return labels.map((l) => {
    const i = spots.findIndex((s, j) => !used.has(j) && s.position === LABEL_POS[l]);
    if (i < 0) return null;
    used.add(i);
    return spots[i].name;
  });
}

// 자주 쓰는 시작 자리
// 규칙: 킥인·코너 때 수비는 키커에게서 5m 밖 (풋살 경기 규칙). 코트 40m x 20m라 x 1칸 = 0.2m, y 1칸 = 0.4m.
// 그래서 키커 쪽 한 명은 붙지 않고 5m 밖, 공과 우리 골문 사이에서 패스 길(특히 피보 가는 길)을 막는다
// (FIFA 풋살 코칭 매뉴얼: 수비의 대상은 공이 아니라 패스 길, 피보에게 가는 공을 막는다)
const KICKIN_DEF: XY[] = [[50, 95], [38, 78], [22, 74], [60, 66], [32, 63]];
const CORNER_DEF: XY[] = [[50, 95], [42, 86], [27, 91], [60, 86], [50, 72]];
// 수비 약속의 상대 시작 자리 (0 = 상대 GK, 1 = 키커). 우리 KICKIN_DEF·CORNER_DEF가 한 명씩 맡는 모양
// 킥인: 키커, 우리 D 앞 피보, 공 쪽 아라, 먼 쪽 아라 / 코너: 키커, 가까운 포스트, 먼 포스트, 반원 밖 슈터 (F3)
const KICKIN_OPP: XY[] = [[50, 5], [2, 62], [36, 74], [28, 58], [64, 60]];
const CORNER_OPP: XY[] = [[50, 5], [2, 98], [34, 88], [66, 88], [50, 66]];

export const SET_TEMPLATES: Record<string, SetTemplate[]> = {
  simeone: [
    T("kick_in", "attack", "킥인 피보 직접",
      ["키커가 손을 들면 피보가 골문 앞으로", "키커가 4초 안에 바로 피보에게", "피보가 슛, 아라 둘은 튀어나온 공"],
      [3, 40], [[50, 92], [6, 42], [30, 34], [72, 38], [40, 26]],
      [{ s: { 4: [44, 18] } }, { b: [44, 18], s: { 2: [56, 22], 3: [70, 24] } }, { b: [50, 1], s: { 2: [52, 12], 3: [64, 12] } }]),
    T("corner", "attack", "가까운 포스트 낮게",
      ["피보가 가까운 포스트로 뛴다", "키커는 낮고 빠르게 피보 발로", "피보가 방향만 바꾸고, 아라는 먼 포스트"],
      [3, 3], [[50, 92], [50, 34], [6, 5], [72, 20], [40, 18]],
      [{ s: { 4: [24, 8] } }, { b: [24, 8], s: { 3: [60, 8] } }, { b: [46, 1], s: { 1: [46, 24] } }]),
    // 킥인의 목표는 피보(F1) → 픽소가 상대 피보 뒤에 붙고, 키커 쪽 한 명이 5m 밖에서 피보 가는 길을 막는다(F2·코칭 매뉴얼).
    // 길이 막혀 옆으로 차면 가까운 사람이 끊는다. 상대에 맞춰 사람/지역을 고르는 건 시메오네 쪽 [판단]
    T("kick_in", "defense", "상대 피보 막기",
      ["픽소는 상대 피보 뒤에 붙는다", "키커 쪽 한 명은 5m 밖에서 피보 가는 길을 막는다", "피보 길이 막혀 옆으로 차면 우리 피보가 앞에서 끊는다", "끊으면 측면으로 뛰는 아라에게 바로"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [36, 79] } }, { s: { 2: [24, 70], 3: [48, 70] }, o: { 4: [56, 62] } }, { b: [22, 59], s: { 4: [22, 59] } }, { b: [10, 40], s: { 2: [10, 40] }, o: { 3: [26, 62] } }],
      KICKIN_OPP),
    // 3명 블록 + 반원 밖 (F3) + 역습 출구 (F4) [판단: 유형 색 없음, 실리 축구에 맞는 단단한 기본형]
    T("corner", "defense", "골문 앞 3명 + 반원 밖 1명",
      ["키커 쪽 한 명은 5m 밖에서 짧은 패스를 막고, 픽소·아라는 두 포스트 앞", "반원 밖으로 띄운 공은 피보가 상대보다 먼저 따낸다", "따내면 피보가 상대를 피해 그대로 몰고 나간다"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [42, 91], 3: [58, 91] } }, { b: [45, 70], s: { 4: [45, 70] }, o: { 4: [49, 67] } }, { b: [24, 46], s: { 4: [24, 46] } }],
      CORNER_OPP),
  ],
  pep: [
    T("corner", "attack", "짧은 코너 2:1",
      ["가까운 아라가 키커에게 다가간다", "짧게 주고 키커가 안쪽으로 뛴다", "다시 받아 골문 쪽 (막히면 뒤로 돌린다)", "골문 앞 피보에게 낮게, 피보가 밀어 넣는다"],
      [3, 3], [[50, 92], [50, 38], [6, 5], [24, 22], [56, 12]],
      [{ s: { 3: [14, 12] } }, { b: [14, 12], s: { 2: [24, 8] } }, { b: [24, 8], s: { 4: [46, 8] } }, { b: [48, 1], s: { 4: [47, 4] } }]),
    T("kick_in", "attack", "킥인 돌려서 다시",
      ["바로 넣을 곳이 없으면 픽소에게 뒤로", "3-1 자리로 다시 선다", "빈 쪽으로 넓게 전환", "받은 아라가 먼 포스트 쪽으로 슛, 피보는 튀어나온 공"],
      [3, 55], [[50, 92], [40, 72], [6, 57], [86, 52], [50, 26]],
      [{ b: [40, 72] }, { b: [50, 70], s: { 1: [50, 70], 2: [14, 50], 3: [82, 30] } }, { b: [82, 30] }, { b: [46, 1], s: { 4: [38, 8] } }]),
    // 사람 마크 + 몸 방향 (F2), 키커 쪽은 5m 밖. 펩의 '요즘은 사람 마크' / 끊은 뒤 짧게는 점유 축구에 맞춘 [판단]
    T("kick_in", "defense", "한 명씩 맡기",
      ["한 명씩 상대와 우리 골문 사이에 붙고, 키커 쪽 한 명은 5m 밖에서 안쪽 길을 막는다", "상대가 뛰면 따라가고, 몸은 공과 내가 맡은 상대가 다 보이게", "그 사람에게 차면 앞으로 나와 끊는다", "끊으면 걷어내지 말고 GK에게 돌려 다시 시작"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [36, 79], 2: [24, 70], 3: [64, 65], 4: [29, 63] } }, { s: { 4: [23, 70] }, o: { 3: [20, 65] } }, { b: [16, 64], s: { 4: [16, 64] } }, { b: [50, 94] }],
      KICKIN_OPP),
    // 반원 밖 약점 (F3) + 펩의 세컨드볼 / 잡은 뒤 짧게는 [판단] (F4는 바로 길게를 권한다)
    T("corner", "defense", "반원 밖 한 명",
      ["골문 앞 둘은 가까운 상대에 붙고, 키커 쪽 한 명은 5m 밖", "피보는 반원 밖, 띄운 공과 튀어나온 공 담당", "잡으면 걷어내지 말고 옆으로 짧게"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [36, 91], 3: [66, 91] } }, { b: [50, 69], s: { 4: [50, 69] } }, { b: [64, 82], s: { 3: [64, 82] } }],
      CORNER_OPP),
  ],
  klopp: [
    T("kick_in", "attack", "빠른 킥인",
      ["상대가 서기 전에 피보가 다가온다", "피보 발에 짧게, 아라는 앞으로 뛴다", "피보가 뛰어드는 아라에게", "아라가 바로 슛, 뺏기면 바로 압박"],
      [3, 45], [[50, 92], [44, 60], [6, 47], [62, 32], [26, 32]],
      [{ s: { 4: [18, 40] } }, { b: [18, 40], s: { 3: [60, 16] } }, { b: [60, 16], s: { 2: [20, 32] } }, { b: [47, 1], s: { 4: [36, 24] } }]),
    T("corner", "attack", "빠른 코너 슛",
      ["상대가 서기 전에 픽소가 반원 밖으로", "키커가 바로 낮게 픽소에게", "픽소가 슛, 피보·아라는 튀어나온 공"],
      [3, 3], [[50, 92], [50, 36], [6, 5], [70, 20], [40, 14]],
      [{ s: { 1: [44, 26] } }, { b: [44, 26] }, { b: [52, 1], s: { 3: [62, 8], 4: [44, 8] } }]),
    // 사람 마크(F2) + 받는 사람 압박은 클롭의 압박 성향을 킥인에 옮긴 [판단] (클롭 팀의 킥인 수비 자료는 없음)
    T("kick_in", "defense", "받는 순간 압박",
      ["키커 쪽 한 명은 5m 밖에서 짧은 쪽을 막는다", "공이 가면 가까운 둘이 받는 사람을 덮친다", "둘이 덮쳐 뺏는다", "뺏으면 바로 앞으로"],
      [3, 62], KICKIN_DEF,
      [{ s: { 2: [24, 70] } }, { b: [28, 58], s: { 2: [25, 61], 4: [31, 60] } }, { b: [30, 60] }, { b: [50, 40], s: { 3: [50, 40] } }],
      KICKIN_OPP),
    // 지역+사람 섞기 (클롭 기본틀, Ed Ames) + 역습 출구, 걷어낸 공이 첫 패스 (F4)
    T("corner", "defense", "섞어 막고 바로 역습",
      ["픽소는 가까운 포스트 자리, 먼 쪽 위험한 상대는 아라가 따라붙는다", "골문 앞으로 차면 픽소가 공격수보다 앞에서 걷어낸다", "걷어낸 공은 반원 밖 피보에게 바로", "피보는 측면으로 뛰는 아라에게, 다 같이 앞으로"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [42, 90], 3: [66, 91] } }, { b: [38, 90], s: { 1: [38, 90] }, o: { 2: [44, 92] } }, { b: [50, 72], o: { 4: [46, 68] } }, { b: [70, 52], s: { 2: [20, 60], 3: [70, 52], 4: [50, 56] } }],
      CORNER_OPP),
  ],
  alonso: [
    T("corner", "attack", "코너 돌려서 빈 사람",
      ["픽소가 상대 사이로 움직인다", "키커가 바로 차지 않고 픽소에게 짧게", "픽소가 반대쪽 먼 포스트로", "먼 포스트 아라가 밀어 넣는다"],
      [3, 3], [[50, 92], [36, 32], [6, 5], [76, 16], [52, 10]],
      [{ s: { 1: [30, 22] } }, { b: [30, 22] }, { b: [70, 6], s: { 3: [70, 6] } }, { b: [54, 1], s: { 3: [64, 3] } }]),
    T("kick_in", "attack", "킥인: 길 막아 주고 돌아 나오기",
      ["피보가 아라를 맡은 수비 옆에 서서 길을 막아 준다", "아라가 피보가 막아 준 수비 뒤로 돌아 나온다", "키커가 아라에게", "받으면 바로 슛"],
      [3, 35], [[50, 92], [6, 37], [36, 40], [72, 30], [26, 28]],
      [{ s: { 4: [31, 31] } }, { s: { 2: [22, 18] } }, { b: [22, 18] }, { b: [46, 1], s: { 3: [60, 14] } }]),
    // 알론소: 처음엔 사람, 뚫리면 지역 (sempremilan) → 킥인에서 F2의 두 방식을 이어 쓴다 [판단: 열린 플레이 원칙을 킥인에]
    T("kick_in", "defense", "처음엔 대인, 뚫리면 지역 수비",
      ["처음엔 한 명씩 상대에 따라붙고, 키커 쪽은 5m 밖에서 안쪽 길을 막는다", "공 받은 상대가 몰고 들어온다", "골문 앞 자리로 돌아가 가운데를 닫고 뺏는다", "되찾으면 측면으로 넓게"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [36, 79], 2: [24, 70], 3: [64, 65], 4: [29, 63] } }, { b: [30, 70], o: { 3: [30, 70] } }, { b: [33, 77], s: { 1: [42, 86], 2: [26, 80], 3: [54, 84], 4: [34, 78] }, o: { 2: [40, 81] } }, { b: [8, 58], s: { 2: [8, 58] }, o: { 3: [35, 72] } }],
      KICKIN_OPP),
    // F4 아르헨티나형: 가까운 포스트 자리 + 위험한 상대 사람 + 짧은 코너 막는 한 명이 뺏으면 바로 출구 [판단: 알론소 팀 코너 수비 자료는 없음]
    T("corner", "defense", "지역 + 대인 섞어 막기",
      ["가까운 포스트는 자리를 지키고, 위험한 상대는 한 명이 따라붙는다", "상대가 짧은 코너로 오면 피보가 막으러 나간다", "짧게 주면 피보가 앞에서 끊는다", "뺏으면 피보가 그대로 앞으로 달린다"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [42, 90], 3: [66, 91] } }, { s: { 4: [22, 84] }, o: { 4: [16, 84] } }, { b: [12, 88], s: { 4: [12, 88] } }, { b: [26, 50], s: { 4: [26, 50] } }],
      CORNER_OPP),
  ],
  ferguson: [
    // 먼 포스트로 띄워 발리는 풋살의 전통 코너 (F3), 크로스로 끝내는 건 98/99 베컴 (manutd.com)
    T("corner", "attack", "먼 포스트로 띄우기",
      ["피보는 가까운 포스트로 뛰어 수비를 끈다", "키커는 먼 포스트로 띄우고 아라가 들어온다", "아라가 발리, 픽소는 반원 밖에서 대기"],
      [3, 3], [[50, 92], [50, 34], [6, 5], [82, 24], [40, 20]],
      [{ s: { 4: [30, 8] } }, { b: [66, 8], s: { 3: [66, 8] } }, { b: [54, 1], s: { 1: [50, 28] } }]),
    T("kick_in", "attack", "측면 돌파 크로스",
      ["킥인을 측면 아라에게 짧게", "아라가 엔드라인까지, 피보·아라는 골문 앞으로", "골문 앞 피보에게 낮게 크로스", "피보가 마무리, 먼 쪽 아라는 튀어나온 공"],
      [3, 40], [[50, 92], [6, 42], [12, 30], [76, 36], [44, 22]],
      [{ b: [12, 30] }, { b: [10, 6], s: { 2: [10, 6], 3: [64, 14], 4: [44, 12] } }, { b: [44, 11] }, { b: [50, 1], s: { 3: [58, 8] } }]),
    // 풋살 기본 지역 2-2 (F2 코스타리카), 약점인 가운데는 서로 불러 닫는다. 뺏은 뒤 측면만 퍼거슨 색 [판단]
    T("kick_in", "defense", "지역 수비 2-2",
      ["넷이 2-2로 선다 (키커 쪽 앞자리는 5m 밖)", "상대가 가운데로 들어오면 서로 불러 닫는다", "가운데로 차면 닫은 아라가 끊는다", "뺏으면 측면으로 빠르게"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [30, 84], 2: [27, 67], 3: [54, 84], 4: [44, 66] } }, { s: { 3: [46, 82] }, o: { 2: [42, 77] } }, { b: [38, 76], s: { 3: [38, 76] } }, { b: [12, 48], s: { 2: [12, 48] } }],
      KICKIN_OPP),
    // 먼 포스트로 띄운 공은 수비가 읽기 어렵다 (F3) → 먼 포스트에 한 명. 걷어낸 뒤 측면은 퍼거슨 색 [판단]
    T("corner", "defense", "먼 포스트에 한 명 꼭",
      ["먼 포스트에 아라 한 명이 꼭 선다", "가까운 포스트·가운데는 픽소·피보", "먼 포스트로 띄우면 아라가 걷어낸다", "걷어내면 측면으로 치고 나간다"],
      [3, 97], CORNER_DEF,
      [{ s: { 3: [62, 93] } }, { s: { 1: [42, 91], 4: [50, 82] } }, { b: [62, 92], o: { 3: [62, 89] } }, { b: [86, 60], s: { 3: [86, 60] } }],
      CORNER_OPP),
  ],
};
