import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { MeetsPage } from "@/lib/meet-labels";

/**
 * 정기 모임 투표 (정현님 12/24). 경기(matches)·참가 응답(match_rsvp)과는 따로 논다.
 * 부를 때마다 DB가 '열 때가 된 투표 열기 · 마감된 투표 정하기'를 먼저 한다 (sync_meets).
 * 마이그레이션(20270213) 전이면 null.
 */
export const loadMeets = cache(async (): Promise<MeetsPage | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_meets");
  if (error) {
    if (error.code === "PGRST202") return null; // 함수가 아직 없다
    throw error;
  }
  return data as unknown as MeetsPage;
});
