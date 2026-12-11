"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { saveStyleSetPlays } from "@/lib/team-set-plays";
import { loadTeamStyle } from "@/lib/team";
import {
  friendlyMatchError,
  MAX_NEXT_FOCUS,
  MAX_ON_COURT,
  parseMatchForm,
  todayKST,
  type AttendanceStatus,
  type RsvpAnswer,
  type ReviewKind,
  type Side,
  type Visibility,
} from "@/lib/matches";

import {
  defaultFormation,
  DEFAULT_PLAYERS,
  formationFits,
  MAX_BOARDS,
  MAX_MOVES_TOTAL,
  readExtras,
  situationOf,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type Board,
} from "@/lib/tactics";

export type ActionResult = { error: string | null };

function refresh(matchId?: string) {
  revalidatePath("/coach/matches");
  if (matchId) revalidatePath(`/coach/matches/${matchId}`, "layout");
}

// ---------------------------------------------------------------------------
// 경기
// ---------------------------------------------------------------------------
export async function createMatch(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = parseMatchForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { data: seasonId, error: seasonError } = await supabase.rpc("ensure_season_for", {
    p_date: parsed.value.played_on,
  });
  if (seasonError) return { error: friendlyMatchError(seasonError) };

  // 경기 후에 기록하는 흐름이라 '끝난 경기 0:0'으로 만들고, 골을 적으면 스코어가 따라 올라간다.
  const { data, error } = await supabase
    .from("matches")
    .insert({ ...parsed.value, season_id: seasonId, status: "finished", our_score: 0, their_score: 0 })
    .select("id")
    .single();
  if (error) return { error: friendlyMatchError(error) };

  refresh();
  // 경기 화면 「출석 체크」 칩부터 (정현님 12/10: 등록하고 들어가면 경기 후가 아니라 처음 단계로)
  redirect(`/coach/matches/${data.id}?new=1`);
}

export async function updateMatch(id: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = parseMatchForm(form);
  if (!parsed.ok) return { error: parsed.error };

  const supabase = await createClient();
  const { data: seasonId, error: seasonError } = await supabase.rpc("ensure_season_for", {
    p_date: parsed.value.played_on,
  });
  if (seasonError) return { error: friendlyMatchError(seasonError) };

  const { error } = await supabase
    .from("matches")
    .update({ ...parsed.value, season_id: seasonId })
    .eq("id", id);
  if (error) return { error: friendlyMatchError(error) };

  refresh(id);
  redirect(`/coach/matches/${id}`);
}

const COACH_ONLY_DELETE = "기록 삭제는 감독만 할 수 있어요. 감독에게 부탁하세요.";

export async function deleteMatch(id: string): Promise<ActionResult> {
  // DB(RLS)도 막지만, 기록원은 0건 삭제가 '성공'처럼 보이지 않게 먼저 알려준다.
  if ((await getRole()) !== "coach") return { error: COACH_ONLY_DELETE };
  const supabase = await createClient();
  // 출석·골/실점·메모는 cascade로 같이 지워진다. 화면에서 한 번 더 확인받는다.
  const { error } = await supabase.from("matches").delete().eq("id", id);
  if (error) return { error: friendlyMatchError(error) };
  refresh();
  redirect("/coach/matches");
}

export async function setScore(id: string, our: number, their: number): Promise<ActionResult> {
  if (![our, their].every((n) => Number.isInteger(n) && n >= 0 && n <= 99)) {
    return { error: "스코어는 0~99 사이로 입력하세요." };
  }
  const supabase = await createClient();
  const startError = await ensureStarted(supabase, id);
  if (startError) return { error: friendlyMatchError(startError) };
  const { error } = await supabase.from("matches").update({ our_score: our, their_score: their }).eq("id", id);
  if (error) return { error: friendlyMatchError(error) };
  refresh(id);
  return { error: null };
}

