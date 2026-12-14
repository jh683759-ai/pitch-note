import Link from "next/link";
import { dDayLabel, formatKickoff, formatMatchDate, matchTypeLabel, resultOf } from "@/lib/matches";
import { loadMatch, nameMap, type EventWithDetails } from "../load";
import { BackLink } from "../ui";
import { ScoreEditor } from "./score-editor";
import { siteUrl } from "@/lib/site";
import { CopyButton } from "../../share/share-controls";
import { getRole, staffNames } from "@/lib/role";
import { BeforeStage } from "./before-stage";
import { InlineEvent, InlineNotes } from "./during-record";
import { AttendanceStage } from "./attendance-stage";
import { StageDone } from "./stage-done";
import { PlayerRequests } from "./player-requests";
import { CancelEvent } from "./cancel-event";
import { PlayerMessages } from "./player-messages";

export const metadata = { title: "경기 · pitch-note" };

// 정현님 12/10: 출석 체크를 맨 앞 칩으로. 완료를 누르면 다음 칩, 다음에 열면 그 칩부터 (matches.progress)
const STAGES = [
  { key: "attendance", label: "출석 체크" },
  { key: "before", label: "경기 전" },
  { key: "during", label: "경기 중" },
  { key: "after", label: "경기 후" },
] as const;
type Stage = (typeof STAGES)[number]["key"];

