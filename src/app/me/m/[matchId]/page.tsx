import { redirect } from "next/navigation";
import { getMyMatch } from "@/lib/me";
import { formatMatchDate } from "@/lib/matches";
import { BackLink } from "@/app/coach/matches/ui";
import { MatchReview } from "@/components/match-review";
import { NoteForm } from "./note-form";

export const metadata = { title: "경기 · pitch-note" };

// 선수 경기 화면: 내 노트 쓰기가 위, 감독님 리뷰('팀 공개')는 아래.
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
      {match.attended ? (
        <NoteForm matchId={match.id} initial={notes} />
      ) : (
        <p className="card p-4 text-sm text-muted">이 경기에는 출석 기록이 없어서 노트를 쓸 수 없어요.</p>
      )}
      <MatchReview m={match} />
    </main>
  );
}
