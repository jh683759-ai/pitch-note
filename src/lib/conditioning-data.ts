import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { CheckinRow, MyCheckin, SetPlay } from "./conditioning";
import { buildPlay, readSetBoard, SET_TEMPLATES } from "./set-play-board";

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
  return (data ?? []).map((p) => {
    // 12/10부터: 축구 유형 약속 번호만 저장 → 코드에서 다시 그린다 (인원·선수 이름 포함)
    const b = (p.board ?? {}) as { tpl?: unknown; i?: unknown; players?: unknown; names?: unknown; q?: unknown };
    const t = typeof b.tpl === "string" && typeof b.i === "number" ? SET_TEMPLATES[b.tpl]?.[b.i] : undefined;
    if (t) {
      const readNames = (v: unknown) => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : null)) : undefined);
      const boardFor = (players: unknown, names: unknown) => ({
        ...buildPlay(t, typeof players === "number" ? players : 5).board,
        names: readNames(names),
      });
      // 쿼터마다 인원·이름 (12/10). 없으면 판 하나
      const quarters = Array.isArray(b.q)
        ? (b.q as { label?: unknown; players?: unknown; names?: unknown }[])
            .filter((x) => x && typeof x === "object")
            .map((x, k) => ({ label: typeof x.label === "string" && x.label ? x.label : `${k + 1}쿼터`, board: boardFor(x.players, x.names) }))
        : undefined;
      return {
        id: p.id,
        situation: t.situation,
        side: t.side,
        title: t.title,
        steps: t.steps,
        board: boardFor(b.players, b.names),
        ...(quarters && quarters.length > 1 ? { quarters } : {}),
      };
    }
    return { ...p, board: readSetBoard(p.board, p.situation, p.side) };
  }) as SetPlay[];
});

/** 감독: 한 경기의 컨디션 체크 (RLS: 감독만) */
export async function loadCheckins(matchId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("match_checkins").select("player_id, rpe, minutes, body, sore_parts").eq("match_id", matchId);
  return (data ?? []) as CheckinRow[];
}