// ---------------------------------------------------------------------------
// 출석
// ---------------------------------------------------------------------------
/** stay = 경기 중 탭에 펼쳐 둔 폼에서 저장 (화면을 옮기지 않는다, 정현님 12/10) */
export async function saveAttendance(
  matchId: string,
  rows: { player_id: string; status: AttendanceStatus }[],
  stay = false,
): Promise<ActionResult> {
  if (!rows.some((r) => r.status === "played")) return { error: "출전한 선수를 한 명 이상 골라주세요." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_attendance", { p_match_id: matchId, p_rows: rows });
  if (error) return { error: friendlyMatchError(error) };

  refresh(matchId);
  if (stay) return { error: null };
  redirect(`/coach/matches/${matchId}`);
}

/** 경기 날 처음 온 용병을 이름만으로 바로 등록 */
export async function addGuest(name: string): Promise<{ error: string | null; id?: string }> {
  const trimmed = name.trim();
  if (!trimmed) return { error: "이름을 입력하세요." };
  if (trimmed.length > 30) return { error: "이름은 30자 이내로 입력하세요." };

  const supabase = await createClient();
  const { data, error } = await supabase.from("players").insert({ name: trimmed, membership: "guest" }).select("id").single();
  if (error) return { error: friendlyMatchError(error) };
  revalidatePath("/coach/players");
  return { error: null, id: data.id };
}

// ---------------------------------------------------------------------------
// 골 / 실점
// ---------------------------------------------------------------------------
export type GoalEventInput = {
  side: Side;
  scorerId: string | null;
  assistId: string | null;
  isOwnGoal: boolean;
  goalkeeperId: string | null;
  tagIds: number[];
  onCourt: string[];
  note: string;
  /** 쿼터 (정현님 12/11). goal_events.period에 저장 */
  quarter?: number | null;
};

export async function saveGoalEvent(
  matchId: string,
  eventId: string | null,
  input: GoalEventInput,
  /** stay = 경기 중 탭에 펼쳐 둔 폼 (화면을 옮기지 않는다) */
  next: "match" | "another" | "stay",
): Promise<ActionResult> {
  if (input.onCourt.length > MAX_ON_COURT) return { error: `코트 위 필드 플레이어는 ${MAX_ON_COURT}명까지예요.` };
  if (input.side === "for" && input.scorerId && input.scorerId === input.assistId) {
    return { error: "득점자와 어시스트가 같은 선수예요." };
  }
  if (input.note.length > 200) return { error: "메모는 200자 이내로 입력하세요." };

  const supabase = await createClient();
  const startError = await ensureStarted(supabase, matchId);
  if (startError) return { error: friendlyMatchError(startError) };
  const isFor = input.side === "for";
  const { data: savedId, error } = await supabase.rpc("save_goal_event", {
    p_match_id: matchId,
    p_event_id: eventId,
    p_side: input.side,
    p_scorer_id: isFor && !input.isOwnGoal ? input.scorerId : null,
    p_assist_id: isFor && !input.isOwnGoal ? input.assistId : null,
    p_is_own_goal: input.isOwnGoal,
    p_goalkeeper_id: input.goalkeeperId,
    p_tag_ids: input.tagIds,
    p_on_court: input.onCourt,
    p_note: input.note,
  });
  if (error) return { error: friendlyMatchError(error) };
  // 쿼터는 저장 함수에 없어서 따로 (원래 있던 goal_events.period 열, 1~10)
  if (input.quarter !== undefined && savedId) {
    const q = input.quarter != null && Number.isInteger(input.quarter) && input.quarter >= 1 && input.quarter <= 10 ? input.quarter : null;
    const { error: qError } = await supabase.from("goal_events").update({ period: q }).eq("id", savedId);
    if (qError) return { error: friendlyMatchError(qError) };
  }

  refresh(matchId);
  if (next === "stay") return { error: null };
  if (next === "another") redirect(`/coach/matches/${matchId}/events/new?side=${input.side}&saved=1`);
  redirect(`/coach/matches/${matchId}?t=during`);
}

/**
 * 정현님 12/11: 판정이 노골이면 경기 중 탭에서 바로 기록 취소. 기록을 지우고 그 쪽 스코어를 1 내린다
 * (스코어는 남은 기록 수 아래로는 안 내린다). 삭제처럼 감독만 (기록원은 삭제 권한이 없다, RLS).
 */
export async function cancelGoalEvent(matchId: string, eventId: string): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "기록 취소는 감독만 할 수 있어요. 감독에게 부탁하세요." };
  const supabase = await createClient();
  const { data: ev } = await supabase.from("goal_events").select("side").eq("id", eventId).eq("match_id", matchId).maybeSingle();
  if (!ev) return { error: "이미 지워진 기록이에요." };
  const { error } = await supabase.from("goal_events").delete().eq("id", eventId).eq("match_id", matchId);
  if (error) return { error: friendlyMatchError(error) };
  const [{ data: m }, { data: left }] = await Promise.all([
    supabase.from("matches").select("our_score, their_score").eq("id", matchId).maybeSingle(),
    supabase.from("goal_events").select("side").eq("match_id", matchId),
  ]);
  if (m) {
    const logged = (side: string) => (left ?? []).filter((x) => x.side === side).length;
    const patch =
      ev.side === "for"
        ? { our_score: Math.max(logged("for"), (m.our_score ?? 0) - 1) }
        : { their_score: Math.max(logged("against"), (m.their_score ?? 0) - 1) };
    await supabase.from("matches").update(patch).eq("id", matchId);
  }
  refresh(matchId);
  return { error: null };
}

