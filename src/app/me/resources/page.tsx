import { redirect } from "next/navigation";

// 정현님 12/10: 선수 화면에서 연습·자료를 뺐다. 예전 링크는 내 기록으로
export default function Removed() {
  redirect("/me");
}
