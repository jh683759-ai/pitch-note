"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorBox, StickyActions, TapChip } from "../matches/ui";
import { SIDES, SITUATIONS } from "@/lib/conditioning";
import { COACH_STYLES, STYLE_EVENT } from "@/lib/tactics";
import { defaultSetBoard, sameBoard, SET_TEMPLATES, type SetBoard } from "@/lib/set-play-board";
import { SetPlayPitchEditor } from "@/components/set-play-pitch";
import { saveSetPlays, type SetPlayInput } from "./actions";

/** 화면에서만: base = '처음 자리로' 눌렀을 때 돌아갈 판 (추천 약속이면 그 판, 아니면 상황별 기본) */
type Item = SetPlayInput & { base: SetBoard };

const blank = (situation: string, side: string): Item => {
  const b = defaultSetBoard(situation, side);
  return { situation, side, title: "", steps: ["", "", ""], board: b, base: b };
};
const EMPTY: Item[] = [blank("kick_in", "attack"), blank("corner", "defense")];
const pad = (steps: string[]) => [...steps, "", "", ""].slice(0, Math.max(3, steps.length));
const fromTemplates = (id: string): Item[] | null => SET_TEMPLATES[id]?.map((x) => ({ ...x, steps: pad(x.steps), base: x.board })) ?? null;
const ALL_TEMPLATES = Object.values(SET_TEMPLATES).flat();
/** 감독이 직접 쓴 게 없다 = 비었거나, 어느 유형의 추천 약속 그대로 → 유형이 바뀌면 말없이 바꿔도 된다 */
const replaceable = (ps: Item[]) =>
  ps.every(
    (p) =>
      (!p.title.trim() && p.steps.every((x) => !x.trim())) ||
      ALL_TEMPLATES.some((t) => t.title === p.title && t.steps.join("\n") === p.steps.filter((x) => x.trim()).join("\n") && sameBoard(t.board, p.board)),
  );

/**
 * 약속마다: 상황(킥인·코너·프리킥) × 공격/수비 → 이름 → 순서 최대 4줄.
 * inline: 경기 전 카드 안에 펼쳐 둔다 (정현님 12/9, 작전판처럼). 저장 버튼은 카드 안, 고쳤을 때만.
 */
