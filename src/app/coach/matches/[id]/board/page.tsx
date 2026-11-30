import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatKickoff, formatMatchDate } from "@/lib/matches";
import { FORMATION_KEYS, type Board, type Formation, type Spot } from "@/lib/tactics";
import type { Position } from "@/lib/players";
import { loadActivePlayers, loadMatch } from "../../load";
import { BackLink } from "../../ui";
import { BoardEditor, type RosterPlayer } from "./board-editor";

export const metadata = { title: "작전판 · pitch-note" };

const BOARD_COLS =
  "match_id, title, formation, note, visibility, sort_order, tactic_board_spots(slot, position, player_id, role, x, y, arrow_x, arrow_y)";

type Row = {
  title: string;
  formation: string;
  note: string | null;
  visibility: string;
  sort_order: number;
  tactic_board_spots: {
    slot: number;
    position: string;
    player_id: string | null;
    role: string | null;
    x: number;
    y: number;
    arrow_x: number | null;
    arrow_y: number | null;
  }[];
};

function toBoard(r: Row, keep?: Set<string>): Board {
  return {
    title: r.title,
    formation: (FORMATION_KEYS.includes(r.formation as Formation) ? r.formation : "1-2-1") as Formation,
    note: r.note ?? "",
    visibility: r.visibility === "coach" ? "coach" : "team",
    spots: [...r.tactic_board_spots]
      .sort((a, b) => a.slot - b.slot)
      .map(
        (s): Spot => ({
          ...s,
          position: s.position as Position,
          role: s.role ?? "",
          // 지난 경기 판을 가져올 때 지금 명단에 없는 선수는 빈자리로
          player_id: s.player_id && (!keep || keep.has(s.player_id)) ? s.player_id : null,
        }),
      ),
  };
}

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ match }, players, rsvpRes, lineupRes, boardsRes, prevRes] = await Promise.all([
    loadMatch(id),
    loadActivePlayers(),
    supabase.from("match_rsvp").select("player_id, answer").eq("match_id", id),
    supabase.from("match_lineup").select("player_id, position, squad").eq("match_id", id),
    supabase.from("tactic_boards").select(BOARD_COLS).eq("match_id", id).order("sort_order"),
    // 가장 최근에 고친 다른 경기의 작전판 (그대로 가져와 고쳐 쓰기)
    supabase
      .from("tactic_boards")
      .select("match_id, updated_at")
      .neq("match_id", id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  for (const r of [rsvpRes, lineupRes, boardsRes]) if (r.error) throw r.error;
  if (!match) notFound();

  const rsvp = new Map((rsvpRes.data ?? []).map((r) => [r.player_id, r.answer]));
  const lineup = new Map((lineupRes.data ?? []).map((l) => [l.player_id, l]));
  const roster: RosterPlayer[] = players
    .filter((p) => p.membership === "regular" || rsvp.has(p.id) || lineup.has(p.id))
    .map((p) => ({
      id: p.id,
      name: p.name,
      jersey: p.jersey_number,
      guest: p.membership === "guest",
      main: p.main_position,
      planned: lineup.get(p.id)?.position ?? null,
      squad: lineup.get(p.id)?.squad ?? null,
      rsvp: (rsvp.get(p.id) ?? null) as "yes" | "no" | null,
    }));

  let previous: { opponent: string; playedOn: string; boards: Board[] } | null = null;
  if ((boardsRes.data ?? []).length === 0 && prevRes.data) {
    const keep = new Set(roster.map((p) => p.id));
    const [pm, pb] = await Promise.all([
      supabase.from("matches").select("opponent, played_on").eq("id", prevRes.data.match_id).maybeSingle(),
      supabase.from("tactic_boards").select(BOARD_COLS).eq("match_id", prevRes.data.match_id).order("sort_order"),
    ]);
    if (pm.data && pb.data?.length) {
      previous = {
        opponent: pm.data.opponent,
        playedOn: formatMatchDate(pm.data.played_on),
        boards: pb.data.map((r) => toBoard(r as Row, keep)),
      };
    }
  }

  const kickoff = formatKickoff(match.kickoff_time);
  return (
    <main className="pt-6 pb-28">
      <BackLink href={`/coach/matches/${id}`}>경기로</BackLink>
      <h1 className="mt-2 text-2xl font-bold">작전판</h1>
      <p className="mt-1 text-sm text-muted">
        {formatMatchDate(match.played_on)}
        {kickoff ? ` ${kickoff}` : ""} vs {match.opponent}
      </p>
      <BoardEditor matchId={id} initialBoards={(boardsRes.data ?? []).map((r) => toBoard(r as Row))} roster={roster} previous={previous} />
    </main>
  );
}