/** 경기 하나 = 화면 하나. 경기 전(출석 체크·포인트·작전판) → 경기 중(출석·골·실점) → 경기 후(메모·MVP·공유). */
export default async function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string; t?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const isNew = sp.new === "1";
  const [{ match, roster, events, tags, notes }, role, staff] = await Promise.all([loadMatch(id), getRole(), staffNames()]);
  const isCoach = role === "coach";
  const scheduled = match.status === "scheduled";
  const site = await siteUrl();

  const names = nameMap(roster.map((r) => r.player));
  // 코트 위 4명은 누른 순서가 아니라 명단 순서(등번호)로 보여줘야 골마다 비교하기 쉽다
  const rosterOrder = new Map(roster.map((r, i) => [r.player.id, i]));
  const tagLabel = new Map(tags.map((t) => [t.id, t.label]));
  const played = roster.filter((r) => r.status === "played");
  const goalsLogged = events.filter((e) => e.side === "for").length;
  const concedesLogged = events.length - goalsLogged;
  const missingFor = Math.max((match.our_score ?? 0) - goalsLogged, 0);
  const missingAgainst = Math.max((match.their_score ?? 0) - concedesLogged, 0);
  const review = notes.filter((n) => n.kind === "good" || n.kind === "improve");
  const focus = notes.filter((n) => n.kind === "next_focus");

  // 지금 해야 할 단계 하나만 강조한다
  // 기록원은 3단계(메모)가 없다. 메모·MVP는 감독이 쓴다.
  const step = played.length === 0 ? 1 : missingFor + missingAgainst > 0 ? 2 : isCoach && review.length + focus.length === 0 ? 3 : 0;
  // 지금 단계 = 완료한 단계 다음 칩 (progress). 열이 아직 없으면(마이그레이션 전) 예전처럼: 경기 전이면 '전', 기록이 남았으면 '중', 다 적었으면 '후'.
  const progress = typeof match.progress === "number" ? Math.min(3, Math.max(0, match.progress)) : null;
  const auto: Stage =
    progress != null ? STAGES[progress].key : scheduled ? "before" : step === 1 || step === 2 ? "during" : "after";
  const stageIdx = (k: Stage) => STAGES.findIndex((x) => x.key === k);
  const done = (k: Stage) => progress != null && progress > stageIdx(k);
  const stage: Stage = STAGES.some((x) => x.key === sp.t) ? (sp.t as Stage) : auto;
  const kickoff = formatKickoff(match.kickoff_time);
  const createdBy = match.created_by ? staff.get(match.created_by) : null;
  const updatedBy = match.updated_by ? staff.get(match.updated_by) : null;
  const result = resultOf(match.our_score, match.their_score, played.length);

  return (
    // 경기 전 계획을 고치면 아래에 저장 버튼이 붙으니 그만큼 비워 둔다
    <main className={`pt-6 ${stage === "before" && isCoach ? "pb-28" : "pb-10"}`}>
      <BackLink href="/coach/matches">경기 목록</BackLink>
      <div className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {scheduled && <p className="text-sm font-semibold text-pitch">다음 경기 · {dDayLabel(match.played_on)}</p>}
          <h1 className="truncate text-2xl font-bold">vs {match.opponent}</h1>
          <p className="mt-1 text-sm text-muted">
            {formatMatchDate(match.played_on)}
            {kickoff ? ` ${kickoff}` : ""} · {matchTypeLabel(match.match_type)}
            {match.venue ? ` · ${match.venue}` : ""}
          </p>
          {(createdBy || updatedBy) && (
            <p className="mt-0.5 text-xs text-muted">
              {createdBy ? `기록 ${createdBy}` : ""}
              {updatedBy && updatedBy !== createdBy ? `${createdBy ? " · " : ""}마지막 수정 ${updatedBy}` : ""}
            </p>
          )}
        </div>
        <Link href={`/coach/matches/${id}/edit`} className="shrink-0 py-1 text-sm text-muted">
          수정
        </Link>
      </div>

      <StageTabs id={id} stage={stage} auto={auto} />
      {isNew && (
        <p className="mt-3 rounded-xl bg-pitch-soft px-4 py-3 text-sm text-pitch">
          {scheduled ? "다음 경기를 만들었어요." : "경기를 만들었어요."} 출석 체크부터 하고 완료를 누르면 다음 단계로 넘어가요.
        </p>
      )}

      {stage === "attendance" && (
        <>
          <AttendanceStage match={match} isCoach={isCoach} site={site} />
          <StageDone matchId={id} stage={0} done={done("attendance")} />
        </>
      )}

      {stage === "before" && (
        <>
          <BeforeStage match={match} notes={notes} isCoach={isCoach} />
          {isCoach && <PlayerRequests matchId={id} />}
          {/* 정현님 12/11: 세트피스 약속·워밍업·조심할 선수(컨디션 체크) 카드는 뺌 */}
          <StageDone matchId={id} stage={1} done={done("before")} />
        </>
      )}

      {/* 정현님 12/11: 시작 버튼 없이 날짜 상관없이 바로 적는다. 처음 저장할 때 경기가 시작된다 (ensureStarted) */}
      {stage === "during" && (
        <>
          <ScoreEditor matchId={id} our={match.our_score ?? 0} their={match.their_score ?? 0} result={result} />

          {/* 정현님 12/10: 다른 화면으로 넘어가지 않게 다 펼쳐 둔다. 출석은 맨 앞 '출석 체크' 칩에서 (경기 시작 때 자동 저장) */}
          <Step n={1} title="골 · 실점" active={step === 2}>
            <InlineEvent matchId={id} />
            {(missingFor > 0 || missingAgainst > 0) && played.length > 0 && (
              <p className="mt-3 text-xs text-danger">
                스코어보다 기록이 적어요:{missingFor > 0 ? ` 우리 골 ${missingFor}개` : ""}
                {missingAgainst > 0 ? ` 실점 ${missingAgainst}개` : ""}. 기억 안 나면 그냥 두셔도 돼요.
              </p>
            )}
            {events.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold">적은 기록 {events.length}개</h3>
                {/* 정현님 12/11: 쿼터별로 묶어 보여 준다 (쿼터를 안 적은 예전 기록은 맨 끝) */}
                {byQuarter(events).map(([q, list]) => (
                  <div key={q ?? "none"} className="mt-2">
                    {(q != null || byQuarter(events).length > 1) && (
                      <p className="text-xs font-semibold text-muted">
                        {q != null ? `${q}쿼터` : "쿼터 안 적음"} · {list.filter((e) => e.side === "for").length}:{list.filter((e) => e.side !== "for").length}
                      </p>
                    )}
                    <ol className="mt-1 divide-y divide-line">
                      {list.map((e) => (
                        <EventRow key={e.id} e={e} matchId={id} names={names} order={rosterOrder} tagLabel={tagLabel} canCancel={isCoach} />
                      ))}
                    </ol>
                  </div>
                ))}
              </>
            )}
          </Step>

          <StageDone matchId={id} stage={2} done={done("during")} />
        </>
      )}

      {stage === "after" && (
        <>
          {step === 0 && (
            <div className="mt-4 rounded-xl bg-pitch-soft px-4 py-3">
              <p className="text-sm font-medium text-pitch">기록 완료. 수고하셨어요!</p>
              {!isCoach ? (
                <p className="mt-1 text-xs text-muted">복습 노트와 MVP는 감독이 정리해서 선수들에게 공유해요.</p>
              ) : (
                // 정현님 12/10: 선수는 계정으로. 로그인하면 이 경기 화면(감독 리뷰 + 내 노트)으로 바로 간다
                <div className="mt-2 space-y-1">
                  <CopyButton text={`${site}/me/m/${id}`} label="단톡방용 경기 링크 복사" className="btn-primary min-h-10 w-full text-sm" />
                  <p className="text-xs text-muted">선수는 로그인해서 감독 복습 노트를 보고 내 노트를 써요. 가입 안 한 선수는 홈의 선수 가입 링크부터.</p>
                </div>
              )}
              {isCoach && <p className="mt-2 text-xs text-muted">선수 경기 소감 화면에 복습 노트·MVP·쿼터별 기록이 보여요. 로그인 없는 링크는 경기 결과만.</p>}
            </div>
          )}

          {/* 3. 메모: 감독은 폼째 펼쳐 둔다 (정현님 12/10), 기록원은 읽기만 */}
          {isCoach ? (
            <Step n={1} title="복습 노트 · MVP" active={step === 3}>
              <InlineNotes matchId={id} />
              <PlayerMessages matchId={id} />
            </Step>
          ) : (
          <Step
            n={1}
            title="복습 노트"
            active={step === 3}
          >
            {match.mvp_player_id && (
              <p className="mb-2 text-sm">
                <span className="mr-2 rounded-full bg-pitch-soft px-2 py-0.5 text-xs font-semibold text-pitch">MVP</span>
                {names.get(match.mvp_player_id) ?? "?"}
              </p>
            )}
            {!isCoach && review.length + focus.length === 0 ? (
              <p className="text-sm text-muted">복습 노트와 MVP는 감독이 써요.</p>
            ) : review.length + focus.length === 0 ? (
              <p className="text-sm text-muted">잘된 점 한 줄, 안된 점 한 줄, 다음에 개선할 부분 1~3개면 충분해요.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {review.map((n) => (
                  <li key={n.id} className="flex gap-2">
                    <span className="shrink-0 text-muted">{n.kind === "good" ? "잘된 점" : "안된 점"}</span>
                    <span className="line-clamp-2 flex-1">{n.body}</span>
                    <Visibility v={n.visibility} />
                  </li>
                ))}
                {focus.map((n, i) => (
                  <li key={n.id} className="flex gap-2">
                    <span className="shrink-0 font-semibold text-pitch">포인트 {i + 1}</span>
                    <span className="flex-1">{n.body}</span>
                    <Visibility v={n.visibility} />
                  </li>
                ))}
              </ul>
            )}
          </Step>
          )}

        </>
      )}
    </main>
  );
}

