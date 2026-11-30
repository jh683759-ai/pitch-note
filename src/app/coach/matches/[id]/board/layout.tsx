import { requireCoach } from "@/lib/role";

// 작전판은 감독만 쓴다
export default async function BoardLayout({ children }: { children: React.ReactNode }) {
  await requireCoach();
  return children;
}
