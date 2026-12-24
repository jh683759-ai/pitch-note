"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { friendlyMatchError, type RsvpAnswer } from "@/lib/matches";
import type { MeetResult, MeetSlot } from "@/lib/meet-labels";

export type MeetActionResult = { error: string | null };

function refresh() {
  revalidatePath("/coach/meets");
  revalidatePath("/me/meets");
}

/** DB 함수가 한국어로 올린 말은 그대로 보여 준다 (권한 오류 포함) */
function message(error: { code?: string; message: string }) {
  return /[가-힣]/.test(error.message) ? error.message : friendlyMatchError(error);
}

/** 선수는 자기 답, 감독은 playerId를 골라 대신 */
export async function voteMeet(meetId: string, answer: RsvpAnswer, playerId?: string): Promise<MeetActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("vote_meet", {
    p_meet_id: meetId,
    p_answer: answer,
    ...(playerId ? { p_player_id: playerId } : {}),
  });
  refresh();
  return { error: error ? message(error) : null };
}

export async function setMeetGuests(meetId: string, guests: number): Promise<MeetActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_meet_guests", { p_meet_id: meetId, p_guests: guests });
  refresh();
  return { error: error ? message(error) : null };
}

/** null = 다시 투표 받기 (마감 전만) */
export async function setMeetResult(meetId: string, result: MeetResult | null): Promise<MeetActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_meet_result", { p_meet_id: meetId, p_result: result });
  refresh();
  return { error: error ? message(error) : null };
}

const SLOT_NAMES: Record<MeetSlot, string> = { weekday: "평일", weekend: "주말" };

export async function saveMeetSettings(_prev: MeetActionResult, form: FormData): Promise<MeetActionResult> {
  const num = (name: string) => Number(form.get(name));
  const [minMatch, minTrain, openDays] = [num("min_match"), num("min_train"), num("open_days")];
  if (![minMatch, minTrain, openDays].every(Number.isInteger) || minTrain < 1 || minMatch > 40) {
    return { error: "인원은 1~40명 사이 숫자로 적어 주세요." };
  }
  if (openDays < 3 || openDays > 13) return { error: "투표는 3~13일 전에 열 수 있어요." };

  const series = [];
  for (const slot of ["weekday", "weekend"] as const) {
    const is_active = form.get(`${slot}_on`) === "1";
    const first_on = String(form.get(`${slot}_first`) ?? "");
    const start_time = String(form.get(`${slot}_time`) ?? "");
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(first_on) && /^\d{2}:\d{2}$/.test(start_time);
    if (is_active && !valid) return { error: `${SLOT_NAMES[slot]} 모임의 첫 날짜와 시작 시간을 골라 주세요.` };
    if (valid)
      series.push({
        slot,
        is_active,
        first_on,
        start_time,
        venue: String(form.get(`${slot}_venue`) ?? "")
          .trim()
          .slice(0, 60),
      });
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_meet_settings", {
    p_min_match: minMatch,
    p_min_train: minTrain,
    p_low_action: form.get("low_action") === "cancel" ? "cancel" : "find",
    p_open_days: openDays,
    p_series: series,
  });
  if (error) return { error: message(error) };
  refresh();
  redirect("/coach/meets");
}

export async function saveMeetPush(sub: { endpoint: string; p256dh: string; auth: string }): Promise<MeetActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_meet_push", { p_endpoint: sub.endpoint, p_p256dh: sub.p256dh, p_auth: sub.auth });
  return { error: error ? message(error) : null };
}

export async function deleteMeetPush(endpoint: string): Promise<MeetActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_meet_push", { p_endpoint: endpoint });
  return { error: error ? message(error) : null };
}
