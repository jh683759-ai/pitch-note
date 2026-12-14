"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelGoalEvent } from "../actions";

/** 기록 취소 (노골 판정 등). 한 번 더 물어보고 지운다. 정현님 12/11 */
export function CancelEvent({ matchId, eventId, label }: { matchId: string; eventId: string; label: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!ask)
    return (
      <button type="button" onClick={() => setAsk(true)} className="min-h-10 shrink-0 px-2 text-xs text-muted">
        취소
      </button>
    );
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      <span className="flex gap-1">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await cancelGoalEvent(matchId, eventId);
              if (r.error) return setError(r.error);
              router.replace(`/coach/matches/${matchId}?t=during`, { scroll: false });
            })
          }
          className="min-h-10 rounded-lg bg-danger px-2.5 text-xs font-semibold text-white"
        >
          {pending ? "지우는 중…" : `${label} 취소`}
        </button>
        <button type="button" onClick={() => setAsk(false)} className="min-h-10 px-2 text-xs text-muted">
          아니요
        </button>
      </span>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}
