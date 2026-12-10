import { dDayLabel, formatKickoff, formatMatchDate } from "@/lib/matches";
import type { MyNextMatch } from "@/lib/next-match";
import { QuarterBoards } from "./quarter-boards";
import { RsvpButtons } from "./rsvp-buttons";
import { todayKst } from "@/lib/prep";

/** 내 페이지 맨 위: 다음 경기 계획 한 카드. 출석 응답 → 경기 포인트 → 작전판 → 참고(상대·자료). */
export function NextMatchCard({ m }: { m: MyNextMatch }) {
  const kickoff = formatKickoff(m.kickoff_time);
  const boards = m.boards ?? [];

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
          <RsvpButtons matchId={m.id} answer={m.my_rsvp?.answer ?? null} locked={m.played_on <= todayKst()} />
          <p className="mt-1 text-xs text-muted">
            {m.my_rsvp ? "" : "감독님이 인원을 미리 알 수 있게 눌러 주세요."}
            {m.going > 0 ? `${m.my_rsvp ? "" : " "}지금 ${m.going}명 온대요.` : ""}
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


        {boards.length > 0 && <QuarterBoards boards={boards} />}

        {/* 자료는 선수 화면에서 뺐다 (정현님 12/10). 상대 메모만 */}
        {m.scout.length > 0 && (
          <div className="border-t border-line pt-3">
            <p className="text-xs font-semibold text-muted">참고</p>
            <p className="mt-1 text-sm">
              <span className="mr-2 text-xs text-muted">상대</span>
              {m.scout.join(" · ")}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