export async function deleteGoalEvent(matchId: string, eventId: string): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: COACH_ONLY_DELETE };
  const supabase = await createClient();
  const { error } = await supabase.from("goal_events").delete().eq("id", eventId).eq("match_id", matchId);
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  redirect(`/coach/matches/${matchId}?t=during&deleted=1`);
}

// ---------------------------------------------------------------------------
// 경기 메모 (잘된 점 / 개선점 / 다음 경기 포인트)
// ---------------------------------------------------------------------------
export type ReviewNoteInput = { kind: ReviewKind; body: string; visibility: Visibility };

/** stay = 경기 후 탭에 펼쳐 둔 폼에서 저장 (화면을 옮기지 않는다, 정현님 12/10) */
export async function saveReview(
  matchId: string,
  notes: ReviewNoteInput[],
  mvpPlayerId: string | null,
  stay = false,
): Promise<ActionResult> {
  const filled = notes.filter((n) => n.body.trim());
  if (filled.filter((n) => n.kind === "next_focus").length > MAX_NEXT_FOCUS) {
    return { error: `다음 경기 포인트는 ${MAX_NEXT_FOCUS}개까지예요.` };
  }
  if (filled.some((n) => n.body.trim().length > 1000)) return { error: "메모 한 칸은 1000자 이내로 입력하세요." };

  const supabase = await createClient();
  const startError = await ensureStarted(supabase, matchId);
  if (startError) return { error: friendlyMatchError(startError) };
  const { error } = await supabase.rpc("save_match_review", {
    p_match_id: matchId,
    p_notes: filled,
    p_mvp_player_id: mvpPlayerId,
  });
  if (error) return { error: friendlyMatchError(error) };

  refresh(matchId);
  if (stay) return { error: null };
  redirect(`/coach/matches/${matchId}`);
}

// ---------------------------------------------------------------------------
// 다가오는 경기 (계획 + 참석 응답)
// ---------------------------------------------------------------------------
export async function createUpcomingMatch(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "다음 경기는 감독만 만들 수 있어요." };
  const parsed = parseMatchForm(form);
  if (!parsed.ok) return { error: parsed.error };
  if (parsed.value.played_on < todayKST()) return { error: "지난 날짜예요. 끝난 경기는 '+ 경기 기록'으로 적어 주세요." };

  const supabase = await createClient();
  const { data: seasonId, error: seasonError } = await supabase.rpc("ensure_season_for", {
    p_date: parsed.value.played_on,
  });
  if (seasonError) return { error: friendlyMatchError(seasonError) };

  const { data, error } = await supabase
    .from("matches")
    .insert({ ...parsed.value, season_id: seasonId, status: "scheduled" })
    .select("id")
    .single();
  if (error) return { error: friendlyMatchError(error) };

  refresh();
  revalidatePath("/coach");
  redirect(`/coach/matches/${data.id}?new=1`);
}

