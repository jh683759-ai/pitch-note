import type { Drill } from "@/lib/team-training";

/** 훈련 하나의 하는 법·인원 줄이기·출처 */
export function DrillDetail({ d }: { d: Drill }) {
  return (
    <div className="space-y-2 text-sm">
      <ol className="space-y-1">
        {d.steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="w-4 shrink-0 font-semibold text-pitch tabular-nums">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {d.few && (
        <p className="text-muted">
          <b className="font-semibold text-foreground">인원이 적으면</b> {d.few}
        </p>
      )}
      <p className="text-xs text-muted">
        {d.source}
        {d.url && (
          <a href={d.url} target="_blank" rel="noreferrer" className="ml-1 underline">
            출처
          </a>
        )}
      </p>
    </div>
  );
}
