"use client";

import { useEffect, useRef, useState } from "react";
import { POSITIONS, positionLabel, type Position } from "@/lib/players";
import {
  BOARD_TITLES,
  clampPct,
  COMMON_ROLES,
  defaultFormation,
  emptyBoard,
  formationsFor,
  MAX_BOARDS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  presetSpots,
  QUARTERS,
  quarterTitle,
  ROLE_PRESETS,
  type Board,
  type DrawSpot,
  type Formation,
  type Spot,
} from "@/lib/tactics";
import { PitchLines, TOKEN_OFFSET, TokenFace } from "@/components/tactic-pitch";

export type BoardPrevious = { opponent: string; playedOn: string; boards: Board[] };

export type RosterPlayer = {
  id: string;
  name: string;
  jersey: number | null;
  guest: boolean;
  main: string | null;
  planned: string | null; // 경기 계획의 예상 포지션
  squad: number | null;
  rsvp: "yes" | "no" | null;
};

type Drag =
  | { kind: "token"; slot: number; sx: number; sy: number; moved: boolean }
  | { kind: "player"; id: string; sx: number; sy: number; moved: boolean };

const MOVE_PX = 6;
const RSVP_ORDER = { yes: 0, null: 1, no: 2 } as const;

/**
 * 작전판 편집. 지금 상황(누가 오는지) → 판 위에 선수 놓기 → 역할 → 작전 설명.
 * 선수 칩을 끌어 자리에 놓거나, 자리를 누르고 선수를 누른다. 동그라미를 끌면 위치를 옮긴다.
 * 경기 전 화면의 작전판 카드 안에 열린다. 저장은 화면 아래 '저장' 하나로 계획과 함께 한다.
 */
