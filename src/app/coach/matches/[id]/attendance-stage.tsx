import { createClient } from "@/lib/supabase/server";
import { type AttendanceStatus, type Match, type RsvpAnswer } from "@/lib/matches";
import { loadActivePlayers } from "../load";
import { RsvpBoard } from "./rsvp-board";
import { CopyButton } from "../../share/share-controls";

/**
 * 경기 화면 맨 앞 칩 「출석 체크」 (정현님 12/10: 경기 전·중·후 앞에 따로).
 * 버튼은 참가·미참가 두 개 (시작 전 = 참석 응답, 시작한 경기 = 실제 출석). 누르면 바로 저장. 감독만 고치고 기록원은 읽기만.
 */
export async function AttendanceStage({ match, isCoach, site }: { match: Match; isCoach: boolean; site: string }) {
  const editable = isCoach;
  const started = match.status === "finished";
  const supabase = await createClient();
  const [players, rsvpRes, attRes, membersRes] = await Promise.all([
    loadActivePlayers(),
    supabase.from("match_rsvp").select("player_id, answer, answered_by").eq("match_id", match.id),
    started ? supabase.from("match_attendance").select("player_id, status").eq("match_id", match.id) : null,
    supabase.from("members").select("user_id, player_id").eq("status", "player"),
  ]);
  const rsvp = new Map((rsvpRes.data ?? []).map((r) => [r.player_id, r]));
  const accountOf = new Map((membersRes.data ?? []).map((m) => [m.player_id, m.user_id]));
  const att = new Map((attRes?.data ?? []).map((r) => [r.player_id, r.status as AttendanceStatus]));
  // 고정 멤버 + 응답한(또는 출석에 있는) 용병
  const rows = players
    .filter((p) => p.membership === "regular" || rsvp.has(p.id) || att.has(p.id))
    .map((p) => {
      const r = rsvp.get(p.id);
      return {
        id: p.id,
        name: p.name,
        jersey: p.jersey_number,
        guest: p.membership === "guest",
        answer: (r?.answer ?? null) as RsvpAnswer | null,
        status: att.get(p.id) ?? null,
        byPlayer: !!r && !!r.answered_by && r.answered_by === accountOf.get(p.id),
      };
    });

  return (
    <section className="card mt-4 p-4">
      <h2 className="mb-1 font-semibold">출석 체크</h2>
      <RsvpBoard matchId={match.id} rows={rows} editable={editable} started={started} />
      {/* 정현님 12/10: 선수는 계정으로. 내 기록에서 참가 응답·작전판·세트피스·시뮬레이션을 본다 */}
      {editable && !started && (
        <div className="mt-3 space-y-1 border-t border-line pt-3">
          <CopyButton text={`${site}/me`} label="단톡방용 참가 응답 링크 복사" className="btn-ghost min-h-10 w-full text-sm" />
          <p className="text-xs text-muted">선수가 로그인하면 내 기록에서 참가 응답을 누르고 작전판·세트피스를 봐요.</p>
        </div>
      )}
      {editable && (
        <p className="mt-2 text-xs text-muted">
          {started
            ? "여기서 누르면 출석에 바로 저장돼요. 오늘 온 용병은 아래에서 추가해요."
            : "선수가 내 페이지에서 직접 누르거나, 단톡방 답을 보고 대신 눌러요. 누르면 바로 저장되고 경기를 시작하면 그대로 출석이 돼요."}
        </p>
      )}
    </section>
  );
}
