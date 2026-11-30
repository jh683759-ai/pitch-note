import { redirect } from "next/navigation";

// 경기 계획은 다음 경기 화면 안으로 합쳤다. 예전 주소(북마크·알림)는 그쪽으로 보낸다.
export default async function PlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  redirect(`/coach/matches/${id}${isNew ? "?new=1" : ""}`);
}
