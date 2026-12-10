"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMyPrep, todayKst } from "@/lib/prep";

export type TrainState = { error: string | null };

/** 개인 훈련 기록 (선수 본인). 공식 경기 기록이 아니다. */
export async function saveTraining(_prev: TrainState, form: FormData): Promise<TrainState> {
  const supabase = await createClient();
  const { data: pid } = await supabase.rpc("my_player_id");
  if (!pid) return { error: "선수 계정만 쓸 수 있어요." };

  const body = String(form.get("body") ?? "").trim().slice(0, 200) || null;
  const minutesRaw = Number(form.get("minutes"));
  const minutes = Number.isInteger(minutesRaw) && minutesRaw >= 1 && minutesRaw <= 600 ? minutesRaw : null;
  const date = String(form.get("trained_on") ?? "");
  const today = todayKst();
  const trained_on = /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today ? date : today;

  const prep = await getMyPrep();
  const focus_orders = prep?.focus_match_id
    ? [...new Set(form.getAll("focus").map(Number))].filter((n) => [0, 1, 2].includes(n))
    : [];
  if (!body && focus_orders.length === 0) return { error: "연습한 포인트를 고르거나 한 줄을 써 주세요." };

  const { error } = await supabase.from("training_logs").insert({
    player_id: pid,
    trained_on,
    body,
    minutes,
    focus_match_id: focus_orders.length ? prep!.focus_match_id : null,
    focus_orders,
  });
  if (error) return { error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요." };
  revalidatePath("/me", "layout");
  redirect("/me?trained=1");
}

export async function deleteTraining(id: string) {
  const supabase = await createClient();
  await supabase.from("training_logs").delete().eq("id", id); // RLS: 본인 것만
  revalidatePath("/me", "layout");
}

/** 자료 '봤어요' (다시 누르면 취소) */
export async function toggleSeen(resourceId: string, seen: boolean) {
  const supabase = await createClient();
  const { data: pid } = await supabase.rpc("my_player_id");
  if (!pid) return;
  if (seen) {
    await supabase.from("resource_views").delete().eq("resource_id", resourceId).eq("player_id", pid);
  } else {
    await supabase.from("resource_views").upsert({ resource_id: resourceId, player_id: pid }, { ignoreDuplicates: true });
  }
  revalidatePath("/me", "layout");
}

/** 다음 경기 참석 응답 (본인). */
/** 갈게요·못 가요 둘 중 하나 (정현님 12/10: 응답을 비우는 선택지는 없다) */
export async function setMyRsvp(matchId: string, answer: "yes" | "no"): Promise<{ error: string | null }> {
  if (answer !== "yes" && answer !== "no") return { error: "갈게요·못 가요 중 하나를 골라 주세요." };
  const supabase = await createClient();
  const { data: pid } = await supabase.rpc("my_player_id");
  if (!pid) return { error: "선수 계정만 응답할 수 있어요." };
  // 경기 당일에는 못 바꾼다 (정현님 12/10, DB rsvp_open도 같은 규칙)
  const { data: m } = await supabase.from("matches").select("played_on").eq("id", matchId).maybeSingle();
  if (m && m.played_on <= todayKst()) return { error: "경기 당일에는 바꿀 수 없어요. 감독님께 말해 주세요." };
  const { error } = await supabase.from("match_rsvp").upsert({ match_id: matchId, player_id: pid, answer });
  if (error) return { error: "저장하지 못했어요. 경기 당일이거나 이미 끝난 경기예요." };
  revalidatePath("/me", "layout");
  return { error: null };
}

/** 경기 다음 날 컨디션 체크 (본인, 내가 뛴 최근 경기). 다시 저장하면 고친다. */
export async function saveCheckin(input: {
  matchId: string;
  rpe: number;
  minutes: number | null;
  body: string;
  parts: string[];
}): Promise<{ error: string | null }> {
  const rpe = Number.isInteger(input.rpe) && input.rpe >= 0 && input.rpe <= 10 ? input.rpe : null;
  if (rpe == null) return { error: "힘든 정도를 골라 주세요." };
  if (!["good", "ok", "sore", "hurt"].includes(input.body)) return { error: "몸 상태를 골라 주세요." };
  const minutes = input.minutes && Number.isInteger(input.minutes) && input.minutes >= 1 && input.minutes <= 300 ? input.minutes : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_checkin", {
    p_match_id: input.matchId,
    p_rpe: rpe,
    p_minutes: minutes,
    p_body: input.body,
    p_parts: [...new Set(input.parts)],
  });
  if (error) return { error: "저장하지 못했어요. 경기 뒤 7일이 지났을 수 있어요." };
  revalidatePath("/me", "layout");
  return { error: null };
}
