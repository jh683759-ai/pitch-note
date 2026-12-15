/**
 * 전술의 기본 (정현님 12/15): 사이트 홈에만 보이는 공개 카드. 시뮬레이션처럼 이어 가지 않고 세트피스처럼 정해진 단계만 넘겨 본다.
 * 세 묶음: ① 우위(무엇을 만드나) ② 우위를 만드는 기본 개념(어떻게 만드나) ③ 서로 반대인 방식 비교.
 *
 * 판: 우리는 위로 공격(↑), GK는 아래. 우리 자리 [GK, 픽소, 아라(왼), 아라(오른), 피보], 상대 [GK, 1~4] = 빨간 ✕.
 * 숫자(자리)는 장면을 보여 주려고 고른 것 = [판단]. 움직임의 원리는 아래 출처.
 *
 * 출처
 * - 우위(숫자·위치·질적): The FA "What is numerical superiority?" https://www.thefa.com/bootroom/resources/coaching/what-is-numerical-superiority
 *   Breaking The Lines "Conceptualising superiorities" https://breakingthelines.com/tactical-analysis/conceptualising-superiorities-in-football
 *   (질적 우위의 '1대1도 다 같지 않다' — 세이룰로, 위치 우위 = 상대 선 사이·뒤에 서기)
 * - 풋살 공격 원칙(폭·길이·깊이, 받쳐 주기·뚫기): The FA https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal
 *   FIFA 폭으로 공간 만들기 https://www.fifatrainingcentre.com/en/practice/futsal/block-2/using-width-to-create-space-in-attack.php
 *   앞·뒤·옆 받쳐 주기 = FA 플레이 원칙(Allen Wade) 정리 https://www.highlandscotssoccer.org/portals/22613/docs/coaching%20resources/principles%20of%20play.pdf
 * - 역습 수적 우위(2대1·3대2): FIFA https://fifatrainingcentre.com/en/practice/futsal/block-4/exploiting-overloads-on-the-counter-attack.php
 * - 수비 전환(수가 모자랄 때 늦추고 돌아오기): FIFA https://www.fifatrainingcentre.com/en/practice/futsal/block-4/defending-the-counter-outnumbered.php
 *   전환에서도 우위 = 상대가 아직 자리를 못 잡은 몇 초의 숫자·공간 차이 (Breaking The Lines, 'dynamic superiority')
 * - 수비(압박·받쳐 주기, 측면·약한 발로 몰기): The FA 풋살 수비 기본기 https://community.thefa.com/coaching/futsal/b/resources/posts/futsals-core-skills-defending-
 *   FIFA 로우블록(측면·골문에서 먼 쪽으로) https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-low-block-and-low-press.php
 * - 압박 신호(등진 받기·느린 패스·측면 패스): Sportplan https://www.sportplan.net/drills/Football/trends/pressing-triggers-winning-ball-back-2025-01.jsp
 * - 맨투맨 vs 지역: The FA 풋살 수비 시스템 https://community.thefa.com/coaching/futsal/b/resources/posts/defensive-systems-in-futsal
 *   FIFA 풋살 월드컵 2021 미드블록(대부분 사람 마크 + 도움·커버, 순수 지역은 적음) https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-mid-block-and-mid-press.php
 * - 점유 vs 역습: Frontiers in Psychology 2023 (스타일에 따라 뛰는 양이 다르다) https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10361297/
 *   The FA 풋살 점유와 역습 https://www.thefa.com/bootroom/resources/coaching/futsal-possession-and-counter-attacking
 * - 경기의 순간(공격·수비·전환): FIFA 풋살 코칭 매뉴얼 https://fifatrainingcentre.com/media/native/community-area-document/resources/futsal/FIFA_GFD_Futsal_Coaching_Manual_EN.pdf
 * - 높은 압박: FIFA https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-high-block-and-high-press.php
 */
import { SET_LABELS, type SetBoard, type SetFrame, type SetPos } from "@/lib/set-play-board";

export type XY = [number, number];
type Step = { b?: XY; s?: Record<number, XY>; o?: Record<number, XY> };
const pos = ([x, y]: XY): SetPos => ({ x, y });

