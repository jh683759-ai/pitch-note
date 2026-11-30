import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { dDayLabel, formatKickoff, formatMatchDate, matchTypeLabel, type Match, type MatchNote, type RsvpAnswer } from "@/lib/matches";
import { positionLabel } from "@/lib/players";
import type { DrawSpot } from "@/lib/tactics";
import { RoleList, TacticPitch } from "@/components/tactic-pitch";
import { loadActivePlayers } from "../load";
import { BackLink } from "../ui";
import { FinishButton, RsvpBoard } from "./rsvp-board";
import { PlanForm } from "./plan-form";

/**
 * 다음 경기 계획: 한 화면에서 출석 체크 → 경기 포인트 → 작전판 → (접힘) 상대·자료·포지션 → 경기 후 결과 기록.
 * 감독은 이 화면에서 바로 고친다. 기록원은 읽기만.
 */
export async function UpcomingHub({ match, notes, isCoach, isNew }: { match: Match; notes: MatchNote[]; isCoach: boolean; isNew?: boolean }) {
  const supabase = await createClient();
  const [players, rsvpRes, lineupRes, resRes, membersRes, boardsRes, libraryRes, prevRes] = await Promise.all([
    loadActivePlayers(),
    supabase.from("match_rsvp").select("player_id, answer, answered_by").eq("match_id", match.id),
    // 감독만 보인다 (RLS)
    supabase.from("match_lineup").select("player_id, position, squad").eq("match_id", match.id),
    supabase.from("match_resources").select("sort_order, resource:resources(id, title, url)").eq("match_id", match.id).order("sort_order"),
    supabase.from("members").select("user_id, player_id").eq("status", "player"),
    // 감독만 보인다 (RLS)
    supabase
      .from("tactic_boards")
      .select("title, visibility, note, tactic_board_spots(slot, position, player_id, role, x, y, arrow_x, arrow_y)")
      .eq("match_id", match.id)
      .order("sort_order"),
    // 아래 둘은 감독이 계획을 고칠 때만 쓴다
    isCoach
      ? supabase.from("resources").select("id, title").eq("is_archived", false).order("created_at", { ascending: false }).limit(30)
      : null,
    // 지난 경기 '다음 경기 포인트'를 가져와 시작점으로
    isCoach
      ? supabase
          .from("matches")
          .select("match_notes(kind, body, sort_order)")
          .eq("status", "finished")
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

  // 고정 멤버 + 응답한 용병
  const rows = players
    .filter((p) => p.membership === "regular" || rsvp.has(p.id))
    .map((p) => {
      const r = rsvp.get(p.id);
      return {
        id: p.id,
        name: p.name,
        jersey: p.jersey_number,
        guest: p.membership === "guest",
        answer: (r?.answer ?? null) as RsvpAnswer | null,
        byPlayer: !!r && !!r.answered_by && r.answered_by === accountOf.get(p.id),
      };
    });

  const kickoff = formatKickoff(match.kickoff_time);
  const squads = [1, 2, 3]
    .map((s) => ({ s, names: lineup.filter((l) => l.squad === s).map((l) => `${name.get(l.player_id) ?? "?"}${l.position ? `(${positionLabel(l.position)})` : ""}`) }))
    .filter((x) => x.names.length > 0);
  const noSquad = lineup.filter((l) => !l.squad && l.position);
  const boards = boardsRes.data ?? [];
  const firstBoard = boards[0];
  const jersey = new Map(players.map((p) => [p.id, p.jersey_number]));
  const nogo = new Set((rsvpRes.data ?? []).filter((r) => r.answer === "no").map((r) => r.player_id));
  const boardSpots: DrawSpot[] = (firstBoard?.tactic_board_spots ?? [])
    .sort((a, b) => a.slot - b.slot)
    .map((s) => ({
      ...s,
      name: s.player_id ? (name.get(s.player_id) ?? null) : null,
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
      <RsvpBoard matchId={match.id} rows={rows} editable={isCoach} />
      <p className="mt-2 text-xs text-muted">선수가 내 페이지에서 직접 누르거나, 단톡방 답을 보고 대신 눌러요. 누르면 바로 저장되고 경기 후 출석의 기본값이 돼요.</p>
    </section>
  );

  const board = isCoach ? (
    <section className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">작전판</h2>
        <Link
          href={`/coach/matches/${match.id}/board`}
          className={`min-h-10 content-center px-1 text-sm ${firstBoard ? "text-muted" : "font-semibold text-pitch"}`}
        >
          {firstBoard ? "고치기" : "만들기"} →
        </Link>
      </div>
      {!firstBoard ? (
        <p className="text-sm text-muted">포메이션에 선수를 놓고 역할·작전을 적어요. 팀 공개로 두면 선수 다음 경기 카드에 떠요.</p>
      ) : (
        <div className="flex gap-3">
          <TacticPitch spots={boardSpots} small className="w-28 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2 text-sm">
            <p className="text-xs text-muted">{boards.map((b) => `${b.title}${b.visibility === "coach" ? "(감독만)" : ""}`).join(" · ")}</p>
            {firstBoard.note && <p className="line-clamp-3">{firstBoard.note}</p>}
            <RoleList spots={boardSpots} />
          </div>
        </div>
      )}
    </section>
  ) : null;

  return (
    // 감독은 고치면 아래에 저장 버튼이 붙으니 그만큼 비워 둔다
    <main className={`pt-6 ${isCoach ? "pb-28" : "pb-10"}`}>
      <BackLink href="/coach/matches">경기 목록</BackLink>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-pitch">다음 경기 계획 · {dDayLabel(match.played_on)}</p>
          <h1 className="truncate text-2xl font-bold">vs {match.opponent}</h1>
          <p className="mt-1 text-sm text-muted">
            {formatMatchDate(match.played_on)}
            {kickoff ? ` ${kickoff}` : ""} · {matchTypeLabel(match.match_type)}
            {match.venue ? ` · ${match.venue}` : ""}
          </p>
        </div>
        <Link href={`/coach/matches/${match.id}/edit`} className="shrink-0 py-1 text-sm text-muted">
          수정
        </Link>
      </div>
      {isNew && <p className="mt-3 rounded-xl bg-pitch-soft px-4 py-3 text-sm text-pitch">다음 경기를 만들었어요. 경기 포인트만 써도 충분해요.</p>}

      {isCoach ? (
        <PlanForm
          matchId={match.id}
          initialPoints={points.map((n) => n.body)}
          lastFocus={lastFocus}
          initialScout={scout.map((n) => ({ body: n.body, visibility: n.visibility === "team" ? "team" : "coach" }))}
          resources={(libraryRes?.data ?? []).map((r) => ({ id: r.id, title: r.title }))}
          initialResourceIds={resources.map((r) => r.id)}
          players={players.filter((p) => p.membership === "regular").map((p) => ({ id: p.id, name: p.name, jersey: p.jersey_number, main: p.main_position }))}
          initialLineup={lineup}
          attendance={attendance}
          board={board}
        />
      ) : (
        <div className="mt-4 space-y-4">
          {attendance}
          <ReadOnlyPlan points={points} scout={scout} resources={resources} squads={squads} noSquad={noSquad.map((l) => `${name.get(l.player_id) ?? "?"}(${positionLabel(l.position)})`)} />
        </div>
      )}

      {/* 경기 후: 같은 경기에서 결과 기록으로 */}
      <FinishButton matchId={match.id} />
    </main>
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
