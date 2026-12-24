import { requireCoach } from "@/lib/role";
import { loadMeets } from "@/lib/meets";
import { MeetsNotReady } from "@/components/meets/meet-list";
import { BackLink } from "../../matches/ui";
import { MeetSettingsForm } from "./settings-form";

export const metadata = { title: "정기 일정 · pitch-note" };

export default async function MeetSettingsPage() {
  await requireCoach();
  const page = await loadMeets();
  return (
    <main className="space-y-4 pt-6 pb-10">
      <BackLink href="/coach/meets">정기 모임</BackLink>
      <h1 className="text-2xl font-bold">정기 일정·인원 기준</h1>
      {page ? <MeetSettingsForm settings={page.settings} series={page.series ?? []} /> : <MeetsNotReady />}
    </main>
  );
}
