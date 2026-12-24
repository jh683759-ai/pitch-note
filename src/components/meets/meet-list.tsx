import { formatMatchDate } from "@/lib/matches";
import { meetResult, type MeetsPage } from "@/lib/meet-labels";
import { MeetCard } from "./meet-card";
import { MeetPush } from "./meet-push";

/** 감독·선수 화면이 같이 쓰는 목록: 다가오는 모임 → 알림 → 지난 모임 */
export function MeetList({ page, voteUrl, scope, empty }: { page: MeetsPage; voteUrl?: string; scope: string; empty: React.ReactNode }) {
  const pushKey = process.env.VAPID_PUBLIC_KEY;
  return (
    <>
      {page.meets.length ? page.meets.map((m) => <MeetCard key={m.id} meet={m} settings={page.settings} voteUrl={voteUrl} />) : empty}
      {pushKey && <MeetPush vapidKey={pushKey} scope={scope} coach={!!voteUrl} />}
      {page.past.length > 0 && (
        <section className="card p-4">
          <h2 className="font-semibold">지난 모임</h2>
          <ul className="mt-1 divide-y divide-line text-sm">
            {page.past.map((m) => (
              <li key={m.id} className="flex min-h-10 items-center gap-2">
                <span className="flex-1">{formatMatchDate(m.meet_on)}</span>
                <span className="text-muted">
                  {m.going}명 · {meetResult(m.result).label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function MeetsNotReady() {
  return <p className="card p-6 text-center text-sm text-muted">정기 모임 투표를 준비하고 있어요.</p>;
}
