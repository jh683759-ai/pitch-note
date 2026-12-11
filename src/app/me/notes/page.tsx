import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyPage } from "@/lib/me";
import { formatMatchDate } from "@/lib/matches";
import { BackLink } from "@/app/coach/matches/ui";

export const metadata = { title: "경기 소감 · pitch-note" };

/** 정현님 12/11: 경기 소감은 감독 「경기별 노트」처럼 지난 경기 카드에서 골라, 누르면 그 경기 소감만 */
export default async function MyNotesPage() {
  const p = await getMyPage();
  if (!p) redirect("/coach");
  const noted = new Set(p.noted_match_ids);
  // 내가 온 끝난 경기만 (출전·벤치), 최근 경기부터
  const rows = p.matches.filter((r) => r.status === "played" || r.status === "bench").reverse();

  return (
    <main className="pb-10">
      <BackLink href="/me">내 기록</BackLink>
      <h1 className="mt-2 text-2xl font-bold">경기 소감</h1>
      <p className="mt-1 text-sm text-muted">경기를 누르면 그 경기 소감을 보고 쓰고 고쳐요.</p>

      {rows.length === 0 ? (
        <div className="card mt-6 p-6 text-center text-sm text-muted">내가 뛴 경기가 생기면 여기에 쌓여요.</div>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((r) => {
            const has = noted.has(r.match_id);
            const g = Number(r.goals);
            const a = Number(r.assists);
            return (
              <li key={r.match_id}>
                <Link href={`/me/m/${r.match_id}`} className="card flex min-h-16 items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">vs {r.opponent}</span>
                    <span className="block text-xs text-muted">
                      {formatMatchDate(r.played_on)}
                      {g > 0 ? ` · 골 ${g}` : ""}
                      {a > 0 ? ` · 어시 ${a}` : ""}
                      {r.mvp ? " · MVP" : ""}
                    </span>
                  </span>
                  <span className={`shrink-0 text-xs ${has ? "text-pitch" : "text-muted"}`}>{has ? "소감 있음" : "안 씀"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
