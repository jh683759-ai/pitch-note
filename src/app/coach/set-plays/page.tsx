import { loadSetPlays } from "@/lib/conditioning-data";
import { BackLink } from "../matches/ui";
import { SetPlaysForm } from "./set-plays-form";

export const metadata = { title: "세트피스 약속 · pitch-note" };

// 팀에 하나: 킥인·코너 약속. 경기 전 탭과 선수 다음 경기 준비에 뜬다.
export default async function SetPlaysPage({ searchParams }: { searchParams: Promise<{ back?: string }> }) {
  const [plays, sp] = await Promise.all([loadSetPlays(), searchParams]);
  const back = sp.back && /^\/coach\/matches\/[0-9a-f-]{36}$/.test(sp.back) ? sp.back : "/coach/matches";
  return (
    <main className="space-y-4 pt-6 pb-28">
      <BackLink href={back}>돌아가기</BackLink>
      <div>
        <h1 className="text-2xl font-bold">세트피스 약속</h1>
        <p className="mt-1 text-sm text-muted">
          킥인 공격 하나, 코너 수비 하나면 충분해요. 순서는 짧게 2~3줄. 경기 전 탭과 선수 화면에 같이 떠요.
        </p>
      </div>
      <SetPlaysForm initial={plays.map(({ situation, side, title, steps, board }) => ({ situation, side, title, steps, board }))} />
    </main>
  );
}
