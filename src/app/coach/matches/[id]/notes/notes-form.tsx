"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MAX_NEXT_FOCUS, type ReviewKind, type Visibility } from "@/lib/matches";
import { saveReview } from "../../actions";
import { ErrorBox, Jersey, StickyActions, TapChip } from "../../ui";

export type NoteDraft = { body: string; visibility: Visibility };

export function NotesForm({
  matchId,
  good: initialGood,
  improve: initialImprove,
  focus: initialFocus,
  mvp: initialMvp,
  played,
  inline = false,
  stayHref,
}: {
  matchId: string;
  good: NoteDraft;
  improve: NoteDraft;
  focus: NoteDraft[];
  mvp: string | null;
  played: { id: string; name: string; jersey: number | null }[];
  /** 경기 후 탭에 펼쳐 둔다: 카드 안 저장, 저장해도 화면 그대로 (정현님 12/10) */
  inline?: boolean;
  /** inline 저장 뒤 머무를 주소 (기본: 경기 후 탭) */
  stayHref?: string;
}) {
  const router = useRouter();
  /** 마지막으로 저장한 값. 지금 값과 같을 때만 '저장했어요' */
  const [savedSnap, setSavedSnap] = useState<string | null>(null);
  const [mvp, setMvp] = useState(initialMvp);
  const [good, setGood] = useState(initialGood);
  const [improve, setImprove] = useState(initialImprove);
  const [focus, setFocus] = useState(initialFocus);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const snap = JSON.stringify({ good, improve, focus, mvp });
  const saved = savedSnap === snap;
  const setFocusAt = (i: number, d: Partial<NoteDraft>) => setFocus((prev) => prev.map((f, j) => (j === i ? { ...f, ...d } : f)));

  const onSave = () =>
    start(async () => {
      const notes: { kind: ReviewKind; body: string; visibility: Visibility }[] = [
        { kind: "good", ...good },
        { kind: "improve", ...improve },
        ...focus.map((f) => ({ kind: "next_focus" as const, ...f })),
      ];
      const res = await saveReview(matchId, notes, mvp, inline);
      setError(res.error);
      if (inline && !res.error) {
        setSavedSnap(snap);
        router.replace(stayHref ?? `/coach/matches/${matchId}?t=after`, { scroll: false });
      }
    });

  return (
    <div className={inline ? "space-y-6" : "mt-6 space-y-6 pb-28"}>
      <Block label="잘된 점" value={good} onChange={(d) => setGood((p) => ({ ...p, ...d }))} placeholder="예) 전방 압박으로 2골. 박아라-정피보 연계 좋음" />
      <Block label="안된 점" value={improve} onChange={(d) => setImprove((p) => ({ ...p, ...d }))} placeholder="예) 공 뺏긴 뒤 수비 전환이 늦음" />

      <fieldset>
        <legend className="mb-1 text-sm font-semibold">다음에 개선할 부분</legend>
        <p className="mb-2 text-xs text-muted">다음 경기에 가져갈 것. 많으면 아무것도 기억 못 해요. 하나면 충분하고 3개까지.</p>
        <div className="space-y-2">
          {focus.map((f, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-center font-bold text-pitch">{i + 1}</span>
              <input
                value={f.body}
                onChange={(e) => setFocusAt(i, { body: e.target.value })}
                maxLength={200}
                placeholder={i === 0 ? "예) 공 뺏기면 3초 안에 압박" : ""}
                className="input"
              />
            </div>
          ))}
        </div>
        {focus.length < MAX_NEXT_FOCUS && (
          <button
            type="button"
            onClick={() => setFocus((prev) => [...prev, { body: "", visibility: prev.at(-1)?.visibility ?? "coach" }])}
            className="mt-1 min-h-10 text-sm text-muted"
          >
            + 포인트 추가
          </button>
        )}
      </fieldset>

      {played.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">
            오늘의 MVP <span className="font-normal text-muted">(선택)</span>
          </legend>
          <p className="mb-2 text-xs text-muted">골이 아니어도 돼요. 선수 화면과 공유 링크에 이름이 나가요.</p>
          <div className="grid grid-cols-3 gap-2">
            {played.map((p) => (
              <TapChip key={p.id} selected={mvp === p.id} onClick={() => setMvp(mvp === p.id ? null : p.id)}>
                <span className="block truncate">{p.name}</span>
                <Jersey n={p.jersey} />
              </TapChip>
            ))}
          </div>
        </fieldset>
      )}

      <p className="text-xs text-muted">
        복습 노트는 우리 팀 선수들이 경기 소감 화면에서 봐요 (선수 계정으로 로그인).
      </p>

      <ErrorBox error={error} />

      {inline ? (
        <button type="button" disabled={pending} onClick={onSave} className="btn-primary w-full">
          {pending ? "저장 중…" : saved ? "저장했어요" : "복습 노트·MVP 저장"}
        </button>
      ) : (
        <StickyActions>
          <button type="button" disabled={pending} onClick={onSave} className="btn-primary flex-1">
            {pending ? "저장 중…" : "저장"}
          </button>
        </StickyActions>
      )}
    </div>
  );
}

function Block({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: NoteDraft;
  onChange: (d: Partial<NoteDraft>) => void;
  placeholder: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
      </div>
      <textarea
        aria-label={label}
        value={value.body}
        onChange={(e) => onChange({ body: e.target.value })}
        rows={3}
        maxLength={1000}
        placeholder={placeholder}
        className="input"
      />
    </div>
  );
}
