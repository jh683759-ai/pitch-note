import Link from "next/link";
import { ReviewNote } from "@/components/review-note";
import { RecoveryCard } from "@/components/recovery-card";
import { WarmupCard } from "@/components/warmup-card";
import { createClient } from "@/lib/supabase/server";
import { formatMatchDate, todayKST } from "@/lib/matches";
import {
  absentStreak,
  bestAndWorst,
  mergeSeasons,
  repeatedCauses,
  seasonRecord,
  sortNewestFirst,
  topGoalType,
  TREND_MATCHES,
  type Combo,
  type FinishedMatch,
} from "@/lib/dashboard";
import { sharePath, siteUrl } from "@/lib/site";
import { CopyButton, ShareLinkControls } from "./share/share-controls";
import { getRole } from "@/lib/role";
import { loadTeamPlayers, loadTeamStyle } from "@/lib/team";
import { coachStyle } from "@/lib/tactics";
import { loadUpcoming, UpcomingStrip } from "./upcoming-strip";
import { loadTrainings } from "@/lib/team-training-data";
import { drill } from "@/lib/team-training";

export const metadata = { title: "홈 · pitch-note" };

// 감독 홈: 지금 상황과 다음 할 일만. 숫자는 표본이 충분할 때만 보인다.
export default async function CoachHome() {
  const supabase = await createClient();
  const isCoach = (await getRole()) === "coach";
  const [matchesRes, summaryRes, playersRes, shareRes, pendingRes, upcoming] = await Promise.all([
    supabase
      .from("matches")
      .select("id, played_on, created_at, opponent, our_score, their_score, season_id, status, match_notes(kind, body, sort_order, player_id)")
      .eq("status", "finished")
      .order("played_on", { ascending: false })
      .limit(200),
    supabase.from("match_summary").select("match_id, players_played, events_missing"),
    supabase.from("players").select("id, name, jersey_number, is_active, membership"),
    supabase.from("share_links").select("token").is("revoked_at", null).order("created_at", { ascending: false }).limit(1),
    // 감독만 보인다 (RLS). 기록원은 0명으로 나온다.
    supabase.from("members").select("user_id", { count: "exact", head: true }).eq("status", "pending"),
    loadUpcoming(),
  ]);
  // 12/11 정현님: AI '오늘의 질문'(감독 노트 GuideCard)은 일단 뺀다. 대신 경기 복습 노트 (코드·coach_reflections는 그대로)
  const pendingCount = isCoach ? (pendingRes.count ?? 0) : 0;
  // 정현님 12/11: 홈에는 짧은 카드만, 누르면 유형 페이지(고르기·시뮬레이션·세트피스)
  const teamStyleCard = isCoach ? <TeamStyleLink styleId={await loadTeamStyle()} players={await loadTeamPlayers()} /> : null;
  // 정현님 12/31: 모이는 날 팀 훈련 (전·중·후 고르기)
  const trainingCard = isCoach ? <TrainingLink /> : null;
  for (const r of [matchesRes, summaryRes, playersRes, shareRes]) {
    if (r.error) return <p className="mt-8 text-danger">홈을 불러오지 못했어요: {r.error.message}</p>;
  }

  const all = sortNewestFirst(
    (matchesRes.data ?? []).map((m) => ({ ...m, our_score: m.our_score ?? 0, their_score: m.their_score ?? 0 })),
  );
  const players = playersRes.data ?? [];
  const name = new Map(players.map((p) => [p.id, p.name]));
  const shareToken = shareRes.data?.[0]?.token ?? null;
  const site = await siteUrl();
  const shareUrl = shareToken ? `${site}${sharePath(shareToken)}` : null;

  if (all.length === 0) {
    return (
      <main className="space-y-3 pt-4">
        <Today />
        <UpcomingStrip isCoach={isCoach}>{upcoming?.points.length ? <Points points={upcoming.points} note="이번 경기 계획" /> : null}</UpcomingStrip>
        {teamStyleCard}
        {trainingCard}

      {/* 정현님 12/15: 경기 전 워밍업·경기 후 몸 관리, 늘 보이고 기본 접힘 */}
      <WarmupCard />
      <RecoveryCard />
        <WarmupCard />
        <RecoveryCard />
        <div className="card p-6 text-center">
          <p className="font-medium">첫 경기를 기록하면 여기에 지금 상황과 다음 할 일이 떠요</p>
          <p className="mt-1 text-sm text-muted">경기 후 5분이면 돼요. 출석 → 골·실점 → 복습 노트 순서예요.</p>
          <Link href="/coach/matches/new" className="btn-primary mt-4">
            + 경기 기록
          </Link>
        </div>
        {isCoach && <SettingsList pending={pendingCount} shareUrl={shareUrl} site={site} />}
      </main>
    );
  }

  const latest = all[0];
  // 정현님 12/11: 일단 시즌으로 나누지 않고 전체 경기 기록 (DB 시즌 구조는 그대로)
  const recordMatches: FinishedMatch[] = all;
  const recentIds = all.map((m) => m.id);
  const summary = new Map((summaryRes.data ?? []).map((s) => [s.match_id, s]));

  const [attendanceRes, tagRes, lineupRes, pairRes] = await Promise.all([
    supabase.from("match_attendance").select("match_id, player_id, status").in("match_id", recentIds.slice(0, 3)),
    supabase.from("tag_counts").select("match_id, kind, label, events, season_id"),
    supabase.from("lineup_goal_diff").select("*"),
    supabase.from("pair_goal_diff").select("*"),
  ]);

  // --- 다음 할 일 ------------------------------------------------------------
  const latestSummary = summary.get(latest.id);
  // 감독이 쓴 메모만 (선수 소감은 player_id가 있다)
  const latestNotes = [...(latest.match_notes ?? [])].filter((n) => !n.player_id).sort((a, b) => a.sort_order - b.sort_order);
  const focus = latestNotes.filter((n) => n.kind === "next_focus").map((n) => n.body);
  const about = `${formatMatchDate(latest.played_on)} ${latest.opponent}전`;
  // 출석·경기 포인트가 비어 있다는 안내는 홈에 띄우지 않는다 (경기 화면 안에서만 챙긴다)
  const todo: Todo | null =
    Number(latestSummary?.events_missing ?? 0) > 0
      ? {
          about,
          text: `골·실점 기록이 ${latestSummary?.events_missing}개 남았어요`,
          href: `/coach/matches/${latest.id}`,
          cta: "이어서 기록하기",
        }
      : null;

  // --- 신호 (켜질 때만) -------------------------------------------------------
  const absent = absentStreak(recentIds, attendanceRes.data ?? [], players);
  const causes = repeatedCauses(recentIds, tagRes.data ?? []);

  // --- 경기 기록 (전체) ---------------------------------------------------------------
  const record = seasonRecord(recordMatches);
  const trend = recordMatches.slice(0, TREND_MATCHES).reverse();
  const goalType = topGoalType(tagRes.data ?? []);

  // --- 조합 (4명 조합이 표본이 모자라면 두 명 조합) ---------------------------
  const lineups: Combo[] = mergeSeasons((lineupRes.data ?? []).map((r) => ({
    ids: r.player_ids ?? [],
    goals_for: Number(r.goals_for ?? 0),
    goals_against: Number(r.goals_against ?? 0),
    goal_diff: Number(r.goal_diff ?? 0),
    events: Number(r.events ?? 0),
  })));
  const pairs: Combo[] = mergeSeasons((pairRes.data ?? []).map((r) => ({
    ids: [r.player_a, r.player_b].filter((x): x is string => !!x),
    goals_for: Number(r.goals_for ?? 0),
    goals_against: Number(r.goals_against ?? 0),
    goal_diff: Number(r.goal_diff ?? 0),
    events: Number(r.events ?? 0),
  })));
  const lineupPick = bestAndWorst(lineups);
  const combo = lineupPick ? { kind: "4명 조합", ...lineupPick } : (() => {
    const p = bestAndWorst(pairs);
    return p ? { kind: "두 명 조합", ...p } : null;
  })();
  const comboNames = (c: Combo) => c.ids.map((id) => name.get(id) ?? "?").join(" · ");

  return (
    <main className="space-y-3 pt-4">
      <Today />

      {/* 1. 지금 할 일: 화면에서 가장 눈에 띄는 것은 이것 하나 */}
      <TodoCard todo={todo} />

      {/* 0. 다가오는 경기 + 그 경기에 가져갈 포인트 */}
      <UpcomingStrip isCoach={isCoach}>
        {upcoming?.points.length ? (
          <Points points={upcoming.points} note="이번 경기 계획" />
        ) : focus.length > 0 ? (
          <Points points={focus} note={`${formatMatchDate(latest.played_on)} ${latest.opponent}전에서 정한 것${upcoming && isCoach ? " · 계획에서 가져올 수 있어요" : ""}`} />
        ) : null}
      </UpcomingStrip>

      {/* 우리 팀 축구 유형 + 시뮬레이션 (정현님 12/10: 유형은 홈에서 팀에 하나) */}
      {teamStyleCard}
      {trainingCard}

      {/* 2. 신호: 켜진 것만. 없으면 조용히 한 줄 */}
      {absent.length + causes.length > 0 ? (
        <section className="space-y-2">
          {absent.length > 0 && (
            <Signal title="2경기 연속 불참" action="안부 한 번 물어보세요">
              {absent.map((p) => p.name).join(", ")}
            </Signal>
          )}
          {causes.map((c) => (
            <Signal key={c.label} title={`반복되는 실점: ${c.label}`} action="다음 훈련 주제로 하나 정해보세요">
              최근 {c.window}경기 중 {c.matches}경기에서 나왔어요 (실점 {c.events}개)
            </Signal>
          ))}
        </section>
      ) : null /* 정현님 12/11: '챙길 신호 없어요' 줄은 뺀다 */}

      {/* 경기 복습 노트: 지난 경기 잘된 점·안된 점·다음에 개선할 부분 (12/11, AI 질문 대신) */}
      {isCoach && <ReviewNote about={about} href="/coach/notes" notes={latestNotes} />}

      {/* 3. 경기 기록 (시즌 구분 없이) */}
      <section className="card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">경기 기록</h2>
          <Link href="/coach/stats" className="text-sm text-muted">
            통계 ›
          </Link>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="flex gap-1.5 tabular-nums">
            <RecordChip n={record.w} label="승" tone="win" />
            <RecordChip n={record.d} label="무" tone="draw" />
            <RecordChip n={record.l} label="패" tone="loss" />
          </div>
          <div className="text-right tabular-nums">
            <p className="text-2xl font-bold">
              {record.gf}:{record.ga}
            </p>
            <p className="text-xs text-muted">
              득실 {record.gf - record.ga > 0 ? "+" : ""}
              {record.gf - record.ga}
            </p>
          </div>
        </div>
        {trend.length >= 2 && (
          <div className="mt-4 flex items-center gap-2">
            <span className="shrink-0 text-[11px] text-muted">최근</span>
            <span className="flex flex-wrap gap-1">
              {trend.map((m) => {
                const r = m.our_score > m.their_score ? "win" : m.our_score < m.their_score ? "loss" : "draw";
                return (
                  <Link
                    key={m.id}
                    href={`/coach/matches/${m.id}`}
                    title={`${formatMatchDate(m.played_on)} ${m.opponent} ${m.our_score}:${m.their_score}`}
                    aria-label={`${formatMatchDate(m.played_on)} ${m.opponent} ${m.our_score}:${m.their_score}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold text-white ${FORM_BG[r]}`}
                  >
                    {r === "win" ? "승" : r === "loss" ? "패" : "무"}
                  </Link>
                );
              })}
            </span>
            <span className="shrink-0 text-[11px] text-muted">→ 최근</span>
          </div>
        )}
        {goalType && (
          <p className="mt-3 text-sm">
            가장 많이 넣은 방식은 <b>{goalType.label}</b>
            <span className="text-muted">
              {" "}
              ({goalType.total}골 중 {goalType.events}골)
            </span>
          </p>
        )}
      </section>

      {/* 4. 조합: 3번 이상 함께 뛴 것만 */}
      {combo && (
        <section className="card p-4">
          <h2 className="font-semibold">코트 위 {combo.kind}</h2>
          <p className="text-xs text-muted">골·실점 순간 함께 있던 횟수가 3번 이상인 조합만 봐요</p>
          <ComboRow label="잘 맞는" tone="pitch" names={comboNames(combo.best)} c={combo.best} />
          {combo.worst && <ComboRow label="흔들리는" tone="danger" names={comboNames(combo.worst)} c={combo.worst} />}
        </section>
      )}

      {isCoach && <SettingsList pending={pendingCount} shareUrl={shareUrl} site={site} />}
    </main>
  );
}