export type PlanInput = {
  points: string[];
  scout: { body: string; visibility: Visibility }[];
  resourceIds: string[];
  lineup: { player_id: string; position: string | null; squad: number | null }[];
};

export async function saveMatchPlan(matchId: string, plan: PlanInput): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "경기 계획은 감독만 쓸 수 있어요." };
  const points = plan.points.map((p) => p.trim().slice(0, 200)).filter(Boolean);
  if (points.length > MAX_NEXT_FOCUS) return { error: `팀 포인트는 ${MAX_NEXT_FOCUS}개까지예요.` };
  const scout = plan.scout
    .map((s) => ({ body: s.body.trim().slice(0, 500), visibility: s.visibility === "team" ? "team" : "coach" }))
    .filter((s) => s.body);
  const positions = ["GK", "FIXO", "ALA", "PIVO"];
  const lineup = plan.lineup
    .map((l) => ({
      player_id: l.player_id,
      position: l.position && positions.includes(l.position) ? l.position : null,
      squad: l.squad && [1, 2, 3].includes(l.squad) ? l.squad : null,
    }))
    .filter((l) => l.position || l.squad);

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_match_plan", {
    p_match_id: matchId,
    p_points: points,
    p_scout: scout,
    p_resources: plan.resourceIds,
    p_lineup: lineup,
  });
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  revalidatePath("/coach");
  return { error: null };
}

/** 작전판 저장: 경기의 작전판(최대 3개)을 통째로 바꾼다 */
export async function saveTacticBoards(matchId: string, boards: Board[]): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "작전판은 감독만 쓸 수 있어요." };
  if (boards.length > MAX_BOARDS) return { error: `작전판은 ${MAX_BOARDS}개까지예요.` };
  const positions = ["GK", "FIXO", "ALA", "PIVO"];
  const pct = (v: number | null) => (v == null || !Number.isFinite(v) ? null : Math.round(Math.min(100, Math.max(0, v))));
  const clean = boards.map((b) => {
    const seen = new Set<string>();
    const players = Number.isInteger(b.players) ? Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, b.players)) : DEFAULT_PLAYERS;
    return {
      title: b.title.trim().slice(0, 20) || "기본",
      players,
      quarter: b.quarter && [1, 2, 3, 4].includes(b.quarter) ? b.quarter : null,
      formation: formationFits(b.formation, players) ? b.formation : defaultFormation(players),
      note: b.note.trim().slice(0, 500),
      visibility: b.visibility === "coach" ? "coach" : "team",
      // 공·상대·스타일: 모르는 값은 버리고 좌표는 코트 안으로
      extras: (() => {
        const e = readExtras(b.extras);
        // 인원에 안 맞는 상황 포메이션은 버린다
        const forms = Object.fromEntries(Object.entries(e.forms ?? {}).filter(([, f]) => f && formationFits(f, players)));
        return { ...e, forms };
      })(),
      spots: b.spots.slice(0, players).map((s, slot) => {
        // 같은 선수가 두 자리에 있으면 앞자리만 남긴다
        const pid = s.player_id && !seen.has(s.player_id) ? s.player_id : null;
        if (pid) seen.add(pid);
        // 함께 맡는 선수도 판 전체에서 한 번만, 10명까지
        const subs = (s.subs ?? []).filter((id) => /^[0-9a-f-]{36}$/i.test(id) && !seen.has(id) && !!seen.add(id)).slice(0, 10);
        const moves = (s.moves ?? [])
          .map((m) => ({ x: pct(m.x), y: pct(m.y), sit: situationOf(m), ...(m.chain ? { chain: true } : {}) }))
          .filter((m): m is { x: number; y: number; sit: ReturnType<typeof situationOf>; chain?: boolean } => m.x != null && m.y != null)
          .slice(0, MAX_MOVES_TOTAL);
        const firstAttack = moves.find((m) => m.sit === "attack");
        return {
          slot,
          position: positions.includes(s.position) ? s.position : slot === 0 ? "GK" : "ALA",
          player_id: pid,
          sub_player_ids: subs,
          role: s.role.trim().slice(0, 40),
          x: pct(s.x) ?? 50,
          y: pct(s.y) ?? 50,
          // 첫 움직임은 예전 칸에도 (선수 다음 경기 카드가 이걸 본다)
          arrow_x: firstAttack?.x ?? null,
          arrow_y: firstAttack?.y ?? null,
          moves,
        };
      }),
    };
  });

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_tactic_boards", { p_match_id: matchId, p_boards: clean });
  if (error) return { error: friendlyMatchError(error) };
  // 세트피스 약속 = 팀 축구 유형 약속, 인원·선수 이름은 이 경기 첫 작전판 (정현님 12/10)
  const setErr = await saveStyleSetPlays(supabase, await loadTeamStyle(), clean[0]);
  refresh(matchId);
  return { error: setErr };
}