export function board(ball: XY, spots: XY[], opp: XY[], moves: Step[]): SetBoard {
  const frames: SetFrame[] = [{ ball: pos(ball), spots: spots.map(pos), opp: opp.map(pos) }];
  for (const m of moves) {
    const p = frames.at(-1)!;
    frames.push({
      ball: m.b ? pos(m.b) : p.ball,
      spots: p.spots.map((q, i) => (m.s?.[i] ? pos(m.s[i]) : q)),
      opp: p.opp!.map((q, i) => (m.o?.[i] ? pos(m.o[i]) : q)),
    });
  }
  return { frames, labels: SET_LABELS };
}

export type Scene = { tag: string; title: string; steps: string[]; board: SetBoard };
export type Basic = {
  id: string;
  group: "edge" | "how" | "vs";
  name: string;
  /** 한 줄 정의 */
  one: string;
  scenes: Scene[];
  /** 비교 카드: 방식마다 어떤 팀에 맞는지 / 기본 개념: 어떤 우위로 이어지는지 */
  notes?: { label: string; text: string }[];
  /** 같이 보면 좋은 카드·프로 분석 글 */
  links?: { href: string; label: string }[];
  sources: { label: string; url: string }[];
};

const GK: XY = [50, 92];
const OGK: XY = [50, 5];

