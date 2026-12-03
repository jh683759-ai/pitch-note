"use client";

import { useCallback, useState, useTransition } from "react";
import { markSaved } from "@/components/unsaved-guard";
import { MAX_NEXT_FOCUS, type Visibility } from "@/lib/matches";
import { POSITIONS } from "@/lib/players";
import type { Board } from "@/lib/tactics";
import { saveMatchPlan, saveTacticBoards } from "../actions";
import { ErrorBox, StickyActions } from "../ui";
import { BoardEditor, type BoardPrevious, type RosterPlayer } from "./board-editor";

type P = { id: string; name: string; jersey: number | null; main: string | null };
type Line = { position: string | null; squad: number | null };

export function PlanForm({
  matchId,
  initialPoints,
  lastFocus,
  initialScout,
  resources,
  initialResourceIds,
  players,
  initialLineup,
  attendance,
  boardPreview,
  boardEditor,
}: {
  matchId: string;
  initialPoints: string[];
  lastFocus: string[];
  initialScout: { body: string; visibility: Visibility }[];
  resources: { id: string; title: string }[];
  initialResourceIds: string[];
  players: P[];
  initialLineup: { player_id: string; position: string | null; squad: number | null }[];
  /** 출석 체크 칸 (누르면 바로 저장돼서 아래 저장 버튼과 상관없다) */
  attendance: React.ReactNode;
  /** 저장된 작전판 미리보기 (없으면 null) */
  boardPreview: React.ReactNode;
  /** 카드 안에서 바로 여는 작전판 편집기 데이터 */
  boardEditor: { initialBoards: Board[]; roster: RosterPlayer[]; previous: BoardPrevious | null };
}) {
  const pad = (xs: string[]) => [...xs, ...Array(MAX_NEXT_FOCUS).fill("")].slice(0, MAX_NEXT_FOCUS);
  const [points, setPoints] = useState(pad(initialPoints));
  const [scout, setScout] = useState(initialScout[0]?.body ?? "");
  const [scoutTeam, setScoutTeam] = useState(initialScout[0]?.visibility === "team");
  const [picked, setPicked] = useState<string[]>(initialResourceIds);
  const [lineup, setLineup] = useState<Record<string, Line>>(() =>
    Object.fromEntries(initialLineup.map((l) => [l.player_id, { position: l.position, squad: l.squad }])),
  );
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  // 작전판을 손댔을 때만 같이 저장한다
  const [boards, setBoards] = useState<Board[] | null>(null);
  const onBoardsChange = useCallback((bs: Board[]) => {
    setBoards(bs);
    setDirty(true);
  }, []);
  const [pending, start] = useTransition();

  const setLine = (id: string, patch: Partial<Line>) => {
    setDirty(true);
    setLineup((prev) => {
      const cur = prev[id] ?? { position: null, squad: null };
      return { ...prev, [id]: { ...cur, ...patch } };
    });
  };

  const onSave = () =>
    start(async () => {
      const res = await saveMatchPlan(matchId, {
        points,
        scout: [{ body: scout, visibility: scoutTeam ? "team" : "coach" }],
        resourceIds: picked,
        lineup: Object.entries(lineup).map(([player_id, l]) => ({ player_id, ...l })),
      });
      const res2 = !res?.error && boards ? await saveTacticBoards(matchId, boards) : undefined;
      const err = res?.error ?? res2?.error ?? null;
      setError(err);
      if (!err) {
        setDirty(false);
        setBoards(null);
        setBoardOpen(false);
        markSaved();
      }
    });

  const empty = points.every((p) => !p.trim());

  const touch =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setDirty(true);
    };
  const extras = [
    scout.trim() ? "상대" : null,
    picked.length ? `자료 ${picked.length}` : null,
    Object.values(lineup).some((l) => l.position || l.squad) ? "포지션" : null,
  ].filter(Boolean);

  return (
    <div className="mt-4 space-y-4" onInput={() => setDirty(true)}>
      {/* 1. 출석 체크: 누가 오는지가 계획의 출발점 */}
      {attendance}

      {/* 2. 경기 포인트: 이 화면의 핵심 */}
      <section className={`card space-y-2 p-4 ${empty ? "border-pitch ring-1 ring-pitch/30" : ""}`}>
        <h2 className="font-semibold">경기 포인트</h2>
        <p className="text-xs text-muted">이번 경기에서 꼭 할 것 1~3개. 선수 내 페이지 맨 위에 떠요.</p>
        {points.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-5 shrink-0 text-center font-bold text-pitch">{i + 1}</span>
            <input
              value={p}
              maxLength={200}
              onChange={(e) => setPoints((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={i === 0 ? "예) 킥인은 약속한 패턴 2개만" : ""}
              className="input"
            />
          </div>
        ))}
        {empty && lastFocus.length > 0 && (
          <button type="button" onClick={() => touch(setPoints)(pad(lastFocus))} className="min-h-10 text-sm text-pitch underline">
            지난 경기에서 정한 포인트 가져오기
          </button>
        )}
      </section>

      {/* 3. 작전판: 같은 화면 카드 안에서 바로 만들고 고친다 */}
      <section className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">작전판</h2>
          <button
            type="button"
            onClick={() => setBoardOpen((v) => !v)}
            aria-expanded={boardOpen}
            className={`min-h-10 px-1 text-sm ${boardOpen || boardPreview ? "text-muted" : "font-semibold text-pitch"}`}
          >
            {boardOpen ? "접기 ▲" : boardPreview ? "고치기 ▼" : "만들기 ▼"}
          </button>
        </div>
        {!boardOpen &&
          (boards ? (
            <p className="text-sm text-pitch">작전판을 고쳤어요. 아래 &lsquo;저장&rsquo;을 누르면 같이 저장돼요.</p>
          ) : (
            (boardPreview ?? (
              <p className="text-sm text-muted">포메이션에 선수를 놓고 역할·작전을 적어요. 팀 공개로 두면 선수 다음 경기 카드에 떠요.</p>
            ))
          ))}
        {/* 접어도 고친 내용이 남게 숨기기만 한다 */}
        <div hidden={!boardOpen}>
          <BoardEditor {...boardEditor} onChange={onBoardsChange} />
        </div>
      </section>

      {/* 4. 나머지는 접어 둔다: 필요할 때만 */}
      <details className="card p-4">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <span className="flex-1 font-semibold">상대 메모 · 자료 · 예상 포지션</span>
          <span className="text-xs text-muted">{extras.length ? extras.join(" · ") : "선택"} ›</span>
        </summary>

        <div className="mt-3 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">상대 메모</h3>
              <button
                type="button"
                onClick={() => touch(setScoutTeam)(!scoutTeam)}
                aria-pressed={scoutTeam}
                className={`min-h-10 rounded-lg border px-3 text-xs ${scoutTeam ? "border-pitch font-semibold text-pitch" : "border-line text-muted"}`}
              >
                {scoutTeam ? "팀 공개" : "감독만"}
              </button>
            </div>
            <textarea
              value={scout}
              maxLength={500}
              rows={2}
              onChange={(e) => setScout(e.target.value)}
              placeholder="예) 왼쪽 7번 빠름, 킥인 때 2명 붙음"
              className="input"
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold">이 경기 자료</h3>
            {resources.length > 0 ? (
              <>
                <p className="text-xs text-muted">붙이면 팀 전체가 내 페이지에서 봐요.</p>
                <ul className="mt-1 divide-y divide-line">
                  {resources.map((r) => {
                    const on = picked.includes(r.id);
                    return (
                      <li key={r.id}>
                        <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2 text-sm">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => setPicked((xs) => (on ? xs.filter((x) => x !== r.id) : [...xs, r.id]))}
                            className="h-5 w-5 accent-[var(--color-pitch)]"
                          />
                          <span className="min-w-0 flex-1 truncate">{r.title}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <p className="text-xs text-muted">아직 자료가 없어요. &lsquo;자료&rsquo; 탭에서 올리면 여기서 붙일 수 있어요.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold">
              예상 포지션 · 조 <span className="text-xs font-normal text-muted">(선수는 자기 것만 봐요)</span>
            </h3>
            <ul className="mt-1 divide-y divide-line">
              {players.map((p) => {
                const l = lineup[p.id] ?? { position: null, squad: null };
                return (
                  <li key={p.id} className="py-2">
                    <p className="mb-1 text-sm">
                      <span className="mr-1 text-xs text-muted tabular-nums">{p.jersey ?? ""}</span>
                      {p.name}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {POSITIONS.map((pos) => (
                        <Chip
                          key={pos.value}
                          on={l.position === pos.value}
                          onClick={() => setLine(p.id, { position: l.position === pos.value ? null : pos.value })}
                        >
                          {pos.label}
                        </Chip>
                      ))}
                      <span className="mx-1 w-px self-stretch bg-line" />
                      {[1, 2].map((s) => (
                        <Chip key={s} on={l.squad === s} onClick={() => setLine(p.id, { squad: l.squad === s ? null : s })}>
                          {s}조
                        </Chip>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </details>

      <ErrorBox error={error} />
      {dirty && (
        <StickyActions>
          <button type="button" disabled={pending} onClick={onSave} className="btn-primary flex-1">
            {pending ? "저장 중…" : boards ? "계획·작전판 저장" : "계획 저장"}
          </button>
        </StickyActions>
      )}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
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
