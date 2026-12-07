// 오늘의 카드 고르기 (AI 없이도 도는 기본 규칙). 순수 함수라서 화면·AI·테스트가 같이 쓴다.
//   경기 직후(3일 안)  → 리뷰 질문. 그 경기 태그가 있으면 태그에 맞는 개념으로.
//   다음 경기 전(6일 안) → 준비 질문. 시즌에 자주 나온 실점 원인에 맞는 개념을 먼저.
//   그 밖의 날         → 흐름(1960s → 지금)을 하루 한 장씩.
// 같은 경기 기간에는 같은 카드가 보이고, '다른 질문'을 누르면 다음 카드로 넘어간다.

import { GUIDE_CARDS, questionFor, type GuideCard, type Stage } from "./library";

export const AFTER_DAYS = 3;
export const BEFORE_DAYS = 6;

export type TagCount = { kind: string; label: string; events: number };

export type GuideInput = {
  today: string; // YYYY-MM-DD (KST)
  upcoming: { id: string; played_on: string; opponent: string } | null;
  latest: { id: string; played_on: string; opponent: string; tags: TagCount[] } | null;
  /** 시즌 전체 태그 (경기 전 카드 고를 때) */
  seasonTags: TagCount[];
  /** '다른 질문'을 누른 횟수 */
  skip?: number;
};

export type GuidePick = {
  stage: Stage;
  card: GuideCard;
  question: string;
  /** 우리 기록에서 나온 한 줄 (없으면 null) */
  context: string | null;
  matchId: string | null;
  /** 카드 위 작은 라벨 */
  label: string;
};

const DAY = 86_400_000;
const daysBetween = (from: string, to: string) =>
  Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / DAY);

/** 문자열 → 안정적인 작은 정수 (같은 경기면 같은 카드) */
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function stageOf(input: Pick<GuideInput, "today" | "upcoming" | "latest">): { stage: Stage; matchId: string | null } {
  const untilNext = input.upcoming ? daysBetween(input.today, input.upcoming.played_on) : null;
  const sinceLast = input.latest ? daysBetween(input.latest.played_on, input.today) : null;
  // 경기가 오늘·내일이면 준비가 먼저, 아니면 막 끝난 경기의 리뷰가 먼저
  if (untilNext != null && untilNext >= 0 && untilNext <= 1) return { stage: "before", matchId: input.upcoming!.id };
  if (sinceLast != null && sinceLast >= 0 && sinceLast <= AFTER_DAYS) return { stage: "after", matchId: input.latest!.id };
  if (untilNext != null && untilNext >= 0 && untilNext <= BEFORE_DAYS) return { stage: "before", matchId: input.upcoming!.id };
  return { stage: "any", matchId: null };
}

function topTag(tags: TagCount[], kind: string) {
  const sum = new Map<string, number>();
  for (const t of tags) if (t.kind === kind) sum.set(t.label, (sum.get(t.label) ?? 0) + Number(t.events));
  const [best] = [...sum.entries()].sort((a, b) => b[1] - a[1]);
  if (!best) return null;
  const total = [...sum.values()].reduce((a, b) => a + b, 0);
  return { label: best[0], events: best[1], total };
}

export function pickGuide(input: GuideInput): GuidePick {
  const { stage, matchId } = stageOf(input);
  const skip = Math.max(0, input.skip ?? 0);
  const pool = GUIDE_CARDS.filter((c) => c.stages.includes(stage));

  let preferred: GuideCard[] = [];
  let context: string | null = null;
  let label = "오늘의 질문";

  if (stage === "after" && input.latest) {
    label = `경기 후 질문 · ${input.latest.opponent}전`;
    const cause = topTag(input.latest.tags, "concede_cause");
    const goal = topTag(input.latest.tags, "goal_type");
    const hit = cause ?? goal;
    if (hit) {
      preferred = pool.filter((c) => c.tags?.includes(hit.label));
      context = cause
        ? `지난 ${input.latest.opponent}전 실점 ${cause.total}개 중 '${cause.label}' ${cause.events}개`
        : `지난 ${input.latest.opponent}전 ${goal!.total}골 중 '${goal!.label}' ${goal!.events}골`;
    }
  } else if (stage === "before" && input.upcoming) {
    label = `경기 전 질문 · ${input.upcoming.opponent}전`;
    const cause = topTag(input.seasonTags, "concede_cause");
    if (cause && cause.events >= 2) {
      preferred = pool.filter((c) => c.tags?.includes(cause.label));
      context = `이번 시즌 실점 ${cause.total}개 중 '${cause.label}' ${cause.events}개`;
    }
  }

  // 태그에 맞는 카드를 먼저, 나머지는 그 뒤에. 같은 경기면 같은 순서.
  const seed = hash(matchId ?? input.today);
  const rest = pool.filter((c) => !preferred.includes(c));
  const rotate = <T>(xs: T[], n: number) => (xs.length ? [...xs.slice(n % xs.length), ...xs.slice(0, n % xs.length)] : xs);
  const order =
    stage === "any"
      ? rotate(pool, Math.floor(new Date(`${input.today}T00:00:00Z`).getTime() / DAY)) // 하루 한 장, 흐름 순서대로
      : [...rotate(preferred, seed), ...rotate(rest, seed)];
  const card = order[skip % order.length];
  // 넘긴 카드가 태그와 무관하면 기록 한 줄도 떼어 낸다
  if (!preferred.includes(card)) context = null;

  return { stage, card, question: questionFor(card, stage), context, matchId, label };
}
