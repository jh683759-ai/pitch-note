"use client";

import { useState, useTransition } from "react";
import { type AttendanceStatus, type RsvpAnswer } from "@/lib/matches";
import { addGuest, finishMatch, setAttendanceFor, setRsvpForPlayer } from "../actions";
import { ErrorBox } from "../ui";

type Row = {
  id: string;
  name: string;
  jersey: number | null;
  guest: boolean;
  answer: RsvpAnswer | null;
  byPlayer: boolean;
  /** 시작한 경기의 실제 출석 */
  status?: AttendanceStatus | null;
};

const TONE: Record<string, string> = {
  yes: "border-pitch bg-pitch font-semibold text-white dark:text-black",
  played: "border-pitch bg-pitch font-semibold text-white dark:text-black",
  bench: "border-foreground/80 bg-foreground/80 font-semibold text-background",
  no: "border-danger bg-danger font-semibold text-white dark:text-black",
  absent: "border-danger bg-danger font-semibold text-white dark:text-black",
};

/**
 * 출석 체크. 경기 전 = 참석 응답(갈게요·못 가요), 감독은 단톡방으로 답한 선수를 대신 눌러 준다.
 * 경기를 시작하면(started) 실제 출석을 바로 바꾼다. 오늘 온 용병도 여기서 추가 (정현님 12/10).
 * 버튼은 참가·미참가 두 개만 (정현님 12/10). 시작 전 = 참석 응답 yes/no, 시작 뒤 = 출석 played/absent (벤치는 버튼에서 뺌)
 */
export function RsvpBoard({ matchId, rows: initial, editable, started = false }: { matchId: string; rows: Row[]; editable: boolean; started?: boolean }) {
  const [rows, setRows] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [pending, start] = useTransition();

  const set = (id: string, answer: RsvpAnswer | null) => {
    const before = rows;
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, answer, byPlayer: false } : r)));
    start(async () => {
      const res = await setRsvpForPlayer(matchId, id, answer);
      if (res.error) {
        setRows(before);
        setError(res.error);
      } else setError(null);
    });
  };
  const setStatus = (id: string, status: AttendanceStatus | null) => {
    const before = rows;
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status: status ?? (r.guest ? null : "absent"), byPlayer: false } : r)));
    start(async () => {
      const res = await setAttendanceFor(matchId, id, status);
      if (res.error) {
        setRows(before);
        setError(res.error);
      } else setError(null);
    });
  };
  /** 오늘 온 용병: 이름만으로 등록 → 경기 전이면 갈게요, 시작했으면 출전 */
  const onAddGuest = () =>
    start(async () => {
      const name = guestName.trim();
      const res = await addGuest(name);
      if (res.error || !res.id) return setError(res.error);
      const id = res.id;
      const r2 = started ? await setAttendanceFor(matchId, id, "played") : await setRsvpForPlayer(matchId, id, "yes");
      if (r2.error) return setError(r2.error);
      setRows((rs) => [...rs, { id, name, jersey: null, guest: true, answer: "yes", byPlayer: false, status: started ? "played" : null }]);
      setGuestName("");
      setError(null);
    });

  const options: { value: string; label: string }[] = started
    ? [
        { value: "played", label: "참가" },
        { value: "absent", label: "미참가" },
      ]
    : [
        { value: "yes", label: "참가" },
        { value: "no", label: "미참가" },
      ];
  const current = (r: Row) => (started ? (r.status ?? null) : r.answer);
  const count = (v: string) => rows.filter((r) => current(r) === v).length;
  const none = rows.filter((r) => !current(r) && !r.guest);

  return (
    <div>
      <p className="text-sm">
        {started ? (
          <>
            <span className="font-semibold text-pitch">참가 {count("played")}</span>
            <span className="text-muted">
              {" "}
              · 미참가 {count("absent")}
              {count("bench") > 0 ? ` · 벤치 ${count("bench")}` : ""}
            </span>
          </>
        ) : (
          <>
            <span className="font-semibold text-pitch">참가 {count("yes")}</span>
            <span className="text-muted">
              {" "}
              · 미참가 {count("no")} · 아직 {none.length}
            </span>
          </>
        )}
      </p>
      {none.length > 0 && !editable && !started && <p className="mt-1 text-xs text-muted">아직: {none.map((r) => r.name).join(", ")}</p>}
      <details className="mt-2" open={editable}>
        <summary className="min-h-10 cursor-pointer content-center text-sm text-muted">선수별</summary>
        <ul className="mt-2 divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex min-h-12 items-center gap-2 py-1.5">
              <span className="w-6 shrink-0 text-xs text-muted tabular-nums">{r.jersey ?? ""}</span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {r.name}
                {r.guest && <span className="ml-1 text-xs text-muted">용병</span>}
                {r.answer && r.byPlayer && !started && <span className="ml-1 text-xs text-pitch">본인</span>}
              </span>
              {options
                // 용병은 불참 대신 '선택 해제 = 명단에서 빠짐'
                .filter((o) => !(started && r.guest && o.value === "absent"))
                .map((o) => {
                  const on = current(r) === o.value;
                  return editable ? (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        started
                          ? setStatus(r.id, on ? null : (o.value as AttendanceStatus))
                          : set(r.id, on ? null : (o.value as RsvpAnswer))
                      }
                      className={`min-h-10 rounded-lg border px-2.5 text-xs ${on ? TONE[o.value] : "border-line text-muted"}`}
                    >
                      {o.label}
                    </button>
                  ) : on ? (
                    <span key={o.value} className={`text-xs ${o.value === "no" || o.value === "absent" ? "text-danger" : "text-pitch"}`}>
                      {o.label}
                    </span>
                  ) : null;
                })}
            </li>
          ))}
        </ul>
        {editable && (
          <div className="mt-2 flex gap-2">
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), guestName.trim() && onAddGuest())}
              maxLength={30}
              placeholder="오늘 온 용병 이름"
              className="input"
            />
            <button type="button" disabled={pending || !guestName.trim()} onClick={onAddGuest} className="btn-ghost shrink-0 px-4">
              용병 추가
            </button>
          </div>
        )}
      </details>
      <ErrorBox error={error} />
    </div>
  );
}

/** 경기가 끝나면 같은 경기에서 결과 기록으로 */
export function FinishButton({ matchId }: { matchId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setError((await finishMatch(matchId)).error))}
        className="btn-ghost w-full"
      >
        {pending ? "넘어가는 중…" : "경기 시작 · 기록하기 →"}
      </button>
      <p className="mt-2 text-center text-xs text-muted">출석 → 골·실점을 적고, 끝나면 경기 후 탭에서 메모를 써요. 계획은 그대로 남아요.</p>
      <ErrorBox error={error} />
    </div>
  );
}
