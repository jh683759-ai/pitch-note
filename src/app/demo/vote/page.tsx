import Link from "next/link";
import { DemoVote } from "./demo-vote";

export const metadata = { title: "참여 투표 · 데모 · pitch-note" };

// 홈 「이런 걸 해요 · 참여 투표」에서 온다 (정현님 12/14). 선수 참여 투표 + 감독 출석 체크를 가짜 선수로. 저장 없음.
export default function DemoVotePage() {
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <h1 className="text-xl font-bold">경기 참여 투표</h1>
        <p className="mt-1 text-sm text-muted">감독이 경기를 잡으면 선수 화면 맨 위에 떠요. 선수가 누르면 감독 출석 체크에 바로 반영돼요. 눌러 보세요(저장되지 않아요).</p>
      </div>
      <DemoVote />
    </main>
  );
}
