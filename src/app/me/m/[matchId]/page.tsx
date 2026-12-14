import { redirect } from "next/navigation";
import { getMyMatch } from "@/lib/me";
import { formatMatchDate } from "@/lib/matches";
import { BackLink } from "@/app/coach/matches/ui";
import { MatchReview } from "@/components/match-review";
import { NoteForm } from "./note-form";

export const metadata = { title: "경기 · pitch-note" };

// 선수 경기 화면: 스코어·MVP → 감독님 한 마디 + 내 소감(1:1) → 감독 복습 노트 → 쿼터별 기록 → 이 경기 통계 (정현님 12/11)
export default async function MyMatchPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const res = await getMyMatch(matchId);
  // 없는 경기·아직 안 끝난 경기(예정으로 되돌린 경기 등)는 404 대신 소감 목록으로 (정현님 12/11)
  if (!res) redirect("/me/notes");
  const { match, notes } = res;

  return (
    <main className="space-y-4">
      <BackLink href="/me/notes">경기 소감</BackLink>
      <h1 className="text-xl font-bold">
        {formatMatchDate(match.played_on)} vs {match.opponent}{" "}
        <span className="tabular-nums text-muted">
          {match.our_score}:{match.their_score}
        </span>
      </h1>
      <MatchReview m={match} played={match.played} emptyNotes="감독님이 아직 복습 노트를 안 적었어요.">
        {match.coach_message && (
          <section className="rounded-2xl bg-pitch-soft p-4">
            <h2 className="text-sm font-semibold text-pitch">감독님이 나에게</h2>
            <p className="mt-1 whitespace-pre-line">{match.coach_message}</p>
          </section>
        )}
        {match.attended ? (
          <NoteForm matchId={match.id} initial={notes} />
        ) : (
          <p className="card p-4 text-sm text-muted">이 경기에는 출석 기록이 없어서 소감을 쓸 수 없어요.</p>
        )}
      </MatchReview>
    </main>
  );
}
