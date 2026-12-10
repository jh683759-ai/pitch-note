"use client";

import { useEffect, useState } from "react";
import { playTag } from "@/lib/conditioning";
import { coachStyle, PLAYERS_EVENT, STYLE_EVENT, type BoardPlayersEvent } from "@/lib/tactics";
import { namesFor, stylePlays } from "@/lib/set-play-board";
import { SetPlayCard } from "@/components/set-play-pitch";

/**
 * 감독 경기 전 탭의 세트피스 약속 (정현님 12/10): 작전판에서 고른 축구 유형으로 자동, 손으로 고치지 않는다.
 * 작전판에서 유형·인원·선수를 바꾸면 저장 전이어도 바로 따라온다. 저장(계획·작전판 저장) 때 선수 화면에도 같이 저장된다.
 */
export function StyleSetPlays({
  styleId,
  players,
  spots,
}: {
  styleId: string | null;
  players: number;
  /** 작전판 자리 (포지션·선수 이름): 세트피스 자리에 이름을 넣는다 */
  spots: { position: string; name: string | null }[];
}) {
  const [style, setStyle] = useState(styleId);
  const [board, setBoard] = useState<BoardPlayersEvent>({ players, spots });
  useEffect(() => {
    const onStyle = (e: Event) => setStyle((e as CustomEvent<string | null>).detail);
    const onPlayers = (e: Event) => setBoard((e as CustomEvent<BoardPlayersEvent>).detail);
    window.addEventListener(STYLE_EVENT, onStyle);
    window.addEventListener(PLAYERS_EVENT, onPlayers);
    return () => {
      window.removeEventListener(STYLE_EVENT, onStyle);
      window.removeEventListener(PLAYERS_EVENT, onPlayers);
    };
  }, []);

  const plays = stylePlays(style, board.players);
  if (!plays.length) {
    return <p className="rounded-xl bg-pitch-soft px-3 py-4 text-center text-sm">위 작전판에서 축구 유형을 고르면 그 유형의 세트피스 약속이 정해져요.</p>;
  }
  return (
    <div className="space-y-5">
      <p className="text-xs text-muted">
        {coachStyle(style)?.kind} 약속 · 작전판 인원·선수 그대로. 계획·작전판을 저장하면 선수 화면에도 떠요.
      </p>
      {plays.map((p) => (
        <SetPlayCard
          // 유형·인원이 바뀌면 처음 단계부터
          key={`${style}-${board.players}-${p.title}`}
          tag={playTag(p.situation, p.side)}
          tagClass={p.side === "attack" ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"}
          title={p.title}
          steps={p.steps}
          board={{ ...p.board, names: namesFor(p.board.labels, board.spots) }}
        />
      ))}
    </div>
  );
}
