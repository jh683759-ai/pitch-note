"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { namesFor, stylePlays } from "@/lib/set-play-board";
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
  // 1단계 출석부터 바로
  redirect(`/coach/matches/${data.id}/attendance?new=1`);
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
  const isFor = input.side === "for";
  const { error } = await supabase.rpc("save_goal_event", {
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

  refresh(matchId);
  if (next === "stay") return { error: null };
  if (next === "another") redirect(`/coach/matches/${matchId}/events/new?side=${input.side}&saved=1`);
  redirect(`/coach/matches/${matchId}`);
}

export async function deleteGoalEvent(matchId: string, eventId: string): Promise<ActionResult> {
  if ((await getRole()) !== "coach") return { error: COACH_ONLY_DELETE };
  const supabase = await createClient();
  const { error } = await supabase.from("goal_events").delete().eq("id", eventId).eq("match_id", matchId);
  if (error) return { error: friendlyMatchError(error) };
  refresh(matchId);
  redirect(`/coach/matches/${matchId}?deleted=1`);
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
  const setErr = await saveStyleSetPlays(supabase, clean[0]);
  refresh(matchId);
  return { error: setErr };
}

/**
 * 세트피스 약속 = 첫 작전판의 축구 유형 약속 (정현님 12/10: 손으로 고치지 않는다).
 * 선수 화면(내 기록·경기 전)이 set_plays를 읽으니 작전판을 저장할 때 같이 바꾼다.
 * 판은 약속 번호·인원·선수 이름만 저장하고 그림은 읽을 때 코드로 다시 그린다 (loadSetPlays).
 * 유형을 안 골랐으면 그대로 둔다.
 */
async function saveStyleSetPlays(
  supabase: Awaited<ReturnType<typeof createClient>>,
  board: { players: number; extras: { style?: string | null }; spots: { position: string; player_id: string | null }[] } | undefined,
): Promise<string | null> {
  const style = board?.extras.style;
  const plays = stylePlays(style, board?.players ?? DEFAULT_PLAYERS);
  if (!board || !style || !plays.length) return null;
  const ids = board.spots.map((s) => s.player_id).filter((x): x is string => !!x);
  const { data: people } = ids.length ? await supabase.from("players").select("id, name").in("id", ids) : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.name]));
  const spots = board.spots.map((s) => ({ position: s.position, name: (s.player_id && name.get(s.player_id)) || null }));
  const { error } = await supabase.rpc("save_set_plays", {
    p_plays: plays.map((p, i) => ({
      situation: p.situation,
      side: p.side,
      title: p.title,
      steps: p.steps,
      board: { tpl: style, i, players: board.players, names: namesFor(p.board.labels, spots) },
    })),
  });
  return error ? "작전판은 저장했지만 세트피스 약속은 저장하지 못했어요. 다시 저장해 주세요." : null;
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

/** 경기가 끝나면 같은 경기를 '끝난 경기 0:0'으로 바꾸고 출석부터 적는다 */
export async function finishMatch(matchId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("matches")
    .update({ status: "finished", our_score: 0, their_score: 0 })
    .eq("id", matchId)
    .eq("status", "scheduled");
  if (error) return { error: friendlyMatchError(error) };
  await attendanceFromRsvp(supabase, matchId);
  refresh(matchId);
  revalidatePath("/coach");
  // 정현님 12/10: 출석은 참석 응답으로 자동, 경기 중 탭에는 골·실점이 바로 (출석은 한 줄 요약 + 고치기)
  redirect(`/coach/matches/${matchId}?t=during`);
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
