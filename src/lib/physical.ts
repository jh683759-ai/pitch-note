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
 * 공 기술 (정현님 12/31: 슛·패스 등도 고르게. 벽이나 시설 없이 혼자):
 *  - 슛: 풋살 월드컵 골 열에 여덟은 한두 번 만에 찬 슛 (The FA 분석). 다리 동작보다 맞힐 곳에 집중할 때 더 정확했다, 대학생 90명 (PMC12568229).
 *  - 패스: 안쪽은 정확하고 바깥쪽은 몸을 안 열어 속이기 좋다 (England Football).
 *  - 받기: 발바닥·발등, 가고 싶은 쪽으로 첫 터치, 받기 전에 둘러보기 (FIFA 풋살 볼 컨트롤, The FA 받기).
 *  - 제치기: 발바닥으로 끌고 돌기, 속도와 방향 바꾸기 (The FA 발바닥, England Football 드리블).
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

export type Group = "ball" | "body";
export const GROUPS: { id: Group; label: string }[] = [
  { id: "ball", label: "공 다루기" },
  { id: "body", label: "몸" },
];

/** main: 몸풀기와 마무리 사이 13분. 몸은 힘 기르기 7 + 놀이 6, 공은 놀이 둘 7 + 6 */
export type Need = { id: string; group: Group; label: string; where: string; why: string; home?: boolean; main: Block[] };

