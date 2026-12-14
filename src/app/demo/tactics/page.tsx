import Link from "next/link";
import { DemoTactics } from "./demo-tactics";

// 홈의 「감독 유형 시뮬레이션」 칩에서 ?style=유형 으로 들어온다 (정현님 12/14)
export default async function DemoTacticsPage({ searchParams }: { searchParams: Promise<{ style?: string }> }) {
  const { style } = await searchParams;
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <DemoTactics key={style ?? ""} initialStyle={style} />
    </main>
  );
}
