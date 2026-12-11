import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatMatchDate, resultOf } from "@/lib/matches";
import { requireCoach } from "@/lib/role";
import { BackLink } from "../matches/ui";

export const metadata = { title: "복습 노트 · pitch-note" };

/** 정현님 12/11: 복습 노트는 경기 카드 목록에서 골라, 누르면 그 경기 노트만 */
export default async function NotesListPage() {
  await requireCoach();
  const supabase = await createClient();
  const [{ data, error }, notesRes] = await Promise.all([
    supabase.from("match_summary").select("*").neq("status", "scheduled").order("played_on", { ascending: false }).limit(50),
    supabase.from("match_notes").select("match_id, body").is("player_id", null),
  ]);
  if (error) return <p className="mt-8 text-danger">경기 목록을 불러오지 못했어요: {error.message}</p>;
  const matches = data ?? [];
  const written = new Set((notesRes.data ?? []).filter((n) => n.body.trim()).map((n) => n.match_id));

  return (
    <main className="pt-6 pb-10">
      <BackLink href="/coach">홈으로</BackLink>
      <h1 className="mt-2 text-2xl font-bold">복습 노트</h1>
      <p className="mt-1 text-sm text-muted">경기를 누르면 그 경기 노트를 보고 고쳐요.</p>

      {matches.length === 0 && (
        <div className="card mt-6 p-6 text-center">
          <p className="font-medium">아직 끝난 경기가 없어요</p>
        </div>
      )}

      <ul className="mt-6 space-y-2">
        {matches.map((m) => {
          const result = resultOf(m.our_score, m.their_score, Number(m.players_played ?? 0));
          const has = written.has(m.match_id);
          return (
            <li key={m.match_id}>
              <Link href={`/coach/matches/${m.match_id}/notes`} className="card flex min-h-16 items-center gap-3 px-4 py-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    result === "승" ? "bg-pitch-soft text-pitch" : result === "패" ? "bg-danger/10 text-danger" : "bg-line/60"
                  }`}
                >
                  {result ?? "-"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{m.opponent}</span>
                  <span className="block text-xs text-muted">{formatMatchDate(m.played_on)}</span>
                </span>
                <span className="text-right">
                  <span className="block text-lg font-bold tabular-nums">
                    {m.our_score ?? "-"} : {m.their_score ?? "-"}
                  </span>
                  <span className={`block text-xs ${has ? "text-pitch" : "text-muted"}`}>{has ? "노트 있음" : "안 씀"}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