/** 잘하고 싶은 것 하나 → 가운데 13분이 바뀐다 */
export const NEEDS: Need[] = [
  {
    id: "shoot",
    group: "ball",
    label: "슛",
    where: "운동장·풋살장 · 공, 물병 2개",
    why: "풋살 월드컵에서 나온 골 열에 여덟은 한두 번 만에 찬 슛이었어요.",
    main: [
      {
        min: 7,
        name: "구석 맞히기",
        drills: [
          {
            name: "물병 맞히기",
            how: "골대 양쪽 구석에 물병을 세우고 열 걸음 앞에서 차요. 어느 쪽인지 먼저 말하고, 발 말고 물병만 보기",
          },
          { name: "골대가 없으면", how: "물병 두 개 사이가 골대예요. 뒤가 막힌 곳에서 해야 공을 덜 주우러 가요" },
        ],
      },
      {
        min: 6,
        name: "두 번 만에 슛",
        drills: [{ name: "툭 밀고 바로 슛", how: "한 번 밀어 놓고 바로 차요. 오른발 왼발 번갈아, 넣으면 마음껏 세리머니" }],
      },
    ],
  },
  {
    id: "pass",
    group: "ball",
    label: "패스",
    where: "운동장·공원 · 공, 물병 1개",
    why: "발 안쪽은 정확하고, 바깥쪽은 상대를 속이기 좋아요. 둘 다 놀면서 익혀요.",
    main: [
      {
        min: 7,
        name: "물병 볼링",
        drills: [{ name: "발 안쪽으로 쓰러뜨리기", how: "다섯 걸음 앞에서 시작해요. 쓰러뜨리면 한 걸음 뒤로, 오른발 왼발 번갈아" }],
      },
      {
        min: 6,
        name: "딱 멈추는 패스",
        drills: [
          { name: "물병 옆에 세우기", how: "열 걸음 앞 물병 바로 옆에 공이 멈추게 세기를 맞춰요. 안쪽으로 한 번, 바깥쪽으로 한 번" },
        ],
      },
    ],
  },
  {
    id: "receive",
    group: "ball",
    label: "받기",
    where: "운동장·공원 · 공",
    why: "가고 싶은 쪽으로 첫 터치를 하면 바로 다음 플레이를 할 수 있어요.",
    main: [
      {
        min: 7,
        name: "하늘 공 받기",
        drills: [
          { name: "던지고 발로 받기", how: "공을 머리 위로 던지고 발등이나 발바닥으로 받아요. 잘되면 조금씩 더 높이" },
        ],
      },
      {
        min: 6,
        name: "보고 받기",
        drills: [
          { name: "뒤를 보고 첫 터치", how: "공을 던져 놓고 어깨 너머를 한 번 본 뒤, 비어 있는 쪽으로 받아서 세 걸음 몰기. 왼쪽 오른쪽 번갈아" },
        ],
      },
    ],
  },
  {
    id: "dribble",
    group: "ball",
    label: "제치기",
    where: "운동장·공원 · 공, 물병 1개",
    why: "속도와 방향이 갑자기 바뀌면 막기 어려워요. 실패해도 자꾸 해 보는 게 좋아요.",
    main: [
      {
        min: 7,
        name: "나만의 기술 만들기",
        drills: [{ name: "발바닥으로 놀기", how: "끌기, 옆으로 굴리기, 한 바퀴 돌기. 마음에 드는 세 개를 이어서 내 기술로" }],
      },
      {
        min: 6,
        name: "천천히, 휙!",
        drills: [
          { name: "물병 수비 제치기", how: "천천히 다가가 한쪽으로 속이고 반대쪽으로 빠르게 다섯 걸음. 양쪽 번갈아, 숨이 차면 쉬었다가" },
        ],
      },
    ],
  },
  {
    id: "again",
    group: "body",
    label: "끝까지 뛰기",
    where: "운동장·공원 · 공",
    why: "풋살 선수들을 재 보니, 수준에 따라 차이가 난 건 여러 번 다시 뛰는 힘이었어요.",
    main: [
      STRENGTH,
      {
        min: 6,
        name: "역습 여섯 번",
        drills: [
          { name: "15초 역습", how: "방금 공을 뺏었어요! 공을 몰고 상대 골문까지 빠르게" },
          { name: "45초 돌아오기", how: "공을 굴리며 걸어서 제자리로. 이렇게 6번, 마지막 역습도 처음처럼" },
        ],
      },
    ],
  },
  {
    id: "turn",
    group: "body",
    label: "휙 돌아서기",
    where: "운동장·공원 · 공, 물병 2개",
    why: "점프와 착지를 주 2회, 6주 한 성인 선수들이 방향을 3~5% 더 빨리 바꿨어요.",
    main: [
      STRENGTH,
      {
        min: 6,
        name: "수비 따돌리기",
        drills: [
          { name: "옆으로 뛰어 얼음!", how: "양쪽 5번씩. 한 발로 내려서 무릎을 굽히고 2초 버티기" },
          { name: "물병 수비 돌아 나오기", how: "5m 떨어진 물병까지 몰고 가 휙 돌아오기. 6번, 매번 다른 방법으로. 사이에 40초 쉬기" },
        ],
      },
    ],
  },
  {
    id: "first",
    group: "body",
    label: "먼저 치고 나가기",
    where: "운동장·공원 · 공",
    why: "짧게 달리기만 하는 것보다 힘 기르기와 점프를 같이 할 때 더 빨라졌어요.",
    main: [
      STRENGTH,
      {
        min: 6,
        name: "공보다 먼저",
        drills: [
          { name: "제자리멀리뛰기 5번", how: "착지하고 잠깐 멈추기. 한 뼘 더 멀리 가 보기" },
          { name: "굴러가는 공 따라잡기 5번", how: "공을 앞으로 굴리고 10m 안에 잡기. 잡으면 다음엔 조금 더 세게. 사이에 1분 걷기" },
        ],
      },
    ],
  },
  {
    id: "injury",
    group: "body",
    label: "안 다치고 오래 하기",
    where: "집 · 공, 무거운 소파",
    why: "허벅지 뒤를 강하게 하는 운동을 넣은 팀들은 그곳 부상이 약 절반으로 줄었어요. 지금 아픈 곳이 있으면 다 나은 뒤에 시작해요.",
    home: true,
    main: [
      STRENGTH,
      {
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
    ],
  },
];

export const sessionOf = (n: Need): Block[] => [n.home ? WARM_HOME : WARM, ...n.main, COOL];

/** 늘 보여 준다 (접지 않음, 인계 문서 12/31) */
export const SAFETY = [
  "처음 2주는 전력의 70~80%로만 뛰어요.",
  "어지럽거나 가슴이 아프거나 근육이 당기면 바로 멈춰요. 가슴 통증이 있으면 병원에 가요.",
  "훈련 사이는 이틀 쉬고, 경기 전날은 하지 않아요.",
];

export const SOURCES: { label: string; url: string }[] = [
  { label: "풋살 선수 수준별 체력 비교 (Ayarra 외, 2018)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6231331" },
  { label: "반복 스프린트 훈련 효과 (Thurlow 외, 2024)", url: "https://pubmed.ncbi.nlm.nih.gov/38041768/" },
  {
    label: "풋살 월드컵 골 분석 (잉글랜드 축구협회)",
    url: "https://community.thefa.com/coaching/b/insights-analysis-blogs/posts/what-can-futsal-teach-us-about-goalscoring",
  },
  { label: "어디를 보고 찰 때 정확할까 (대학생 90명)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12568229/" },
  {
    label: "여러 가지 패스 (England Football)",
    url: "https://learn.englandfootball.com/articles/resources/2023/Different-passing-techniques-in-football",
  },
  { label: "풋살 공 다루기 (FIFA)", url: "https://fifatrainingcentre.com/media/native/test/futsal_ball-control.pdf" },
  {
    label: "발바닥 쓰기 (잉글랜드 축구협회)",
    url: "https://thefa.com/bootroom/resources/coaching/how-using-the-sole-of-the-foot-can-benefit-players",
  },
  { label: "드리블 도움말 (England Football)", url: "https://learn.englandfootball.com/articles/resources/2022/Top-tips-for-dribbling-in-football" },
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
