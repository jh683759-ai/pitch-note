import type { createClient } from "@/lib/supabase/server";
import { cleanPicks, namesFor, slotKey, teamPlays, type SetPicks } from "@/lib/set-play-board";
import { DEFAULT_PLAYERS } from "@/lib/tactics";

// 서버 전용 (server action에서 부른다)

type Db = Awaited<ReturnType<typeof createClient>>;

/** 감독이 직접 고른 약속 (정현님 12/31). set_plays.board의 pick 표시로 저장한다. 못 읽으면 null */
export async function loadSetPicks(supabase: Db): Promise<SetPicks | null> {
  const { data, error } = await supabase.from("set_plays").select("situation, side, board");
  if (error) return null;
  const picks: SetPicks = {};
  for (const p of data ?? []) {
    const b = (p.board ?? {}) as { tpl?: unknown; pick?: unknown };
    if (b.pick === true && typeof b.tpl === "string") picks[slotKey(p)] = b.tpl;
  }
  return cleanPicks(null, picks);
}

/**
 * 세트피스 약속 = 상황마다 감독이 고른 약속, 안 골랐으면 팀 축구 유형 약속 (정현님 12/31).
 * picks를 안 주면(작전판 저장 등) 저장된 선택을 그대로 둔다.
 * 선수 화면(내 기록·경기 전)이 set_plays를 읽으니 유형을 바꾸거나 작전판을 저장할 때 같이 바꾼다.
 * 판은 약속 번호·인원·선수 이름만 저장하고 그림은 읽을 때 코드로 다시 그린다 (loadSetPlays).
 * board = 인원·자리별 선수를 가져올 작전판 (없으면 기본 5명, 이름 없음). 유형이 없으면 그대로 둔다.
 */
export async function saveStyleSetPlays(
  supabase: Db,
  style: string | null,
  board: { players: number; spots: { position: string; player_id: string | null }[] } | null | undefined,
  picks?: SetPicks,
): Promise<string | null> {
  const players = board?.players ?? DEFAULT_PLAYERS;
  if (!style) return null;
  const chosen = picks ?? (await loadSetPicks(supabase));
  // 선택을 못 읽은 채 저장하면 고른 약속이 추천으로 덮인다
  if (!chosen) return "세트피스 약속을 저장하지 못했어요. 다시 해 주세요.";
  const plays = teamPlays(style, chosen, players);
  if (!plays.length) return null;
  const spots0 = board?.spots ?? [];
  const ids = spots0.map((s) => s.player_id).filter((x): x is string => !!x);
  const { data: people } = ids.length ? await supabase.from("players").select("id, name").in("id", ids) : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.name]));
  const spots = spots0.map((s) => ({ position: s.position, name: (s.player_id && name.get(s.player_id)) || null }));
  const { error } = await supabase.rpc("save_set_plays", {
    p_plays: plays.map((p) => ({
      situation: p.situation,
      side: p.side,
      title: p.title,
      steps: p.steps,
      board: { tpl: p.from, i: p.i, players, names: namesFor(p.board.labels, spots), ...(p.picked ? { pick: true } : {}) },
    })),
  });
  return error ? "세트피스 약속을 저장하지 못했어요. 다시 해 주세요." : null;
}