type Todo = { about: string; text: string; href: string; cta: string };
function TodoCard({ todo }: { todo: Todo | null }) {
  if (!todo) return null;
  return (
    <section className="rounded-2xl bg-pitch p-4 text-white dark:text-black">
      <p className="text-xs font-medium opacity-75">지금 할 일 · {todo.about}</p>
      <p className="mt-1 text-[17px] leading-snug font-bold">{todo.text}</p>
      <Link
        href={todo.href}
        className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-pitch dark:bg-background"
      >
        {todo.cta}
      </Link>
    </section>
  );
}

function Points({ points, note }: { points: string[]; note: string }) {
  return (
    <>
      <h2 className="text-xs font-semibold text-pitch">경기 포인트</h2>
      <ol className="mt-1.5 space-y-1">
        {points.map((f, i) => (
          <li key={i} className="flex gap-2 font-medium">
            <span className="text-pitch tabular-nums">{i + 1}</span>
            <span>{f}</span>
          </li>
        ))}
      </ol>
      <p className="mt-1.5 text-xs text-muted">{note}</p>
    </>
  );
}

/** 오늘 날짜 한 줄. 탭 이름과 겹치는 '홈' 제목 대신. */
function Today() {
  return <p className="px-1 text-[13px] text-muted">{formatMatchDate(todayKST())}</p>;
}

