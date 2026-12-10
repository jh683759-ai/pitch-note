"use client";

import { useCallback, useState, useTransition } from "react";
import { markSaved } from "@/components/unsaved-guard";
import { MAX_NEXT_FOCUS, type Visibility } from "@/lib/matches";
import type { Board } from "@/lib/tactics";
import { saveMatchPlan, saveTacticBoards } from "../actions";
import { ErrorBox, StickyActions } from "../ui";
import { BoardEditor, type BoardPrevious, type RosterPlayer } from "./board-editor";

type Line = { position: string | null; squad: number | null };

export function PlanForm({
  matchId,
  initialPoints,
  lastFocus,
  initialScout,
  initialResourceIds,
  initialLineup,
  attendance,
  boardEditor,
}: {
  matchId: string;
  initialPoints: string[];
  lastFocus: string[];
  initialScout: { body: string; visibility: Visibility }[];
  /** 이 경기 자료·예상 포지션: 화면에선 뺐지만 (정현님 12/9) 저장할 때 있던 값을 그대로 보낸다 */
  initialResourceIds: string[];
  initialLineup: { player_id: string; position: string | null; squad: number | null }[];
  /** 출석 체크 칸 (누르면 바로 저장돼서 아래 저장 버튼과 상관없다) */
  /** 예전 출석 체크 자리 (12/10부터 맨 앞 칩으로 옮겨 비어 있다) */
  attendance?: React.ReactNode;
  /** 카드 안에서 바로 여는 작전판 편집기 데이터 */
  boardEditor: { initialBoards: Board[]; roster: RosterPlayer[]; previous: BoardPrevious | null; teamStyle: string | null; teamPlayers: number };
}) {
  // 정현님 12/10: 처음엔 한 칸, '+ 포인트 추가'로 늘린다 (최대 MAX_NEXT_FOCUS)
  const pad = (xs: string[]) => {
    const filled = xs.filter((x) => x.trim()).slice(0, MAX_NEXT_FOCUS);
    return filled.length ? filled : [""];
  };
  const [points, setPoints] = useState(pad(initialPoints));
  const [scout, setScout] = useState(initialScout[0]?.body ?? "");
  const [scoutTeam, setScoutTeam] = useState(initialScout[0]?.visibility === "team");
  const picked = initialResourceIds;
  const lineup: Record<string, Line> = Object.fromEntries(initialLineup.map((l) => [l.player_id, { position: l.position, squad: l.squad }]));
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  // 작전판을 손댔을 때만 같이 저장한다
  const [boards, setBoards] = useState<Board[] | null>(null);
  const onBoardsChange = useCallback((bs: Board[]) => {
    setBoards(bs);
    setDirty(true);
  }, []);
  const [pending, start] = useTransition();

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

  return (
    <div className="mt-4 space-y-4" onInput={() => setDirty(true)}>
      {/* 1. 출석 체크: 누가 오는지가 계획의 출발점 */}
      {attendance}

      {/* 2. 경기 포인트: 이 화면의 핵심 */}
      <section className={`card space-y-2 p-4 ${empty ? "border-pitch ring-1 ring-pitch/30" : ""}`}>
        <h2 className="font-semibold">경기 포인트</h2>
        <p className="text-xs text-muted">이번 경기에서 꼭 할 것. 하나면 충분하고 3개까지. 선수 내 페이지 맨 위에 떠요.</p>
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
        {points.length < MAX_NEXT_FOCUS && (
          <button type="button" onClick={() => touch(setPoints)([...points, ""])} className="min-h-10 text-sm text-muted">
            + 포인트 추가
          </button>
        )}
        {empty && lastFocus.length > 0 && (
          <button type="button" onClick={() => touch(setPoints)(pad(lastFocus))} className="min-h-10 text-sm text-pitch underline">
            지난 경기에서 정한 포인트 가져오기
          </button>
        )}
      </section>

      {/* 3. 작전판: 같은 화면 카드 안에서 바로 만들고 고친다 */}
      <section className="card p-4">
        {/* 항상 펼쳐 둔다 (정현님 12/4). 저장은 아래 버튼 하나로 계획과 같이 */}
        <h2 className="mb-2 font-semibold">작전판</h2>
        <BoardEditor {...boardEditor} onChange={onBoardsChange} />
      </section>

      {/* 4. 상대 메모만 접어 둔다 (이 경기 자료·예상 포지션은 12/9 뺌) */}
      <details className="card p-4">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <span className="flex-1 font-semibold">상대 메모</span>
          <span className="text-xs text-muted">{scout.trim() ? "적음" : "선택"} ›</span>
        </summary>

        <div className="mt-3">
          <div className="space-y-2">
            <div className="flex items-center justify-end">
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
