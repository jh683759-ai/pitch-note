"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** 계획 화면이 내려주는 '고친 게 있으면 저장하기'. 성공하면 true. */
export const SavePlanContext = createContext<(() => Promise<boolean>) | null>(null);

/**
 * 작전판 열기. 경기 포인트 등을 적다가 눌러도 잃지 않게, 고친 게 있으면 먼저 저장하고 넘어간다.
 * (계획 화면 밖, 예: 기록원·끝난 경기에서는 그냥 링크)
 */
export function BoardOpenLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const savePlan = useContext(SavePlanContext);
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (!savePlan) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        if (await savePlan()) router.push(href);
        else setBusy(false);
      }}
      className={className}
    >
      {busy ? "저장하고 여는 중…" : children}
    </button>
  );
}
