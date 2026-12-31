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
 *  - 즐겁게 (정현님 12/31: 핵심은 즐겁게 배우는 것, 유럽 유소년 육성처럼): 잉글랜드 축구협회는 어린 선수에게 즐거운 방법으로, 공을 많이 만지고,
 *    드리블·돌기를 여러 가지로 해 보게 하라고 한다 (The FA). 그래서 공으로 하는 놀이로 짠다.
 *  - 공을 몰면서 해도 된다: 공 몰고 도는 고강도 훈련 주 2회·10주에 산소섭취가 63.4 → 69.8로 올랐다, 유소년 선수 11명·비교군 없음 (McMillan 2005).
 * [판단]: 놀이 이름과 상황, 공을 넣은 동작, 연구량을 처음 하는 사람에게 맞춰 20분으로 줄인 횟수·쉬는 시간, 첫 2주 70~80%, 경기 전날 쉬기,
 *  혼자 할 수 있게 바꾼 동작(노르딕은 소파에 발 걸기, 허벅지 안쪽은 옆으로 누워 들기).
 */
export type Drill = { name: string; how: string };
export type Block = { min: number; name: string; drills: Drill[] };

const WARM: Block = {
  min: 5,
  name: "공이랑 몸풀기",
  drills: [
    { name: "공 몰고 산책", how: "3분. 발바닥, 안쪽, 바깥쪽 마음대로. 점점 빠르게" },
    { name: "리프팅", how: "2분. 떨어뜨려도 괜찮아요. 안 되면 한 번 튀기고 차기" },
  ],
};
// 집에서 하는 날
const WARM_HOME: Block = {
  min: 5,
  name: "공이랑 몸풀기",
  drills: [
    { name: "발바닥으로 공 굴리기", how: "3분. 좋아하는 노래 한 곡에 맞춰 양발 번갈아" },
    { name: "제자리에서 무릎 들기", how: "2분. 천천히 시작해 점점 높이" },
  ],
};

const STRENGTH: Block = {
  min: 7,
  name: "공이랑 힘 기르기 · 두 바퀴",
  drills: [
    { name: "공 들고 스쿼트 10번", how: "의자에 앉듯이 내려가고, 일어나며 공을 머리 위로" },
    { name: "런지하며 다리 밑으로 공 넘기기", how: "양쪽 8번씩. 한 발 크게 내딛고 천천히" },
    { name: "플랭크하며 공 굴리기", how: "30초. 한 손에서 다른 손으로, 엉덩이가 처지지 않게" },
  ],
};

const COOL: Block = {
  min: 2,
  name: "마무리",
  drills: [{ name: "천천히 걷기", how: "오늘 제일 재미있던 순간을 떠올리면서" }],
};

export type Need = { id: string; label: string; where: string; why: string; home?: boolean; main: Block };

/** 해 보고 싶은 것 하나 → 가운데 6분 놀이가 바뀐다. 첫 번째가 기본(풋살에서 수준 차이가 난 것) */
export const NEEDS: Need[] = [
  {
    id: "again",
    label: "끝까지 뛰고 싶어요",
    where: "운동장·공원 · 공",
    why: "풋살 선수들을 재 보니, 수준에 따라 차이가 난 건 여러 번 다시 뛰는 힘이었어요.",
    main: {
      min: 6,
      name: "역습 여섯 번",
      drills: [
        { name: "15초 역습", how: "방금 공을 뺏었어요! 공을 몰고 상대 골문까지 빠르게" },
        { name: "45초 돌아오기", how: "공을 굴리며 걸어서 제자리로. 이렇게 6번, 마지막 역습도 처음처럼" },
      ],
    },
  },
  {
    id: "turn",
    label: "휙 돌아서고 싶어요",
    where: "운동장·공원 · 공, 물병 2개",
    why: "점프와 착지를 주 2회, 6주 한 성인 선수들이 방향을 3~5% 더 빨리 바꿨어요.",
    main: {
      min: 6,
      name: "수비 따돌리기",
      drills: [
        { name: "옆으로 뛰어 얼음!", how: "양쪽 5번씩. 한 발로 내려서 무릎을 굽히고 2초 버티기" },
        { name: "물병 수비 돌아 나오기", how: "5m 떨어진 물병까지 몰고 가 휙 돌아오기. 6번, 매번 다른 방법으로. 사이에 40초 쉬기" },
      ],
    },
  },
  {
    id: "first",
    label: "먼저 치고 나가고 싶어요",
    where: "운동장·공원 · 공",
    why: "짧게 달리기만 하는 것보다 힘 기르기와 점프를 같이 할 때 더 빨라졌어요.",
    main: {
      min: 6,
      name: "공보다 먼저",
      drills: [
        { name: "제자리멀리뛰기 5번", how: "착지하고 잠깐 멈추기. 한 뼘 더 멀리 가 보기" },
        { name: "굴러가는 공 따라잡기 5번", how: "공을 앞으로 굴리고 10m 안에 잡기. 잡으면 다음엔 조금 더 세게. 사이에 1분 걷기" },
      ],
    },
  },
  {
    id: "injury",
    label: "안 다치고 오래 하고 싶어요",
    where: "집 · 공, 무거운 소파",
    why: "허벅지 뒤를 강하게 하는 운동을 넣은 팀들은 그곳 부상이 약 절반으로 줄었어요. 지금 아픈 곳이 있으면 다 나은 뒤에 시작해요.",
    home: true,
    main: {
      min: 6,
      name: "천천히 버티기",
      drills: [
        {
          name: "슬로모션으로 넘어지기",
          how: "허벅지 뒤. 무릎 꿇고 발목을 소파 밑에 걸어요. 몸을 편 채 최대한 천천히 내려가다 손으로 짚기, 5번씩 두 번",
        },
        { name: "아래 다리 들기", how: "허벅지 안쪽. 옆으로 누워 위쪽 다리는 앞에 두고 아래쪽 다리 들기, 양쪽 10번씩 두 번" },
      ],
    },
  },
];

export const sessionOf = (n: Need): Block[] => [n.home ? WARM_HOME : WARM, STRENGTH, n.main, COOL];

/** 늘 보여 준다 (접지 않음, 인계 문서 12/31) */
export const SAFETY = [
  "처음 2주는 전력의 70~80%로만 뛰어요.",
  "어지럽거나 가슴이 아프거나 근육이 당기면 바로 멈춰요. 가슴 통증이 있으면 병원에 가요.",
  "훈련 사이는 이틀 쉬고, 경기 전날은 하지 않아요.",
];

export const SOURCES: { label: string; url: string }[] = [
  { label: "풋살 선수 수준별 체력 비교 (Ayarra 외, 2018)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6231331" },
  { label: "반복 스프린트 훈련 효과 (Thurlow 외, 2024)", url: "https://pubmed.ncbi.nlm.nih.gov/38041768/" },
  { label: "공 몰며 하는 체력 훈련 (McMillan 외, 2005)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC1725215" },
  {
    label: "즐겁게 공과 친해지기 (잉글랜드 축구협회)",
    url: "https://www.thefa.com/bootroom/resources/coaching/how-to-help-5-11-year-olds-stay-on-the-ball-and-master-it",
  },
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