const FORM_BG = { win: "bg-pitch dark:text-black", draw: "bg-muted", loss: "bg-danger" } as const;

function RecordChip({ n, label, tone }: { n: number; label: string; tone: "win" | "draw" | "loss" }) {
  const cls = {
    win: "bg-pitch-soft text-pitch",
    draw: "bg-background text-foreground",
    loss: "bg-danger/10 text-danger",
  }[tone];
  return (
    <span className={`min-w-11 rounded-lg px-2.5 py-1 text-center ${cls}`}>
      <b className="block text-xl leading-tight">{n}</b>
      <span className="text-[11px]">{label}</span>
    </span>
  );
}

/** 한 번 설정하면 끝나는 것들은 목록 두 줄로. 승인 대기가 있을 때만 눈에 띄게. */
function SettingsList({ pending, shareUrl, site }: { pending: number; shareUrl: string | null; site: string }) {
  return (
    <section className="card divide-y divide-line">
      {/* 정현님 12/10: 선수는 계정으로 (다음 경기 작전판·세트피스·이름 넣은 시뮬레이션은 내 기록에서만 보인다) */}
      <div className="space-y-2 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex-1">선수 가입 링크</span>
          <CopyButton text={`${site}/signup`} label="복사" className="btn-ghost min-h-10 px-3 text-sm" />
        </div>
        <p className="text-xs text-muted">
          단톡방에 보내면 선수가 가입 신청 → 팀원 관리에서 승인. 그다음부터 내 기록에서 다음 경기 작전판·세트피스·시뮬레이션을 보고 참가 응답을 눌러요.
        </p>
      </div>
      <Link href="/coach/team" className="flex min-h-12 items-center gap-3 px-4">
        <span className="flex-1">팀원 관리</span>
        <span className={`text-sm ${pending > 0 ? "font-semibold text-pitch" : "text-muted"}`}>
          {pending > 0 ? `승인 대기 ${pending}명 ›` : "›"}
        </span>
      </Link>
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
          <span className="flex-1">로그인 없이 보는 링크 (경기 결과만)</span>
          <span className={`text-sm ${shareUrl ? "text-muted" : "font-semibold text-pitch"}`}>
            {shareUrl ? "복사·관리" : "만들기"} <span className="inline-block transition group-open:rotate-90">›</span>
          </span>
        </summary>
        <div className="px-4 pb-4">
          <p className="mb-3 text-xs text-muted">
            가입 안 한 사람에게 보낼 때만. 경기 결과, MVP, &lsquo;팀 공개&rsquo; 복습 노트, 다음 경기 포인트, 선수별 기록만 보여요. 작전판·세트피스는 안 보여요.
          </p>
          <ShareLinkControls url={shareUrl} />
        </div>
      </details>
    </section>
  );
}

