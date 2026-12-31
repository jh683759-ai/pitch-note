/**
 * 혼자 하는 피지컬 훈련 안내 (정현님 12/31: 피지컬은 각자 하는 것이니 어떤 훈련을 할지 알게).
 * 안내만 한다. 재기·입력·저장 없음 (정현님 12/31: 개인 데이터를 너무 쌓으면 충만주의에서 벗어난다).
 *
 * 근거 (SOURCES와 짝):
 *  - 다시 뛰기: 풋살 선수 40명에서 수준별 차이가 난 건 30m 반복 스프린트였고 5·15m 가속과 방향 전환은 차이가 없었다 (Ayarra 2018).
 *    반복 스프린트 주 2회·6주(30m 6번 × 3세트)가 산소섭취·반복 스프린트·10/20m·방향 전환을 높였다, 훈련된 선수 14~35세 (Thurlow 2024).
 *  - 방향 바꾸기: 점프 훈련 주 2회·6주에 방향 전환 3~5% 빨라짐, 경험 있는 성인 남자 선수 21명 (PMC7693778). 청소년 메타분석도 같은 방향 (PMC12040276).
 *  - 첫발: 짧은 달리기만으로는 효과가 뚜렷하지 않고 힘·점프를 같이 할 때 나아졌다, 축구류 121개 연구 (Nicholson 2020). 사이는 충분히 쉰다 (Haugen 2019).
 *  - 근육 부상: 노르딕 햄스트링이 든 프로그램에서 햄스트링 부상 51% 감소 (van Dyk 2019), 허벅지 안쪽 강화로 사타구니 문제 41% 감소 (Harøy 2019).
 * [판단]: 연구량을 처음 하는 사람에게 맞춰 20분으로 줄인 횟수·쉬는 시간, 첫 2주 70~80%, 경기 전날 쉬기,
 *  혼자 할 수 있게 바꾼 동작(노르딕은 소파에 발 걸기, 허벅지 안쪽은 옆으로 누워 들기).
 */
export type Drill = { name: string; how: string };
export type Block = { min: number; name: string; drills: Drill[] };

const WARM: Block = {
  min: 5,
  name: "몸풀기",
  drills: [
    { name: "가볍게 뛰기", how: "2분. 말하면서 뛸 수 있을 만큼, 제자리에서도 좋아요" },
    { name: "다리 앞뒤로 흔들기", how: "벽을 짚고 양쪽 10번씩" },
    { name: "점점 빠르게 뛰기", how: "스무 걸음씩 3번. 집에서는 제자리에서 무릎 높이 들기" },
  ],
};

const STRENGTH: Block = {
  min: 7,
  name: "힘 기르기 · 두 바퀴",
  drills: [
    { name: "스쿼트 10번", how: "의자에 앉듯이. 무릎이 안쪽으로 모이지 않게" },
    { name: "런지 양쪽 8번씩", how: "한 발 크게 내딛고 천천히 내려갔다 올라오기" },
    { name: "플랭크 30초", how: "팔꿈치로 버티고 엉덩이가 처지지 않게" },
  ],
};

const COOL: Block = { min: 2, name: "마무리", drills: [{ name: "천천히 걷기", how: "숨이 편해질 때까지" }] };

export type Need = { id: string; label: string; where: string; why: string; main: Block };

