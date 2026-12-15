import Link from "next/link";
import { BASICS, GROUPS } from "@/lib/basics";

export const metadata = { title: "전술의 기본 · pitch-note", description: "숫자·공간·질적·위치 우위와 그걸 만드는 기본 개념, 서로 반대인 방식 비교" };

// 전술의 기본 전체 (정현님 12/15: 홈은 한 줄만, 전체는 여기)
export default function BasicsPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 px-5 pt-4 pb-12">
      <Link href="/#basics" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <h1 className="text-2xl font-bold">전술의 기본: 우위 만들기</h1>
        <p className="mt-2 text-sm text-muted">
          공격, 수비, 공격 전환(뺏은 순간), 수비 전환(뺏긴 순간). 경기의 네 순간마다 상대보다 유리한 곳을 만드는 게 전술이에요. 카드를 누르면 세트피스처럼 한 단계씩 넘겨 봐요.
        </p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.id}>
          <h2 className="font-semibold">{g.title}</h2>
          <p className="text-xs text-muted">{g.sub}</p>
          <ul className={`mt-2 grid gap-2 ${g.id === "vs" ? "grid-cols-1" : "grid-cols-2"}`}>
            {BASICS.filter((b) => b.group === g.id).map((b) => (
              <li key={b.id}>
                <Link href={`/basics/${b.id}`} className="card block h-full p-3">
                  <p className="font-medium">{b.name}</p>
                  <p className="mt-0.5 text-xs text-muted">{b.one.split(".")[0]}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
