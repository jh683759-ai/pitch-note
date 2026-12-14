import type { SharedMatch } from "@/lib/share";

// 공개 데모 팀 (포트폴리오·처음 온 사람용). 전부 지어낸 데이터이고 DB에 없다.
// 실제 팀 데이터는 로그인·RLS 뒤에만 있다.

export const DEMO_TEAM = "FC 데모";
export const DEMO_STYLE = "alonso";
export const DEMO_PLAYERS = 5;

export const DEMO_ROSTER = [
  { name: "김골키", jersey: 1, position: "GK" },
  { name: "박픽소", jersey: 4, position: "픽소" },
  { name: "이아라", jersey: 7, position: "아라" },
  { name: "최아라", jersey: 11, position: "아라" },
  { name: "정피보", jersey: 9, position: "피보" },
  { name: "한유틸", jersey: 8, position: "아라" },
  { name: "오수비", jersey: 5, position: "픽소" },
];

const g = (seq: number, side: "for" | "against", scorer: string | null, assist: string | null, tags: string[], period: number | null = null) => ({
  seq,
  side,
  period,
  own_goal: false,
  scorer,
  assist,
  tags,
});
const note = (kind: "good" | "improve" | "next_focus", body: string) => ({ kind, body });

/** 최신 경기부터 */
export const DEMO_MATCHES: SharedMatch[] = [
  {
    id: "m6",
    played_on: "2026-12-12",
    opponent: "토요 풋살회",
    match_type: "league",
    venue: "시민 풋살장",
    our_score: 5,
    their_score: 3,
    mvp: { id: "p5", name: "정피보" },
    players_played: 7,
    goals: [
      g(1, "for", "정피보", "이아라", ["빌드업"], 1),
      g(2, "against", null, null, ["뺏긴 직후"], 1),
      g(3, "for", "최아라", "박픽소", ["역습"], 2),
      g(4, "for", "정피보", null, ["킥인"], 2),
      g(5, "against", null, null, ["세트피스"], 3),
      g(6, "for", "한유틸", "정피보", ["역습"], 3),
      g(7, "against", null, null, ["개인 돌파"], 4),
      g(8, "for", "이아라", "최아라", ["빌드업"], 4),
    ],
    notes: [
      note("good", "뺏은 뒤 3초 안에 앞으로 나간 장면이 많았다. 역습 골 2개."),
      note("improve", "후반 체력이 떨어지면서 픽소가 혼자 남는 장면이 나왔다."),
      note("next_focus", "뺏기면 가장 가까운 사람이 바로 압박"),
      note("next_focus", "교체는 5분마다, 픽소부터"),
    ],
  },
  {
    id: "m5",
    played_on: "2026-11-28",
    opponent: "강변 FS",
    match_type: "friendly",
    venue: "강변 체육공원",
    our_score: 2,
    their_score: 2,
    mvp: { id: "p2", name: "박픽소" },
    players_played: 6,
    goals: [
      g(1, "for", "이아라", "정피보", ["킥인"]),
      g(2, "against", null, null, ["역습 허용"]),
      g(3, "against", null, null, ["역습 허용"]),
      g(4, "for", "정피보", "박픽소", ["빌드업"]),
    ],
    notes: [
      note("good", "0:2에서 따라잡았다. 픽소의 전진 패스가 살아났다."),
      note("improve", "공격할 때 다섯 명이 다 올라가 역습 두 번에 실점."),
      note("next_focus", "공격할 때 한 명은 하프라인 뒤"),
    ],
  },
  {
    id: "m4",
    played_on: "2026-11-14",
    opponent: "청년부 연합",
    match_type: "league",
    venue: "시민 풋살장",
    our_score: 1,
    their_score: 4,
    mvp: { id: "p1", name: "김골키" },
    players_played: 5,
    goals: [
      g(1, "against", null, null, ["뺏긴 직후"]),
      g(2, "against", null, null, ["세트피스"]),
      g(3, "for", "최아라", null, ["개인 돌파"]),
      g(4, "against", null, null, ["뺏긴 직후"]),
      g(5, "against", null, null, ["체력"]),
    ],
    notes: [
      note("good", "골키퍼 선방 6개. 점수 차가 더 벌어지지 않았다."),
      note("improve", "다섯 명뿐이라 교체가 없었다. 우리 진영에서 뺏기는 실점 2개."),
      note("next_focus", "우리 진영에서는 무리한 드리블 대신 한 번에 걷어내기"),
    ],
  },
  {
    id: "m3",
    played_on: "2026-10-31",
    opponent: "토요 풋살회",
    match_type: "friendly",
    venue: null,
    our_score: 3,
    their_score: 1,
    mvp: { id: "p3", name: "이아라" },
    players_played: 7,
    goals: [
      g(1, "for", "이아라", "정피보", ["빌드업"]),
      g(2, "for", "이아라", null, ["코너"]),
      g(3, "against", null, null, ["개인 돌파"]),
      g(4, "for", "한유틸", "최아라", ["역습"]),
    ],
    notes: [note("good", "코너 약속대로 먼 포스트에서 골."), note("next_focus", "코너 약속 하나 더 연습")],
  },
  {
    id: "m2",
    played_on: "2026-10-17",
    opponent: "강변 FS",
    match_type: "league",
    venue: "강변 체육공원",
    our_score: 2,
    their_score: 3,
    mvp: null,
    players_played: 6,
    goals: [
      g(1, "against", null, null, ["역습 허용"]),
      g(2, "for", "정피보", "이아라", ["빌드업"]),
      g(3, "against", null, null, ["세트피스"]),
      g(4, "for", "최아라", null, ["킥인"]),
      g(5, "against", null, null, ["역습 허용"]),
    ],
    notes: [note("improve", "킥인 수비 때 마크를 놓쳤다."), note("next_focus", "킥인 수비는 사람 먼저 정하기")],
  },
  {
    id: "m1",
    played_on: "2026-10-03",
    opponent: "청년부 연합",
    match_type: "internal",
    venue: null,
    our_score: 4,
    their_score: 4,
    mvp: { id: "p6", name: "한유틸" },
    players_played: 7,
    goals: [
      g(1, "for", "한유틸", null, ["역습"]),
      g(2, "against", null, null, ["뺏긴 직후"]),
      g(3, "for", "정피보", "한유틸", ["빌드업"]),
      g(4, "against", null, null, ["세트피스"]),
      g(5, "for", "이아라", null, ["킥인"]),
      g(6, "against", null, null, ["개인 돌파"]),
      g(7, "against", null, null, ["체력"]),
      g(8, "for", "최아라", "박픽소", ["역습"]),
    ],
    notes: [note("good", "첫 기록 경기. 득점 유형을 남기기 시작.")],
  },
];

export const demoMatch = (id: string) => DEMO_MATCHES.find((m) => m.id === id) ?? null;

/** 선수별 골·도움 (많은 순) */
export function demoScorers() {
  const t = new Map<string, { goals: number; assists: number }>();
  for (const m of DEMO_MATCHES)
    for (const x of m.goals) {
      if (x.side !== "for") continue;
      if (x.scorer) (t.get(x.scorer) ?? t.set(x.scorer, { goals: 0, assists: 0 }).get(x.scorer)!).goals++;
      if (x.assist) (t.get(x.assist) ?? t.set(x.assist, { goals: 0, assists: 0 }).get(x.assist)!).assists++;
    }
  return [...t].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.goals + b.assists - (a.goals + a.assists) || b.goals - a.goals);
}

/** 태그별 개수 (side: 득점·실점), 많은 순 */
export function demoTagCounts(side: "for" | "against") {
  const t = new Map<string, number>();
  for (const m of DEMO_MATCHES) for (const x of m.goals) if (x.side === side) for (const tag of x.tags) t.set(tag, (t.get(tag) ?? 0) + 1);
  return [...t].sort((a, b) => b[1] - a[1]);
}
