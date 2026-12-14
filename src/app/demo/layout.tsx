import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "데모 팀 · pitch-note",
  description: "가짜 데이터로 채운 데모 팀. 로그인 없이 경기 기록·통계·작전판 시뮬레이션을 둘러볼 수 있어요.",
};

// 공개 데모: 가짜 데이터만, 저장하는 기능 없음.
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-xl px-4 pt-4 pb-16">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-pitch-soft px-3 py-2 text-sm">
          <span>
            <b className="text-pitch">데모 팀</b> · 가짜 데이터예요
          </span>
          <Link href="/" className="shrink-0 text-muted">
            소개로 →
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
