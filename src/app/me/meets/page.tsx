import { loadMeets } from "@/lib/meets";
import { MeetList, MeetsNotReady } from "@/components/meets/meet-list";
import { BackLink } from "../../coach/matches/ui";

export const metadata = { title: "정기 모임 투표 · pitch-note" };

/** 선수: 정기 모임 참여 / 미참여 (정현님 12/24). 경기 참여 투표와는 따로다 */
export default async function MyMeetsPage() {
  const page = await loadMeets();
  return (
    <main className="space-y-3">
      <BackLink href="/me">내 기록</BackLink>
      <h1 className="text-2xl font-bold">정기 모임 투표</h1>
      {page ? (
        <MeetList
          page={page}
          scope="/me/meets"
          empty={<p className="card p-6 text-center text-sm text-muted">지금 열린 투표가 없어요. 때가 되면 여기에 저절로 열려요.</p>}
        />
      ) : (
        <MeetsNotReady />
      )}
    </main>
  );
}
