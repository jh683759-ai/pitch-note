import { createClient } from "@/lib/supabase/server";
import { type AttendanceStatus, type Match, type MatchNote, type RsvpAnswer } from "@/lib/matches";
import { positionLabel } from "@/lib/players";
import { readExtras, readMoves, type DrawSpot } from "@/lib/tactics";
import { RoleList, TacticPitch } from "@/components/tactic-pitch";
import { loadActivePlayers } from "../load";
import { RsvpBoard } from "./rsvp-board";
import { loadBoardEditor } from "./board-data";
import { PlanForm } from "./plan-form";

/**
 * 경기 전: 출석 체크 → 경기 포인트 → 작전판 → (접힘) 상대 메모.
 * 감독은 이 화면에서 바로 고친다 (경기를 시작한 뒤에도). 기록원은 읽기만.
 */
export async function BeforeStage({ match, notes, isCoach }: { match: Match; notes: MatchNote[]; isCoach: boolean }) {
  // 정현님 12/10: 감독은 경기를 시작한 뒤에도 계획·작전판·출석 체크를 계속 고친다. 기록원은 읽기만
  const editable = isCoach;
  const supabase = await createClient();
  const [players, rsvpRes, attRes, lineupRes, resRes, membersRes, boardsRes, prevRes] = await Promise.all([
    loadActivePlayers(),
    supabase.from("match_rsvp").select("player_id, answer, answered_by").eq("match_id", match.id),
    // 시작한 경기: 출석 체크가 실제 출석(출전·벤치·불참)을 보여 준다
    match.status === "finished" ? supabase.from("match_attendance").select("player_id, status").eq("match_id", match.id) : null,
    // 감독만 보인다 (RLS)
    supabase.from("match_lineup").select("player_id, position, squad").eq("match_id", match.id),
    supabase.from("match_resources").select("sort_order, resource:resources(id, title, url)").eq("match_id", match.id).order("sort_order"),
    supabase.from("members").select("user_id, player_id").eq("status", "player"),
    // 감독만 보인다 (RLS)
    supabase
      .from("tactic_boards")
      .select(
        "title, visibility, note, formation, extras, tactic_board_spots(slot, position, player_id, sub_player_ids, role, x, y, arrow_x, arrow_y, moves)",
      )
      .eq("match_id", match.id)
      .order("sort_order"),
    // 감독이 계획을 고칠 때만 쓴다
    // 지난 경기 '다음 경기 포인트'를 가져와 시작점으로
    editable
      ? supabase
          .from("matches")
          .select("match_notes(kind, body, sort_order)")
          .eq("status", "finished")
          .neq("id", match.id)
          .order("played_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : null,
  ]);
  const rsvp = new Map((rsvpRes.data ?? []).map((r) => [r.player_id, r]));
  const accountOf = new Map((membersRes.data ?? []).map((m) => [m.player_id, m.user_id]));
  const lineup = lineupRes.data ?? [];
  const resources = (resRes.data ?? []).map((r) => r.resource).filter((r) => r != null);
  const points = notes.filter((n) => n.kind === "plan");
  const scout = notes.filter((n) => n.kind === "scout");
  const name = new Map(players.map((p) => [p.id, p.name]));

  const att = new Map((attRes?.data ?? []).map((r) => [r.player_id, r.status as AttendanceStatus]));
  // 고정 멤버 + 응답한(또는 출석에 있는) 용병
  const rows = players
    .filter((p) => p.membership === "regular" || rsvp.has(p.id) || att.has(p.id))
    .map((p) => {
      const r = rsvp.get(p.id);
      return {
        id: p.id,
        name: p.name,
        jersey: p.jersey_number,
        guest: p.membership === "guest",
        answer: (r?.answer ?? null) as RsvpAnswer | null,
        status: att.get(p.id) ?? null,
        byPlayer: !!r && !!r.answered_by && r.answered_by === accountOf.get(p.id),
      };
    });

  const squads = [1, 2, 3]
    .map((s) => ({
      s,
      names: lineup
        .filter((l) => l.squad === s)
        .map((l) => `${name.get(l.player_id) ?? "?"}${l.position ? `(${positionLabel(l.position)})` : ""}`),
    }))
    .filter((x) => x.names.length > 0);
  const noSquad = lineup.filter((l) => !l.squad && l.position);
  const boards = boardsRes.data ?? [];
  const firstBoard = boards[0];
  const jersey = new Map(players.map((p) => [p.id, p.jersey_number]));
  const nogo = new Set((rsvpRes.data ?? []).filter((r) => r.answer === "no").map((r) => r.player_id));
  const boardSpots: DrawSpot[] = (firstBoard?.tactic_board_spots ?? [])
    .sort((a, b) => a.slot - b.slot)
    .map(({ moves, sub_player_ids, ...s }) => ({
      ...s,
      moves: readMoves(moves, s.arrow_x, s.arrow_y),
      name: s.player_id ? (name.get(s.player_id) ?? null) : null,
      more: (sub_player_ids ?? []).map((id) => name.get(id)).filter((n): n is string => !!n),
      jersey: s.player_id ? (jersey.get(s.player_id) ?? null) : null,
      warn: !!s.player_id && nogo.has(s.player_id),
    }));

  const lastFocus = (prevRes?.data?.match_notes ?? [])
    .filter((n) => n.kind === "next_focus")
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((n) => n.body);

  const attendance = (
    <section className="card p-4">
      <h2 className="mb-1 font-semibold">출석 체크</h2>
      <RsvpBoard matchId={match.id} rows={rows} editable={editable} started={match.status === "finished"} />
      {editable && (
        <p className="mt-2 text-xs text-muted">
          {match.status === "scheduled"
            ? "선수가 내 페이지에서 직접 누르거나, 단톡방 답을 보고 대신 눌러요. 누르면 바로 저장되고 경기를 시작하면 그대로 출석이 돼요."
            : "경기를 시작했어요. 여기서 누르면 출석에 바로 저장돼요. 오늘 온 용병은 아래에서 추가해요."}
        </p>
      )}
    </section>
  );

  // 작전판 미리보기 (판이 있을 때). 편집은 계획 화면 카드 안에서 연다.
  const boardPreview = firstBoard ? (
    <div className="flex gap-3">
      <TacticPitch
        spots={boardSpots}
        extras={readExtras(firstBoard.extras)}
        formation={firstBoard.formation}
        small
        className="w-28 shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-2 text-sm">
        <p className="text-xs text-muted">{boards.map((b) => `${b.title}${b.visibility === "coach" ? "(감독만)" : ""}`).join(" · ")}</p>
        <RoleList spots={boardSpots} />
      </div>
    </div>
  ) : null;

  // 끝난 경기: 감독은 그때 작전판을 읽기만
  const board =
    isCoach && firstBoard ? (
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">작전판</h2>
        {boardPreview}
      </section>
    ) : null;

  if (editable) {
    const editor = await loadBoardEditor(match.id, players, rsvpRes.data ?? [], lineup);
    return (
      <PlanForm
        matchId={match.id}
        initialPoints={points.map((n) => n.body)}
        lastFocus={lastFocus}
        initialScout={scout.map((n) => ({ body: n.body, visibility: n.visibility === "team" ? "team" : "coach" }))}
        initialResourceIds={resources.map((r) => r.id)}
        initialLineup={lineup}
        attendance={attendance}
        boardEditor={editor}
      />
    );
  }
  return (
    <div className="mt-4 space-y-4">
      {attendance}
      <ReadOnlyPlan
        points={points}
        scout={scout}
        resources={resources}
        squads={squads}
        noSquad={noSquad.map((l) => `${name.get(l.player_id) ?? "?"}(${positionLabel(l.position)})`)}
      />
      {board}
    </div>
  );
}

/** 기록원이 보는 계획 (감독만 고친다) */
function ReadOnlyPlan({
  points,
  scout,
  resources,
  squads,
  noSquad,
}: {
  points: MatchNote[];
  scout: MatchNote[];
  resources: { id: string; title: string; url: string }[];
  squads: { s: number; names: string[] }[];
  noSquad: string[];
}) {
  return (
    <section className="card p-4">
      <h2 className="mb-2 font-semibold">경기 포인트</h2>
      {points.length === 0 ? (
        <p className="text-sm text-muted">감독이 정하면 여기 떠요.</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {points.map((n, i) => (
            <li key={n.id} className="flex gap-2 font-semibold">
              <span className="text-pitch">{i + 1}</span>
              {n.body}
            </li>
          ))}
        </ol>
      )}
      {scout.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {scout.map((n) => (
            <li key={n.id} className="flex gap-2">
              <span className="shrink-0 text-muted">상대</span>
              <span className="flex-1">{n.body}</span>
            </li>
          ))}
        </ul>
      )}
      {resources.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          자료 ·{" "}
          {resources.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ", "}
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline">
                {r.title}
              </a>
            </span>
          ))}
        </p>
      )}
      {(squads.length > 0 || noSquad.length > 0) && (
        <div className="mt-3 space-y-0.5 text-sm text-muted">
          {squads.map((x) => (
            <p key={x.s}>
              <span className="mr-1 font-semibold text-foreground">{x.s}조</span>
              {x.names.join(" ")}
            </p>
          ))}
          {noSquad.length > 0 && <p>{noSquad.join(" ")}</p>}
        </div>
      )}
    </section>
  );
}
