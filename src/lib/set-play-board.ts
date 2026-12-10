// 세트피스 판 (정현님 12/9): 약속마다 작은 코트에 공·우리 다섯 명을 단계별로 그린다.
// 단계 0 = 시작 자리, 단계 1·2·3 = 순서 글 1·2·3줄이 끝났을 때 자리. 앞 단계 → 이 단계 움직임을 화살표로 보여 준다.
// 좌표는 작전판과 같다: % (x 왼쪽 0 → 오른쪽 100, y 상대 골문 0 → 우리 골문 100).
// 서버·클라이언트 공용 (기본 배치·읽기·추천 약속).

export type SetSituation = "kick_in" | "corner" | "free_kick";
export type SetSide = "attack" | "defense";

export type SetPos = { x: number; y: number };
export type SetFrame = { ball: SetPos; spots: SetPos[] };
/** labels = 자리 이름 (spots와 같은 순서, 0 = GK). 작전판 인원에 맞춰 늘고 준다 (정현님 12/10) */
export type SetBoard = { frames: SetFrame[]; labels: string[] };

/** 기본 다섯 자리 이름 (0 = GK). 추천 약속은 이 다섯 명으로 짰고, 다른 인원은 fitBoard로 맞춘다 */
export const SET_LABELS = ["GK", "고정", "아라", "아라", "피보"];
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
// 늘릴 때: 더한 선수는 모든 단계에서 제자리. 공격이면 뒤에서 역습을 막는 자리(고정), 수비면 골문 앞 자리(아라).
// 이건 내 판단으로 정한 규칙이다 (추천 약속 자체는 풋살 5명 기준 자료로 짰다).
const near = (a: SetPos, b: SetPos, d: number) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < d;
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
    frames = frames.map((f) => ({ ...f, spots: [...f.spots, at] }));
    labels = [...labels, side === "defense" ? "아라" : "고정"];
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
  return { ball: readPos(o.ball, fallback.ball), spots: fallback.spots.map((f, i) => readPos((o.spots as unknown[])[i], f)) };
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
// 근거 (12/9 조사)
// - 풋살 공통: FIFA 풋살 월드컵 2021 기술 분석 — 세트피스 골 92/301 (킥인 32·코너 29), 킥인은 4초 안 신호로 피보를 노린다,
//   블록(바로 막기 / 막고 보여 주기), 바로 넣을 곳이 없으면 뒤로 돌려 3-1로 다시 만든다. 코너는 가까운 포스트 낮게 /
//   먼 포스트 띄워 발리 / D 바깥, 빠른 코너는 짧은 패스와 슛. 잘하는 팀은 옵션 2~3개.
//   킥인 수비는 사람 마크와 지역 두 가지 (지역은 약점이 있다), 몸 방향이 중요.
//   https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/attacking-kick-ins.php
//   https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/corners.php
//   https://fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/kick-in--out-of-possession-.php
// - 코너 수비 + 역습 출구: 자리와 사람을 섞어 막고, 한 명은 D 근처에 남겨 걷어낸 공으로 바로 역습 (FIFA 세트피스 분석)
//   https://www.fifatrainingcentre.com/en/game/game-analysis/set-plays/set-play-routines/defensive-corners-exploiting-attacking-outlets.php
// - 실리(시메오네): 세트피스가 큰 득점원 (리그 골 약 1/4, 챔스 38%), 상대에 맞춘 약속 — the42.ie
// - 점유(펩): 짧은 코너 비율이 높다, 코너 골 7개 중 3개가 2:1로 시작한 빠른 짧은 코너 — Premier League "How Man City use short corners".
//   수비는 '튀어나온 공(세컨드볼)을 잡는 것'이 가장 좋은 방법 (펩 인터뷰)
// - 게겐프레싱(클롭): 빠르게 할 때와 기다릴 때를 고른다, 빠른 재개는 역습의 시작, 짧게 발로 줘서 공을 지킨다 — LFC 스로인 코치 그뢰네마르크
// - 압박형 점유(알론소): 코너를 돌려서 푼다 (자카가 상대 사이로 움직여 받기), 23/24 세트피스 골 15 — Bundesliga.com, FotMob
// - 측면(퍼거슨): 측면에서 띄우는 크로스, 키 큰 선수가 마무리 — 98/99 맨유 분석
export type SetTemplate = { situation: SetSituation; side: SetSide; title: string; steps: string[]; board: SetBoard };

