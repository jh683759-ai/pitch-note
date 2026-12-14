import { createClient } from "@/lib/supabase/server";
import { loadMatch } from "../load";
import { PlayerMessagesForm } from "./player-messages-form";

/**
 * 경기 후: 선수와 1:1 (정현님 12/11). 선수가 쓴 경기 소감을 보고 감독이 선수마다 한 마디.
 * 한 마디 = match_notes kind 'player' (감독만 공개). 선수는 경기 소감 화면에서 자기 것만 본다 (my_match).
 * 출전 선수 + 소감·한 마디가 있는 선수. 아직 시작 안 한 경기는 출석이 없어 안 보인다.
 */
export async function PlayerMessages({ matchId }: { matchId: string }) {
  const supabase = await createClient();
  const { roster } = await loadMatch(matchId);
  const [notesRes, msgRes] = await Promise.all([
    supabase.from("player_notes").select("player_id, kind, body, sort_order").eq("match_id", matchId).in("kind", ["good", "improve"]).order("sort_order"),
    supabase.from("match_notes").select("player_id, body").eq("match_id", matchId).eq("kind", "player"),
  ]);
  const feel = new Map<string, string>();
  for (const n of notesRes.data ?? []) feel.set(n.player_id, [feel.get(n.player_id), n.body].filter(Boolean).join("\n"));
  const msg = new Map((msgRes.data ?? []).map((m) => [m.player_id as string, m.body]));

  const rows = roster
    .filter((r) => r.status === "played" || feel.has(r.player.id) || msg.has(r.player.id))
    .map((r) => ({
      id: r.player.id,
      name: r.player.name,
      jersey: r.player.jersey_number,
      feel: feel.get(r.player.id) ?? null,
      body: msg.get(r.player.id) ?? "",
    }))
    // 소감 쓴 선수 먼저
    .sort((a, b) => Number(!a.feel) - Number(!b.feel));
  if (!rows.length) return null;
  return <PlayerMessagesForm matchId={matchId} rows={rows} />;
}
