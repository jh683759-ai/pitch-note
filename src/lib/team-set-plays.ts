import type { createClient } from "@/lib/supabase/server";
import { namesFor, stylePlays } from "@/lib/set-play-board";
import { DEFAULT_PLAYERS } from "@/lib/tactics";

// 서버 전용 (server action에서 부른다)

/**
 * 세트피스 약속 = 팀 축구 유형 약속 (정현님 12/10: 손으로 고치지 않는다).
 * 선수 화면(내 기록·경기 전)이 set_plays를 읽으니 유형을 바꾸거나 작전판을 저장할 때 같이 바꾼다.
 * 판은 약속 번호·인원·선수 이름만 저장하고 그림은 읽을 때 코드로 다시 그린다 (loadSetPlays).
 * board = 인원·자리별 선수를 가져올 작전판 (없으면 기본 5명, 이름 없음). 유형이 없으면 그대로 둔다.
 */
type Board1 = { title?: string; players: number; spots: { position: string; player_id: string | null }[] };

export async function saveStyleSetPlays(
  supabase: Awaited<ReturnType<typeof createClient>>,
  style: string | null,
  input: Board1 | Board1[] | null | undefined,
): Promise<string | null> {
  // 정현님 12/10: 선수 화면 약속도 쿼터 칩 → 판(쿼터)마다 인원·이름을 같이 저장 (첫 판이 기본)
  const boards = (Array.isArray(input) ? input : input ? [input] : []).slice(0, 4);
  const players = boards[0]?.players ?? DEFAULT_PLAYERS;
  const plays = stylePlays(style, players);
  if (!style || !plays.length) return null;
  const ids = boards.flatMap((b) => b.spots.map((s) => s.player_id)).filter((x): x is string => !!x);
  const { data: people } = ids.length ? await supabase.from("players").select("id, name").in("id", [...new Set(ids)]) : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.name]));
  // 판 칸(set_plays.board)은 2000자까지: 이름은 12자로 자른다
  const spotsOf = (b: Board1 | undefined) =>
    (b?.spots ?? []).map((s) => ({ position: s.position, name: (s.player_id && name.get(s.player_id)?.slice(0, 12)) || null }));
  // 그래도 넘치면 쿼터별 이름은 빼고 첫 판만 (저장이 통째로 실패하지 않게)
  const fit = <T extends { q?: unknown }>(b: T) => {
    if (JSON.stringify(b).length <= 1900) return b;
    const rest = { ...b };
    delete rest.q;
    return rest;
  };
  const { error } = await supabase.rpc("save_set_plays", {
    p_plays: plays.map((p, i) => ({
      situation: p.situation,
      side: p.side,
      title: p.title,
      steps: p.steps,
      board: fit({
        tpl: style,
        i,
        players,
        names: namesFor(p.board.labels, spotsOf(boards[0])),
        ...(boards.length > 1
          ? {
              q: boards.map((b) => {
                const t = stylePlays(style, b.players)[i];
                return { label: (b.title ?? "").slice(0, 10), players: b.players, names: t ? namesFor(t.board.labels, spotsOf(b)) : [] };
              }),
            }
          : {}),
      }),
    })),
  });
  return error ? "세트피스 약속을 저장하지 못했어요. 다시 해 주세요." : null;
}
