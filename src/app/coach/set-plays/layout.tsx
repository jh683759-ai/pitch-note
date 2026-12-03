import { requireCoach } from "@/lib/role";

// 세트피스 약속은 감독만 정한다
export default async function SetPlaysLayout({ children }: { children: React.ReactNode }) {
  await requireCoach();
  return children;
}
