import { playTag, type SetPlay } from "@/lib/conditioning";

/** 세트피스 약속 목록 (읽기). 경기 전 1분 확인용. */
export function SetPlaysList({ plays }: { plays: SetPlay[] }) {
  return (
    <ul className="space-y-3">
      {plays.map((p) => (
        <li key={p.id}>
          <p className="text-sm font-semibold">
            <span
              className={`mr-2 rounded-full px-2 py-0.5 text-xs ${p.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}`}
            >
              {playTag(p.situation, p.side)}
            </span>
            {p.title}
          </p>
          <ol className="mt-1 space-y-0.5 pl-1 text-sm">
            {p.steps.map((s, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-muted tabular-nums">{i + 1}.</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
}