/** 감독이 대신 참석 응답 (계정 없는 선수, 단톡방으로 답한 선수). answer=null이면 응답 지우기 */
export async function setRsvpForPlayer(matchId: string, playerId: string, answer: RsvpAnswer | null): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "감독만 대신 응답할 수 있어요." };
  const supabase = await createClient();
  // 정현님 12/10: 경기를 시작한 뒤에는 경기 전 탭 출석 체크가 실제 출석이다 (경기 중 탭에 출석 카드가 없다).
  // 출석을 먼저 바꾸고(골 기록에 있는 선수는 출전에서 못 뺀다), 되면 참석 응답도 바꾼다
  const { data: m } = await supabase.from("matches").select("status").eq("id", matchId).maybeSingle();
  if (m?.status === "finished") {
    const [{ data: att }, { data: p }] = await Promise.all([
      supabase.from("match_attendance").select("player_id, status").eq("match_id", matchId),
      supabase.from("players").select("membership").eq("id", playerId).maybeSingle(),
    ]);
    const rows = (att ?? []).filter((r) => r.player_id !== playerId).map((r) => ({ player_id: r.player_id, status: r.status }));
    // 갈게요 = 출전, 못 가요·응답 지움 = 고정 멤버는 불참, 용병은 명단에서 뺀다
    if (answer === "yes") rows.push({ player_id: playerId, status: "played" });
    else if (p?.membership !== "guest") rows.push({ player_id: playerId, status: "absent" });
    const { error: attErr } = await supabase.rpc("set_attendance", { p_match_id: matchId, p_rows: rows });
    if (attErr) return { error: friendlyMatchError(attErr) };
  }
  const { error } = answer
    ? await supabase.from("match_rsvp").upsert({ match_id: matchId, player_id: playerId, answer })
    : await supabase.from("match_rsvp").delete().eq("match_id", matchId).eq("player_id", playerId);
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  return { error: null };
}

/**
 * 시작한 경기의 출석 체크: 한 사람의 출석(출전·벤치·불참)을 바로 바꾼다 (정현님 12/10: 벤치도 출석 체크에서).
 * null = 선택 해제 → 고정 멤버는 불참, 용병은 명단에서 뺀다. 참석 응답도 맞춘다 (출전·벤치 = 갈게요, 불참 = 못 가요).
 * 골·실점 기록에 있는 선수는 출전에서 못 뺀다 (set_attendance가 막는다).
 */
export async function setAttendanceFor(matchId: string, playerId: string, status: AttendanceStatus | null): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "감독만 바꿀 수 있어요." };
  const supabase = await createClient();
  const [{ data: att }, { data: p }] = await Promise.all([
    supabase.from("match_attendance").select("player_id, status").eq("match_id", matchId),
    supabase.from("players").select("membership").eq("id", playerId).maybeSingle(),
  ]);
  const rows = (att ?? []).filter((r) => r.player_id !== playerId).map((r) => ({ player_id: r.player_id, status: r.status }));
  const guest = p?.membership === "guest";
  const next: AttendanceStatus | null = status ?? (guest ? null : "absent");
  if (next) rows.push({ player_id: playerId, status: next });
  const { error } = await supabase.rpc("set_attendance", { p_match_id: matchId, p_rows: rows });
  if (error) return { error: friendlyMatchError(error) };
  await (next
    ? supabase.from("match_rsvp").upsert({ match_id: matchId, player_id: playerId, answer: next === "absent" ? "no" : "yes" })
    : supabase.from("match_rsvp").delete().eq("match_id", matchId).eq("player_id", playerId));
  refresh(matchId);
  return { error: null };
}

