import Link from "next/link";
import { notFound } from "next/navigation";
import { PLAYER_TYPES, TYPE_GROUPS, playerType } from "@/lib/player-types";
import { BasicScenes } from "@/app/basics/[id]/scenes";
import { PrevNext } from "@/components/prev-next";

// 선수 유형 카드 한 장 (정현님 12/15): 사이트 홈에서만 들어오는 공개 페이지. 로그인·DB 없음
export const generateStaticParams = () => PLAYER_TYPES.map((t) => ({ id: t.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const t = playerType((await params).id);
  return { title: t ? `${t.name} · 선수 유형 · pitch-note` : "선수 유형 · pitch-note", description: t?.one };
}

export default async function PlayerTypePage({ params }: { params: Promise<{ id: string }> }) {
  const t = playerType((await params).id);
  if (!t) notFound();
  // 같은 자리(GK·수비·미드·측면·공격) 안에서 이전·다음 (12/15 정현님)
  const same = PLAYER_TYPES.filter((x) => x.group === t.group);
  const k = same.findIndex((x) => x.id === t.id);
  const item = (x?: (typeof PLAYER_TYPES)[number]) => (x ? { href: `/types/${x.id}`, title: x.name } : undefined);
  const groupLabel = TYPE_GROUPS.find((g) => g.id === t.group)?.label ?? "";
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 pt-4 pb-12">
      <Link href="/#types" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <div>
        <p className="text-xs font-semibold text-pitch">선수 유형 · {TYPE_GROUPS.find((g) => g.id === t.group)?.label} · 풋살에선 {t.futsal}</p>
        <h1 className="mt-1 text-2xl font-bold">{t.name}</h1>
        <p className="mt-2 text-muted">{t.one}</p>
        <p className="mt-1 text-sm text-muted">대표 선수 · {t.players}</p>
      </div>

      <section className="card p-4">
        <BasicScenes scenes={t.scenes} />
      </section>

      <section className="card p-4">
        <p className="text-sm font-semibold">우리 팀에서 따라 할 것</p>
        <p className="mt-1 text-sm">{t.follow}</p>
      </section>

      <PrevNext prev={item(same[k - 1])} next={item(same[k + 1])} pos={k + 1} total={same.length} group={groupLabel} />

      <section className="text-xs text-muted">
        <p className="font-semibold">근거</p>
        <ul className="mt-1 space-y-0.5">
          {t.sources.map((s) => (
            <li key={s.url}>
              ·{" "}
              <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2">선수 자리와 풋살 자리 연결은 역할을 보여 주려고 고른 예시예요.</p>
      </section>
    </main>
  );
}
