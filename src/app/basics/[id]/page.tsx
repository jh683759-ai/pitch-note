import Link from "next/link";
import { notFound } from "next/navigation";
import { BASICS, GROUPS, basic } from "@/lib/basics";
import { BasicScenes } from "./scenes";
import { PrevNext } from "@/components/prev-next";

// 전술의 기본 카드 한 장 (정현님 12/15): 사이트 홈에서만 들어오는 공개 페이지. 로그인·DB 없음
export const generateStaticParams = () => BASICS.map((b) => ({ id: b.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const b = basic((await params).id);
  return { title: b ? `${b.name} · 전술의 기본 · pitch-note` : "전술의 기본 · pitch-note", description: b?.one };
}

export default async function BasicPage({ params }: { params: Promise<{ id: string }> }) {
  const b = basic((await params).id);
  if (!b) notFound();
  const group = GROUPS.find((g) => g.id === b.group);
  // 같은 묶음(우위·기본 개념·비교) 안에서 이전·다음 (12/15 정현님)
  const same = BASICS.filter((x) => x.group === b.group);
  const k = same.findIndex((x) => x.id === b.id);
  const item = (x?: (typeof BASICS)[number]) => (x ? { href: `/basics/${x.id}`, title: x.name } : undefined);
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 pt-4 pb-12">
      <Link href="/basics" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 전술의 기본
      </Link>
      <div>
        <p className="text-xs font-semibold text-pitch">전술의 기본 · {group?.title}</p>
        <h1 className="mt-1 text-2xl font-bold">{b.name}</h1>
        <p className="mt-2 text-muted">{b.one}</p>
      </div>

      <section className="card p-4">
        <BasicScenes scenes={b.scenes} />
      </section>

      {b.notes?.length ? (
        <section className="card space-y-3 p-4">
          {b.notes.map((n) => (
            <div key={n.label}>
              <p className="text-sm font-semibold">{n.label}</p>
              <p className="text-sm text-muted">{n.text}</p>
            </div>
          ))}
        </section>
      ) : null}

      {/* 「함께 보기」 칩은 뺌 (12/16 정현님). 넘기기는 아래 이전·다음만, links 데이터는 그대로 */}
      <PrevNext prev={item(same[k - 1])} next={item(same[k + 1])} pos={k + 1} total={same.length} group={group?.title.split(":")[0] ?? ""} />

      <section className="text-xs text-muted">
        <p className="font-semibold">근거</p>
        <ul className="mt-1 space-y-0.5">
          {b.sources.map((s) => (
            <li key={s.url}>
              ·{" "}
              <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2">선수 자리는 장면을 보여 주려고 고른 예시예요.</p>
      </section>
    </main>
  );
}
