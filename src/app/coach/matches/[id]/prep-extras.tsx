import { createClient } from "@/lib/supabase/server";
import { bodyLabel, partLabel, watchList } from "@/lib/conditioning";
import { loadCheckins, loadSetPlays } from "@/lib/conditioning-data";
import { loadActivePlayers } from "../load";
import { WarmupCard } from "@/components/warmup-card";
import { SetPlaysList } from "@/components/set-plays-list";
import { StyleSetPlays } from "@/components/style-set-plays";
import { DEFAULT_PLAYERS } from "@/lib/tactics";
import { loadTeamStyle } from "@/lib/team";

/**
 * 경기 전 탭 아래: 조심할 선수(지난 경기 컨디션 체크) → 세트피스 약속 → 10분 워밍업.
 * 화면엔 '지금 할 일'만: 조심할 선수는 최대 2명.
 */
export async function PrepExtras({ matchId, isCoach }: { matchId: string; isCoach: boolean }) {
  const supabase = await createClient();
  const [plays, last, styleRes] = await Promise.all([
    isCoach ? null : loadSetPlays(),
    isCoach
      ? supabase
          .from("matches")
          .select("id, opponent")
          .eq("status", "finished")
          .order("played_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
      : null,
    // 이 경기 작전판(쿼터)마다 인원·자리별 선수 → 세트피스 약속 쿼터 칩 (감독만 보인다, RLS)
    isCoach
      ? supabase
          .from("tactic_boards")
          .select("title, players, tactic_board_spots(slot, position, players(name))")
          .eq("match_id", matchId)
          .order("sort_order")
      : null,
  ]);
  // 축구 유형은 팀에 하나 (홈에서 고른다, 정현님 12/10). 인원·선수는 이 경기 첫 작전판
  const styleId = isCoach ? await loadTeamStyle() : null;
  const setBoards = (styleRes?.data ?? []).map((b) => ({
    label: b.title,
    players: b.players,
    spots: [...b.tactic_board_spots]
      .sort((x, z) => x.slot - z.slot)
      .slice(0, b.players)
      .map((s) => ({ position: s.position, name: s.players?.name ?? null })),
  }));
  if (!setBoards.length) setBoards.push({ label: "", players: DEFAULT_PLAYERS, spots: [] });
  const lastMatch = last?.data ?? null;
  const [checkins, players] = lastMatch ? await Promise.all([loadCheckins(lastMatch.id), loadActivePlayers()]) : [[], []];
  const name = new Map(players.map((p) => [p.id, p.name]));
  const watch = watchList(checkins);

  return (
    <div className="mt-4 space-y-4">
      {isCoach && lastMatch && checkins.length > 0 && (
        <section className={`card p-4 ${watch.length ? "border-danger/40" : ""}`}>
          <h2 className="font-semibold">오늘 조심할 선수</h2>
          {watch.length === 0 ? (
            <p className="mt-1 text-sm text-muted">지난 경기(vs {lastMatch.opponent}) 뒤 아프다는 선수 없어요.</p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {watch.slice(0, 2).map((r) => (
                <li key={r.player_id} className="flex gap-2">
                  <span className="font-semibold">{name.get(r.player_id) ?? "?"}</span>
                  <span className={r.body === "hurt" ? "text-danger" : "text-muted"}>
                    {[bodyLabel(r.body), ...r.sore_parts.map(partLabel)].join(" · ")}
                  </span>
                </li>
              ))}
              {watch.length > 2 && <li className="text-xs text-muted">외 {watch.length - 2}명</li>}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted">지난 경기 다음 날 컨디션 체크 {checkins.length}명 답함. 출전 시간을 나눌 때 참고해요.</p>
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-2 font-semibold">세트피스 약속</h2>
        {isCoach ? (
          // 감독: 작전판에서 고른 축구 유형으로 자동 (정현님 12/10, 손으로 고치지 않는다)
          <StyleSetPlays styleId={styleId} boards={setBoards} />
        ) : !plays?.length ? (
          <p className="text-sm text-muted">아직 정한 약속이 없어요.</p>
        ) : (
          <SetPlaysList plays={plays} />
        )}
      </section>

      {/* 정현님 12/10: 세트피스처럼 펼쳐 둔다 (접기는 그대로 된다) */}
      <WarmupCard open />
    </div>
  );
}

/** 경기 후 탭: 다음 날 컨디션 체크 요약 (감독만) */
export async function CheckinSummary({ matchId, playedIds }: { matchId: string; playedIds: string[] }) {
  const [checkins, players] = await Promise.all([loadCheckins(matchId), loadActivePlayers()]);
  if (playedIds.length === 0) return null;
  const name = new Map(players.map((p) => [p.id, p.name]));
  const watch = watchList(checkins);
  const avg = checkins.length ? checkins.reduce((s, r) => s + r.rpe, 0) / checkins.length : null;
  const loads = checkins.filter((r) => r.minutes != null).map((r) => r.rpe * (r.minutes ?? 0));

  return (
    <section className="card mt-4 p-4">
      <h2 className="font-semibold">다음 날 컨디션 체크</h2>
      {checkins.length === 0 ? (
        <p className="mt-1 text-sm text-muted">출전한 선수가 선수 계정에서 경기 다음 날 30초 체크를 하면 여기 모여요.</p>
      ) : (
        <>
          <p className="mt-1 text-sm">
            {checkins.length}/{playedIds.length}명 답함 · 힘든 정도 평균 {avg!.toFixed(1)}
            {loads.length > 0 && <span className="text-muted"> · 힘든 정도×뛴 분 평균 {Math.round(loads.reduce((s, x) => s + x, 0) / loads.length)}</span>}
          </p>
          {watch.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {watch.map((r) => (
                <li key={r.player_id} className="flex gap-2">
                  <span className="font-semibold">{name.get(r.player_id) ?? "?"}</span>
                  <span className={r.body === "hurt" ? "text-danger" : "text-muted"}>
                    {[bodyLabel(r.body), ...r.sore_parts.map(partLabel)].join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