/** 경기 시작: 같은 경기를 '끝난 경기 0:0'으로 바꾸고 참석 응답으로 출석을 저장한다 */
async function startMatch(supabase: Awaited<ReturnType<typeof createClient>>, matchId: string) {
  const { error } = await supabase
    .from("matches")
    .update({ status: "finished", our_score: 0, their_score: 0 })
    .eq("id", matchId)
    .eq("status", "scheduled");
  if (error) return error;
  await attendanceFromRsvp(supabase, matchId);
  // 정현님 12/11: 기본 탭은 「완료」로만 넘어간다 (시작했다고 단계를 건너뛰지 않음)
  return null;
}

/**
 * 정현님 12/11: 「경기 시작 · 기록하기」 버튼 없이 경기 중·경기 후 탭에서 바로 적는다.
 * 탭을 열기만 해서는 시작하지 않고(선수 다음 경기 카드 유지), 스코어·골/실점·복습 노트를 처음 저장할 때 시작한다.
 */
async function ensureStarted(supabase: Awaited<ReturnType<typeof createClient>>, matchId: string) {
  const { data } = await supabase.from("matches").select("status").eq("id", matchId).maybeSingle();
  if (data?.status !== "scheduled") return null;
  const error = await startMatch(supabase, matchId);
  if (!error) revalidatePath("/coach");
  return error;
}

/** 예전 「경기 시작 · 기록하기」 버튼 (화면에선 안 쓴다) */
export async function finishMatch(matchId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const error = await startMatch(supabase, matchId);
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  revalidatePath("/coach");
  // 정현님 12/10: 출석은 참석 응답으로 자동, 경기 중 탭에는 골·실점이 바로 (출석은 한 줄 요약 + 고치기)
  redirect(`/coach/matches/${matchId}?t=during`);
}

/** 경기 화면 단계: 0 출석 체크 → 1 경기 전 → 2 경기 중 → 3 경기 후 (matches.progress = 완료한 단계 수) */
const MATCH_STAGES = ["attendance", "before", "during", "after"] as const;

/** 완료한 단계 수를 올린다 (내려가지 않는다). 열이 아직 없으면(마이그레이션 전) 조용히 넘어간다 */
async function advanceProgress(supabase: Awaited<ReturnType<typeof createClient>>, matchId: string, to: number) {
  const { error } = await supabase.from("matches").update({ progress: to }).eq("id", matchId).lt("progress", to);
  return error;
}

/**
 * 「완료」: 이 단계를 끝냈다 → 다음 칩으로 바로 넘어가고, 다음에 경기 화면을 열면 그 칩부터 (정현님 12/10).
 * stage = 끝낸 단계 (0 출석 체크, 1 경기 전, 2 경기 중).
 */
export async function completeStage(matchId: string, stage: number): Promise<ActionResult> {
  if (!Number.isInteger(stage) || stage < 0 || stage > 2) return { error: "단계 값이 잘못됐어요." };
  const supabase = await createClient();
  const error = await advanceProgress(supabase, matchId, stage + 1);
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  redirect(`/coach/matches/${matchId}?t=${MATCH_STAGES[stage + 1]}`);
}

/**
 * 경기 시작 때 참석 응답으로 출석을 저장한다 (출석 화면에서 저장 버튼만 누른 것과 같다):
 * 갈게요 = 출전, 못 가요 = 불참, 답 안 한 고정 멤버 = 불참, 답 안 한 용병은 명단에서 뺀다.
 * 이미 적은 출석이 있거나 '갈게요'가 한 명도 없으면 건드리지 않는다 (그땐 경기 중 탭에 출석 폼이 펼쳐진다).
 */
