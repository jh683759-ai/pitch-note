import Link from "next/link";
import { requireCoach } from "@/lib/role";
import { siteUrl } from "@/lib/site";
import { loadMeets } from "@/lib/meets";
import { MeetList, MeetsNotReady } from "@/components/meets/meet-list";
import { BackLink } from "../matches/ui";

export const metadata = { title: "정기 모임 · pitch-note" };

/** 감독: 정기 모임 투표 현황과 결과 (정현님 12/24). 경기 탭과는 따로다 */
export default async function CoachMeetsPage() {
  await requireCoach();
  const [page, site] = await Promise.all([loadMeets(), siteUrl()]);
  const running = page?.series?.some((s) => s.is_active);
  return (
    <main className="space-y-3 pt-6 pb-10">
      <BackLink href="/coach">홈으로</BackLink>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">정기 모임</h1>
        {page && running && (
          <Link href="/coach/meets/settings" className="flex min-h-10 items-center text-sm text-muted">
            일정·인원 기준 ›
          </Link>
        )}
      </div>
      {page ? (
        <MeetList
          page={page}
          voteUrl={`${site}/me/meets`}
          scope="/coach/meets"
          empty={
            running ? (
              <p className="card p-6 text-center text-sm text-muted">
                지금 열린 투표가 없어요. 모임 {page.settings.open_days}일 전에 저절로 열려요.
              </p>
            ) : (
              <div className="card p-6 text-center">
                <p className="font-medium">격주 평일·주말 일정을 한 번만 정해 두세요</p>
                <p className="mt-1 text-sm text-muted">투표가 때맞춰 열리고, 마감되면 인원수로 자체전·훈련이 정해져요.</p>
                <Link href="/coach/meets/settings" className="btn-primary mt-4">
                  정기 일정 정하기
                </Link>
              </div>
            )
          }
        />
      ) : (
        <MeetsNotReady />
      )}
    </main>
  );
}
