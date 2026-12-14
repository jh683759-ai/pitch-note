"use client";

import { useState, useTransition } from "react";
import { saveCoachMessages } from "../actions";
import { ErrorBox } from "../ui";

type Row = { id: string; name: string; jersey: number | null; feel: string | null; body: string };

/** 선수별: 선수 소감(읽기) + 감독 한 마디(쓰기). 비우면 지운다. 저장 버튼 하나로 통째로 */
export function PlayerMessagesForm({ matchId, rows }: { matchId: string; rows: Row[] }) {
  const [bodies, setBodies] = useState(() => new Map(rows.map((r) => [r.id, r.body])));
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const wrote = rows.filter((r) => r.feel).length;

  const save = () =>
    start(async () => {
      const res = await saveCoachMessages(
        matchId,
        rows.map((r) => ({ player_id: r.id, body: bodies.get(r.id) ?? "" })),
      );
      setError(res.error);
      setSaved(!res.error);
    });

  return (
    <section className="card mt-4 space-y-3 p-4">
      <div>
        <h2 className="font-semibold">
          선수 소감 · 감독 한 마디 <span className="text-sm font-normal text-muted">소감 {wrote}/{rows.length}명</span>
        </h2>
        <p className="text-xs text-muted">선수 소감은 감독님께만 와요. 한 마디는 그 선수만 경기 소감 화면에서 봐요.</p>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="space-y-1.5 py-3">
            <p className="text-sm font-semibold">
              {r.jersey != null && <span className="mr-1 text-xs font-normal text-muted tabular-nums">{r.jersey}</span>}
              {r.name}
            </p>
            {r.feel ? (
              <p className="whitespace-pre-line rounded-xl bg-line/50 px-3 py-2 text-sm">{r.feel}</p>
            ) : (
              <p className="text-xs text-muted">아직 소감 안 씀</p>
            )}
            <textarea
              value={bodies.get(r.id) ?? ""}
              maxLength={500}
              rows={2}
              onChange={(e) => {
                const v = e.target.value;
                setBodies((m) => new Map(m).set(r.id, v));
                setSaved(false);
              }}
              placeholder="감독 한 마디 — 예) 오늘 압박 타이밍 좋았어. 다음엔 슈팅 전에 고개 한 번"
              className="input"
              aria-label={`${r.name} 선수에게 한 마디`}
            />
          </li>
        ))}
      </ul>
      <ErrorBox error={error} />
      <button type="button" disabled={pending || saved} onClick={save} className="btn-primary w-full disabled:opacity-50">
        {pending ? "저장 중…" : saved ? "저장됨" : "한 마디 저장"}
      </button>
    </section>
  );
}
