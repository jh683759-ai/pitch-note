import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "데모 팀 · pitch-note",
  description: "가짜 데이터로 채운 데모 팀. 로그인 없이 경기 기록·통계·작전판 시뮬레이션을 둘러볼 수 있어요.",
};

// 공개 데모: 가짜 데이터만, 저장하는 기능 없음.
export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <div className="mx-auto max-w-xl px-4 pt-4 pb-16">
        {children}
      </div>
    </div>
  );
}
