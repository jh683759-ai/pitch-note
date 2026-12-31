"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { todayKST } from "@/lib/matches";
import { drill, type Picks } from "@/lib/team-training";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function refresh() {
  revalidatePath("/coach", "layout");
  revalidatePath("/me", "layout");
}

/** 그날 팀 훈련 저장 (같은 날이면 바꾼다) */
export async function saveTraining(day: string, picks: Picks): Promise<{ error: string | null }> {
  if ((await getRole()) !== "coach") return { error: "감독만 정할 수 있어요." };
  if (!DAY.test(day) || day < todayKST()) return { error: "오늘이나 앞으로의 날짜를 골라 주세요." };
  const [b, d, a] = [drill("before", picks.before), drill("during", picks.during), drill("after", picks.after)];
  if (!b || !d || !a) return { error: "훈련 전·중·후에서 하나씩 골라 주세요." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("team_trainings")
    .upsert({ trained_on: day, before_id: b.id, during_id: d.id, after_id: a.id });
  if (error) return { error: "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  refresh();
  return { error: null };
}

export async function deleteTraining(day: string): Promise<{ error: string | null }> {
  if ((await getRole()) !== "coach") return { error: "감독만 지울 수 있어요." };
  if (!DAY.test(day)) return { error: "날짜가 잘못됐어요." };
  const supabase = await createClient();
  const { error } = await supabase.from("team_trainings").delete().eq("trained_on", day);
  if (error) return { error: "지우지 못했어요. 잠시 뒤 다시 눌러 주세요." };
  refresh();
  return { error: null };
}
