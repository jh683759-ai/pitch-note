import { requireCoach } from "@/lib/role";
import { todayKST } from "@/lib/matches";
import { loadTeamStyle } from "@/lib/team";
import { loadTrainings } from "@/lib/team-training-data";
import { BackLink } from "../matches/ui";
import { TrainingPicker } from "./training-picker";

export const metadata = { title: "팀 훈련 · pitch-note" };

/** 정현님 12/31: 모이는 날 훈련 전·중·후에서 하나씩 골라 팀 훈련을 완성한다 */
export default async function TrainingPage() {
  await requireCoach();
  const [{ rows, ready }, styleId] = await Promise.all([loadTrainings(), loadTeamStyle()]);
  return (
    <main className="space-y-4 pt-6 pb-10">
      <BackLink href="/coach">홈으로</BackLink>
      <TrainingPicker saved={rows} ready={ready} styleId={styleId} today={todayKST()} />
    </main>
  );
}
