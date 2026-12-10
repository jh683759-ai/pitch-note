"use client";

import { useState, useTransition } from "react";
import { saveRequests } from "../actions";
import { ErrorBox } from "../ui";

type Row = { id: string; name: string; jersey: number | null; no: boolean; body: string };

/** 선수별 요구 사항 입력 (한 줄씩, 비우면 지운다). 저장 버튼 하나로 통째로 */
export function PlayerRequestsForm({ matchId, rows }: { matchId: string; rows: Row[] }) {
  const [bodies, setBodies] = useState(() => new Map(rows.map((r) => [r.id, r.body])));
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const filled = [...bodies.values()].filter((b) => b.trim()).length;

  const save = () =>
    start(async () => {
      const res = await saveRequests(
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
          선수별 요구 사항 <span className="text-sm font-normal text-muted">{filled}명</span>
        </h2>
        <p className="text-xs text-muted">한 사람에게 한 가지만. 선수는 내 기록에서 자기 것만 봐요.</p>
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2">
            <span className={`w-16 shrink-0 truncate text-sm ${r.no ? "text-muted line-through" : ""}`}>
              {r.jersey != null && <span className="mr-1 text-xs text-muted tabular-nums">{r.jersey}</span>}
              {r.name}
            </span>
            <input
              value={bodies.get(r.id) ?? ""}
              maxLength={300}
              onChange={(e) => {
                const v = e.target.value;
                setBodies((m) => new Map(m).set(r.id, v));
                setSaved(false);
              }}
              placeholder={r.no ? "미참가" : "예) 수비 때 오른쪽 먼저 막기"}
              className="input"
            />
          </li>
        ))}
      </ul>
      <ErrorBox error={error} />
      <button type="button" disabled={pending || saved} onClick={save} className="btn-primary w-full disabled:opacity-50">
        {pending ? "저장 중…" : saved ? "저장됨" : "요구 사항 저장"}
      </button>
    </section>
  );
}
