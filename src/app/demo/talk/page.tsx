import Link from "next/link";
import { DemoTalk } from "./demo-talk";

export const metadata = { title: "감독·선수 1:1 · 데모 · pitch-note" };

// 홈 「이런 걸 해요 · 감독과 선수 1:1」에서 온다 (정현님 12/14). 경기 전 요구 사항, 경기 후 소감·한 마디를 가짜 선수로. 저장 없음.
export default function DemoTalkPage() {
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <h1 className="text-xl font-bold">감독과 선수 1:1</h1>
        <p className="mt-1 text-sm text-muted">
          단톡방이 아니라 한 사람에게만 가요. 감독 화면에 적으면 그 선수 화면에만 떠요. 눌러 보세요(저장되지 않아요).
        </p>
      </div>
      <DemoTalk />
    </main>
  );
}