/** 요즘 아쉬운 것 하나 → 가운데 6분만 바뀐다. 첫 번째가 기본(풋살에서 수준 차이가 난 것) */
export const NEEDS: Need[] = [
  {
    id: "again",
    label: "금방 지쳐요",
    where: "운동장·공원 · 준비물 없음",
    why: "풋살 선수들을 재 보니, 수준에 따라 차이가 난 건 여러 번 다시 뛰는 힘이었어요.",
    main: {
      min: 6,
      name: "다시 뛰기",
      drills: [{ name: "15초 빠르게, 45초 걷기", how: "6번 반복. 6번째도 첫 번째만큼 뛸 수 있는 빠르기로" }],
    },
  },
  {
    id: "turn",
    label: "방향 전환이 늦어요",
    where: "운동장·공원 · 준비물 없음",
    why: "점프와 착지를 주 2회, 6주 한 성인 선수들이 방향을 3~5% 더 빨리 바꿨어요.",
    main: {
      min: 6,
      name: "멈추고 돌기",
      drills: [
        { name: "옆으로 뛰어 한 발로 서기", how: "양쪽 5번씩. 무릎을 굽혀 2초 버티기" },
        { name: "5m 달려가 돌아오기", how: "6번, 사이에 40초 쉬기. 돌기 전 몸을 낮추고 짧은 걸음으로" },
      ],
    },
  },
  {
    id: "first",
    label: "첫발이 느려요",
    where: "운동장·공원 · 준비물 없음",
    why: "짧게 달리기만 하는 것보다 힘 기르기와 점프를 같이 할 때 더 빨라졌어요.",
    main: {
      min: 6,
      name: "치고 나가기",
      drills: [
        { name: "제자리멀리뛰기 5번", how: "착지하고 잠깐 멈췄다가 다시" },
        { name: "10m 달리기 5번", how: "사이에 1분 걷기. 지친 채로 뛰면 빨라지는 연습이 안 돼요" },
      ],
    },
  },
  {
    id: "injury",
    label: "근육을 자주 다쳐요",
    where: "집 · 무거운 소파",
    why: "허벅지 뒤를 강하게 하는 운동을 넣은 팀들은 그곳 부상이 약 절반으로 줄었어요. 지금 아픈 곳이 있으면 다 나은 뒤에 시작해요.",
    main: {
      min: 6,
      name: "허벅지 버티기",
      drills: [
        {
          name: "허벅지 뒤 · 천천히 앞으로 눕기",
          how: "무릎 꿇고 발목을 무거운 소파 밑에 걸어요. 몸을 편 채 천천히 내려가다 손으로 짚기, 5번씩 두 번",
        },
        { name: "허벅지 안쪽 · 아래 다리 들기", how: "옆으로 누워 위쪽 다리는 앞에 두고 아래쪽 다리 들기, 양쪽 10번씩 두 번" },
      ],
    },
  },
];

export const sessionOf = (n: Need): Block[] => [WARM, STRENGTH, n.main, COOL];

/** 늘 보여 준다 (접지 않음, 인계 문서 12/31) */
export const SAFETY = [
  "처음 2주는 전력의 70~80%로만 뛰어요.",
  "어지럽거나 가슴이 아프거나 근육이 당기면 바로 멈춰요. 가슴 통증이 있으면 병원에 가요.",
  "훈련 사이는 이틀 쉬고, 경기 전날은 하지 않아요.",
];

export const SOURCES: { label: string; url: string }[] = [
  { label: "풋살 선수 수준별 체력 비교 (Ayarra 외, 2018)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6231331" },
  { label: "반복 스프린트 훈련 효과 (Thurlow 외, 2024)", url: "https://pubmed.ncbi.nlm.nih.gov/38041768/" },
  { label: "점프 훈련과 방향 전환 (성인 축구 선수, 2020)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7693778/" },
  { label: "짧은 달리기를 빠르게 하는 훈련 (Nicholson 외, 2020)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8124057" },
  { label: "달리기 사이 쉬는 시간 (Haugen 외, 2019)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6872694/" },
  { label: "허벅지 뒤 부상 줄이기 (van Dyk 외, 2019)", url: "https://bjsm.bmj.com/content/early/2019/02/26/bjsports-2018-100045.long" },
  {
    label: "허벅지 안쪽 운동과 사타구니 부상 (Harøy 외, 2019)",
    url: "https://researchprofiles.ku.dk/da/publications/the-adductor-strengthening-programme-prevents-groin-problems-amon/",
  },
  { label: "안전하게 운동하기 (하버드 의대)", url: "https://www.harvardhealth.org/healthbeat/10-tips-for-exercising-safely" },
];
