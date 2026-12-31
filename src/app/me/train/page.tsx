import { BackLink } from "@/app/coach/matches/ui";
import { SAFETY, SOURCES } from "@/lib/physical";
import { PhysicalPlan } from "./plan";

export const metadata = { title: "혼자 하는 피지컬 놀이 · pitch-note" };

// 정현님 12/31: 피지컬은 각자 하는 것이라 어떤 훈련을 할지 알려 준다. 안내만, 입력·저장 없음
export default function PhysicalPage() {
  return (
    <main className="space-y-4 pb-10">
      <BackLink href="/me">내 기록</BackLink>
      <div>
        <h1 className="text-2xl font-bold">혼자 하는 피지컬 놀이</h1>
        <p className="mt-1 text-sm text-muted">공 하나 들고 나가요. 주 2회면 충분하고, 재미있는 것부터 골라요.</p>
      </div>

      <PhysicalPlan />

      <section className="rounded-2xl bg-pitch-soft p-4">
        <h2 className="text-sm font-semibold text-pitch">다치지 않게</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {SAFETY.map((s) => (
            <li key={s}>· {s}</li>
          ))}
        </ul>
      </section>

      <details className="text-xs text-muted">
        <summary className="flex min-h-10 cursor-pointer items-center font-semibold">근거 자료</summary>
        <ul className="space-y-1">
          {SOURCES.map((s) => (
            <li key={s.url}>
              ·{" "}
              <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2">놀이는 이 자료를 바탕으로 만들었어요. 대부분 선수를 대상으로 한 연구라, 횟수와 쉬는 시간은 처음 하는 사람에게 맞게 줄였어요.</p>
      </details>
    </main>
  );
}
