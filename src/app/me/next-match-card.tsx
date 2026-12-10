import { dDayLabel, formatKickoff, formatMatchDate } from "@/lib/matches";
import { positionLabel } from "@/lib/players";
import type { MyNextMatch } from "@/lib/next-match";
import { RoleList, TacticPitch } from "@/components/tactic-pitch";
import { ResourceList } from "./resource-list";
import { RsvpButtons } from "./rsvp-buttons";

/** 내 페이지 맨 위: 다음 경기 계획 한 카드. 출석 응답 → 경기 포인트 → 내 자리 → 작전판 → 참고(상대·자료). */
export function NextMatchCard({ m }: { m: MyNextMatch }) {
  const kickoff = formatKickoff(m.kickoff_time);
  const lineup = m.my_lineup;
  const boards = m.boards ?? [];
  // 작전판의 내 자리: 첫 판에서 찾고, 없으면 다른 판에서
  const mySpot = boards.flatMap((b) => b.spots).find((s) => s.me);
  const myPlace =
    [
      lineup?.position ? positionLabel(lineup.position) : mySpot ? positionLabel(mySpot.position) : null,
      lineup?.squad ? `${lineup.squad}조` : null,
      mySpot?.role ?? null,
    ]
      .filter(Boolean)
      .join(" · ") || null;

  return (
    <section className="card overflow-hidden border-pitch ring-1 ring-pitch/30">
      <div className="bg-pitch px-4 py-3 text-white dark:text-black">
        <p className="text-xs font-semibold opacity-80">다음 경기 · {dDayLabel(m.played_on)}</p>
        <p className="text-lg font-bold">vs {m.opponent}</p>
        <p className="text-sm opacity-90">
          {formatMatchDate(m.played_on)}
          {kickoff ? ` ${kickoff}` : ""}
          {m.venue ? ` · ${m.venue}` : ""}
        </p>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <RsvpButtons matchId={m.id} answer={m.my_rsvp?.answer ?? null} />
          <p className="mt-1 text-xs text-muted">
            {m.my_rsvp ? "다시 누르면 취소돼요." : "감독님이 인원을 미리 알 수 있게 눌러 주세요."}
            {m.going > 0 ? ` 지금 ${m.going}명 온대요.` : ""}
          </p>
        </div>

        {m.points.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted">경기 포인트</p>
            <ol className="mt-1 space-y-1">
              {m.points.map((p, i) => (
                <li key={i} className="flex gap-3 font-semibold">
                  <span className="text-pitch">{i + 1}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {m.my_request && (
          <div className="rounded-xl border border-pitch/40 bg-pitch-soft px-3 py-2">
            <p className="text-xs font-semibold text-pitch">감독님이 나에게</p>
            <p className="mt-0.5 font-semibold">{m.my_request}</p>
          </div>
        )}

        {myPlace && (
          <p className="text-sm">
            <span className="mr-2 text-xs font-semibold text-muted">내 자리</span>
            <span className="font-semibold">{myPlace}</span>
          </p>
        )}

        {boards.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-muted">작전판</p>
            {boards.map((b, i) => (
              <details key={i} open={i === 0} className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold">{b.title}</summary>
                <div className="mt-2 flex gap-3">
                  <TacticPitch spots={b.spots} small className="w-32 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <RoleList spots={b.spots} />
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}

        {m.scout.length + m.resources.length > 0 && (
          <div className="border-t border-line pt-3">
            <p className="text-xs font-semibold text-muted">참고</p>
            {m.scout.length > 0 && (
              <p className="mt-1 text-sm">
                <span className="mr-2 text-xs text-muted">상대</span>
                {m.scout.join(" · ")}
              </p>
            )}
            {m.resources.length > 0 && <ResourceList items={m.resources} />}
          </div>
        )}
      </div>
    </section>
  );
}
