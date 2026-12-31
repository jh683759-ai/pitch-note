import { dDayLabel, formatMatchDate } from "@/lib/matches";
import { drill, STAGES, totalMin, type Training } from "@/lib/team-training";
import { DrillDetail } from "./drill-detail";

/** 선수 내 기록: 다가오는 팀 훈련. 단계를 누르면 하는 법 */
export function NextTrainingCard({ t }: { t: Training }) {
  return (
    <section className="card p-4">
      <h2 className="font-semibold">
        팀 훈련 <span className="font-normal text-pitch">{dDayLabel(t.trained_on)}</span>
      </h2>
      <p className="text-xs text-muted">
        {formatMatchDate(t.trained_on)} · 약 {totalMin(t)}분
      </p>
      <div className="mt-2 divide-y divide-line">
        {STAGES.map((s) => {
          const d = drill(s.id, t[s.id]);
          if (!d) return null;
          return (
            <details key={s.id} className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                <span className="w-12 shrink-0 text-xs text-muted">{s.label}</span>
                <span className="min-w-0 flex-1 text-sm font-medium">{d.name}</span>
                <span className="shrink-0 text-xs text-muted tabular-nums">{d.min}분</span>
                <span aria-hidden className="inline-block text-muted transition group-open:rotate-90">›</span>
              </summary>
              <div className="pb-3">
                <DrillDetail d={d} />
              </div>
            </details>
          );
        })}
      </div>
    </section>
  );
}