function StageTabs({ id, stage, auto }: { id: string; stage: Stage; auto: Stage }) {
  return (
    <nav aria-label="경기 단계" className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-line/60 p-1">
      {STAGES.map((x) => (
        <Link
          key={x.key}
          href={x.key === auto ? `/coach/matches/${id}` : `/coach/matches/${id}?t=${x.key}`}
          replace
          aria-current={x.key === stage ? "page" : undefined}
          className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm ${
            x.key === stage ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted"
          }`}
        >
          {x.label}
          {x.key === auto && x.key !== stage && <span aria-label="지금 단계" className="h-1.5 w-1.5 rounded-full bg-pitch" />}
        </Link>
      ))}
    </nav>
  );
}

function Step({
  n,
  title,
  active,
  href,
  cta,
  children,
}: {
  n: number;
  title: string;
  active: boolean;
  href?: string;
  cta?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`card mt-4 p-4 ${active ? "border-pitch ring-1 ring-pitch/30" : ""}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${active ? "bg-pitch text-white dark:text-black" : "bg-line"}`}
          >
            {n}
          </span>
          {title}
        </h2>
        {href && (
          <Link href={href} className={`min-h-10 content-center px-1 text-sm ${active ? "font-semibold text-pitch" : "text-muted"}`}>
            {cta} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function EventRow({
  e,
  matchId,
  names,
  order,
  tagLabel,
  canCancel = false,
}: {
  canCancel?: boolean;
  e: EventWithDetails;
  matchId: string;
  names: Map<string, string>;
  order: Map<string, number>;
  tagLabel: Map<number, string>;
}) {
  const n = (id: string | null) => (id ? (names.get(id) ?? "?") : null);
  const isFor = e.side === "for";
  const who = isFor
    ? e.is_own_goal
      ? "상대 자책골"
      : `${n(e.scorer_id) ?? "득점자 미입력"}${e.assist_id ? ` ← ${n(e.assist_id)}` : ""}`
    : e.is_own_goal
      ? "우리 자책골"
      : "실점";
  const tagsText = e.tagIds
    .map((t) => tagLabel.get(t))
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="flex items-center gap-1">
      <Link href={`/coach/matches/${matchId}/events/${e.id}`} className="flex min-w-0 flex-1 gap-3 py-2.5">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            isFor ? "bg-pitch-soft text-pitch" : "bg-danger/10 text-danger"
          }`}
        >
          {e.seq}
        </span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-medium">
            {who}
            {tagsText && <span className="font-normal text-muted"> · {tagsText}</span>}
          </span>
          <span className="block truncate text-xs text-muted">
            {e.onCourt.length
              ? `코트 위 ${[...e.onCourt]
                  .sort((a, b) => (order.get(a) ?? 99) - (order.get(b) ?? 99))
                  .map((id) => n(id))
                  .join(" ")}`
              : "코트 위 미입력"}
            {e.goalkeeper_id ? ` · GK ${n(e.goalkeeper_id)}` : ""}
          </span>
        </span>
      </Link>
      {/* 정현님 12/11: 노골 판정 등 → 바로 취소 (스코어도 1 내림) */}
      {canCancel && <CancelEvent matchId={matchId} eventId={e.id} label={isFor ? "골" : "실점"} />}
    </li>
  );
}

function Visibility({ v }: { v: string }) {
  return <span className={`shrink-0 text-xs ${v === "team" ? "text-pitch" : "text-muted"}`}>{v === "team" ? "팀 공개" : "감독만"}</span>;
}

/** 기록을 쿼터별로 (1쿼터부터, 쿼터 없는 기록은 맨 끝). 쿼터 안에서는 적은 순서 그대로 */
function byQuarter(events: EventWithDetails[]): [number | null, EventWithDetails[]][] {
  const m = new Map<number | null, EventWithDetails[]>();
  for (const e of events) {
    const q = e.period ?? null;
    m.set(q, [...(m.get(q) ?? []), e]);
  }
  return [...m.entries()].sort(([a], [b]) => (a ?? 99) - (b ?? 99));
}
