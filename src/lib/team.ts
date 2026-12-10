import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { COACH_MERGED, coachStyle, DEFAULT_PLAYERS, MAX_PLAYERS, MIN_PLAYERS } from "@/lib/tactics";

// 서버 전용: 팀 설정 (정현님 12/10: 축구 유형은 팀에 하나, 홈에서 고른다)

/** 예전 id(합쳐진 유형)도 지금 유형으로 */
export const normStyle = (s: unknown): string | null =>
  typeof s === "string" ? (coachStyle(COACH_MERGED[s] ?? s)?.id ?? null) : null;

/**
 * 우리 팀 축구 유형 id. 없으면 null.
 * team_settings가 아직 없으면(마이그레이션 적용 전) 감독은 가장 최근 경기 첫 작전판의 유형으로 대신한다.
 */
export const loadTeamStyle = cache(async (): Promise<string | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_settings").select("style").maybeSingle();
  if (!error) return normStyle(data?.style);
  const { data: ms } = await supabase.from("matches").select("id").order("played_on", { ascending: false }).order("created_at", { ascending: false }).limit(10);
  const ids = (ms ?? []).map((m) => m.id);
  if (!ids.length) return null;
  const { data: bs } = await supabase.from("tactic_boards").select("match_id, sort_order, extras").in("match_id", ids).order("sort_order");
  const styleOf = (e: unknown) => normStyle((e as { style?: unknown } | null)?.style);
  for (const id of ids) {
    const st = (bs ?? []).filter((b) => b.match_id === id).map((b) => styleOf(b.extras)).find(Boolean);
    if (st) return st;
  }
  return null;
});

/** 우리 팀 기본 인원 (GK 포함). 없으면(또는 열이 아직 없으면) 5명 */
export const loadTeamPlayers = cache(async (): Promise<number> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_settings").select("players").maybeSingle();
  const n = !error ? data?.players : null;
  return typeof n === "number" && n >= MIN_PLAYERS && n <= MAX_PLAYERS ? n : DEFAULT_PLAYERS;
});
