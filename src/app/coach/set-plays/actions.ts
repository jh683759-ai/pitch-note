"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { SIDES, SITUATIONS } from "@/lib/conditioning";
import { readSetBoard, type SetBoard } from "@/lib/set-play-board";

export type SetPlayInput = { situation: string; side: string; title: string; steps: string[]; board: SetBoard };

/** 세트피스 약속 통째로 저장 (최대 4개) */
export async function saveSetPlays(plays: SetPlayInput[]): Promise<{ error: string | null }> {
  if ((await getRole()) !== "coach") return { error: "감독만 할 수 있어요." };
  const clean = plays
    .map((p) => {
      const situation = SITUATIONS.some((x) => x.value === p.situation) ? p.situation : "kick_in";
      const side = SIDES.some((x) => x.value === p.side) ? p.side : "attack";
      return {
        situation,
        side,
        title: p.title.trim().slice(0, 30),
        steps: p.steps.map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 4),
        // 판: 좌표를 코트 안으로, 모르는 값은 버린다
        board: readSetBoard(p.board, situation, side),
      };
    })
    .filter((p) => p.title || p.steps.length);
  if (clean.length > 4) return { error: "약속은 4개까지예요. 2개면 충분해요." };
  if (clean.some((p) => !p.title)) return { error: "약속마다 이름을 적어 주세요." };
  if (clean.some((p) => p.steps.length === 0)) return { error: "약속마다 순서를 한 줄 이상 적어 주세요." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_set_plays", { p_plays: clean });
  if (error) return { error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요." };
  revalidatePath("/coach", "layout");
  revalidatePath("/me", "layout");
  return { error: null };
}
