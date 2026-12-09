import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { CheckinRow, MyCheckin, SetPlay } from "./conditioning";
import { readSetBoard } from "./set-play-board";

// 서버 전용: 컨디션 체크·세트피스 읽기

/** 선수: 체크할 경기 (내가 뛴 최근 3일 안 경기). 없으면 null. */
export const getMyCheckin = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_checkin");
  // 체크는 보조 기능: 실패해도 내 페이지는 뜬다
  if (error) return null;
  return (data as unknown as MyCheckin | null) ?? null;
});

export const loadSetPlays = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("set_plays").select("id, situation, side, title, steps, board").order("sort_order");
  return (data ?? []).map((p) => ({ ...p, board: readSetBoard(p.board, p.situation, p.side) })) as SetPlay[];
});

/** 감독: 한 경기의 컨디션 체크 (RLS: 감독만) */
export async function loadCheckins(matchId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("match_checkins").select("player_id, rpe, minutes, body, sore_parts").eq("match_id", matchId);
  return (data ?? []) as CheckinRow[];
}
