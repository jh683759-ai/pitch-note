"use client";

import { useActionState, useEffect, useState } from "react";
import { saveReflection, type ReflectionState } from "./actions";

/** 오늘의 질문 아래 '내 생각'. 적어 둔 게 있으면 보여 주고, 누르면 고친다. */
export function ReflectionForm({
  cardId,
  question,
  matchId,
  existing,
}: {
  cardId: string;
  question: string;
  matchId: string | null;
  existing: { id: string; body: string } | null;
}) {
  const [state, action, pending] = useActionState<ReflectionState, FormData>(saveReflection, { error: null });
  const current = state.saved ?? existing;
  const saved = current?.body ?? null;
  const [open, setEditing] = useState(false);
  useEffect(() => {
    if (state.saved) setEditing(false);
  }, [state]);

  if (saved && !open) {
    return (
      <div className="mt-3 rounded-xl bg-background px-3 py-2.5">
        <p className="text-[11px] font-semibold text-pitch">내 생각</p>
        <p className="mt-0.5 text-sm whitespace-pre-line">{saved}</p>
        <button type="button" onClick={() => setEditing(true)} className="mt-1 text-xs text-muted underline-offset-2 hover:underline">
          고치기
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-line text-sm font-medium"
      >
        내 생각 적어 두기
      </button>
    );
  }

  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="card_id" value={cardId} />
      <input type="hidden" name="question" value={question} />
      <input type="hidden" name="match_id" value={matchId ?? ""} />
      {current && <input type="hidden" name="id" value={current.id} />}
      <textarea
        name="body"
        required
        autoFocus
        maxLength={1000}
        rows={3}
        defaultValue={saved ?? ""}
        placeholder="정답은 없어요. 한두 줄이면 충분해요."
        className="input resize-none text-[15px]"
      />
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => setEditing(false)} className="btn-ghost min-h-11 flex-1">
          닫기
        </button>
        <button disabled={pending} className="btn-primary min-h-11 flex-[2]">
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>
    </form>
  );
}
