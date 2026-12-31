"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { normStyle } from "@/lib/team";
import { saveStyleSetPlays } from "@/lib/team-set-plays";
import { cleanPicks, type SetPicks } from "@/lib/set-play-board";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/tactics";

/**
 * 홈에서 팀 축구 유형 바꾸기 (정현님 12/10). 세트피스 약속도 새 유형으로 다시 저장한다
 * (인원·선수 이름은 가장 최근 경기 첫 작전판).
 * picks = 상황마다 직접 고른 약속 (정현님 12/31). 안 주면 저장된 선택 그대로.
 */
export async function setTeamStyle(style: string | null, players?: number, picks?: SetPicks): Promise<{ error: string | null }> {
  if ((await getRole()) !== "coach") return { error: "감독만 바꿀 수 있어요." };
  const id = style == null ? null : normStyle(style);
  if (style != null && !id) return { error: "모르는 축구 유형이에요." };
  const supabase = await createClient();
  // 인원도 같이 (정현님 12/10). 5~11명만
  const n = players != null && Number.isInteger(players) && players >= MIN_PLAYERS && players <= MAX_PLAYERS ? players : null;
  const { error } = n != null ? await supabase.rpc("set_team_settings", { p_style: id, p_players: n }) : await supabase.rpc("set_team_style", { p_style: id });
  if (error) return { error: "저장하지 못했어요. (팀 설정 표가 아직 없으면 마이그레이션을 먼저 적용해야 해요)" };
  const { data: m } = await supabase.from("matches").select("id").order("played_on", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const { data: b } = m
    ? await supabase.from("tactic_boards").select("players, tactic_board_spots(slot, position, player_id)").eq("match_id", m.id).order("sort_order").limit(1).maybeSingle()
    : { data: null };
  const board = b
    ? { players: b.players, spots: [...b.tactic_board_spots].sort((x, y) => x.slot - y.slot).slice(0, b.players) }
    : n != null
      ? { players: n, spots: [] }
      : null;
  const setErr = await saveStyleSetPlays(supabase, id, board, picks && typeof picks === "object" ? cleanPicks(id, picks) : undefined);
  revalidatePath("/coach", "layout");
  revalidatePath("/me", "layout");
  return { error: setErr };
}
