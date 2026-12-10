import { createClient } from "@/lib/supabase/server";
import { formatMatchDate, MAX_NEXT_FOCUS, type AttendanceStatus, type Visibility } from "@/lib/matches";
import { getRole } from "@/lib/role";
import { loadActivePlayers, loadMatch, loadPreviousMatch } from "../load";
import { AttendanceForm } from "./attendance/attendance-form";
import { EventForm } from "../event-form";
import { NotesForm, type NoteDraft } from "./notes/notes-form";

/**
 * 경기 중 탭에 펼쳐 두는 기록 폼 (정현님 12/10: 다른 화면으로 넘어가지 않고 바로 적게).
 * 출석 폼과 골·실점 폼은 따로 있던 화면(attendance, events/new)과 같은 것을 inline으로 쓴다.
 */

/** 출석 폼 (출석 화면과 같은 기본값: 적은 출석 → 없으면 참석 응답) */
export async function InlineAttendance({ matchId }: { matchId: string }) {
  const supabase = await createClient();
  const [{ roster, events }, active, prev, rsvpRes] = await Promise.all([
    loadMatch(matchId),
    loadActivePlayers(),
    supabase.rpc("previous_attendance", { p_match_id: matchId }),
    supabase.from("match_rsvp").select("player_id, answer").eq("match_id", matchId),
  ]);
  const rsvp = rsvpRes.data ?? [];
  const players = [...active];
  for (const r of roster) if (!players.some((p) => p.id === r.player.id)) players.push(r.player);
  const locked = new Set<string>();
  for (const e of events) for (const pid of [e.scorer_id, e.assist_id, e.goalkeeper_id, ...e.onCourt]) if (pid) locked.add(pid);
  const previous = prev.data ?? [];
  const source = previous[0];

  return (
    <AttendanceForm
      inline
      // 저장하면 서버 값으로 다시 연다
      key={roster.map((r) => `${r.player.id}:${r.status}`).join(",")}
      matchId={matchId}
      players={players.map((p) => ({ id: p.id, name: p.name, jersey: p.jersey_number, membership: p.membership }))}
      initial={
        roster.length > 0
          ? Object.fromEntries(roster.map((r) => [r.player.id, r.status]))
          : Object.fromEntries(rsvp.map((r) => [r.player_id, r.answer === "yes" ? "played" : "absent"]))
      }
      fromRsvp={roster.length === 0 && rsvp.length > 0}
      previous={
        source
          ? {
              label: `${formatMatchDate(source.source_played_on)} ${source.source_opponent}`,
              rows: Object.fromEntries(previous.map((r) => [r.player_id, r.status as AttendanceStatus])),
            }
          : null
      }
      locked={[...locked]}
      suggestCopy={roster.length === 0 && rsvp.length === 0}
    />
  );
}

/** 새 골·실점 폼. 저장하면 기록 수가 바뀌어 다음 기록용으로 다시 열린다 (직전 기록의 코트 위 4명·GK를 그대로) */
export async function InlineEvent({ matchId }: { matchId: string }) {
  const [{ roster, events, tags }, role] = await Promise.all([loadMatch(matchId), getRole()]);
  const played = roster.filter((r) => r.status === "played").map((r) => r.player);
  if (played.length === 0) return <p className="text-sm text-muted">출석을 먼저 저장하면 출전한 선수로 골·실점을 적을 수 있어요.</p>;
  const last = events.at(-1);
  const defaultGk = last?.goalkeeper_id ?? played.find((p) => p.main_position === "GK")?.id ?? null;
  return (
    <EventForm
      inline
      key={`new-${events.length}`}
      matchId={matchId}
      eventId={null}
      players={played.map((p) => ({ id: p.id, name: p.name, jersey: p.jersey_number, gk: p.main_position === "GK" }))}
      tags={tags.filter((t) => t.is_active).map((t) => ({ id: t.id, kind: t.kind, label: t.label }))}
      initial={{
        side: "for",
        scorerId: null,
        assistId: null,
        isOwnGoal: false,
        goalkeeperId: defaultGk,
        tagIds: [],
        onCourt: (last?.onCourt ?? []).filter((id) => played.some((p) => p.id === id) && id !== defaultGk),
        note: "",
      }}
      prefilledFromLast={Boolean(last?.onCourt.length)}
      canDelete={role === "coach"}
    />
  );
}

/** 경기 후 탭에 펼쳐 두는 메모·MVP 폼 (메모 화면과 같다). 지난 경기 포인트를 위에 보여 준다 */
export async function InlineNotes({ matchId }: { matchId: string }) {
  const { match, notes, roster } = await loadMatch(matchId);
  const previous = await loadPreviousMatch(match);
  const draft = (kind: string): NoteDraft => {
    const n = notes.find((x) => x.kind === kind);
    return { body: n?.body ?? "", visibility: (n?.visibility as Visibility) ?? "coach" };
  };
  const focus = notes.filter((n) => n.kind === "next_focus").map((n) => ({ body: n.body, visibility: n.visibility as Visibility }));
  while (focus.length < MAX_NEXT_FOCUS) focus.push({ body: "", visibility: "coach" });
  return (
    <>
      {previous && previous.focus.length > 0 && (
        <div className="mb-4 rounded-xl bg-pitch-soft p-3">
          <p className="text-sm font-semibold text-pitch">
            지난 경기 포인트 ({formatMatchDate(previous.played_on)} {previous.opponent})
          </p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm">
            {previous.focus.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ol>
          <p className="mt-1 text-xs text-muted">오늘 잘 지켰는지 떠올리면서 쓰세요.</p>
        </div>
      )}
      <NotesForm
        inline
        matchId={matchId}
        good={draft("good")}
        improve={draft("improve")}
        focus={focus}
        mvp={match.mvp_player_id}
        played={roster.filter((r) => r.status === "played").map((r) => ({ id: r.player.id, name: r.player.name, jersey: r.player.jersey_number }))}
      />
    </>
  );
}
