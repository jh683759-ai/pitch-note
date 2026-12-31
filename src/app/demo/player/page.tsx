import { redirect } from "next/navigation";

// 선수 통계 데모는 뺐다 (정현님 12/31: 팀 통계만). 예전 주소는 데모 팀으로.
export default function DemoPlayerPage() {
  redirect("/demo");
}
