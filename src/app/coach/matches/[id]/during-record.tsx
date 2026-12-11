import { formatMatchDate, MAX_ON_COURT, type Visibility } from "@/lib/matches";
import { getRole } from "@/lib/role";
import { createClient } from "@/lib/supabase/server";
import { loadQuarterLineups, loadMatch, loadPreviousMatch } from "../load";
import { EventForm } from "../event-form";
import { NotesForm, type NoteDraft } from "./notes/notes-form";

/**
 * 경기 중 탭에 펼쳐 두는 기록 폼 (정현님 12/10: 다른 화면으로 넘어가지 않고 바로 적게).
 * 골·실점 폼·메모 폼은 따로 있던 화면(events/new, notes)과 같은 것을 inline으로 쓴다. 출석은 경기 전 탭 출석 체크에서.
 */

/** 새 골·실점 폼. 저장하면 기록 수가 바뀌어 다음 기록용으로 다시 열린다 (직전 기록의 코트 위 4명·GK를 그대로) */
export async function InlineEvent({ matchId }: { matchId: string }) {
  const [{ match, roster, events, tags }, role, lineups] = await Promise.all([loadMatch(matchId), getRole(), loadQuarterLineups(matchId)]);
  const played = await playedOrComing(match.status, matchId, roster);
  if (played.length === 0)
    return (
      <p className="text-sm text-muted">
        출전한 선수가 없어요. <a href={`/coach/matches/${matchId}?t=attendance`} className="underline">위 &lsquo;출석 체크&rsquo;</a>에서 참가를 누르면 출전으로 들어가요.
      </p>
    );
  const last = events.at(-1);
  // 정현님 12/11: 같은 쿼터의 직전 기록이 있으면 그대로(교체 반영), 없으면 그 쿼터 작전판 배치
  const quarter = last?.period ?? 1;
  const fromBoard = last && last.period === quarter ? null : lineups[quarter];
  const ok = (id: string | null | undefined) => !!id && played.some((p) => p.id === id);
  const defaultGk = fromBoard ? (ok(fromBoard.gk) ? fromBoard.gk : null) : (last?.goalkeeper_id ?? played.find((p) => p.main_position === "GK")?.id ?? null);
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
        onCourt: (fromBoard ? fromBoard.onCourt : (last?.onCourt ?? [])).filter((id) => ok(id) && id !== defaultGk).slice(0, MAX_ON_COURT),
        note: "",
        quarter,
      }}
      lineups={lineups}
      maxQuarter={Math.max(0, ...events.map((e) => e.period ?? 0))}
      prefilledFromLast={!fromBoard && Boolean(last?.onCourt.length)}
      canDelete={role === "coach"}
    />
  );
}

/** 경기 후 탭에 펼쳐 두는 메모·MVP 폼 (메모 화면과 같다). 지난 경기 포인트를 위에 보여 준다 */
export async function InlineNotes({ matchId }: { matchId: string }) {
  const { match, notes, roster } = await loadMatch(matchId);
  const played = await playedOrComing(match.status, matchId, roster);
  const previous = await loadPreviousMatch(match);
  const draft = (kind: string): NoteDraft => {
    const n = notes.find((x) => x.kind === kind);
    return { body: n?.body ?? "", visibility: (n?.visibility as Visibility) ?? "coach" };
  };
  const focus = notes.filter((n) => n.kind === "next_focus").map((n) => ({ body: n.body, visibility: n.visibility as Visibility }));
  // 정현님 12/10: 처음엔 한 칸, 폼에서 '+ 포인트 추가'로 늘린다
  if (focus.length === 0) focus.push({ body: "", visibility: "coach" });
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
        played={played.map((p) => ({ id: p.id, name: p.name, jersey: p.jersey_number }))}
      />
    </>
  );
}

type RosterPlayer = Awaited<ReturnType<typeof loadMatch>>["roster"][number]["player"];

/**
 * 출전 선수. 아직 시작 안 한 경기(정현님 12/11: 시작 버튼 없이 바로 적는다)는 참가 응답 '갈게요' 선수.
 * 처음 저장할 때 같은 기준으로 출석이 저장된다 (attendanceFromRsvp).
 */
async function playedOrComing(status: string, matchId: string, roster: Awaited<ReturnType<typeof loadMatch>>["roster"]): Promise<RosterPlayer[]> {
  if (status !== "scheduled") return roster.filter((r) => r.status === "played").map((r) => r.player);
  const supabase = await createClient();
  const { data: rsvp } = await supabase.from("match_rsvp").select("player_id").eq("match_id", matchId).eq("answer", "yes");
  const ids = (rsvp ?? []).map((r) => r.player_id);
  if (ids.length === 0) return [];
  const { data } = await supabase.from("players").select("id, name, jersey_number, main_position, membership, is_active").in("id", ids).order("jersey_number", { nullsFirst: false });
  return data ?? [];
}
