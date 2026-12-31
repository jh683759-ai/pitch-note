import { requireCoach } from "@/lib/role";
import { createClient } from "@/lib/supabase/server";
import { loadSetPicks } from "@/lib/team-set-plays";
import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";
import { BackLink } from "../matches/ui";
import { TeamStyleCard } from "../team-style-card";

export const metadata = { title: "우리 팀 축구 유형 · pitch-note" };

/** 정현님 12/11: 홈에 길게 펼쳐 두지 않고, 유형 고르기·시뮬레이션·세트피스 약속은 이 페이지에서 */
export default async function TeamStylePage() {
  await requireCoach();
  const supabase = await createClient();
  const [styleId, players, picks] = await Promise.all([loadTeamStyle(), loadTeamPlayers(), loadSetPicks(supabase)]);
  return (
    <main className="space-y-3 pt-6 pb-10">
      <BackLink href="/coach">홈으로</BackLink>
      <TeamStyleCard styleId={styleId} players={players} picks={picks ?? {}} />
    </main>
  );
}