const S = {
  faNum: { label: "The FA · 수적 우위란", url: "https://www.thefa.com/bootroom/resources/coaching/what-is-numerical-superiority" },
  btl: { label: "Breaking The Lines · 우위의 개념", url: "https://breakingthelines.com/tactical-analysis/conceptualising-superiorities-in-football" },
  faPrin: { label: "The FA · 풋살 원칙", url: "https://community.thefa.com/coaching/futsal/b/game-guide/posts/what-are-the-principles-of-futsal" },
  fifaWidth: { label: "FIFA · 폭으로 공간 만들기", url: "https://www.fifatrainingcentre.com/en/practice/futsal/block-2/using-width-to-create-space-in-attack.php" },
  wade: { label: "FA 플레이 원칙 (앞·뒤·옆 받쳐 주기)", url: "https://www.highlandscotssoccer.org/portals/22613/docs/coaching%20resources/principles%20of%20play.pdf" },
  fifaCounterDef: { label: "FIFA · 수가 모자랄 때 역습 막기", url: "https://www.fifatrainingcentre.com/en/practice/futsal/block-4/defending-the-counter-outnumbered.php" },
  fifaCounter: { label: "FIFA · 역습에서 수적 우위", url: "https://fifatrainingcentre.com/en/practice/futsal/block-4/exploiting-overloads-on-the-counter-attack.php" },
  faDef: { label: "The FA · 풋살 수비 기본기", url: "https://community.thefa.com/coaching/futsal/b/resources/posts/futsals-core-skills-defending-" },
  fifaLow: { label: "FIFA · 로우블록", url: "https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-low-block-and-low-press.php" },
  fifaMid: { label: "FIFA · 풋살 월드컵 2021 미드블록", url: "https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-mid-block-and-mid-press.php" },
  fifaHigh: { label: "FIFA · 높은 압박", url: "https://www.fifatrainingcentre.com/en/game/tournaments/fifa-futsal-world-cup/the-high-block-and-high-press.php" },
  triggers: { label: "Sportplan · 압박 신호", url: "https://www.sportplan.net/drills/Football/trends/pressing-triggers-winning-ball-back-2025-01.jsp" },
  faSys: { label: "The FA · 풋살 수비 시스템", url: "https://community.thefa.com/coaching/futsal/b/resources/posts/defensive-systems-in-futsal" },
  faPoss: { label: "The FA · 풋살 점유와 역습", url: "https://www.thefa.com/bootroom/resources/coaching/futsal-possession-and-counter-attacking" },
  frontiers: { label: "Frontiers in Psychology 2023 · 점유와 역습", url: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10361297/" },
};

export const BASICS: Basic[] = [
  // ---------------------------------------------------------------- ① 우위
  {
    id: "numbers",
    group: "edge",
    name: "숫자 우위",
    one: "공 주변에 상대보다 한 명 더 있게 만든다.",
    scenes: [
      {
        tag: "공격",
        title: "옆에서 한 명 더 붙어 2대1",
        steps: ["픽소가 아라 옆으로 올라와 2대1", "상대가 공 가진 아라에게 붙으면, 비어 있는 픽소에게", "픽소가 앞으로 몰고 들어가 슛"],
        board: board([15, 50], [GK, [40, 70], [15, 50], [80, 52], [58, 26]], [OGK, [18, 42], [54, 44], [76, 40], [58, 18]], [
          { s: { 1: [30, 48] } },
          { b: [30, 48], o: { 1: [14, 45] } },
          { s: { 1: [36, 28] }, b: [46, 3], o: { 1: [24, 38] } },
        ]),
      },
      {
        tag: "수비",
        title: "상대가 한쪽에 모이면 우리도 같이",
        steps: ["상대 한 명이 공 쪽으로 붙어 2대1을 만들려 한다", "우리 피보가 같이 내려와 2대2, 아라는 공에 붙는다", "줄 곳이 없어 상대는 뒤로 돌린다"],
        board: board([80, 55], [GK, [50, 80], [30, 64], [78, 68], [52, 48]], [OGK, [80, 55], [60, 44], [30, 52], [48, 72]], [
          { o: { 2: [70, 60] } },
          { s: { 4: [68, 64], 3: [80, 62] } },
          { b: [52, 38], o: { 3: [52, 38] } },
        ]),
      },
      {
        tag: "공격 전환",
        title: "뺏은 순간 3대2",
        steps: ["가운데서 뺏자마자 양옆 아라가 같이 뛴다 — 상대 뒤엔 두 명뿐", "수비가 공으로 나오면 옆의 아라에게", "아라가 슛, 둘은 골문 앞으로"],
        board: board([50, 56], [GK, [46, 74], [24, 60], [74, 58], [50, 56]], [OGK, [48, 62], [30, 66], [38, 30], [62, 32]], [
          { s: { 4: [50, 42], 2: [20, 40], 3: [80, 40] }, b: [50, 42] },
          { o: { 4: [52, 34] }, s: { 3: [80, 28] }, b: [80, 28] },
          { b: [56, 2], s: { 2: [34, 14], 4: [50, 16] }, o: { 3: [44, 20] } },
        ]),
      },
      {
        tag: "수비 전환",
        title: "뺏긴 순간 상대가 한 명 더 — 늦추고 돌아온다",
        steps: ["뺏겼다 — 상대 셋이 앞으로, 우리 뒤엔 픽소 하나", "픽소는 물러서며 가운데에 — 둘 다 보며 늦춘다", "가까운 아라·피보가 전력으로 돌아와 숫자를 맞춘다"],
        board: board([52, 28], [GK, [50, 58], [24, 34], [76, 36], [52, 28]], [OGK, [48, 32], [36, 46], [66, 46], [50, 18]], [
          { b: [48, 40], o: { 1: [48, 40], 2: [34, 56], 3: [66, 56] } },
          { s: { 1: [50, 70] } },
          { s: { 3: [64, 64], 2: [30, 54], 4: [48, 47] } },
        ]),
      },
    ],
    links: [{ href: "/basics/triangle", label: "만드는 법 · 삼각형과 받쳐 주기" }],
    sources: [S.faNum, S.fifaCounter, S.fifaCounterDef, S.btl],
  },
  {
    id: "space",
    group: "edge",
    name: "공간 우위",
    one: "상대가 없는 곳을 만들고, 거기서 받는다.",
    scenes: [
      {
        tag: "공격",
        title: "피보가 끌고 나오고, 빈 뒤로",
        steps: ["피보가 공 쪽으로 내려오면 붙어 있던 수비가 따라 나온다", "비워진 골문 앞으로 아라가 대각선으로 뛴다", "그 공간으로 한 번에", "슛"],
        board: board([50, 68], [GK, [50, 68], [18, 50], [82, 50], [50, 22]], [OGK, [32, 54], [62, 52], [50, 16], [78, 38]], [
          { s: { 4: [50, 40] }, o: { 3: [50, 34] } },
          { s: { 2: [36, 20] } },
          { b: [36, 20] },
          { b: [44, 2] },
        ]),
      },
      {
        tag: "수비",
        title: "가운데 사이를 닫는다",
        steps: ["가까운 두 아라가 안쪽으로 좁혀 가운데 길을 닫는다", "가운데가 막혀 상대는 측면으로 돌린다", "공 쪽으로 다 같이 옮겨 측면에 가둔다"],
        board: board([50, 42], [GK, [50, 80], [28, 64], [72, 64], [50, 50]], [OGK, [50, 42], [18, 52], [82, 52], [50, 70]], [
          { s: { 2: [40, 64], 3: [60, 64] } },
          { b: [18, 52] },
          { s: { 2: [22, 60], 4: [32, 50], 3: [46, 68], 1: [42, 80] } },
        ]),
      },
      {
        tag: "공격 전환",
        title: "상대가 올라와 있을 때 뺏으면, 그 뒤로",
        steps: ["상대가 다 올라와 있을 때 뺏었다 — 상대 뒤가 비어 있다", "피보가 빈 앞 공간으로 뛰고, 바로 길게", "피보가 GK와 1대1로 슛"],
        board: board([45, 70], [GK, [45, 70], [20, 62], [76, 60], [56, 42]], [OGK, [38, 64], [24, 54], [70, 52], [62, 46]], [
          { s: { 4: [56, 22] } },
          { b: [56, 22] },
          { b: [48, 2], o: { 0: [50, 9] } },
        ]),
      },
      {
        tag: "수비 전환",
        title: "뺏기면 우리 뒤 공간부터 닫는다",
        steps: ["뺏겼다 — 우리가 올라가 있어 뒤 공간이 넓다", "가장 가까운 피보는 공에 붙어 앞으로 못 차게", "나머지는 공보다 먼저 우리 골문 쪽으로 돌아온다", "뒤가 닫혀 상대는 옆으로만 준다"],
        board: board([42, 26], [GK, [50, 56], [22, 36], [72, 34], [42, 26]], [OGK, [40, 31], [62, 44], [30, 48], [52, 18]], [
          { b: [40, 31] },
          { s: { 4: [40, 38] } },
          { s: { 2: [32, 60], 3: [62, 60], 1: [50, 74] } },
          { b: [62, 44] },
        ]),
      },
    ],
    links: [{ href: "/basics/width", label: "만드는 법 · 폭과 깊이" }],
    sources: [S.faPrin, S.fifaWidth, S.fifaCounterDef, S.btl],
  },
  {
    id: "quality",
    group: "edge",
    name: "질적 우위",
    one: "우리 잘하는 선수를 상대와 1대1로 붙인다. 1대1이라고 다 같은 1대1이 아니다.",
    scenes: [
      {
        tag: "공격",
        title: "한쪽에 모이고, 반대편 에이스에게",
        steps: ["세 명이 왼쪽에 모여 상대를 끌어온다", "오른쪽 아라에게 크게 돌린다 — 넓은 곳에 상대 한 명뿐", "아라가 1대1로 제치고 안쪽으로", "슛"],
        board: board([35, 66], [GK, [35, 66], [15, 48], [85, 50], [40, 26]], [OGK, [20, 42], [44, 56], [82, 40], [45, 20]], [
          { s: { 4: [26, 32], 2: [14, 40] }, o: { 4: [30, 26], 2: [36, 58] } },
          { b: [85, 50] },
          { s: { 3: [70, 24] }, b: [70, 24], o: { 3: [80, 30] } },
          { b: [54, 2] },
        ]),
      },
      {
        tag: "수비",
        title: "상대 에이스에겐 둘이",
        steps: ["상대 에이스가 공을 잡으면 가까운 한 명이 앞에서 늦춘다", "다른 한 명이 옆에서 같이 붙어 둘이 하나를 막는다", "줄 곳을 찾는 사이 둘이 같이 뺏는다"],
        board: board([76, 50], [GK, [50, 78], [30, 64], [72, 64], [50, 46]], [OGK, [76, 50], [30, 48], [52, 68], [50, 36]], [
          { s: { 3: [75, 58] } },
          { s: { 4: [66, 50] } },
          { b: [72, 55], s: { 3: [72, 55] } },
        ]),
      },
      {
        tag: "공격 전환",
        title: "뺏으면 가장 잘 모는 선수에게",
        steps: ["뺏자마자 가장 잘 모는 아라에게 먼저", "넓은 쪽으로 몰고 나가 1대1", "제치고 안쪽으로", "슛"],
        board: board([50, 72], [GK, [50, 72], [24, 62], [76, 58], [50, 44]], [OGK, [48, 64], [28, 58], [70, 26], [44, 40]], [
          { b: [76, 58] },
          { s: { 3: [76, 34] }, b: [76, 34], o: { 3: [72, 30] } },
          { s: { 3: [62, 18] }, b: [62, 18] },
          { b: [54, 2] },
        ]),
      },
      {
        tag: "수비 전환",
        title: "뺏기면 상대 에이스 가는 길부터",
        steps: ["뺏겼다 — 상대 에이스가 오른쪽에서 뛰기 시작한다", "가장 가까운 아라가 에이스에게 가는 길부터 막는다", "피보는 공을 늦추고, 픽소는 가운데 뒤를 지킨다", "에이스에게 못 줘 상대는 뒤로 돌린다"],
        board: board([50, 30], [GK, [50, 56], [26, 34], [72, 32], [50, 30]], [OGK, [48, 35], [30, 44], [82, 42], [50, 18]], [
          { b: [48, 35], o: { 3: [82, 52] } },
          { s: { 3: [72, 52] } },
          { s: { 4: [48, 43], 1: [54, 68] } },
          { b: [50, 18] },
        ]),
      },
    ],
    links: [{ href: "/basics/width", label: "만드는 법 · 폭과 깊이 (한쪽에 모이고 반대로)" }],
    sources: [S.btl, S.faDef, S.fifaCounterDef],
  },
  {
    id: "position",
    group: "edge",
    name: "위치 우위",
    one: "상대 선과 선 사이, 상대 뒤에 서서 받는다. 사람 수가 같아도 서 있는 자리로 이긴다.",
    scenes: [
      {
        tag: "공격",
        title: "앞 두 명과 뒤 두 명 사이에서 받기",
        steps: ["피보가 상대 앞 두 명과 뒤 두 명 사이로 내려선다", "앞 두 명 사이로 피보에게 한 번에", "피보가 돌아서면 뒤 두 명이 늦다 — 슛"],
        board: board([50, 70], [GK, [50, 70], [12, 46], [88, 46], [50, 20]], [OGK, [38, 52], [62, 52], [35, 30], [65, 30]], [
          { s: { 4: [50, 41] } },
          { b: [50, 41] },
          { s: { 4: [50, 36] }, b: [50, 2] },
        ]),
      },
      {
        tag: "수비",
        title: "우리 줄 사이에 선 상대",
        steps: ["상대 한 명이 우리 앞줄과 뒷줄 사이로 들어온다", "픽소가 앞으로 붙어 못 돌게 한다", "옆 아라 하나가 내려와 픽소 뒤를 채운다"],
        board: board([50, 38], [GK, [50, 80], [30, 58], [70, 58], [50, 48]], [OGK, [50, 38], [64, 74], [16, 50], [84, 50]], [
          { o: { 2: [50, 66] } },
          { s: { 1: [50, 72] } },
          { s: { 3: [58, 82] } },
        ]),
      },
      {
        tag: "공격 전환",
        title: "뺏은 순간 이미 사이에 서 있는 피보에게",
        steps: ["뺏자마자 상대 두 줄 사이에 서 있던 피보에게 한 번에", "상대 뒤 둘이 아직 자리를 못 잡았다 — 피보가 돌아서 빈 쪽 아라에게", "아라 슛"],
        board: board([44, 72], [GK, [44, 72], [16, 56], [82, 54], [50, 46]], [OGK, [36, 66], [26, 60], [38, 32], [60, 28]], [
          { b: [50, 46] },
          { s: { 3: [80, 26] }, b: [80, 26] },
          { b: [56, 2] },
        ]),
      },
      {
        tag: "수비 전환",
        title: "좋은 자리에 있었으면 바로 되찾는다",
        steps: ["피보가 뺏겼다 — 아라 둘이 공 가까이 서 있었다", "가까운 둘이 바로 둘러싼다 (뺏긴 뒤 몇 초)", "급하게 찬 공을 픽소가 앞에서 끊는다"],
        board: board([50, 32], [GK, [52, 58], [30, 32], [70, 34], [50, 32]], [OGK, [48, 27], [30, 22], [70, 22], [50, 47]], [
          { b: [48, 27] },
          { s: { 2: [42, 26], 3: [56, 25] } },
          { b: [50, 41], s: { 1: [50, 41] } },
        ]),
      },
    ],
    links: [
      { href: "/basics/width", label: "만드는 법 · 폭과 깊이" },
      { href: "/basics/triangle", label: "만드는 법 · 삼각형과 받쳐 주기" },
    ],
    sources: [S.btl, S.fifaHigh, S.fifaCounter],
  },

  // ---------------------------------------------------------------- ② 우위를 만드는 기본 개념
  {
    id: "width",
    group: "how",
    name: "폭과 깊이",
    one: "옆으로 넓게, 앞뒤로 길게 서서 상대 수비 사이를 벌린다.",
    scenes: [
      {
        tag: "공격",
        title: "벌리면 가운데가 빈다",
        steps: ["아라 둘이 양 옆줄까지 벌린다 — 상대 앞 두 명도 따라 벌어진다", "피보가 상대 골문 쪽으로 깊게 — 뒤 두 명이 따라 내려간다", "가운데가 넓게 비어 픽소가 몰고 들어간다"],
        board: board([50, 72], [GK, [50, 72], [38, 56], [62, 56], [50, 40]], [OGK, [42, 48], [58, 48], [44, 32], [56, 30]], [
          { s: { 2: [10, 50], 3: [90, 50] }, o: { 1: [28, 46], 2: [72, 46] } },
          { s: { 4: [50, 16] }, o: { 3: [42, 14], 4: [58, 14] } },
          { s: { 1: [50, 36] }, b: [50, 36] },
        ]),
      },
    ],
    notes: [{ label: "만드는 우위", text: "공간 우위 (벌어진 사이), 질적 우위 (넓은 곳에서 1대1)" }],
    links: [
      { href: "/basics/space", label: "공간 우위" },
      { href: "/basics/quality", label: "질적 우위" },
    ],
    sources: [S.faPrin, S.fifaWidth],
  },
  {
    id: "triangle",
    group: "how",
    name: "삼각형과 받쳐 주기",
    one: "공 가진 선수에게 앞·옆·뒤로 패스 길을 두 개 넘게 열어 준다.",
    scenes: [
      {
        tag: "공격",
        title: "공 주변에 삼각형",
        steps: ["공 가까이 두 명이 앞과 뒤에 서서 삼각형", "앞 길이 막히면 뒤에서 받쳐 준 픽소에게", "공이 옮겨 가면 삼각형도 다시 — 피보가 옆으로 열고 받는다"],
        board: board([18, 52], [GK, [50, 72], [18, 52], [80, 50], [60, 24]], [OGK, [22, 46], [42, 54], [75, 42], [60, 18]], [
          { s: { 1: [34, 66], 4: [30, 32] } },
          { o: { 2: [25, 41] }, b: [34, 66] },
          { s: { 4: [44, 34] }, b: [44, 34] },
        ]),
      },
    ],
    notes: [{ label: "만드는 우위", text: "숫자 우위 (공 주변 한 명 더), 위치 우위 (사이에서 받기)" }],
    links: [
      { href: "/basics/numbers", label: "숫자 우위" },
      { href: "/basics/position", label: "위치 우위" },
    ],
    sources: [S.wade, S.faPrin],
  },
  {
    id: "triggers",
    group: "how",
    name: "압박 신호",
    one: "느린 패스, 등지고 받기, 측면으로 간 공. 이 순간에 다 같이 누른다.",
    scenes: [
      {
        tag: "수비",
        title: "느린 측면 패스 = 신호",
        steps: ["상대가 측면 선수에게 느리게 준다 (신호)", "가까운 둘이 같이 누른다 — 옆줄이 세 번째 수비", "줄 곳이 없어 등 돌린 사이 뺏는다"],
        board: board([50, 22], [GK, [50, 68], [32, 50], [68, 50], [50, 32]], [OGK, [30, 40], [70, 40], [50, 22], [50, 56]], [
          { b: [30, 40] },
          { s: { 2: [30, 47], 4: [38, 36] } },
          { b: [32, 44], s: { 2: [32, 44], 3: [56, 48], 1: [46, 64] } },
        ]),
      },
    ],
    notes: [{ label: "만드는 우위", text: "공 주변 숫자 우위 → 전환 (뺏은 순간 상대가 흩어져 있다)" }],
    links: [{ href: "/basics/numbers", label: "숫자 우위" }],
    sources: [S.triggers, S.faDef],
  },
  {
    id: "force",
    group: "how",
    name: "몰기",
    one: "가운데를 몸으로 막고 측면·약한 발 쪽만 열어, 상대를 점점 불리한 곳으로.",
    scenes: [
      {
        tag: "수비",
        title: "가운데 닫고 옆줄로",
        steps: ["가운데 길을 몸으로 막고 측면 쪽만 열어 둔다", "상대가 열린 측면으로 몰고 간다 — 붙은 아라는 골문 쪽에서 따라간다", "옆줄과 두 번째 수비 사이에 갇힌다", "둘이 붙어 뺏는다"],
        board: board([50, 48], [GK, [48, 78], [28, 62], [52, 58], [62, 42]], [OGK, [50, 48], [20, 52], [82, 50], [45, 72]], [
          { s: { 3: [46, 56] } },
          { b: [74, 60], o: { 1: [74, 60] }, s: { 3: [70, 65] } },
          { s: { 4: [75, 53] } },
          { b: [72, 62], s: { 3: [72, 62] } },
        ]),
      },
    ],
    notes: [{ label: "만드는 우위", text: "옆줄이 한 명 몫 → 수비 숫자 우위, 상대는 어려운 곳에서 어려운 선택만" }],
    links: [{ href: "/basics/numbers", label: "숫자 우위" }],
    sources: [S.faDef, S.fifaLow],
  },

  // ---------------------------------------------------------------- ③ 서로 반대인 방식
  {
    id: "man-zone",
    group: "vs",
    name: "맨투맨 vs 지역 수비",
    one: "사람을 따라갈까, 자리를 지킬까. 같은 장면을 두 방식으로.",
    scenes: [
      {
        tag: "맨투맨",
        title: "자기 상대를 끝까지",
        steps: ["상대 두 명이 서로 엇갈려 뛴다", "맨투맨: 자기 상대를 끝까지 따라간다", "따라가느라 가운데가 비고, 공 가진 상대가 그 사이로 몰고 들어온다"],
        board: board([50, 40], [GK, [50, 78], [30, 62], [70, 62], [50, 47]], [OGK, [50, 40], [28, 56], [72, 56], [50, 72]], [
          { o: { 2: [70, 68], 3: [30, 68] } },
          { s: { 2: [68, 72], 3: [32, 72] } },
          { b: [50, 58], o: { 1: [50, 58] }, s: { 4: [50, 64] } },
        ]),
      },
      {
        tag: "지역",
        title: "자리를 지키고 넘겨받기",
        steps: ["상대 두 명이 서로 엇갈려 뛴다", "지역: 자리를 지키고, 들어온 상대를 넘겨받는다", "가운데가 그대로 막혀 있어 상대는 측면으로"],
        board: board([50, 40], [GK, [50, 78], [30, 62], [70, 62], [50, 47]], [OGK, [50, 40], [28, 56], [72, 56], [50, 72]], [
          { o: { 2: [70, 68], 3: [30, 68] } },
          { s: { 2: [32, 63], 3: [68, 63] } },
          { b: [70, 68], s: { 3: [70, 73] } },
        ]),
      },
    ],
    notes: [
      { label: "맨투맨", text: "누가 누구를 막는지 분명하고 공에 바로 붙는다. 엇갈려 뛰면 끌려 나가 빈 곳이 생기고, 1대1에서 지면 바로 위험. 한 명 한 명 발이 빠른 팀에." },
      { label: "지역", text: "대형이 안 무너져 가운데가 닫혀 있다. 넘겨받을 때 말이 안 맞으면 둘 사이가 빈다. 말로 잘 맞추는 팀, 체력을 아껴야 하는 팀에." },
      { label: "실제로는", text: "프로 풋살도 대부분 사람을 맡되 옆에서 도와주고 뒤를 채우는 '섞어 쓰기'다 (FIFA 2021 분석)." },
    ],
    sources: [S.faSys, S.fifaMid],
  },
  {
    id: "possession-counter",
    group: "vs",
    name: "점유 vs 실리",
    one: "공을 오래 가지며 빈 곳을 만들까, 적게 주고 한 번에 찌를까. 같은 장면(우리 진영에서 뺏음)을 두 방식으로.",
    scenes: [
      {
        tag: "점유",
        title: "돌리면서 상대를 움직인다",
        steps: ["급하게 가지 않고 GK에게 돌려 상대를 끌어낸다", "상대가 올라오면 반대쪽 아라에게", "상대가 옮겨 오는 사이 빈 가운데 피보에게"],
        board: board([45, 72], [GK, [45, 72], [18, 60], [78, 60], [55, 40]], [OGK, [40, 62], [60, 56], [30, 40], [66, 36]], [
          { b: [50, 90], o: { 1: [40, 80], 2: [60, 70] } },
          { b: [78, 60] },
          { o: { 4: [76, 46], 2: [70, 64] }, b: [55, 40] },
        ]),
      },
      {
        tag: "실리",
        title: "뺏자마자 상대 뒤로",
        steps: ["뺏자마자 상대 뒤 빈 공간으로 피보가 뛰고, 길게", "피보가 받아 바로 슛 — 패스 두 번 안에 끝"],
        board: board([45, 72], [GK, [45, 72], [18, 60], [78, 60], [55, 40]], [OGK, [40, 62], [60, 56], [30, 40], [66, 36]], [
          { s: { 4: [56, 16] }, b: [56, 16] },
          { b: [50, 2] },
        ]),
      },
    ],
    notes: [
      { label: "점유", text: "공 다루는 선수가 많은 팀, 우리가 더 잘하는 경기에. 공을 오래 가지면 덜 맞는다. 다만 높은 곳에서 뺏기면 역습을 맞는다." },
      { label: "실리", text: "빠른 선수가 있는 팀, 강한 상대에. 상대가 올라와 뒤가 비어야 통한다. 내려서 버티는 상대에게는 답답할 수 있다." },
      { label: "실제로는", text: "어느 쪽이 정답은 아니고, 잘하는 팀은 둘을 섞는다. 두 방식은 뛰는 양도 다르다 (Frontiers 2023)." },
    ],
    links: [
      { href: "/learn/possession-barca.html", label: "바르사 10/11 점유 축구 분석" },
      { href: "/learn/low-block-atm.html", label: "아틀레티코 15/16 실리 축구 분석" },
    ],
    sources: [S.faPoss, S.frontiers],
  },
  {
    id: "press-block",
    group: "vs",
    name: "높은 압박 vs 내려서 지키기",
    one: "앞에서 뺏을까, 우리 진영에서 기다릴까. 같은 장면(상대 GK 공)을 두 방식으로.",
    scenes: [
      {
        tag: "높은 압박",
        title: "앞에서 다 막고 길게 차게",
        steps: ["다 같이 올라가 가까운 상대를 하나씩 — 픽소는 상대 피보 뒤에 남는다", "짧은 길이 다 막혀 GK가 길게 찬다", "뒤에 남아 있던 픽소가 먼저 따낸다 — 높은 곳에서 되찾았다"],
        board: board(OGK, [GK, [50, 68], [34, 50], [66, 50], [50, 40]], [OGK, [30, 20], [70, 20], [42, 36], [50, 54]], [
          { s: { 4: [50, 24], 2: [32, 26], 3: [68, 26], 1: [50, 62] } },
          { b: [50, 55] },
          { b: [50, 57], s: { 1: [50, 57] } },
        ]),
      },
      {
        tag: "내려서 지키기",
        title: "가운데 닫고 먼 슛만",
        steps: ["다 같이 내려와 촘촘하게 선다", "상대가 앞에서 공을 돌려도 가운데는 막혀 있다", "먼 거리 슛만 남는다 — GK가 잡는다"],
        board: board(OGK, [GK, [50, 68], [34, 50], [66, 50], [50, 40]], [OGK, [30, 20], [70, 20], [42, 36], [50, 54]], [
          { s: { 4: [52, 48], 2: [26, 66], 3: [70, 64], 1: [50, 78] } },
          { b: [28, 40], o: { 1: [28, 40], 3: [44, 40] } },
          { b: [50, 90] },
        ]),
      },
    ],
    notes: [
      { label: "높은 압박", text: "많이 뛸 수 있고 교체가 넉넉한 팀에. 상대 골문 가까이서 뺏으면 바로 슛. 한 번 뚫리면 뒤가 넓으니 마지막 한 명은 꼭 남긴다." },
      { label: "내려서 지키기", text: "체력을 아끼고, 뺏은 뒤 빠르게 나갈 선수가 있는 팀에. 대신 공을 오래 내주고, 뺏은 곳이 우리 골문에서 멀다." },
    ],
    links: [
      { href: "/learn/counterpress-5s.html", label: "레버쿠젠 23/24 압박형 점유 축구 분석" },
      { href: "/learn/low-block-atm.html", label: "아틀레티코 15/16 실리 축구 분석" },
    ],
    sources: [S.fifaHigh, S.fifaLow],
  },
];

export const basic = (id: string) => BASICS.find((b) => b.id === id);

export const GROUPS: { id: Basic["group"]; title: string; sub: string }[] = [
  { id: "edge", title: "우위: 무엇을 만드나", sub: "전술은 결국 상대보다 유리한 곳을 만드는 것. 네 가지 우위예요." },
  { id: "how", title: "기본 개념: 어떻게 만드나", sub: "우위를 만드는 기본 움직임이에요." },
  { id: "vs", title: "비교: 어느 쪽을 고를까", sub: "같은 장면을 두 방식으로 나란히 봐요." },
];

