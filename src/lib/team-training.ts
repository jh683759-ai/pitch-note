import { RECOVERY_SOURCE, WARMUP, WARMUP_SOURCE } from "./conditioning";

/**
 * 팀 훈련 (정현님 12/31): 모이는 날 훈련을 전·중·후로 나누고, 단계마다 네 개 중 감독이 하나씩 골라 완성한다.
 *
 * 고르는 기준 (정현님 12/31 「핵심은 즐겁게 배우는거, 유럽 유소년 육성처럼」): 독일축구협회 Trainingsphilosophie Deutschland의
 *   즐거움·강도·반복 = 작은 게임으로, 공은 많이 만지고, 서서 기다리는 시간은 적게. 그래서 단계마다 게임·내기를 앞에 둔다.
 *   이 자료는 어린이·청소년용이고 성인 효과를 확인한 게 아니다 (화면에도 단정하지 않는다).
 *
 * 근거 (source에 화면용 한 줄):
 *  - 전: 기존 WARMUP(FIFA 11+) 그대로 / FIFA Training Centre 'Dynamic rondos and numerical advantages'(3대1, 2~3분마다 교대)
 *        / PMC9806743 아마추어 20명, 4대4+2 공 지키기 90초 × 6(사이 30초 동적 스트레칭), 15m 정사각형 — 방향 전환은 작은 경기, 짧은 달리기는 전통 워밍업이 나음
 *        / FIFA Training Centre 'Making warm-ups fun and impactful'(공 몰기 이어달리기, 2대1 네모)
 *  - 중: FIFA Training Centre 풋살 — using-the-goalkeeper-to-create-overloads, creating-chances-in-the-final-third,
 *        progressive-attacking-waves, delay-dictate-and-deny-the-opposition
 *  - 후: 6v6 게임에 득점 조건 걸기(위 Dynamic rondos 3번째) / BPS Research Digest 승부차기(보는 사람 앞에서 연습)
 *        / England Football 'How to improve communication'(잘된 것·다음에 나을 것, 좋은 말로 끝) + Tannenbaum & Cerasoli 2013 돌아보기 메타분석
 *        / Van Hooren 2018 PMC5999142(정리 운동은 뻐근함·부상을 거의 못 줄임, 30분 안·약하게)
 * [판단]: 시간·세트 수(출처에 없는 것), 적은 인원일 때 줄이는 법(few), 유형 연결(fits), 승점·내기 규칙, 본 훈련 2번을 코트 반쪽으로 줄인 것.
 */
export type Stage = "before" | "during" | "after";

export type Drill = {
  id: string;
  name: string;
  /** 무엇이 좋아지는지 한 줄 */
  goal: string;
  min: number;
  steps: string[];
  /** 사람이 모자랄 때 */
  few?: string;
  source: string;
  url?: string;
  /** 잘 맞는 축구 유형 (COACH_STYLES id) */
  fits?: string[];
};

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "before", label: "훈련 전", hint: "몸과 공을 깨우기" },
  { id: "during", label: "훈련 중", hint: "오늘의 주제 하나" },
  { id: "after", label: "훈련 후", hint: "마무리" },
];

const FTC = "https://www.fifatrainingcentre.com/en/practice";

