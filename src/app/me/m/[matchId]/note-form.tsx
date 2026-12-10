"use client";

import { useState, useTransition } from "react";
import { markSaved } from "@/components/unsaved-guard";
import { type PlayerNote } from "@/lib/player-notes";
import { ErrorBox } from "@/app/coach/matches/ui";
import { saveMyNotes } from "./actions";

/**
 * 선수 경기 노트: 「경기 소감」 한 칸 (정현님 12/10: 잘된 점·아쉬운 점 나누지 않고, 내 포인트는 뺐다).
 * 소감은 kind 'good' 한 줄로 저장한다. 예전에 나눠 쓴 잘된 점·아쉬운 점은 이어 붙여 보여 주고, 저장하면 소감 하나로 합쳐진다.
 * 본인과 감독만 본다.
 */
export function NoteForm({ matchId, initial }: { matchId: string; initial: PlayerNote[] }) {
  const [body, setBody] = useState(() =>
    initial
      .filter((n) => n.kind === "good" || n.kind === "improve")
      .map((n) => n.body)
      .join("\n"),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const onSave = () =>
    start(async () => {
      const res = await saveMyNotes(matchId, [{ kind: "good", body }]);
      setError(res.error);
      setSaved(!res.error);
      if (!res.error) markSaved();
    });

  return (
    <section className="card space-y-4 p-4">
      <div>
        <h2 className="font-semibold">경기 소감</h2>
        <p className="text-xs text-muted">나와 감독님만 봐요. 한 줄이면 충분해요.</p>
      </div>
      <textarea
        value={body}
        onChange={(e) => (setBody(e.target.value), setSaved(false))}
        rows={3}
        maxLength={500}
        placeholder="예) 압박은 잘 됐는데 슈팅 전에 고개를 못 들었다"
        className="input"
        aria-label="경기 소감"
      />
      <ErrorBox error={error} />
      <button type="button" disabled={pending} onClick={onSave} className="btn-primary w-full">
        {pending ? "저장 중…" : saved ? "저장했어요" : "저장"}
      </button>
    </section>
  );
}
