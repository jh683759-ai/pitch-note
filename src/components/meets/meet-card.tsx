"use client";

import { useEffect, useState, useTransition } from "react";
import { CopyButton } from "@/app/coach/share/share-controls";
import { setMeetGuests, setMeetResult, voteMeet, type MeetActionResult } from "@/lib/meet-actions";
import {
  closesLabel,
  forecast,
  kakaoText,
  MEET_RESULTS,
  MEET_SLOTS,
  meetResult,
  meetWhen,
  type Meet,
  type MeetSettings,
} from "@/lib/meet-labels";
import { RSVP, type RsvpAnswer } from "@/lib/matches";

const ON: Record<RsvpAnswer, string> = {
  yes: "border-pitch bg-pitch font-semibold text-white dark:text-black",
  no: "border-danger bg-danger font-semibold text-white dark:text-black",
};

/** 모임 하나. voteUrl이 있으면 감독 화면(선수별 답·결과 바꾸기), 없으면 선수 화면(내 답) */
export function MeetCard({ meet: initial, settings, voteUrl }: { meet: Meet; settings: MeetSettings; voteUrl?: string }) {
  const [m, setM] = useState(initial);
  useEffect(() => setM(initial), [initial]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  /** 화면을 먼저 바꾸고, 저장이 안 되면 되돌린다 */
  const save = (next: Meet, action: () => Promise<MeetActionResult>) => {
    const before = m;
    setM(next);
    start(async () => {
      const res = await action().catch(() => ({ error: "저장하지 못했어요. 인터넷 연결을 확인해 주세요." }));
      if (res.error) setM(before);
      setError(res.error);
    });
  };
  const step = (from: RsvpAnswer | null, to: RsvpAnswer) => (to === "yes" ? 1 : 0) - (from === "yes" ? 1 : 0);
  const voteMine = (a: RsvpAnswer) =>
    m.my_answer !== a && save({ ...m, my_answer: a, going: m.going + step(m.my_answer, a) }, () => voteMeet(m.id, a));
  const voteFor = (p: { id: string; answer: RsvpAnswer | null }, a: RsvpAnswer) =>
    p.answer !== a &&
    save(
      { ...m, going: m.going + step(p.answer, a), players: (m.players ?? []).map((x) => (x.id === p.id ? { ...x, answer: a } : x)) },
      () => voteMeet(m.id, a, p.id),
    );
  const guests = (n: number) => save({ ...m, guests: n, going: m.going + n - m.guests }, () => setMeetGuests(m.id, n));

  const open = !m.result;
  const coach = !!voteUrl;
  const waiting = (m.players ?? []).filter((p) => !p.answer).length;

  return (
    <section className={`card p-4 ${open ? "border-pitch ring-1 ring-pitch/30" : ""}`}>
      <p className="text-xs font-semibold text-pitch">
        {MEET_SLOTS[m.slot]} · {open ? closesLabel(m.closes_at) : "정해졌어요"}
      </p>
      <h2 className="mt-0.5 font-bold">{meetWhen(m)}</h2>
      {m.result ? (
        <p className={`mt-2 text-lg font-bold ${m.result === "cancel" ? "text-danger" : ""}`}>{meetResult(m.result).line}</p>
      ) : (
        <p className="mt-2 text-sm">{forecast(m.going, settings)}</p>
      )}
      {m.result && (
        <p className="text-sm text-muted">
          참여 {m.going}명 · {m.by_coach ? "감독이 정함" : "인원수로 자동 결정"}
        </p>
      )}

      {!coach && open && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {RSVP.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={m.my_answer === o.value}
              disabled={pending}
              onClick={() => voteMine(o.value)}
              className={`min-h-12 rounded-xl border font-semibold ${m.my_answer === o.value ? ON[o.value] : "border-line bg-card"}`}
            >
              {m.my_answer === o.value ? "✓ " : ""}
              {o.label}
            </button>
          ))}
        </div>
      )}
      {!coach && !open && m.my_answer && <p className="mt-1 text-sm text-muted">내 답: {m.my_answer === "yes" ? "참여" : "미참여"}</p>}

      {coach && open && (
        <>
          <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
            <span className="flex-1 text-sm">용병</span>
            <button
              type="button"
              aria-label="용병 한 명 빼기"
              disabled={pending || m.guests === 0}
              onClick={() => guests(m.guests - 1)}
              className="btn-ghost min-h-10 w-10 px-0 disabled:opacity-35"
            >
              −
            </button>
            <span className="w-10 text-center tabular-nums">{m.guests}명</span>
            <button
              type="button"
              aria-label="용병 한 명 더하기"
              disabled={pending || m.guests >= 20}
              onClick={() => guests(m.guests + 1)}
              className="btn-ghost min-h-10 w-10 px-0 disabled:opacity-35"
            >
              +
            </button>
          </div>
          <details className="mt-2 border-t border-line">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm">
              선수별 답 <span className="ml-auto text-muted">아직 {waiting}명 ›</span>
            </summary>
            <ul className="divide-y divide-line">
              {(m.players ?? []).map((p) => (
                <li key={p.id} className="flex min-h-12 items-center gap-2 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  {RSVP.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={p.answer === o.value}
                      disabled={pending}
                      onClick={() => voteFor(p, o.value)}
                      className={`min-h-10 rounded-lg border px-2.5 text-xs ${p.answer === o.value ? ON[o.value] : "border-line text-muted"}`}
                    >
                      {o.label}
                    </button>
                  ))}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}

      {coach && (
        <>
          <CopyButton
            text={kakaoText(m, settings, voteUrl)}
            label={open ? "단톡방에 보낼 투표 안내 복사" : "단톡방에 보낼 결과 복사"}
            className="btn-ghost mt-2 min-h-10 w-full text-sm"
          />
          <details className="mt-2 border-t border-line">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm text-muted">
              {open ? "기다리지 않고 바로 정하기" : "결과 바꾸기"}
            </summary>
            <div className="grid grid-cols-3 gap-2 pb-1">
              {MEET_RESULTS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  aria-pressed={m.result === r.value}
                  disabled={pending || m.result === r.value}
                  onClick={() => save({ ...m, result: r.value, by_coach: true }, () => setMeetResult(m.id, r.value))}
                  className={`min-h-11 rounded-xl border text-sm ${m.result === r.value ? ON.yes : "border-line"}`}
                >
                  {r.label}
                </button>
              ))}
              {!open && Date.now() < new Date(m.closes_at).getTime() && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => save({ ...m, result: null, by_coach: false }, () => setMeetResult(m.id, null))}
                  className="min-h-11 rounded-xl border border-line text-sm text-muted"
                >
                  다시 투표
                </button>
              )}
            </div>
          </details>
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
