import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";
import { createClient } from "@/lib/supabase/server";
import { formatMatchDate } from "@/lib/matches";
import { defaultFormation, formationFits, readExtras, readMoves, type Board, type Spot } from "@/lib/tactics";
import type { Position } from "@/lib/players";
import type { loadActivePlayers } from "../load";
import type { BoardPrevious, RosterPlayer } from "./board-editor";

const BOARD_COLS =
  "match_id, title, players, quarter, formation, note, visibility, sort_order, extras, tactic_board_spots(slot, position, player_id, sub_player_ids, role, x, y, arrow_x, arrow_y, moves)";

type Row = {
  title: string;
  players: number;
  quarter: number | null;
  formation: string;
  note: string | null;
  visibility: string;
  sort_order: number;
  extras: unknown;
  tactic_board_spots: {
    slot: number;
    position: string;
    player_id: string | null;
    sub_player_ids: string[];
    role: string | null;
    x: number;
    y: number;
    arrow_x: number | null;
    arrow_y: number | null;
    moves: unknown;
  }[];
};

function toBoard(r: Row, keep?: Set<string>): Board {
  return {
    title: r.title,
    players: r.players,
    quarter: r.quarter,
    formation: formationFits(r.formation, r.players) ? r.formation : defaultFormation(r.players),
    note: r.note ?? "",
    visibility: r.visibility === "coach" ? "coach" : "team",
    extras: readExtras(r.extras),
    spots: [...r.tactic_board_spots]
      .sort((a, b) => a.slot - b.slot)
      .map(
        ({ arrow_x, arrow_y, moves, sub_player_ids, ...s }): Spot => ({
          ...s,
          moves: readMoves(moves, arrow_x, arrow_y),
          position: s.position as Position,
          role: s.role ?? "",
          // 지난 경기 판을 가져올 때 지금 명단에 없는 선수는 빈자리로
          player_id: s.player_id && (!keep || keep.has(s.player_id)) ? s.player_id : null,
          subs: (sub_player_ids ?? []).filter((id) => !keep || keep.has(id)),
        }),
      ),
  };
}

/** 경기 전 화면의 작전판 편집기에 필요한 것: 이 경기 판, 명단(출석·예상 포지션), 지난 경기 판 */
export async function loadBoardEditor(
  matchId: string,
  players: Awaited<ReturnType<typeof loadActivePlayers>>,
  rsvpRows: { player_id: string; answer: string }[],
  lineupRows: { player_id: string; position: string | null; squad: number | null }[],
): Promise<{ initialBoards: Board[]; roster: RosterPlayer[]; previous: BoardPrevious | null; teamStyle: string | null; teamPlayers: number }> {
  const supabase = await createClient();
  const [boardsRes, prevRes] = await Promise.all([
    supabase.from("tactic_boards").select(BOARD_COLS).eq("match_id", matchId).order("sort_order"),
    // 가장 최근에 고친 다른 경기의 작전판 (그대로 가져와 고쳐 쓰기)
    supabase
      .from("tactic_boards")
      .select("match_id, updated_at")
      .neq("match_id", matchId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (boardsRes.error) throw boardsRes.error;

  const rsvp = new Map(rsvpRows.map((r) => [r.player_id, r.answer]));
  const lineup = new Map(lineupRows.map((l) => [l.player_id, l]));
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

  const initialBoards = (boardsRes.data ?? []).map((r) => toBoard(r as Row));
  let previous: BoardPrevious | null = null;
  if (initialBoards.length === 0 && prevRes.data) {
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
  // 팀 축구 유형 (홈에서 고른 것): 작전판 포메이션이 이 유형으로 정해진다 (정현님 12/10)
  return { initialBoards, roster, previous, teamStyle: await loadTeamStyle(), teamPlayers: await loadTeamPlayers() };
}
