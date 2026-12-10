import { formatMatchDate, type Visibility } from "@/lib/matches";
import { getRole } from "@/lib/role";
import { loadMatch, loadPreviousMatch } from "../load";
import { EventForm } from "../event-form";
import { NotesForm, type NoteDraft } from "./notes/notes-form";

/**
 * 경기 중 탭에 펼쳐 두는 기록 폼 (정현님 12/10: 다른 화면으로 넘어가지 않고 바로 적게).
 * 골·실점 폼·메모 폼은 따로 있던 화면(events/new, notes)과 같은 것을 inline으로 쓴다. 출석은 경기 전 탭 출석 체크에서.
 */

/** 새 골·실점 폼. 저장하면 기록 수가 바뀌어 다음 기록용으로 다시 열린다 (직전 기록의 코트 위 4명·GK를 그대로) */
export async function InlineEvent({ matchId }: { matchId: string }) {
  const [{ roster, events, tags }, role] = await Promise.all([loadMatch(matchId), getRole()]);
  const played = roster.filter((r) => r.status === "played").map((r) => r.player);
  if (played.length === 0)
    return (
      <p className="text-sm text-muted">
        출전한 선수가 없어요. <a href={`/coach/matches/${matchId}?t=before`} className="underline">경기 전 탭 &lsquo;출석 체크&rsquo;</a>에서 갈게요를 누르면 출전으로 들어가요.
      </p>
    );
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
        played={roster.filter((r) => r.status === "played").map((r) => ({ id: r.player.id, name: r.player.name, jersey: r.player.jersey_number }))}
      />
    </>
  );
}
