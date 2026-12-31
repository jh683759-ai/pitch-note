import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { todayKST } from "@/lib/matches";
import type { Training } from "@/lib/team-training";

/** 오늘부터 앞으로 잡힌 팀 훈련 (가까운 날부터). 표가 아직 없으면 ready=false */
export const loadTrainings = cache(async (): Promise<{ rows: Training[]; ready: boolean }> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_trainings")
    .select("trained_on, before_id, during_id, after_id")
    .gte("trained_on", todayKST())
    .order("trained_on")
    .limit(30);
  if (error) return { rows: [], ready: false };
  return {
    rows: (data ?? []).map((r) => ({ trained_on: r.trained_on, before: r.before_id, during: r.during_id, after: r.after_id })),
    ready: true,
  };
});