export function SetPlaysForm({
  initial,
  inline = false,
  styleId = null,
}: {
  initial: SetPlayInput[];
  inline?: boolean;
  /** 이 경기 작전판에서 고른 축구 유형 (추천 약속 칩에 표시) */
  styleId?: string | null;
}) {
  const router = useRouter();
  const [plays, setPlays] = useState<Item[]>(() =>
    initial.length ? initial.map((p) => ({ ...p, steps: pad(p.steps), base: defaultSetBoard(p.situation, p.side) })) : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  /** 작전판에서 고른 축구 유형. 위에서 바꾸면 저장 전이어도 바로 따라온다 (정현님 12/10) */
  const [style, setStyle] = useState(styleId);
  /** 바뀔 때마다 판들이 처음부터 저절로 재생 */
  const [playSignal, setPlaySignal] = useState(0);

  const change = (f: (ps: Item[]) => Item[]) => {
    setSaved(false);
    setDirty(true);
    setPlays(f);
  };
  const update = (i: number, patch: Partial<Item>) => change((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  /** 상황·공격/수비를 바꾸면: 판을 아직 안 건드렸으면 그 상황의 기본 자리로 */
  const setKind = (i: number, patch: { situation?: string; side?: string }) =>
    change((ps) =>
      ps.map((p, j) => {
        if (j !== i) return p;
        const n = { ...p, ...patch };
        const d = defaultSetBoard(n.situation, n.side);
        return sameBoard(p.board, p.base) ? { ...n, board: d, base: d } : { ...n, base: d };
      }),
    );
  /** 축구 유형 추천 약속으로 채우기 (정현님 12/9: 세트피스도 고른 유형에 맞게). 채우면 판이 저절로 재생된다 */
  const applyStyle = (id: string, ask = true) => {
    const t = fromTemplates(id);
    if (!t) return;
    if (ask && !replaceable(plays) && !window.confirm("지금 적은 약속을 이 유형의 추천 약속으로 바꿀까요?")) return;
    change(() => t);
    setPlaySignal((x) => x + 1);
  };
  // 정현님 12/10: 작전판처럼 축구 유형을 고르면 세트피스도 저절로. 감독이 직접 쓴 약속은 덮지 않는다 (칩에 ★만)
  const auto = useRef({ plays, applyStyle });
  auto.current = { plays, applyStyle };
  const follow = (id: string | null) => {
    setStyle(id);
    if (id && replaceable(auto.current.plays)) auto.current.applyStyle(id, false);
  };
  const followRef = useRef(follow);
  followRef.current = follow;
  useEffect(() => {
    if (!inline) return;
    // 처음 열 때: 유형은 골랐는데 약속이 비어 있으면 채워서 재생
    if (styleId && !initial.length) followRef.current(styleId);
    const on = (e: Event) => followRef.current((e as CustomEvent<string | null>).detail);
    window.addEventListener(STYLE_EVENT, on);
    return () => window.removeEventListener(STYLE_EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = () =>
    start(async () => {
      const r = await saveSetPlays(plays.map(({ base: _base, ...p }) => p));
      setError(r.error);
      if (!r.error) {
        setSaved(true);
        setDirty(false);
        router.refresh();
      }
    });

  return (
    <div className={inline ? "space-y-3" : "space-y-4"}>
      {/* 축구 유형별 추천 약속: 누르면 판·순서까지 채운다 */}
      <div>
        <p className="mb-1.5 text-xs text-muted">
          {inline && !style ? "작전판에서 축구 유형을 고르면 추천 약속이 저절로 채워지고 움직여요" : "축구 유형에 맞는 추천 약속"}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {COACH_STYLES.filter((c) => SET_TEMPLATES[c.id]).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => applyStyle(c.id)}
              className={`min-h-10 rounded-lg border px-2.5 text-xs ${c.id === style ? "border-pitch font-semibold text-pitch" : "border-line text-muted"}`}
            >
              {c.kind}
              {c.id === style && " ★"}
            </button>
          ))}
        </div>
      </div>
      {plays.map((p, i) => (
        <section key={i} className={inline ? "space-y-3 rounded-xl border border-line p-3" : "card space-y-3 p-4"}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">약속 {i + 1}</h2>
            <button
              type="button"
              onClick={() => change((ps) => ps.filter((_, j) => j !== i))}
              className="min-h-10 px-1 text-sm text-muted"
            >
              빼기
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SITUATIONS.map((s) => (
              <TapChip key={s.value} selected={p.situation === s.value} onClick={() => setKind(i, { situation: s.value })}>
                {s.label}
              </TapChip>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SIDES.map((s) => (
              <TapChip
                key={s.value}
                selected={p.side === s.value}
                tone={s.value === "defense" ? "danger" : "pitch"}
                onClick={() => setKind(i, { side: s.value })}
              >
                {s.value === "attack" ? "우리 공 · 공격" : "상대 공 · 수비"}
              </TapChip>
            ))}
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">이름</span>
            <input
              value={p.title}
              maxLength={30}
              onChange={(e) => update(i, { title: e.target.value })}
              placeholder={p.side === "attack" ? "예) 킥인 원투" : "예) 코너 지역 수비"}
              className="input"
            />
          </label>
          {/* 세트피스 판: 누가 어디서 어디로 (정현님 12/9) */}
          <SetPlayPitchEditor
            board={p.board} steps={p.steps} onChange={(board) => update(i, { board })} onReset={() => update(i, { board: p.base })}
            playSignal={playSignal}
          />
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">순서</legend>
            <div className="space-y-2">
              {p.steps.map((s, k) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="w-4 text-sm text-muted tabular-nums">{k + 1}</span>
                  <input
                    value={s}
                    maxLength={60}
                    onChange={(e) => update(i, { steps: p.steps.map((x, m) => (m === k ? e.target.value : x)) })}
                    placeholder={
                      k === 0
                        ? p.side === "attack"
                          ? "예) 키커는 오른발, 낮고 빠르게"
                          : "예) 가까운 포스트에 1명"
                        : k === 1
                          ? p.side === "attack"
                            ? "예) 피보가 내려와 받아 원터치"
                            : "예) 키커 앞 1명, 짧은 패스 막기"
                          : "(선택)"
                    }
                    className="input flex-1"
                  />
                </div>
              ))}
              {p.steps.length < 4 && (
                <button type="button" onClick={() => update(i, { steps: [...p.steps, ""] })} className="min-h-10 text-sm text-muted">
                  + 한 줄 더
                </button>
              )}
            </div>
          </fieldset>
        </section>
      ))}

      {plays.length < 4 && (
        <button
          type="button"
          onClick={() => change((ps) => [...ps, blank("kick_in", "attack")])}
          className="btn-ghost w-full"
        >
          + 약속 추가
        </button>
      )}
      <ErrorBox error={error} />
      {inline ? (
        (dirty || pending || saved) && (
          <button type="button" onClick={save} disabled={pending || !dirty} className="btn-primary w-full">
            {pending ? "저장 중…" : saved && !dirty ? "약속 저장했어요" : "세트피스 약속 저장"}
          </button>
        )
      ) : (
        <StickyActions>
          <button type="button" onClick={save} disabled={pending} className="btn-primary flex-1">
            {pending ? "저장 중…" : saved ? "저장했어요" : "저장"}
          </button>
        </StickyActions>
      )}
    </div>
  );
}