export const DRILLS: Record<Stage, Drill[]> = {
  before: [
    {
      id: "rondo",
      name: "3대1 공 돌리기",
      goal: "받는 각도와 첫 터치",
      min: 10,
      steps: [
        "2분 가볍게 달려 몸을 데워요",
        "네 명씩 네모 안에 서서 셋이 돌리고 한 명이 뺏어요",
        "2분마다 가운데를 바꾸고, 패스를 가장 많이 이은 조가 이겨요",
        "쉬우면 네모를 줄이거나 두 번 터치로 해요",
      ],
      few: "남는 사람은 돌리는 쪽에 넣어 4대1, 5대1로 해요",
      source: "FIFA 훈련 자료의 공 돌리기 워밍업이에요.",
      url: "https://fifatrainingcentre.com/en/practice/grassroots/12-to-15/dynamicrondos-and-numerical-advantages.php",
    },
    {
      id: "keepball",
      name: "작은 경기로 몸풀기",
      goal: "방향 바꾸기와 경기 속도",
      min: 14,
      steps: [
        "2분 가볍게 달려 몸을 데워요",
        "가로세로 15m 안에서 4대4, 공 가진 편을 돕는 두 명을 더해요",
        "골대 없이 공만 지켜요. 90초 하고 30초는 움직이며 몸 늘리기, 여섯 번",
      ],
      few: "2대2에 돕는 사람 한 명으로 하고 칸을 줄여요",
      source: "아마추어 선수 20명 연구에서 방향 전환과 점프가 좋아졌어요. 짧은 달리기는 일반 워밍업이 나았어요.",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9806743/",
    },
    {
      id: "relay",
      name: "공 몰기 이어달리기",
      goal: "분위기 띄우기와 공 다루기",
      min: 10,
      steps: [
        "서너 명씩 짧은 줄로 나눠 콘을 돌아오는 공 몰기 이어달리기",
        "처음 두 번은 천천히, 마지막 한 번만 내기로 해요",
        "이어서 세 명씩 작은 네모에서 2대1로 공 지키기, 1분마다 교대",
      ],
      source: "FIFA 훈련 자료: 처음엔 상대 없이, 경쟁은 나중에 넣어요.",
      url: "https://fifatrainingcentre.com/en/practice/grassroots/grassroots-and-youth-football-essentials/grassroots-coaching-essentials/stanley-gardiner-making-warm-ups-fun-and-impactful.php",
    },
    {
      id: "warmup11",
      name: "부상 예방 워밍업",
      goal: "오랜만에 모였거나 추운 날",
      min: WARMUP.reduce((s, w) => s + w.min, 0),
      steps: WARMUP.map((w) => `${w.name} ${w.min}분: ${w.how}`),
      source: WARMUP_SOURCE,
    },
  ],
  during: [
    {
      id: "gk_build",
      name: "골키퍼와 함께 풀어 나가기",
      goal: "뒤에서 한 명 많게 만들기",
      min: 20,
      steps: [
        "코트 반쪽 양 끝에 골대와 골키퍼, 가운데는 2대2",
        "골키퍼부터 시작하고 필드 선수는 두 번 터치까지만",
        "골키퍼도 올라와 받아 줘요. 4분 경기, 1분 쉬기로 네 판 하고 이긴 판을 세요",
      ],
      few: "골키퍼가 없으면 필드 선수가 돌아가며 맡아요. 남는 사람은 쉬는 1분에 교대해요",
      source: "FIFA 풋살 훈련 「골키퍼로 수적 우위 만들기」",
      url: `${FTC}/futsal/block-6/using-the-goalkeeper-to-create-overloads.php`,
      fits: ["pep", "alonso"],
    },
    {
      id: "final_third",
      name: "골문 앞에서 기회 만들기",
      goal: "측면으로 넓히고 반대쪽 골대로",
      min: 20,
      steps: [
        "코트 반쪽, 골대 앞에서 공격 두 명과 수비 두 명",
        "뒤에서 공격 한 명이 패스를 넣고 같이 들어가 3대2",
        "한 명은 늘 반대쪽 골대로. 수비가 뺏어 하프라인을 넘으면 1점",
        "여섯 번 공격하고 역할을 바꿔서 더 많이 넣은 편이 이겨요",
      ],
      few: "다섯 명이면 수비 한 명을 빼고 3대1로 시작해요",
      source: "FIFA 풋살 훈련 「공격 진영에서 기회 만들기」를 코트 반쪽으로 줄였어요.",
      url: `${FTC}/futsal/block-2/creating-chances-in-the-final-third.php`,
      fits: ["ferguson"],
    },
    {
      id: "waves",
      name: "한 명씩 늘어나는 역습",
      goal: "뺏은 뒤 빠르게, 막히면 천천히",
      min: 20,
      steps: [
        "양쪽 골키퍼, 두 편은 각자 골대 뒤에 서요",
        "골키퍼가 던져 준 공을 한 명이 몰고 가 슛",
        "슛한 사람은 남아 수비, 상대는 두 명이 나와 2대1 역습",
        "반대로 2대2, 3대2로 한 명씩 늘리다 다 나오면 경기처럼 하고 처음부터",
      ],
      few: "여섯 명이면 2대2까지만 늘리고 다시 시작해요",
      source: "FIFA 풋살 훈련 「점점 늘어나는 공격」",
      url: `${FTC}/futsal/block-4/progressive-attacking-waves.php`,
      fits: ["klopp"],
    },
    {
      id: "delay",
      name: "늦추고 받쳐 주는 수비",
      goal: "역습을 늦추고 뒤를 받치기",
      min: 20,
      steps: [
        "코트 4분의 3, 양 끝에 골키퍼. 공격 세 명과 수비 네 명",
        "골키퍼가 하프라인 공격수에게 주면 바로 시작",
        "한 명은 공 가진 사람을 계속 누르고 나머지는 뒤를 받쳐요",
        "공격이 끝나면 역할을 바꿔요. 10초를 버티거나 뺏으면 수비 1점",
      ],
      few: "공격 두 명, 수비 세 명, 골키퍼 한 명으로 줄여요",
      source: "FIFA 풋살 훈련 「상대를 늦추고 막기」",
      url: `${FTC}/futsal/block-4/delay-dictate-and-deny-the-opposition.php`,
      fits: ["simeone"],
    },
  ],
  after: [
    {
      id: "game",
      name: "오늘 주제로 마무리 경기",
      goal: "배운 걸 경기에서 써 보기",
      min: 15,
      steps: ["편을 고르게 나눠 평소처럼 경기해요", "오늘 연습한 방법으로 넣은 골은 2점", "끝나면 천천히 걸으며 숨을 골라요"],
      source: "FIFA 훈련 자료: 마지막은 득점 조건을 건 작은 경기로 해요.",
      url: "https://fifatrainingcentre.com/en/practice/grassroots/12-to-15/dynamicrondos-and-numerical-advantages.php",
    },
    {
      id: "penalty",
      name: "승부차기 대결",
      goal: "떨리는 순간 연습",
      min: 10,
      steps: ["두 편으로 나눠 한 명씩 차요", "나머지는 모두 지켜보고 점수를 크게 외쳐요", "비기면 한 명씩 더 차요"],
      source: "승부차기는 실력보다 압박감의 영향이 컸어요. 보는 사람 앞에서 연습하라고 권해요.",
      url: "https://www.bps.org.uk/research-digest/how-practise-penalty-shoot-outs",
    },
    {
      id: "talk",
      name: "둥글게 모여 돌아보기",
      goal: "재밌었던 것 하나, 다음에 할 것 하나",
      min: 5,
      steps: ["둥글게 서서 한 명씩 오늘 재밌었거나 잘된 것 하나", "다음에 해 볼 것은 팀으로 하나만 정해요", "감독이 좋았던 장면 한마디로 끝내요"],
      source: "잉글랜드 축구협회는 잘된 것과 나아질 것을 나누고 좋은 말로 끝내라고 해요.",
      url: "https://learn.englandfootball.com/articles-and-resources/coaching/resources/2022/how-to-improve-communication-with-your-players",
    },
    {
      id: "cooldown",
      name: "천천히 걷고 몸 늘리기",
      goal: "숨 고르고 편하게 끝내기",
      min: 8,
      steps: ["코트를 천천히 두세 바퀴 걸어요", "허벅지 앞뒤, 종아리, 사타구니를 아프지 않게 20초씩", "물 마시고 집에 가면 밥과 잠을 챙겨요"],
      source: `정리 운동이 뻐근함이나 부상을 크게 줄여 주진 않아요. 편한 만큼만 해요. ${RECOVERY_SOURCE}`,
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5999142",
    },
  ],
};

export type Picks = Record<Stage, string | null>;
/** 저장된 하루 훈련 */
export type Training = { trained_on: string } & Record<Stage, string>;

export const drill = (stage: Stage, id: string | null | undefined): Drill | null => DRILLS[stage].find((d) => d.id === id) ?? null;

export const totalMin = (p: Picks) => STAGES.reduce((s, x) => s + (drill(x.id, p[x.id])?.min ?? 0), 0);