/** 시작 자리 + 단계마다 움직인 것만 (b = 공, s = 자리 번호별) */
type Step = { b?: XY; s?: Record<number, XY> };
function T(situation: SetSituation, side: SetSide, title: string, steps: string[], ball: XY, spots: XY[], moves: Step[]): SetTemplate {
  const frames = [frame(ball, spots)];
  for (const m of moves) {
    const prev = frames.at(-1)!;
    frames.push({
      ball: m.b ? pos(m.b) : prev.ball,
      spots: prev.spots.map((p, i) => (m.s?.[i] ? pos(m.s[i]) : p)),
    });
  }
  return { situation, side, title, steps, board: { frames, labels: SET_LABELS } };
}

// 자주 쓰는 시작 자리
const KICKIN_DEF: XY[] = [[50, 95], [38, 78], [14, 62], [58, 66], [30, 52]];
const CORNER_DEF: XY[] = [[50, 95], [42, 86], [14, 92], [60, 86], [50, 72]];

export const SET_TEMPLATES: Record<string, SetTemplate[]> = {
  simeone: [
    T("kick_in", "attack", "킥인 피보 직접",
      ["키커는 신호 한 번, 피보가 골문 앞으로", "키커가 4초 안에 바로 피보에게", "피보가 슛, 아라 둘은 튀어나온 공"],
      [3, 40], [[50, 92], [6, 42], [30, 34], [72, 38], [40, 26]],
      [{ s: { 4: [44, 18] } }, { b: [44, 18], s: { 2: [56, 22], 3: [70, 24] } }, { b: [50, 1], s: { 2: [52, 12], 3: [64, 12] } }]),
    T("corner", "attack", "가까운 포스트 낮게",
      ["피보가 가까운 포스트로 뛴다", "키커는 낮고 빠르게 피보 발로", "피보가 방향만 바꾸고, 아라는 먼 포스트"],
      [3, 3], [[50, 92], [50, 34], [6, 5], [72, 20], [40, 18]],
      [{ s: { 4: [24, 8] } }, { b: [24, 8], s: { 3: [60, 8] } }, { b: [46, 1], s: { 1: [46, 24] } }]),
    T("kick_in", "defense", "공 쪽 좁히고 길게",
      ["공 가까운 쪽으로 넷이 좁힌다", "고정이 상대 피보 앞에서 패스를 끊는다", "뺏으면 피보에게 길게"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [32, 78], 3: [42, 70], 4: [26, 58] } }, { b: [26, 80], s: { 1: [26, 80] } }, { b: [30, 40], s: { 4: [30, 40] } }]),
    T("corner", "defense", "코너 좁게 막고 길게",
      ["키커 앞 한 명이 짧은 패스를 막는다", "나머지는 골문 앞 자리를 나눠 지키고 걷어낸다", "걷어내면 피보가 바로 앞으로 달린다"],
      [3, 97], [[50, 95], [42, 86], [22, 88], [60, 86], [50, 72]],
      [{ s: { 2: [10, 91] } }, { b: [38, 88], s: { 1: [38, 88] } }, { b: [50, 38], s: { 4: [50, 38] } }]),
  ],
  pep: [
    T("corner", "attack", "짧은 코너 2:1",
      ["가까운 아라가 키커에게 다가간다", "짧게 주고 키커가 안쪽으로 뛴다", "다시 받아 골문 쪽, 막히면 뒤로 돌린다"],
      [3, 3], [[50, 92], [50, 38], [6, 5], [24, 22], [56, 12]],
      [{ s: { 3: [14, 12] } }, { b: [14, 12], s: { 2: [24, 8] } }, { b: [24, 8], s: { 4: [46, 8] } }]),
    T("kick_in", "attack", "킥인 돌려서 다시",
      ["바로 넣을 곳이 없으면 고정에게 뒤로", "3-1 자리로 다시 선다", "빈 쪽으로 넓게 전환"],
      [3, 55], [[50, 92], [40, 72], [6, 57], [86, 52], [50, 26]],
      [{ b: [40, 72] }, { b: [50, 70], s: { 1: [50, 70], 2: [14, 50], 3: [86, 46] } }, { b: [86, 46] }]),
    T("kick_in", "defense", "패스길 가운데 막기",
      ["공 쪽 한 명은 키커 앞, 몸은 안쪽을 막게", "나머지는 가운데 패스길에 선다", "뺏으면 걷어내지 말고 짧게 시작"],
      [3, 62], KICKIN_DEF,
      [{ s: { 2: [10, 62] } }, { s: { 1: [30, 80], 3: [40, 70], 4: [24, 58] } }, { b: [30, 80], s: { 3: [52, 74] } }]),
    T("corner", "defense", "튀어나온 공 잡기",
      ["골문 앞 셋은 가까운 상대에 붙는다", "피보는 D 바깥에서 튀어나온 공을 기다린다", "잡으면 걷어내지 말고 짧게 돌린다"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [36, 88], 3: [58, 88] } }, { b: [48, 74], s: { 4: [48, 74] } }, { b: [62, 80], s: { 3: [62, 80] } }]),
  ],
  klopp: [
    T("kick_in", "attack", "빠른 킥인",
      ["상대가 서기 전에 피보가 다가온다", "피보 발에 짧게, 아라는 앞으로 뛴다", "피보가 뛰어드는 아라에게, 뺏기면 바로 압박"],
      [3, 45], [[50, 92], [44, 60], [6, 47], [62, 32], [26, 32]],
      [{ s: { 4: [18, 40] } }, { b: [18, 40], s: { 3: [60, 16] } }, { b: [60, 16], s: { 2: [20, 32] } }]),
    T("corner", "attack", "빠른 코너 슛",
      ["상대가 서기 전에 고정이 D 바깥으로", "키커가 바로 낮게 고정에게", "고정이 슛, 피보·아라는 튀어나온 공"],
      [3, 3], [[50, 92], [50, 36], [6, 5], [70, 20], [40, 14]],
      [{ s: { 1: [44, 26] } }, { b: [44, 26] }, { b: [52, 1], s: { 3: [62, 8], 4: [44, 8] } }]),
    T("kick_in", "defense", "받는 순간 압박",
      ["한 명은 키커 앞에서 짧은 쪽을 막는다", "공이 가면 가까운 둘이 받는 사람을 덮친다", "뺏으면 바로 앞으로"],
      [3, 62], KICKIN_DEF,
      [{ s: { 2: [10, 64] } }, { b: [24, 70], s: { 1: [28, 72], 4: [22, 64] } }, { b: [50, 40], s: { 3: [50, 40] } }]),
    T("corner", "defense", "코너 막고 바로 역습",
      ["골문 앞 셋이 자리를 나눠 지킨다", "걷어낸 공은 D 바깥 피보 쪽으로", "다 같이 앞으로, 뺏기면 바로 다시 압박"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [38, 88], 3: [58, 88] } }, { b: [50, 72] }, { b: [44, 36], s: { 2: [20, 60], 3: [70, 52], 4: [44, 36] } }]),
  ],
  alonso: [
    T("corner", "attack", "코너 돌려서 빈 사람",
      ["고정이 상대 사이로 움직인다", "키커가 바로 차지 않고 고정에게 짧게", "고정이 반대쪽 먼 포스트로"],
      [3, 3], [[50, 92], [36, 32], [6, 5], [76, 16], [52, 10]],
      [{ s: { 1: [30, 22] } }, { b: [30, 22] }, { b: [70, 6], s: { 3: [70, 6] } }]),
    T("kick_in", "attack", "킥인 블록하고 돌아 나오기",
      ["피보가 수비 한 명 앞에 서서 막는다 (블록)", "아라가 블록 뒤로 돌아 나온다", "키커가 아라에게, 받으면 바로 슛"],
      [3, 35], [[50, 92], [6, 37], [36, 40], [72, 30], [26, 28]],
      [{ s: { 4: [24, 26] } }, { s: { 2: [22, 18] } }, { b: [22, 18] }]),
    T("kick_in", "defense", "5초 안에 되찾기",
      ["공 쪽으로 다 같이 좁힌다", "받는 선수에게 가까운 둘이 바로 붙는다", "되찾으면 측면으로 빠르고 넓게"],
      [3, 62], KICKIN_DEF,
      [{ s: { 1: [30, 78], 3: [40, 68], 4: [24, 56] } }, { b: [22, 66], s: { 1: [26, 70], 2: [18, 62] } }, { b: [80, 50], s: { 3: [80, 50] } }]),
    T("corner", "defense", "자리와 사람 섞어 막기",
      ["가까운 포스트는 자리, 위험한 상대는 사람으로", "피보는 짧은 코너를 막으러 나간다", "뺏으면 넓게 퍼져 짧게 시작"],
      [3, 97], CORNER_DEF,
      [{ s: { 1: [34, 88], 3: [56, 86] } }, { s: { 4: [20, 84] } }, { b: [70, 78], s: { 2: [10, 70], 3: [70, 78] } }]),
  ],
  ferguson: [
    T("corner", "attack", "먼 포스트로 띄우기",
      ["피보는 가까운 포스트로 뛰어 수비를 끈다", "키커는 먼 포스트로 띄우고 아라가 들어온다", "아라가 발리, 고정은 D 바깥에서 대기"],
      [3, 3], [[50, 92], [50, 34], [6, 5], [82, 24], [40, 20]],
      [{ s: { 4: [30, 8] } }, { b: [66, 8], s: { 3: [66, 8] } }, { b: [54, 1], s: { 1: [50, 28] } }]),
    T("kick_in", "attack", "측면 돌파 크로스",
      ["킥인을 측면 아라에게 짧게", "아라가 엔드라인까지, 피보·아라는 골문 앞으로", "골문 앞으로 낮게 크로스"],
      [3, 40], [[50, 92], [6, 42], [12, 30], [76, 36], [44, 22]],
      [{ b: [12, 30] }, { b: [10, 6], s: { 2: [10, 6], 3: [64, 14], 4: [44, 12] } }, { b: [46, 8] }]),
    T("kick_in", "defense", "바깥으로 몰기",
      ["공 쪽 아라는 안쪽을 막고 선다", "받은 상대를 터치라인 쪽으로 몬다", "뺏으면 측면으로 빠르게"],
      [3, 62], KICKIN_DEF,
      [{ s: { 2: [16, 60] } }, { b: [8, 72], s: { 1: [22, 80], 2: [12, 72] } }, { b: [12, 40], s: { 4: [12, 40] } }]),
    T("corner", "defense", "먼 포스트에 한 명 꼭",
      ["먼 포스트에 아라 한 명이 꼭 선다", "가까운 포스트·가운데는 고정·피보", "걷어내면 측면으로 치고 나간다"],
      [3, 97], CORNER_DEF,
      [{ s: { 3: [62, 94] } }, { s: { 1: [32, 90], 4: [46, 84] } }, { b: [86, 60], s: { 3: [86, 60] } }]),
  ],
};
