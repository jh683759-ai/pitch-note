"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorBox, StickyActions, TapChip } from "../matches/ui";
import { SIDES, SITUATIONS } from "@/lib/conditioning";
import { COACH_STYLES, PLAYERS_EVENT, STYLE_EVENT } from "@/lib/tactics";
import { defaultSetBoard, fitBoard, sameBoard, SET_TEMPLATES, type SetBoard } from "@/lib/set-play-board";
import { SetPlayPitchEditor } from "@/components/set-play-pitch";
import { saveSetPlays, type SetPlayInput } from "./actions";

/**
 * 화면에서만 (저장하지 않는다):
 * - orig = 인원 맞추기 전 원본 판 (추천 약속은 5명 판, 불러온 약속은 저장된 판). 손대지 않은 판은 인원이 바뀌면 원본에서 다시 맞춘다
 * - baseOrig = '처음 자리로' 눌렀을 때 돌아갈 판의 원본 (추천 약속이면 그 판, 아니면 상황별 기본)
 */
type Item = SetPlayInput & { orig: SetBoard; baseOrig: SetBoard };

const count = (b: SetBoard) => b.labels.length;
const fit = (b: SetBoard, n: number | null, side: string) => (n ? fitBoard(b, n, side) : b);
const blank = (situation: string, side: string, n: number | null): Item => {
  const d = defaultSetBoard(situation, side);
  return { situation, side, title: "", steps: ["", "", ""], board: fit(d, n, side), orig: d, baseOrig: d };
};
const pad = (steps: string[]) => [...steps, "", "", ""].slice(0, Math.max(3, steps.length));
const fromTemplates = (id: string, n: number | null): Item[] | null =>
  SET_TEMPLATES[id]?.map((x) => ({ ...x, steps: pad(x.steps), board: fit(x.board, n, x.side), orig: x.board, baseOrig: x.board })) ?? null;
const ALL_TEMPLATES = Object.values(SET_TEMPLATES).flat();
/** 감독이 직접 쓴 게 없다 = 비었거나, 어느 유형의 추천 약속 그대로 (인원만 맞춘 것 포함) → 유형이 바뀌면 말없이 바꿔도 된다 */
const replaceable = (ps: Item[]) =>
  ps.every(
    (p) =>
      (!p.title.trim() && p.steps.every((x) => !x.trim())) ||
      ALL_TEMPLATES.some(
        (t) =>
          t.title === p.title &&
          t.steps.join("\n") === p.steps.filter((x) => x.trim()).join("\n") &&
          sameBoard(fitBoard(t.board, count(p.board), t.side), p.board),
      ),
  );
/** 인원 n으로: 손대지 않은 판은 원본에서, 고친 판은 지금 판에서 맞춘다 */
const refit = (p: Item, n: number): Item => {
  const untouched = sameBoard(p.board, fitBoard(p.orig, count(p.board), p.side));
  return { ...p, board: fitBoard(untouched ? p.orig : p.board, n, p.side) };
};

/**
 * 약속마다: 상황(킥인·코너·프리킥) × 공격/수비 → 이름 → 순서 최대 4줄.
 * inline: 경기 전 카드 안에 펼쳐 둔다 (정현님 12/9, 작전판처럼). 저장 버튼은 카드 안, 고쳤을 때만.
 * 정현님 12/10: 작전판에서 축구 유형을 고르면 추천 약속이, 인원을 바꾸면 판 인원이 따라온다 (저장 전이어도 바로).
 */
export function SetPlaysForm({
  initial,
  inline = false,
  styleId = null,
  players = null,
}: {
  initial: SetPlayInput[];
  inline?: boolean;
  /** 이 경기 작전판에서 고른 축구 유형 (추천 약속 칩에 표시) */
  styleId?: string | null;
  /** 이 경기 작전판 인원 (GK 포함). 없으면 판마다 저장된 인원 그대로 */
  players?: number | null;
}) {
  const router = useRouter();
  const [n, setN] = useState(players);
  const [plays, setPlays] = useState<Item[]>(() =>
    initial.length
      ? initial.map((p) => {
          const d = defaultSetBoard(p.situation, p.side);
          return { ...p, steps: pad(p.steps), board: fit(p.board, players, p.side), orig: p.board, baseOrig: d };
        })
      : [blank("kick_in", "attack", players), blank("corner", "defense", players)],
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  /** 작전판에서 고른 축구 유형. 위에서 바꾸면 저장 전이어도 바로 따라온다 */
  const [style, setStyle] = useState(styleId);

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
        const next = { ...p, ...patch };
        const d = defaultSetBoard(next.situation, next.side);
        const fresh = sameBoard(p.board, fitBoard(p.baseOrig, count(p.board), p.side));
        return fresh ? { ...next, board: fitBoard(d, count(p.board), next.side), orig: d, baseOrig: d } : { ...next, baseOrig: d };
      }),
    );
  /** 축구 유형 추천 약속으로 채우기 (정현님 12/9: 세트피스도 고른 유형에 맞게). 지금 인원에 맞춰 넣는다 */
  const applyStyle = (id: string, ask = true) => {
    const t = fromTemplates(id, n);
    if (!t) return;
    if (ask && !replaceable(plays) && !window.confirm("지금 적은 약속을 이 유형의 추천 약속으로 바꿀까요?")) return;
    change(() => t);
  };
  // 작전판 쪽 알림. 감독이 직접 쓴 약속은 유형이 바뀌어도 덮지 않는다 (칩에 ★만)
  const live = useRef({ plays, applyStyle });
  live.current = { plays, applyStyle };
  const handlers = useRef({
    style: (id: string | null) => {
      setStyle(id);
      if (id && replaceable(live.current.plays)) live.current.applyStyle(id, false);
    },
    players: (m: number) => {
      setN(m);
      const cur = live.current.plays;
      const next = cur.map((p) => refit(p, m));
      if (next.some((p, i) => !sameBoard(p.board, cur[i].board))) change(() => next);
    },
  });
  useEffect(() => {
    if (!inline) return;
    // 처음 열 때: 유형은 골랐는데 약속이 비어 있으면 채운다
    if (styleId && !initial.length) handlers.current.style(styleId);
    const onStyle = (e: Event) => handlers.current.style((e as CustomEvent<string | null>).detail);
    const onPlayers = (e: Event) => handlers.current.players((e as CustomEvent<number>).detail);
    window.addEventListener(STYLE_EVENT, onStyle);
    window.addEventListener(PLAYERS_EVENT, onPlayers);
    return () => {
      window.removeEventListener(STYLE_EVENT, onStyle);
      window.removeEventListener(PLAYERS_EVENT, onPlayers);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = () =>
    start(async () => {
      const r = await saveSetPlays(plays.map(({ orig: _o, baseOrig: _b, ...p }) => p));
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
          {inline && !style ? "작전판에서 축구 유형을 고르면 추천 약속이 채워져요" : "축구 유형에 맞는 추천 약속"}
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
            board={p.board} steps={p.steps} onChange={(board) => update(i, { board })} onReset={() => update(i, { board: fitBoard(p.baseOrig, count(p.board), p.side) })}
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
          onClick={() => change((ps) => [...ps, blank("kick_in", "attack", n)])}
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
