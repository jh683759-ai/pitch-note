"use client";

import { useState } from "react";
import Link from "next/link";
import { COACH_STYLES } from "@/lib/tactics";
import { DEMO_PLAYERS, DEMO_STYLE } from "@/lib/demo";
import { StyleSim } from "@/components/style-sim";

// 홈 공개 카드: 로그인 없이 축구 유형을 골라 시뮬레이션 (저장 없음, 정현님 12/14)
export function PublicStyleSim() {
  const [style, setStyle] = useState(DEMO_STYLE);
  const cur = COACH_STYLES.find((s) => s.id === style);
  return (
    <section className="card space-y-3 p-4">
      <div>
        <h2 className="font-semibold">감독 유형 시뮬레이션</h2>
        <p className="mt-1 text-sm text-muted">유형을 고르고 판 옆의 선택지를 눌러 보세요.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {COACH_STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStyle(s.id)}
            aria-pressed={s.id === style}
            className={`min-h-9 rounded-full border px-3 text-sm ${s.id === style ? "border-pitch bg-pitch text-white dark:text-black" : "border-line"}`}
          >
            {s.kind}
          </button>
        ))}
      </div>
      {cur && (
        <p className="text-sm">
          <span className="text-muted">대표 감독 · {cur.coach}</span>
          <br />
          {cur.idea}
        </p>
      )}
      <StyleSim styleId={style} players={DEMO_PLAYERS} />
      <Link href="/demo/tactics" className="inline-block text-sm font-medium text-pitch">
        유형 설명·세트피스 약속까지 보기 →
      </Link>
    </section>
  );
}