async function attendanceFromRsvp(supabase: Awaited<ReturnType<typeof createClient>>, matchId: string) {
  const [{ count }, { data: rsvp }, { data: players }] = await Promise.all([
    supabase.from("match_attendance").select("player_id", { count: "exact", head: true }).eq("match_id", matchId),
    supabase.from("match_rsvp").select("player_id, answer").eq("match_id", matchId),
    supabase.from("players").select("id, membership").eq("is_active", true),
  ]);
  if (count || !rsvp?.some((r) => r.answer === "yes")) return;
  const answer = new Map(rsvp.map((r) => [r.player_id, r.answer]));
  const rows: { player_id: string; status: AttendanceStatus }[] = [];
  for (const p of players ?? []) {
    const a = answer.get(p.id);
    if (a === "yes") rows.push({ player_id: p.id, status: "played" });
    else if (p.membership === "regular") rows.push({ player_id: p.id, status: "absent" });
  }
  // 보관된 선수가 '갈게요'라고 했으면 그대로 출전
  for (const r of rsvp) if (r.answer === "yes" && !rows.some((x) => x.player_id === r.player_id)) rows.push({ player_id: r.player_id, status: "played" });
  // 실패해도 경기 시작은 된다 (경기 중 탭에 출석 폼이 펼쳐진다)
  await supabase.rpc("set_attendance", { p_match_id: matchId, p_rows: rows });
}

// ---------------------------------------------------------------------------
// 선수별 요구 사항 (정현님 12/10: 감독이 경기 전에 선수 한 명 한 명에게)
// ---------------------------------------------------------------------------
/** 이 경기 요구 사항을 통째로 맞춘다: 적은 줄은 저장, 비운 줄은 지운다 (감독만, RLS) */
export async function saveRequests(matchId: string, rows: { player_id: string; body: string }[]): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "요구 사항은 감독만 적을 수 있어요." };
  const clean = rows
    .map((r) => ({ player_id: r.player_id, body: String(r.body ?? "").trim().slice(0, 300) }))
    .filter((r) => r.player_id);
  const keep = clean.filter((r) => r.body);
  const drop = clean.filter((r) => !r.body).map((r) => r.player_id);
  const supabase = await createClient();
  if (keep.length) {
    const { error } = await supabase
      .from("match_requests")
      .upsert(keep.map((r) => ({ match_id: matchId, player_id: r.player_id, body: r.body, updated_at: new Date().toISOString() })));
    if (error) return { error: friendlyMatchError(error) };
  }
  if (drop.length) {
    const { error } = await supabase.from("match_requests").delete().eq("match_id", matchId).in("player_id", drop);
    if (error) return { error: friendlyMatchError(error) };
  }
  refresh(matchId);
  revalidatePath("/me");
  return { error: null };
}

/**
 * 경기 후 감독이 선수마다 적는 한 마디 (정현님 12/11). match_notes kind 'player' (감독만 공개, 원래 있던 칸).
 * 선수는 경기 소감 화면(my_match)에서 자기 것만 본다. 비우면 지운다.
 */
export async function saveCoachMessages(matchId: string, rows: { player_id: string; body: string }[]): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: "한 마디는 감독만 적을 수 있어요." };
  const clean = rows
    .map((r) => ({ player_id: r.player_id, body: String(r.body ?? "").trim().slice(0, 500) }))
    .filter((r) => r.player_id);
  const supabase = await createClient();
  const ids = clean.map((r) => r.player_id);
  if (ids.length) {
    const { error } = await supabase.from("match_notes").delete().eq("match_id", matchId).eq("kind", "player").in("player_id", ids);
    if (error) return { error: friendlyMatchError(error) };
  }
  const keep = clean.filter((r) => r.body);
  if (keep.length) {
    const { error } = await supabase
      .from("match_notes")
      .insert(keep.map((r) => ({ match_id: matchId, kind: "player", player_id: r.player_id, body: r.body, visibility: "coach" })));
    if (error) return { error: friendlyMatchError(error) };
  }
  refresh(matchId);
  revalidatePath(`/me/m/${matchId}`);
  return { error: null };
}
