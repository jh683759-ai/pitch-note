import { playTag, type SetPlay } from "@/lib/conditioning";
import { SetPlayCard } from "@/components/set-play-pitch";

/** 세트피스 약속 목록 (읽기). 경기 전 1분 확인용. 판은 이전·다음으로 단계별로 (정현님 12/9) */
export function SetPlaysList({ plays }: { plays: SetPlay[] }) {
  return (
    <ul className="space-y-4">
      {plays.map((p) => (
        <li key={p.id}>
          <SetPlayCard
            tag={playTag(p.situation, p.side)}
            tagClass={p.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}
            title={p.title}
            steps={p.steps}
            board={p.board}
          />
        </li>
      ))}
    </ul>
  );
}
