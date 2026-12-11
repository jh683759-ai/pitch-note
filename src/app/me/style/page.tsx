import { redirect } from "next/navigation";
import { getMyPage } from "@/lib/me";
import { getMyNextMatch } from "@/lib/next-match";
import { loadSetPlays } from "@/lib/conditioning-data";
import { SetPlaysList } from "@/components/set-plays-list";
import { TeamSetPlays } from "@/components/team-set-plays";
import { StyleSim } from "@/components/style-sim";
import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";
import { BackLink } from "@/app/coach/matches/ui";

export const metadata = { title: "우리 팀 컨셉 · pitch-note" };

/** 정현님 12/11: 선수 홈에선 카드만, 시뮬레이션·세트피스 약속은 이 페이지에서 */
export default async function MyStylePage() {
  const [p, next, plays, teamStyle] = await Promise.all([getMyPage(), getMyNextMatch(), loadSetPlays(), loadTeamStyle()]);
  if (!p) redirect("/coach");
  if (!teamStyle) redirect("/me");
  const teamPlayers = await loadTeamPlayers();
  // 다음 경기 작전판 쿼터마다 자리·선수 이름 (정현님 12/10)
  const quarters = (next?.boards ?? []).map((b, i) => ({
    label: b.title || `${i + 1}쿼터`,
    spots: [...b.spots].sort((x, z) => x.slot - z.slot).map((s) => ({ position: s.position, name: s.name })),
  }));

  return (
    <main className="space-y-4 pb-10">
      <BackLink href="/me">내 기록</BackLink>
      <section className="card space-y-3 p-4">
        <h1 className="text-lg font-bold">우리 팀 컨셉</h1>
        <p className="text-xs text-muted">옆에 선택지를 눌러 보세요.</p>
        <StyleSim styleId={teamStyle} players={teamPlayers} viewOnly quarters={quarters} />
      </section>
      {/* 다음 경기가 있으면 세트피스 약속은 내 기록의 다음 경기 아래에. 없으면 여기서 늘 본다 (정현님 12/10) */}
      {!(next && plays.length > 0) && (
        <section className="card space-y-3 p-4">
          <h2 className="text-sm font-semibold">세트피스 약속</h2>
          {plays.length > 0 ? <SetPlaysList plays={plays} /> : <TeamSetPlays styleId={teamStyle} players={teamPlayers} />}
        </section>
      )}
    </main>
  );
}
