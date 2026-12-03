import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatMatchDate } from "@/lib/matches";
import { CARD_BY_ID } from "@/lib/coach-agent/library";
import { pickGuide, type GuidePick } from "@/lib/coach-agent/pick";
import { loadTeamContext } from "@/lib/coach-agent/context";
import { aiEnabled, generateGuide } from "@/lib/coach-agent/ai";
import { ReflectionForm } from "./guide/reflection-form";

const kstDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));

/**
 * 감독 노트: 홈의 '오늘의 질문' 한 장. 답 대신 질문을 주고, 감독이 자기 생각을 적는다.
 * 경기 단계(전·후·평소)에 맞춰 개념 카드를 고르고, API 키가 있으면 AI가 우리 기록에 맞춰 하루 한 번 다듬는다.
 */
export async function GuideCard({ skip = 0 }: { skip?: number }) {
  const supabase = await createClient();
  const ctx = await loadTeamContext(supabase);
  const latest = ctx.recent[0] ?? null;
  const base = pickGuide({
    today: ctx.today,
    upcoming: ctx.upcoming,
    latest: latest ? { id: latest.id, played_on: latest.played_on, opponent: latest.opponent, tags: latest.tags } : null,
    seasonTags: ctx.seasonTags,
    skip,
  });

  // AI 질문은 첫 카드에만, 하루 한 번 (coach_guide_daily). '다른 질문'은 기본 카드로 넘긴다.
  let pick: GuidePick & { ai?: boolean } = base;
  if (skip === 0 && aiEnabled()) {
    const { data: cached, error } = await supabase.from("coach_guide_daily").select("*").eq("day", ctx.today).maybeSingle();
    let ai =
      cached && CARD_BY_ID.has(cached.card_id) ? { card_id: cached.card_id, context: cached.context, question: cached.question } : null;
    if (!ai && !error) {
      const made = await generateGuide(ctx, base);
      if (made) {
        ai = made;
        await supabase
          .from("coach_guide_daily")
          .upsert(
            {
              day: ctx.today,
              stage: base.stage,
              match_id: base.matchId,
              card_id: made.card_id,
              context: made.context,
              question: made.question,
              model: made.model,
            },
            { onConflict: "day", ignoreDuplicates: true },
          );
      }
    }
    if (ai) pick = { ...base, card: CARD_BY_ID.get(ai.card_id)!, question: ai.question, context: ai.context, ai: true };
  }

  const { card } = pick;
  const { data: past } = await supabase
    .from("coach_reflections")
    .select("id, body, created_at, match_id")
    .eq("card_id", card.id)
    .order("created_at", { ascending: false })
    .limit(5);
  const mine = (past ?? []).find((r) => (pick.matchId ? r.match_id === pick.matchId : kstDay(r.created_at) === ctx.today)) ?? null;
  const before = (past ?? []).find((r) => r !== mine) ?? null;

  return (
    <section id="guide" className="card scroll-mt-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-semibold text-pitch">
          감독 노트 · {pick.label}
          {pick.ai && <span className="ml-1 font-normal text-muted">· AI</span>}
        </p>
        <Link href={`/coach?g=${skip + 1}#guide`} scroll={false} className="shrink-0 text-xs text-muted" aria-label="다른 질문 보기">
          다른 질문 ↻
        </Link>
      </div>

      <details className="group mt-2">
        <summary className="flex cursor-pointer list-none items-baseline gap-2 [&::-webkit-details-marker]:hidden">
          <span className="shrink-0 rounded-md bg-pitch-soft px-1.5 py-0.5 text-[11px] font-semibold text-pitch tabular-nums">
            {card.era}
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium">{card.title}</span>
          <span className="shrink-0 text-xs text-muted transition group-open:rotate-90">›</span>
        </summary>
        <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
          <p className="text-muted">{card.origin}</p>
          <p>{card.idea}</p>
          <p>
            <b className="text-pitch">우리 팀이라면</b> {card.forUs}
          </p>
          {card.link && (
            <a href={card.link.url} target="_blank" rel="noreferrer" className="inline-block text-pitch underline-offset-2 hover:underline">
              {card.link.label} ↗
            </a>
          )}
        </div>
      </details>

      {pick.context && <p className="mt-3 text-[13px] text-muted">{pick.context}</p>}
      <p className={`${pick.context ? "mt-1" : "mt-3"} text-[17px] leading-snug font-bold`}>{pick.question}</p>

      {before && !mine && (
        <p className="mt-2 border-l-2 border-line pl-2 text-[13px] text-muted">
          지난번({formatMatchDate(kstDay(before.created_at))}) 내 생각: {before.body}
        </p>
      )}

      <ReflectionForm
        key={`${card.id}:${pick.question}`}
        cardId={card.id}
        question={pick.question}
        matchId={pick.matchId}
        existing={mine}
      />

      <Link href="/coach/guide" className="mt-3 block text-right text-xs text-muted">
        감독 노트 전체 보기 ›
      </Link>
    </section>
  );
}

export function GuideCardSkeleton() {
  return (
    <section className="card animate-pulse p-4" aria-hidden>
      <div className="h-3 w-32 rounded bg-line" />
      <div className="mt-3 h-4 w-3/4 rounded bg-line" />
      <div className="mt-3 h-5 w-full rounded bg-line" />
      <div className="mt-1.5 h-5 w-2/3 rounded bg-line" />
    </section>
  );
}
