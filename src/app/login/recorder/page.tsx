import { redirect } from "next/navigation";

// 정현님 12/15: 기록원 신청은 없앰. 선수로 가입하고 감독이 「기록도 할 수 있음」을 켠다. 예전 링크는 선수 가입으로.
export default function RecorderSignupPage() {
  redirect("/signup");
}
