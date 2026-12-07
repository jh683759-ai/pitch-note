import { requireCoach } from "@/lib/role";

// 감독 노트는 감독만 본다
export default async function GuideLayout({ children }: { children: React.ReactNode }) {
  await requireCoach();
  return children;
}
