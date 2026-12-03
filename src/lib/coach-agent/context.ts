// 'AI 감독'이 읽는 우리 팀 상황 한 묶음. 지금은 오늘의 질문만 쓰지만,
// 나중에 출석·작전판·선수 노트를 더해 팀 관리 제안까지 이어 가는 입구다.
// 원칙: 저장은 풍부하게, AI에게도 화면에도 '지금 상황 + 다음 할 일'에 필요한 것만.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { todayKST } from "@/lib/matches";
import type { TagCount } from "./pick";

export const RECENT_MATCHES = 5;
export const RECENT_REFLECTIONS = 3;

export type TeamContext = {
  today: string;
  upcoming: { id: string; played_on: string; opponent: string; plan: string[]; yes: number } | null;
  recent: {
    id: string;
    played_on: string;
    opponent: string;
    score: string;
    tags: TagCount[];
    good: string[];
    improve: string[];
    next_focus: string[];
  }[];
  seasonTags: TagCount[];
  reflections: { day: string; card_id: string; question: string; body: string }[];
};

export async function loadTeamContext(supabase: SupabaseClient<Database>): Promise<TeamContext> {
  const today = todayKST();
  const [upRes, recentRes, reflRes] = await Promise.all([
    supabase
      .from("matches")
      .select("id, played_on, opponent, match_rsvp(answer), match_notes(kind, body, sort_order)")
      .eq("status", "scheduled")
      .gte("played_on", today)
      .order("played_on")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("matches")
      .select("id, played_on, created_at, opponent, our_score, their_score, season_id, match_notes(kind, body, sort_order, visibility)")
      .eq("status", "finished")
      .order("played_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(RECENT_MATCHES),
    supabase
      .from("coach_reflections")
      .select("card_id, question, body, created_at")
      .order("created_at", { ascending: false })
      .limit(RECENT_REFLECTIONS),
  ]);

  const recentRows = recentRes.data ?? [];
  const seasonId = recentRows[0]?.season_id;
  const { data: tagRows } = seasonId
    ? await supabase.from("tag_counts").select("match_id, kind, label, events").eq("season_id", seasonId)
    : { data: [] };
  const tags = (tagRows ?? []).map((t) => ({
    match_id: t.match_id,
    kind: t.kind ?? "",
    label: t.label ?? "",
    events: Number(t.events ?? 0),
  }));

  const notes = (rows: { kind: string; body: string; sort_order: number }[], kind: string) =>
    rows
      .filter((n) => n.kind === kind)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((n) => n.body);

  const up = upRes.data;
  return {
    today,
    upcoming: up
      ? {
          id: up.id,
          played_on: up.played_on,
          opponent: up.opponent,
          plan: notes(up.match_notes, "plan"),
          yes: up.match_rsvp.filter((r) => r.answer === "yes").length,
        }
      : null,
    recent: recentRows.map((m) => ({
      id: m.id,
      played_on: m.played_on,
      opponent: m.opponent,
      score: `${m.our_score ?? 0}:${m.their_score ?? 0}`,
      tags: tags.filter((t) => t.match_id === m.id).map(({ kind, label, events }) => ({ kind, label, events })),
      good: notes(m.match_notes, "good"),
      improve: notes(m.match_notes, "improve"),
      next_focus: notes(m.match_notes, "next_focus"),
    })),
    seasonTags: tags.map(({ kind, label, events }) => ({ kind, label, events })),
    // 테이블이 아직 없거나(마이그레이션 전) 읽기에 실패해도 홈은 뜬다
    reflections: (reflRes.data ?? []).map((r) => ({
      day: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(r.created_at)),
      card_id: r.card_id,
      question: r.question,
      body: r.body,
    })),
  };
}