function Signal({ title, action, children }: { title: string; action: string; children: React.ReactNode }) {
  return (
    <div className="card border-amber-400/60 bg-amber-50 p-4 dark:bg-amber-950/30">
      <p className="text-sm font-semibold">
        <span aria-hidden>⚠️ </span>
        {title}
      </p>
      <p className="mt-0.5 text-sm">{children}</p>
      <p className="mt-1 text-xs text-muted">{action}</p>
    </div>
  );
}

function ComboRow({ label, tone, names, c }: { label: string; tone: "pitch" | "danger"; names: string; c: Combo }) {
  return (
    <div className="mt-3 flex items-center gap-3">
      <span className={`w-14 shrink-0 text-xs font-semibold ${tone === "pitch" ? "text-pitch" : "text-danger"}`}>{label}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{names}</span>
      <span className="shrink-0 text-sm tabular-nums">
        +{c.goals_for} −{c.goals_against}
        <span className="ml-1 text-xs text-muted">({c.events}번)</span>
      </span>
    </div>
  );
}

/** 홈의 팀 훈련 카드 (한 줄). 누르면 /coach/training */
async function TrainingLink() {
  const next = (await loadTrainings()).rows[0];
  return (
    <Link href="/coach/training" className="card flex items-center gap-3 p-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          팀 훈련
          {next && <span className="ml-1.5 font-normal text-pitch">{formatMatchDate(next.trained_on)}</span>}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted">
          {(next && drill("during", next.during)?.name) ?? "모이는 날 훈련을 전·중·후로 골라요"}
        </span>
      </span>
      <span className="shrink-0 text-sm text-muted">{next ? "보기" : "고르기"} ›</span>
    </Link>
  );
}

/** 홈의 우리 팀 축구 유형 카드 (한 줄). 누르면 /coach/style */
function TeamStyleLink({ styleId, players }: { styleId: string | null; players: number }) {
  const style = coachStyle(styleId);
  return (
    <Link href="/coach/style" className="card flex items-center gap-3 p-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">
          우리 팀 축구 유형
          {style && (
            <span className="ml-1.5 font-normal text-pitch">
              {style.kind} · {players}명
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted">
          {style ? style.idea : "아직 안 골랐어요. 골라 두면 작전판·세트피스가 따라가요"}
        </span>
      </span>
      <span className="shrink-0 text-sm text-muted">시뮬레이션 ›</span>
    </Link>
  );
}
