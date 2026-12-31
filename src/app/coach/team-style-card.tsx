"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { COACH_STYLES, coachStyle } from "@/lib/tactics";
import { StyleSim, StyleSummary } from "@/components/style-sim";
import { SetPlayPicker } from "@/components/set-play-picker";
import { cleanPicks, type SetPicks } from "@/lib/set-play-board";
import { setTeamStyle } from "./team-style";

/**
 * 홈: 우리 팀 축구 유형 (정현님 12/10). 감독이 여기서 하나 고르면 경기 작전판 포메이션·세트피스 약속·선수 화면 시뮬레이션이 따라간다.
 * 아래에서 바로 시뮬레이션해 본다.
 */
export function TeamStyleCard({ styleId, players, picks }: { styleId: string | null; players: number; picks: SetPicks }) {
  const router = useRouter();
  // 저장된 팀 유형 / 지금 골라 보는 유형 (정현님 12/10: 칩은 골라 보기만, 저장 버튼으로 바꾼다)
  const [saved, setSaved] = useState(styleId);
  const [draft, setDraft] = useState(styleId);
  // 인원도 같이 저장 (정현님 12/10). 아래 시뮬레이션에서 바꾼다
  const [savedPlayers, setSavedPlayers] = useState(players);
  const [draftPlayers, setDraftPlayers] = useState(players);
  // 세트피스도 상황마다 골라 같이 저장 (정현님 12/31)
  const [savedPicks, setSavedPicks] = useState(picks);
  const [draftPicks, setDraftPicks] = useState(picks);
  const [open, setOpen] = useState(!styleId);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const cur = coachStyle(draft);
  const picksOf = (p: SetPicks) => JSON.stringify(Object.entries(cleanPicks(draft, p)).sort());
  const picksChanged = picksOf(draftPicks) !== picksOf(savedPicks);
  const styleChanged = draft !== saved || draftPlayers !== savedPlayers;
  const changed = styleChanged || picksChanged;

  const save = () =>
    start(async () => {
      const r = await setTeamStyle(draft, draftPlayers, picksChanged ? draftPicks : undefined);
      if (r.error) return setError(r.error);
      setError(null);
      setSaved(draft);
      setSavedPlayers(draftPlayers);
      setDraftPicks(cleanPicks(draft, draftPicks));
      setSavedPicks(cleanPicks(draft, draftPicks));
      setDone(true);
      setOpen(false);
      router.refresh();
    });

  const buttons = (
    <div className="flex gap-2">
      {changed && saved && (
        <button
          type="button"
          onClick={() => {
            setDraft(saved);
            setDraftPlayers(savedPlayers);
            setDraftPicks(savedPicks);
          }}
          className="btn-ghost flex-1"
        >
          취소
        </button>
      )}
      <button type="button" disabled={pending || !changed} onClick={save} className="btn-primary flex-1 disabled:opacity-50">
        {pending
          ? "저장 중…"
          : styleChanged
            ? `이 유형·${draftPlayers}명으로 저장`
            : picksChanged
              ? "고른 세트피스 저장"
              : `저장됨 · ${cur?.kind ?? ""} ${savedPlayers}명`}
      </button>
    </div>
  );

  return (
    <section className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">
          우리 팀 축구 유형
          {cur && (
            <span className="ml-1.5 font-normal text-pitch">
              {cur.kind} · {draftPlayers}명
            </span>
          )}
          {changed && <span className="ml-1.5 text-xs font-normal text-muted">(저장 전)</span>}
        </h2>
        {saved && !styleChanged && (
          <button type="button" onClick={() => setOpen((v) => !v)} className="min-h-10 px-1 text-sm text-muted">
            {open ? "접기" : "바꾸기"}
          </button>
        )}
      </div>
      {(open || styleChanged) && (
        <div className="flex flex-wrap gap-1.5">
          {COACH_STYLES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === draft}
              onClick={() => {
                setDraft(c.id);
                setDone(false);
              }}
              className={`min-h-10 rounded-lg border px-2.5 text-sm ${c.id === draft ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line"}`}
            >
              {c.kind}
            </button>
          ))}
        </div>
      )}
      {/* 저장 버튼은 늘 보인다 (정현님 12/10 '저장 버튼은 어디 있어?'). 바꾼 게 없으면 눌리지 않는다 */}
      {draft && buttons}
      {done && !changed && <p className="text-sm text-pitch">저장했어요. 경기 작전판·세트피스 약속·선수 화면이 이 유형을 따라가요.</p>}
      {error && <p className="text-sm text-danger">{error}</p>}
      {cur ? (
        <>
          <StyleSummary styleId={cur.id} />
          <p className="text-xs text-muted">
            경기 작전판 포메이션이 이 유형으로 정해지고, 선수들도 내 기록에서 아래 시뮬레이션·세트피스 약속을 볼 수 있어요. 인원은 새 경기 작전판의
            기본 인원이 돼요.
          </p>
          <StyleSim
            styleId={cur.id}
            players={draftPlayers}
            onPlayers={(n) => {
              setDraftPlayers(n);
              setDone(false);
            }}
          />
          {/* 세트피스 약속도 홈에서 (정현님 12/10). 골라 보는 유형·인원을 바로 따라간다 */}
          <div className="space-y-3 border-t border-line pt-3">
            <h3 className="text-sm font-semibold">세트피스 약속</h3>
            <p className="text-xs text-muted">상황마다 하나씩 골라요. 안 고르면 우리 유형 추천을 써요.</p>
            <SetPlayPicker
              styleId={cur.id}
              players={draftPlayers}
              picks={draftPicks}
              onPick={(key, from) => {
                setDraftPicks((p) => ({ ...p, [key]: from }));
                setDone(false);
              }}
            />
            {changed && buttons}
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">하나 골라 보고 저장하면 경기 작전판·세트피스 약속·선수 화면이 이 유형을 따라가요.</p>
      )}
    </section>
  );
}
