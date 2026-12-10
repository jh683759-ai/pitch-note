"use client";

import { playTag } from "@/lib/conditioning";
import { stylePlays } from "@/lib/set-play-board";
import { SetPlayCard } from "@/components/set-play-pitch";

/**
 * 홈의 세트피스 약속 (정현님 12/10: 홈에서도 보이게). 팀 축구 유형·인원으로 정해진 약속 4개(킥인·코너 × 공격·수비).
 * 이름은 넣지 않고 자리 이름(픽소·아라·피보)으로 그린다. 경기 전 화면에는 그 경기 작전판 선수 이름이 들어간다.
 */
export function TeamSetPlays({ styleId, players }: { styleId: string; players: number }) {
  const plays = stylePlays(styleId, players);
  if (!plays.length) return null;
  return (
    <ul className="space-y-5">
      {plays.map((p) => (
        <li key={`${styleId}-${players}-${p.title}`}>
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
