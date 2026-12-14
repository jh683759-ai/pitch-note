import Link from "next/link";
import { DemoRecord } from "./demo-record";

export const metadata = { title: "경기 기록 화면 · 데모 · pitch-note" };

// 홈 「이런 걸 해요 · 경기 후 5분 기록」에서 온다 (정현님 12/14). 감독 경기 중 탭의 골·실점 기록 폼을 가짜 선수로 그대로 따라 한 화면. 저장 없음.
export default function DemoRecordPage() {
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <h1 className="text-xl font-bold">경기 중 · 골·실점 기록</h1>
        <p className="mt-1 text-sm text-muted">
          감독·기록원이 경기장에서 엄지로 누르는 화면이에요. 눌러 보세요. 데모라 저장되지 않고, 새로 고치면 사라져요.
        </p>
      </div>
      <DemoRecord />
    </main>
  );
}
