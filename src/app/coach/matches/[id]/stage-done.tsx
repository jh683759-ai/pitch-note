"use client";

import { useState, useTransition } from "react";
import { completeStage } from "../actions";
import { ErrorBox } from "../ui";

const NEXT = ["경기 전으로", "경기 중으로", "경기 후로"];

/** 단계 「완료」: 다음 칩으로 바로 넘어가고, 다음에 경기 화면을 열면 그 칩부터 (정현님 12/10) */
export function StageDone({ matchId, stage, done }: { matchId: string; stage: number; done: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setError((await completeStage(matchId, stage)).error))}
        className={done ? "btn-ghost w-full" : "btn-primary w-full"}
      >
        {pending ? "넘어가는 중…" : done ? `${NEXT[stage]} →` : `완료 · ${NEXT[stage]} →`}
      </button>
      <ErrorBox error={error} />
    </div>
  );
}
