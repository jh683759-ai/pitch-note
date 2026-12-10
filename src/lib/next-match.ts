import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { MyResource } from "@/lib/prep";
import type { RsvpAnswer } from "@/lib/matches";
import type { DrawSpot } from "@/lib/tactics";

/** 선수 '다음 경기' 카드 (my_next_match). 예정 경기가 없거나 선수 계정이 아니면 null. */
export type MyNextMatch = {
  id: string;
  played_on: string;
  kickoff_time: string | null;
  opponent: string;
  venue: string | null;
  match_type: string;
  points: string[]; // 감독 팀 포인트 (경기 계획)
  scout: string[]; // 상대 메모 ('팀 공개'만)
  resources: MyResource[];
  my_lineup: { position: string | null; squad: number | null } | null;
  my_rsvp: { answer: RsvpAnswer; note: string | null } | null;
  going: number;
  boards: { title: string; formation: string; note: string | null; spots: DrawSpot[] }[]; // 작전판 (팀 공개만)
  /** 감독이 나에게 적은 요구 사항 (match_requests, 12/10) */
  my_request: string | null;
};

export const getMyNextMatch = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_next_match");
  if (error) throw error;
  const m = (data as unknown as Omit<MyNextMatch, "my_request"> | null) ?? null;
  if (!m) return null;
  // 내 것만 보인다 (RLS). 표가 아직 없으면(마이그레이션 전) 없는 것으로
  const { data: req } = await supabase.from("match_requests").select("body").eq("match_id", m.id).maybeSingle();
  return { ...m, my_request: req?.body ?? null } satisfies MyNextMatch;
});