export function BoardEditor({
  initialBoards,
  roster,
  previous,
  onChange,
}: {
  initialBoards: Board[];
  roster: RosterPlayer[];
  previous: BoardPrevious | null;
  /** 고칠 때마다 지금 판 전체를 알린다 */
  onChange: (boards: Board[]) => void;
}) {
  const [boards, setBoards] = useState<Board[]>(initialBoards.length ? initialBoards : [emptyBoard()]);
  const [active, setActive] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [arrowMode, setArrowMode] = useState(false);
  const [ghost, setGhost] = useState<{ label: string; x: number; y: number } | null>(null);
  const [showPrev, setShowPrev] = useState(initialBoards.length === 0 && !!previous);
  const touched = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pitchRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const board = boards[active];
  const byId = new Map(roster.map((p) => [p.id, p]));
  const sorted = [...roster].sort((a, b) => RSVP_ORDER[`${a.rsvp}`] - RSVP_ORDER[`${b.rsvp}`] || (a.jersey ?? 999) - (b.jersey ?? 999));
  const placed = new Set(board.spots.map((s) => s.player_id).filter(Boolean));
  const going = roster.filter((p) => p.rsvp === "yes").length;
  const noGo = board.spots.filter((s) => s.player_id && byId.get(s.player_id)?.rsvp === "no");
  const selSpot = sel != null ? board.spots[sel] : null;

  // 끌어서 바꾼 것도 '저장 안 한 내용'으로 잡히게 (입력칸이 아니라서 직접 알린다)
  const touch = () => {
    touched.current = true;
    rootRef.current?.dispatchEvent(new Event("change", { bubbles: true }));
  };
  // 처음 열었을 때(빈 판)는 알리지 않는다: 손댄 뒤부터 저장 대상
  useEffect(() => {
    if (touched.current) onChange(boards);
  }, [boards, onChange]);

  const update = (fn: (b: Board) => Board) => {
    setBoards((bs) => bs.map((b, i) => (i === active ? fn(b) : b)));
    touch();
  };
  const setSpot = (slot: number, patch: Partial<Spot>) =>
    update((b) => ({ ...b, spots: b.spots.map((s) => (s.slot === slot ? { ...s, ...patch } : s)) }));

  /** 선수를 자리에 놓는다. 이미 다른 자리에 있으면 그 자리와 바꾼다. */
  const assign = (playerId: string, slot: number) =>
    update((b) => {
      const from = b.spots.find((s) => s.player_id === playerId);
      const target = b.spots.find((s) => s.slot === slot);
      return {
        ...b,
        spots: b.spots.map((s) => {
          if (s.slot === slot) return { ...s, player_id: playerId };
          if (from && s.slot === from.slot) return { ...s, player_id: target?.player_id ?? null };
          return s;
        }),
      };
    });

  const pct = (cx: number, cy: number) => {
    const r = pitchRef.current!.getBoundingClientRect();
    return {
      x: ((cx - r.left) / r.width) * 100,
      y: ((cy - r.top) / r.height) * 100,
      inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom,
    };
  };
  const nearest = (x: number, y: number) =>
    board.spots.reduce((best, s) => (Math.hypot(s.x - x, (s.y - y) * 1.5) < Math.hypot(best.x - x, (best.y - y) * 1.5) ? s : best)).slot;

  /** 자리를 안 고르고 선수를 누르면: 그 선수 포지션 빈자리 → 아무 빈자리 */
  const autoSlot = (p: RosterPlayer) => {
    const pos = p.planned ?? p.main;
    const empty = board.spots.filter((s) => !s.player_id);
    return (empty.find((s) => s.position === pos) ?? empty[0])?.slot ?? null;
  };

  // ----- 포인터 (마우스·손가락 공통) -----
  const down = (e: React.PointerEvent, d: Drag) => {
    e.preventDefault(); // 글자 선택·브라우저 끌기 막기
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = d;
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < MOVE_PX) return;
    d.moved = true;
    if (d.kind === "token") {
      const p = pct(e.clientX, e.clientY);
      setSpot(d.slot, { x: clampPct(p.x), y: clampPct(p.y) });
    } else {
      const p = byId.get(d.id);
      setGhost({ label: p ? `${p.jersey ?? ""} ${p.name}`.trim() : "", x: e.clientX, y: e.clientY });
    }
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setGhost(null);
    if (!d) return;
    if (d.kind === "token") {
      if (!d.moved) {
        setArrowMode(false);
        setSel((cur) => (cur === d.slot ? null : d.slot));
      }
      return;
    }
    const p = byId.get(d.id);
    if (!p) return;
    if (d.moved) {
      const at = pct(e.clientX, e.clientY);
      if (at.inside) {
        const slot = nearest(at.x, at.y);
        assign(p.id, slot);
        setSel(slot);
      }
      return;
    }
    // 그냥 누름
    const onBoard = board.spots.find((s) => s.player_id === p.id);
    if (sel != null) {
      assign(p.id, sel);
    } else if (onBoard) {
      setSel(onBoard.slot);
    } else {
      const slot = autoSlot(p);
      if (slot != null) {
        assign(p.id, slot);
        setSel(slot);
      }
    }
  };

  const onPitchClick = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    if (arrowMode && sel != null) {
      const p = pct(e.clientX, e.clientY);
      setSpot(sel, { arrow_x: clampPct(p.x), arrow_y: clampPct(p.y) });
      setArrowMode(false);
      return;
    }
    setSel(null);
  };

  /** 인원을 바꾸면 그 인원의 기본 포메이션으로 다시 놓는다 (앞자리 선수는 그대로) */
  const setPlayers = (n: number) => {
    if (n < MIN_PLAYERS || n > MAX_PLAYERS) return;
    const f = defaultFormation(n);
    update((b) => ({ ...b, players: n, formation: f, spots: presetSpots(f, b.spots) }));
    setSel(null);
    setArrowMode(false);
  };

  const setQuarter = (q: number | null) =>
    update((b) => ({
      ...b,
      quarter: q,
      // 이름이 비었거나 쿼터 이름이면 쿼터를 따라간다
      title: q ? quarterTitle(q) : /^\d쿼터$/.test(b.title) ? "기본" : b.title,
    }));

  /** 지금 판을 1쿼터로 두고 2~4쿼터를 복사해 만든다 */
  const splitQuarters = () => {
    const copies = QUARTERS.map((q) => ({ ...board, quarter: q, title: quarterTitle(q), spots: board.spots.map((s) => ({ ...s })) }));
    setBoards((bs) => [...bs.slice(0, active), ...copies, ...bs.slice(active + 1)].slice(0, MAX_BOARDS));
    setSel(null);
    touch();
  };

  const setFormation = (f: Formation) => {
    update((b) => ({ ...b, formation: f, spots: presetSpots(f, b.spots) }));
    setArrowMode(false);
  };

  const fillFromPlan = () =>
    update((b) => {
      const used = new Set(b.spots.map((s) => s.player_id).filter(Boolean));
      const pool = sorted.filter((p) => p.planned && p.rsvp !== "no").sort((a, c) => (a.squad ?? 9) - (c.squad ?? 9));
      return {
        ...b,
        spots: b.spots.map((s) => {
          if (s.player_id) return s;
          const p = pool.find((x) => x.planned === s.position && !used.has(x.id));
          if (!p) return s;
          used.add(p.id);
          return { ...s, player_id: p.id };
        }),
      };
    });

  const addBoard = () => {
    if (boards.length >= MAX_BOARDS) return;
    // 쿼터 판이 있으면 다음 쿼터, 아니면 다음 이름
    const usedQ = new Set(boards.map((b) => b.quarter));
    const nextQ = usedQ.size > 1 || boards.some((b) => b.quarter) ? QUARTERS.find((q) => !usedQ.has(q)) : undefined;
    const title = nextQ ? quarterTitle(nextQ) : (BOARD_TITLES.find((t) => !boards.some((b) => b.title === t)) ?? `판 ${boards.length + 1}`);
    // 지금 판을 복사해서 시작 (쿼터·세트피스는 보통 기본 판에서 조금만 바꾼다)
    setBoards((bs) => [...bs, { ...board, title, quarter: nextQ ?? null, note: "", spots: board.spots.map((s) => ({ ...s })) }]);
    setActive(boards.length);
    setSel(null);
    touch();
  };
  const removeBoard = () => {
    if (boards.length <= 1) return;
    setBoards((bs) => bs.filter((_, i) => i !== active));
    setActive(0);
    setSel(null);
    touch();
  };

  const draw = (s: Spot): DrawSpot => {
    const p = s.player_id ? byId.get(s.player_id) : undefined;
    return { ...s, name: p?.name ?? null, jersey: p?.jersey ?? null, warn: p?.rsvp === "no" };
  };
  const arrows = board.spots
    .filter((s) => s.arrow_x != null && s.arrow_y != null)
    .map((s) => ({ x: s.x, y: s.y, ax: s.arrow_x!, ay: s.arrow_y! }));
  const hasPlanned = roster.some((p) => p.planned);

  return (
    <div ref={rootRef} className="space-y-4">
      {showPrev && previous && (
        <div className="flex items-center gap-3 rounded-xl bg-pitch-soft px-4 py-3 text-sm text-pitch">
          <p className="min-w-0 flex-1">
            지난 작전판 ({previous.playedOn} vs {previous.opponent})을 가져와 고쳐 쓸 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => {
              setBoards(previous.boards);
              setActive(0);
              setShowPrev(false);
              touch();
            }}
            className="min-h-10 shrink-0 rounded-lg bg-pitch px-3 font-semibold text-white dark:text-black"
          >
            가져오기
          </button>
        </div>
      )}

      {/* 지금 상황: 누가 오는지, 판에 몇 명 놓았는지 */}
      <p className="text-sm">
        <span className="font-semibold">갈게요 {going}명</span>
        <span className="text-muted">
          {" "}
          · 이 판에 {placed.size}/{board.players}명
        </span>
        {noGo.length > 0 && <span className="text-danger"> · 못 간다는 선수 {noGo.length}명이 판에 있어요</span>}
      </p>

      {/* 판 고르기 */}
      <div className="flex flex-wrap items-center gap-1.5">
        {boards.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setActive(i);
              setSel(null);
              setArrowMode(false);
            }}
            aria-pressed={i === active}
            className={`min-h-10 rounded-lg border px-3 text-sm ${i === active ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line bg-card"}`}
          >
            {b.title || "기본"}
            {b.visibility === "coach" && <span className="ml-1 text-xs opacity-75">🔒</span>}
          </button>
        ))}
        {boards.length < MAX_BOARDS && (
          <button type="button" onClick={addBoard} className="min-h-10 rounded-lg border border-dashed border-line px-3 text-sm text-muted">
            + 판 추가
          </button>
        )}
      </div>

      {/* 인원 (경기마다 다르다) + 쿼터 나누기 */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">인원</span>
        <div className="flex items-center rounded-xl border border-line">
          <button
            type="button"
            onClick={() => setPlayers(board.players - 1)}
            disabled={board.players <= MIN_PLAYERS}
            aria-label="한 명 줄이기"
            className="min-h-10 w-10 text-lg disabled:opacity-30"
          >
            −
          </button>
          <span className="min-w-12 text-center font-bold tabular-nums">{board.players}명</span>
          <button
            type="button"
            onClick={() => setPlayers(board.players + 1)}
            disabled={board.players >= MAX_PLAYERS}
            aria-label="한 명 늘리기"
            className="min-h-10 w-10 text-lg disabled:opacity-30"
          >
            +
          </button>
        </div>
        <span className="text-xs text-muted">GK 포함</span>
        {!boards.some((b) => b.quarter) && boards.length + 3 <= MAX_BOARDS && (
          <button type="button" onClick={splitQuarters} className="ml-auto min-h-10 px-1 text-sm text-pitch underline">
            쿼터별로 나누기
          </button>
        )}
      </div>

      {/* 포메이션 (인원에 맞는 것만) */}
      <div className="grid grid-cols-4 gap-1.5">
        {formationsFor(board.players).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFormation(f.key)}
            aria-pressed={board.formation === f.key}
            className={`min-h-12 rounded-xl border px-1 py-1 text-center ${board.formation === f.key ? "border-pitch bg-pitch-soft text-pitch" : "border-line bg-card"}`}
          >
            <span className="block font-bold tabular-nums">{f.label}</span>
            <span className="block text-[11px] text-muted">{f.hint}</span>
          </button>
        ))}
      </div>

      {/* 코트 */}
      <div className="mx-auto max-w-sm">
        <div
          ref={pitchRef}
          onClick={onPitchClick}
          className={`relative aspect-[2/3] w-full touch-none select-none overflow-hidden rounded-xl bg-[#1f7a4d] ${arrowMode ? "cursor-crosshair ring-4 ring-yellow-400" : ""}`}
        >
          <PitchLines arrows={arrows} />
          <span className="pointer-events-none absolute top-1 left-2 text-[10px] font-semibold text-white/70">↑ 공격</span>
          {board.spots.map((s) => (
            <button
              key={s.slot}
              type="button"
              aria-label={`${positionLabel(s.position)} 자리`}
              onPointerDown={(e) => down(e, { kind: "token", slot: s.slot, sx: e.clientX, sy: e.clientY, moved: false })}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
              className={`absolute ${TOKEN_OFFSET} touch-none cursor-grab active:cursor-grabbing`}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
            >
              <TokenFace s={draw(s)} selected={sel === s.slot} />
            </button>
          ))}
        </div>
        {arrowMode && <p className="mt-1 text-center text-xs font-semibold text-pitch">코트에서 움직일 곳을 누르세요</p>}
      </div>

      {/* 고른 자리: 선수·역할·움직임 */}
      {selSpot ? (
        <section className="space-y-3 rounded-xl border border-line p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">
              {positionLabel(selSpot.position)} 자리 ·{" "}
              {selSpot.player_id ? (
                (byId.get(selSpot.player_id)?.name ?? "?")
              ) : (
                <span className="text-muted">아래에서 선수를 누르세요</span>
              )}
            </h2>
            <button type="button" onClick={() => setSel(null)} className="min-h-10 px-1 text-sm text-muted">
              닫기
            </button>
          </div>
          {selSpot.slot !== 0 && (
            <div className="flex gap-1.5">
              {POSITIONS.filter((p) => p.value !== "GK").map((p) => (
                <SmallChip
                  key={p.value}
                  on={selSpot.position === p.value}
                  onClick={() => setSpot(selSpot.slot, { position: p.value as Position })}
                >
                  {p.label}
                </SmallChip>
              ))}
            </div>
          )}
          <div>
            <input
              value={selSpot.role}
              maxLength={40}
              onChange={(e) => setSpot(selSpot.slot, { role: e.target.value })}
              placeholder="역할 (예: 킥인 전담, 상대 7번 마크)"
              className="input"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[...ROLE_PRESETS[selSpot.position], ...COMMON_ROLES].map((r) => (
                <SmallChip key={r} on={selSpot.role === r} onClick={() => setSpot(selSpot.slot, { role: selSpot.role === r ? "" : r })}>
                  {r}
                </SmallChip>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setArrowMode((v) => !v)}
              className={`min-h-10 rounded-lg border px-3 text-sm ${arrowMode ? "border-yellow-500 bg-yellow-400 font-semibold text-black" : "border-line"}`}
            >
              ↗ 움직임 화살표
            </button>
            {selSpot.arrow_x != null && (
              <button
                type="button"
                onClick={() => setSpot(selSpot.slot, { arrow_x: null, arrow_y: null })}
                className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted"
              >
                화살표 지우기
              </button>
            )}
            {selSpot.player_id && (
              <button
                type="button"
                onClick={() => setSpot(selSpot.slot, { player_id: null })}
                className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted"
              >
                선수 빼기
              </button>
            )}
          </div>
        </section>
      ) : (
        <p className="text-center text-xs text-muted">
          선수를 끌어 자리에 놓거나, 자리를 누른 뒤 선수를 누르세요. 동그라미를 끌면 위치가 바뀌어요.
        </p>
      )}

      {/* 선수 (갈게요 → 미응답 → 못 가요) */}
      <section className="rounded-xl border border-line p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">선수</h2>
          {hasPlanned && (
            <button type="button" onClick={fillFromPlan} className="min-h-10 px-1 text-sm text-pitch underline">
              예상 포지션대로 채우기
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {sorted.map((p) => {
            const on = placed.has(p.id);
            const pos = p.planned ?? p.main;
            return (
              <button
                key={p.id}
                type="button"
                onPointerDown={(e) => down(e, { kind: "player", id: p.id, sx: e.clientX, sy: e.clientY, moved: false })}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => {
                  drag.current = null;
                  setGhost(null);
                }}
                className={`min-h-11 touch-none rounded-xl select-none border px-2.5 text-sm ${
                  on
                    ? "border-pitch bg-pitch-soft text-pitch"
                    : p.rsvp === "no"
                      ? "border-line text-muted line-through"
                      : "border-line bg-card"
                }`}
              >
                <Dot c={p.rsvp === "yes" ? "bg-pitch" : p.rsvp === "no" ? "bg-danger" : "bg-line"} />
                <span className="mr-1 text-xs text-muted tabular-nums">{p.jersey ?? ""}</span>
                {p.name}
                {pos && <span className="ml-1 text-[11px] text-muted">{positionLabel(pos)}</span>}
                {p.guest && <span className="ml-1 text-[11px] text-muted">용병</span>}
                {on && " ✓"}
              </button>
            );
          })}
        </div>
        <p className="mt-2 flex gap-3 text-xs text-muted">
          <span>
            <Dot c="bg-pitch" /> 갈게요
          </span>
          <span>
            <Dot c="bg-danger" /> 못 가요
          </span>
          <span>
            <Dot c="bg-line" /> 응답 없음
          </span>
        </p>
      </section>

      {/* 작전 설명 + 판 설정 */}
      <section className="space-y-3 rounded-xl border border-line p-3">
        <h2 className="font-semibold">작전 설명</h2>
        <textarea
          value={board.note}
          maxLength={500}
          rows={3}
          onChange={(e) => update((b) => ({ ...b, note: e.target.value }))}
          placeholder="예) 공 뺏기면 가까운 2명이 5초 압박, 나머지는 가운데 막기"
          className="input"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm">쿼터</span>
          <SmallChip on={board.quarter == null} onClick={() => setQuarter(null)}>
            상관없음
          </SmallChip>
          {QUARTERS.map((q) => (
            <SmallChip key={q} on={board.quarter === q} onClick={() => setQuarter(q)}>
              {q}Q
            </SmallChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={board.title}
            maxLength={20}
            onChange={(e) => update((b) => ({ ...b, title: e.target.value }))}
            aria-label="판 이름"
            className="input w-28 flex-none py-2"
          />
          {BOARD_TITLES.filter((t) => t !== board.title)
            .slice(0, 4)
            .map((t) => (
              <SmallChip key={t} on={false} onClick={() => update((b) => ({ ...b, title: t }))}>
                {t}
              </SmallChip>
            ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => update((b) => ({ ...b, visibility: b.visibility === "team" ? "coach" : "team" }))}
            aria-pressed={board.visibility === "team"}
            className={`min-h-10 rounded-lg border px-3 text-sm ${board.visibility === "team" ? "border-pitch font-semibold text-pitch" : "border-line text-muted"}`}
          >
            {board.visibility === "team" ? "팀 공개 (선수 다음 경기 카드에 보여요)" : "감독만 (구상 중)"}
          </button>
          {boards.length > 1 && (
            <button type="button" onClick={removeBoard} className="min-h-10 px-1 text-sm text-danger">
              이 판 삭제
            </button>
          )}
        </div>
      </section>

      {ghost && (
        <span
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[120%] rounded-full bg-pitch px-3 py-1.5 text-sm font-semibold text-white shadow-lg dark:text-black"
          style={{ left: ghost.x, top: ghost.y }}
        >
          {ghost.label}
        </span>
      )}
    </div>
  );
}

function SmallChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 rounded-lg border px-2.5 text-xs ${on ? "border-pitch bg-pitch font-semibold text-white dark:text-black" : "border-line text-muted"}`}
    >
      {children}
    </button>
  );
}

function Dot({ c }: { c: string }) {
  return <span className={`mr-1 inline-block h-2 w-2 rounded-full align-middle ${c}`} />;
}
