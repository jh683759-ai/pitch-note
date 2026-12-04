import { redirect } from "next/navigation";

// 작전판은 이제 경기 화면(경기 전 탭) 카드 안에서 바로 만든다. 예전 주소로 오면 그리로 보낸다.
export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/coach/matches/${id}?t=before`);
}
