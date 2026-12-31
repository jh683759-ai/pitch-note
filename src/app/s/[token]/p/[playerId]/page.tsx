import { redirect } from "next/navigation";
import { sharePath } from "@/lib/site";

// 선수 개인 기록 화면은 뺐다 (정현님 12/31: 팀 통계만). 예전에 보낸 링크는 팀 기록으로.
export default async function SharedPlayerPage({ params }: { params: Promise<{ token: string }> }) {
  redirect(sharePath((await params).token));
}
