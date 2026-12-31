"use client";

import { useState } from "react";
import { GROUPS, NEEDS, sessionOf } from "@/lib/physical";

/** 잘하고 싶은 것 하나를 고르면 오늘 20분이 정해진다. 고른 것은 저장하지 않는다 */
export function PhysicalPlan() {
  const [id, setId] = useState(NEEDS[0].id);
  const need = NEEDS.find((n) => n.id === id) ?? NEEDS[0];
  const blocks = sessionOf(need);
  const total = blocks.reduce((s, b) => s + b.min, 0);

  return (
    <>
      <section className="space-y-3">
        <h2 className="font-semibold">뭘 잘하고 싶어요?</h2>
        {GROUPS.map((g) => (
          <div key={g.id}>
            <h3 className="text-xs font-semibold text-muted">{g.label}</h3>
            <div className={`mt-1.5 grid gap-2 ${g.id === "ball" ? "grid-cols-4" : "grid-cols-2"}`}>
              {NEEDS.filter((n) => n.group === g.id).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  aria-pressed={n.id === id}
                  onClick={() => setId(n.id)}
                  className={`min-h-12 rounded-xl border px-2 text-sm font-semibold ${
                    n.id === id ? "border-pitch bg-pitch-soft text-pitch" : "border-line bg-card"
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="card p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold">오늘 {total}분 놀이</h2>
          <span className="text-sm text-muted">{need.where}</span>
        </div>
        <p className="mt-1 text-sm text-muted">{need.why}</p>
        <ol className="mt-3 divide-y divide-line">
          {blocks.map((b, i) => (
            <li key={b.name} className="py-3">
              <div className="flex items-baseline gap-3">
                <span className="w-4 shrink-0 font-semibold text-pitch tabular-nums">{i + 1}</span>
                <span className="flex-1 font-semibold">{b.name}</span>
                <span className="text-sm text-muted tabular-nums">{b.min}분</span>
              </div>
              <ul className="mt-2 space-y-2 pl-7">
                {b.drills.map((d) => (
                  <li key={d.name}>
                    <span className="block text-sm font-medium">{d.name}</span>
                    <span className="block text-sm text-muted">{d.how}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
