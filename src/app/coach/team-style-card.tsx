"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { COACH_STYLES, coachStyle } from "@/lib/tactics";
import { StyleSim, StyleSummary } from "@/components/style-sim";
import { setTeamStyle } from "./team-style";

/**
 * 홈: 우리 팀 축구 유형 (정현님 12/10). 감독이 여기서 하나 고르면 경기 작전판 포메이션·세트피스 약속·선수 화면 시뮬레이션이 따라간다.
 * 아래에서 바로 시뮬레이션해 본다.
 */
export function TeamStyleCard({ styleId }: { styleId: string | null }) {
  const router = useRouter();
  const [style, setStyle] = useState(styleId);
  const [open, setOpen] = useState(!styleId);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const cur = coachStyle(style);

  const pick = (id: string) => {
    if (id === style) return setOpen(false);
    const before = style;
    setStyle(id);
    setOpen(false);
    start(async () => {
      const r = await setTeamStyle(id);
      if (r.error) {
        setStyle(before);
        setError(r.error);
      } else {
        setError(null);
        router.refresh();
      }
    });
  };

  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">
          우리 팀 축구 유형
          {cur && <span className="ml-1.5 font-normal text-pitch">{cur.kind}</span>}
        </h2>
        {cur && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="min-h-10 px-1 text-sm text-muted">
            {open ? "접기" : "바꾸기"}
          </button>
        )}
      </div>
      {open && (
        <div className="flex flex-wrap gap-1.5">
          {COACH_STYLES.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={pending}
              aria-pressed={c.id === style}
              onClick={() => pick(c.id)}
              className={`min-h-10 rounded-lg border px-2.5 text-sm ${c.id === style ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line"}`}
            >
              {c.kind}
            </button>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      {cur ? (
        <>
          <StyleSummary styleId={cur.id} />
          <p className="text-xs text-muted">경기 작전판 포메이션·세트피스 약속이 이 유형으로 정해지고, 선수들도 내 기록에서 아래 시뮬레이션을 볼 수 있어요.</p>
          <StyleSim styleId={cur.id} />
        </>
      ) : (
        <p className="text-sm text-muted">하나 고르면 경기 작전판·세트피스 약속·선수 화면이 이 유형을 따라가요.</p>
      )}
    </section>
  );
}
