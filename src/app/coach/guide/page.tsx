import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatMatchDate } from "@/lib/matches";
import { CARD_BY_ID, GUIDE_CARDS } from "@/lib/coach-agent/library";

export const metadata = { title: "감독 노트 · pitch-note" };

const kstDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));

// 감독 노트 전체: 내가 적어 온 생각과, 전술 철학이 흘러온 길.
export default async function GuidePage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("coach_reflections")
    .select("id, card_id, question, body, created_at, matches(opponent, played_on)")
    .order("created_at", { ascending: false })
    .limit(50);
  const notes = error ? [] : (data ?? []);
  const answered = new Set(notes.map((n) => n.card_id));

  return (
    <main className="space-y-5 pt-6">
      <div>
        <Link href="/coach" className="text-sm text-muted">
          ‹ 홈
        </Link>
        <h1 className="mt-1 text-2xl font-bold">감독 노트</h1>
        <p className="mt-1 text-sm text-muted">답 대신 질문을 드려요. 적어 둔 생각이 쌓이면 내가 어떤 감독인지 보여요.</p>
      </div>

      <section>
        <h2 className="px-1 text-sm font-semibold">내 생각 {notes.length > 0 && <span className="text-muted">{notes.length}</span>}</h2>
        {notes.length === 0 ? (
          <p className="card mt-2 p-4 text-sm text-muted">홈의 감독 노트 카드에서 질문에 한 줄 적으면 여기에 모여요.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {notes.map((n) => {
              const card = CARD_BY_ID.get(n.card_id);
              const m = n.matches;
              return (
                <li key={n.id} className="card p-4">
                  <p className="text-[11px] text-muted">
                    {formatMatchDate(kstDay(n.created_at))}
                    {m ? ` · ${m.opponent}전` : ""}
                    {card ? ` · ${card.title}` : ""}
                  </p>
                  <p className="mt-1 text-sm font-semibold">{n.question}</p>
                  <p className="mt-1.5 text-[15px] whitespace-pre-line">{n.body}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="px-1 text-sm font-semibold">전술의 흐름</h2>
        <p className="px-1 text-xs text-muted">1960년대부터 지금까지. 눌러서 펼치면 우리 팀에 가져오는 질문이 있어요.</p>
        <ol className="relative mt-3 space-y-2 border-l-2 border-line pl-4">
          {GUIDE_CARDS.map((c) => (
            <li key={c.id} className="relative">
              <span
                aria-hidden
                className={`absolute top-4 -left-[23px] h-3 w-3 rounded-full border-2 border-card ${answered.has(c.id) ? "bg-pitch" : "bg-line"}`}
              />
              <details className="card group p-3.5">
                <summary className="flex cursor-pointer list-none items-baseline gap-2 [&::-webkit-details-marker]:hidden">
                  <span className="w-20 shrink-0 text-[11px] font-semibold text-pitch">{c.era}</span>
                  <span className="min-w-0 flex-1 text-sm font-medium">{c.title}</span>
                  <span className="shrink-0 text-xs text-muted transition group-open:rotate-90">›</span>
                </summary>
                <div className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
                  <p className="text-muted">{c.origin}</p>
                  <p>{c.idea}</p>
                  <p>
                    <b className="text-pitch">우리 팀이라면</b> {c.forUs}
                  </p>
                  <p className="rounded-lg bg-background px-2.5 py-2 font-medium">{c.question}</p>
                  {c.link && (
                    <a
                      href={c.link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-pitch underline-offset-2 hover:underline"
                    >
                      {c.link.label} ↗
                    </a>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
