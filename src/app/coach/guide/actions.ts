"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { CARD_BY_ID } from "@/lib/coach-agent/library";

export type ReflectionState = { error: string | null; saved?: { id: string; body: string } };

/** 오늘의 질문에 '내 생각' 남기기. id가 있으면 고친다. */
export async function saveReflection(_prev: ReflectionState, form: FormData): Promise<ReflectionState> {
  if ((await getRole()) !== "coach") return { error: "감독만 쓸 수 있어요." };
  const id = String(form.get("id") ?? "") || null;
  const card_id = String(form.get("card_id") ?? "");
  const question = String(form.get("question") ?? "")
    .trim()
    .slice(0, 300);
  const match_id = String(form.get("match_id") ?? "") || null;
  const body = String(form.get("body") ?? "")
    .trim()
    .slice(0, 1000);
  if (!CARD_BY_ID.has(card_id) || !question) return { error: "질문을 다시 불러와 주세요." };
  if (!body) return { error: "한 줄이라도 적어 주세요." };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("coach_reflections").update({ body }).eq("id", id).select("id").single()
    : await supabase.from("coach_reflections").insert({ card_id, question, match_id, body }).select("id").single();
  if (error || !data) return { error: "저장하지 못했어요. 잠시 뒤 다시 해 보세요." };
  revalidatePath("/coach");
  revalidatePath("/coach/guide");
  return { error: null, saved: { id: data.id, body } };
}
