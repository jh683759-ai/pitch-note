import Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getRole } from "@/lib/role";
import { GUIDE_CARDS, CARD_BY_ID } from "./library";
import type { GuidePick } from "./pick";
import type { TeamContext } from "./context";

// AI 감독: 우리 팀 기록과 감독이 적어 온 생각을 읽고 '오늘의 질문' 하나를 다듬는다.
// 답을 주지 않는다. 질문 하나와, 기록에서 나온 근거 한 줄만.
//
// 비용 안전장치 (하나라도 걸리면 기본 카드가 그대로 보인다)
// 1. 키 없으면 끔: ANTHROPIC_API_KEY가 없으면 부르지 않는다. 키는 서버에만 있고 브라우저로 나가지 않는다.
// 2. 감독만: 감독이 홈을 열 때만 부른다. 선수·기록원·로그인 안 한 사람·봇은 부를 수 없다 (RLS로도 막힘).
// 3. 하루 최대 1번 (전체): coach_guide_daily에 오늘 줄을 먼저 '선점'한 요청만 부른다.
//    실패·시간 초과여도 그날은 다시 부르지 않는다 → 한 달 최대 31번.
// 4. 싼 모델·짧게: 기본 Claude Haiku 5.5, 생각은 low, 출력 상한 MAX_OUTPUT, 입력은 최근 기록만 잘라서, 재시도 없음.
// 5. 오류·한도 초과·거절 → null → 기본 카드.

export const COACH_AI_MODEL = process.env.COACH_AI_MODEL || "claude-haiku-5-5";
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);
const MAX_OUTPUT = 1500;
const MAX_INPUT_CHARS = 4000;
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

const SYSTEM = `너는 아마추어 풋살팀(교회 팀, 고정 7명 안팎, 월 2~3경기) 감독의 성장을 돕는 코치다.
감독이 전술 철학의 흐름(카테나치오 → 토탈 풋볼 → 사키 → 포지션 플레이 → 게겐프레싱 → 현대 트렌드)을 자연스럽게 배우고,
스스로 생각하고 판단하며 자라도록 돕는다.

규칙:
- 답이나 지시를 주지 않는다. 감독이 생각하게 만드는 질문 하나만 쓴다.
- 질문은 우리 팀의 실제 기록(상대, 태그, 메모, 감독이 전에 적은 생각)에 붙인다. 기록에 없는 사실은 지어내지 않는다.
- 감독이 전에 적은 생각이 있으면 그 생각을 한 걸음 더 밀어 주는 질문을 고려한다.
- 아래 개념 카드 중 하나를 고른다. 기본 규칙이 고른 카드가 충분히 맞으면 그대로 둔다.
- context는 기록에서 나온 근거 한 줄(40자 안팎). 근거가 없으면 빈 문자열.
- question은 한두 문장, 100자 안쪽, 존댓말. 한 번에 한 가지만 묻는다.
- 숫자는 판단을 돕는 참고일 뿐이다. 숫자를 늘어놓지 말고 장면을 떠올리게 한다.

개념 카드:
${GUIDE_CARDS.map((c) => `- ${c.id} [${c.era}] ${c.title}: ${c.idea}`).join("\n")}`;

const SCHEMA = {
  type: "object",
  properties: {
    card_id: { type: "string", enum: GUIDE_CARDS.map((c) => c.id) },
    context: { type: "string" },
    question: { type: "string" },
  },
  required: ["card_id", "context", "question"],
  additionalProperties: false,
} as const;

export type AiGuide = { card_id: string; context: string | null; question: string; model: string };

/** 기본 규칙이 고른 카드를 출발점으로 AI가 다듬는다. 실패하면 null (화면은 기본 카드). */
export async function generateGuide(ctx: TeamContext, base: GuidePick): Promise<AiGuide | null> {
  if (!aiEnabled()) return null;
  const client = new Anthropic({ timeout: 15_000, maxRetries: 0 });
  const stageText = { before: "다음 경기 준비 중", after: "경기 직후 리뷰", any: "경기 사이 평소" }[base.stage];
  const user = `오늘: ${ctx.today} (${stageText})
기본 규칙이 고른 카드: ${base.card.id} / 질문: ${base.question}${base.context ? ` / 근거: ${base.context}` : ""}

우리 팀 기록:
${cut(JSON.stringify(compact(ctx)), MAX_INPUT_CHARS)}`;

  try {
    const res = await client.messages.create({
      model: COACH_AI_MODEL,
      max_tokens: MAX_OUTPUT,
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason !== "end_turn") return null; // 거절·출력 상한 도달 등
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return null;
    const out = JSON.parse(text.text) as { card_id: string; context: string; question: string };
    const card = CARD_BY_ID.get(out.card_id);
    const question = out.question?.trim().slice(0, 300);
    if (!card || !question) return null;
    return { card_id: card.id, context: out.context?.trim().slice(0, 300) || null, question, model: res.model };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error("coach AI:", e.status, e.message);
    else console.error("coach AI:", e);
    return null;
  }
}

/** AI에게 보내는 기록: 최근 것만, 글은 짧게 (입력 토큰 상한) */
function compact(ctx: TeamContext) {
  const short = (xs: string[]) => xs.slice(0, 3).map((x) => cut(x, 120));
  return {
    upcoming: ctx.upcoming && { date: ctx.upcoming.played_on, opponent: ctx.upcoming.opponent, plan: short(ctx.upcoming.plan) },
    recent: ctx.recent.map((m) => ({
      date: m.played_on,
      opponent: m.opponent,
      score: m.score,
      tags: m.tags.map((t) => `${t.kind === "goal_type" ? "득점" : "실점"}:${t.label}×${t.events}`),
      good: short(m.good),
      improve: short(m.improve),
      next_focus: short(m.next_focus),
    })),
    my_thoughts: ctx.reflections.map((r) => ({ date: r.day, q: cut(r.question, 120), a: cut(r.body, 300) })),
  };
}

/**
 * 오늘의 AI 질문. 하루에 딱 한 번만 API를 부른다.
 * 오늘 줄이 이미 있으면 그걸 쓰고(실패·진행 중이면 기본 카드), 없으면 먼저 줄을 선점한 요청만 부른다.
 */
export async function todaysAiGuide(supabase: SupabaseClient<Database>, ctx: TeamContext, base: GuidePick): Promise<AiGuide | null> {
  if (!aiEnabled() || (await getRole()) !== "coach") return null;
  const { data: row, error } = await supabase.from("coach_guide_daily").select("*").eq("day", ctx.today).maybeSingle();
  if (error) return null;
  if (row) {
    const ok = row.model && row.model !== PENDING && CARD_BY_ID.has(row.card_id);
    return ok ? { card_id: row.card_id, context: row.context, question: row.question, model: row.model! } : null;
  }
  // 선점: 같은 날 동시에 여러 요청이 와도 줄을 만든 하나만 API를 부른다
  const { data: claimed } = await supabase
    .from("coach_guide_daily")
    .upsert(
      {
        day: ctx.today,
        stage: base.stage,
        match_id: base.matchId,
        card_id: base.card.id,
        context: base.context,
        question: base.question,
        model: PENDING,
      },
      { onConflict: "day", ignoreDuplicates: true },
    )
    .select("day");
  if (!claimed?.length) return null;

  const made = await generateGuide(ctx, base);
  await supabase
    .from("coach_guide_daily")
    .update(made ? { card_id: made.card_id, context: made.context, question: made.question, model: made.model } : { model: null })
    .eq("day", ctx.today);
  return made;
}

/** 선점만 하고 아직 결과가 없는 줄 */
const PENDING = "pending";
