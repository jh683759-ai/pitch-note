import Anthropic from "@anthropic-ai/sdk";
import { GUIDE_CARDS, CARD_BY_ID } from "./library";
import type { GuidePick } from "./pick";
import type { TeamContext } from "./context";

// AI 감독: 우리 팀 기록과 감독이 적어 온 생각을 읽고 '오늘의 질문' 하나를 다듬는다.
// - ANTHROPIC_API_KEY가 없으면 부르지 않는다 (기본 카드가 그대로 보인다).
// - 하루 한 번만 부르고 coach_guide_daily에 남긴다 (호출 비용·속도).
// - 답을 주지 않는다. 질문 하나와, 기록에서 나온 근거 한 줄만.

export const COACH_AI_MODEL = process.env.COACH_AI_MODEL || "claude-opus-5-5";
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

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
  const client = new Anthropic({ timeout: 20_000, maxRetries: 1 });
  const stageText = { before: "다음 경기 준비 중", after: "경기 직후 리뷰", any: "경기 사이 평소" }[base.stage];
  const user = `오늘: ${ctx.today} (${stageText})
기본 규칙이 고른 카드: ${base.card.id} / 질문: ${base.question}${base.context ? ` / 근거: ${base.context}` : ""}

우리 팀 기록:
${JSON.stringify({ upcoming: ctx.upcoming, recent: ctx.recent, reflections: ctx.reflections }, null, 1)}`;

  try {
    const res = await client.beta.messages.create({
      model: COACH_AI_MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal") return null;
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
