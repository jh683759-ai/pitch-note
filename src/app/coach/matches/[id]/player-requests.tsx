import { createClient } from "@/lib/supabase/server";
import { loadActivePlayers } from "../load";
import { PlayerRequestsForm } from "./player-requests-form";

/**
 * 경기 전: 선수 한 명 한 명에게 요구 사항 (정현님 12/10). 감독만 보고 고친다.
 * 참가 → 아직 → 미참가 순. 선수는 내 기록 다음 경기 카드에서 자기 것만 본다.
 */
export async function PlayerRequests({ matchId }: { matchId: string }) {
  const supabase = await createClient();
  const [players, rsvpRes, reqRes] = await Promise.all([
    loadActivePlayers(),
    supabase.from("match_rsvp").select("player_id, answer").eq("match_id", matchId),
    supabase.from("match_requests").select("player_id, body").eq("match_id", matchId),
  ]);
  const answer = new Map((rsvpRes.data ?? []).map((r) => [r.player_id, r.answer]));
  const body = new Map((reqRes.data ?? []).map((r) => [r.player_id, r.body]));
  const rank = (id: string) => (answer.get(id) === "yes" ? 0 : answer.get(id) === "no" ? 2 : 1);
  const rows = players
    .filter((p) => p.membership === "regular" || answer.has(p.id) || body.has(p.id))
    .map((p) => ({ id: p.id, name: p.name, jersey: p.jersey_number, no: answer.get(p.id) === "no", body: body.get(p.id) ?? "" }))
    .sort((a, b) => rank(a.id) - rank(b.id));
  if (!rows.length) return null;
  return <PlayerRequestsForm matchId={matchId} rows={rows} />;
}
