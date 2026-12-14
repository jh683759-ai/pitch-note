import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { COACH_STYLES } from "@/lib/tactics";
import { createClient } from "@/lib/supabase/server";
import { getRole, type Role } from "@/lib/role";

// 홈: 누구나 보는 공개 콘텐츠가 중심, 로그인은 오른쪽 위에 작게.
// 로그인하면 바로 아래에 역할별 메뉴 (정현님 12/14).

const FEATURES = [
  {
    title: "경기 후 5분 기록",
    body: "출석, 골·실점, 득점 유형과 실점 원인, 그때 코트 위에 있던 선수까지. 쌓이면 우리 팀이 어디서 넣고 어디서 먹는지 보여요.",
    links: [{ href: "/demo/record", label: "기록 화면 보기" }],
  },
  {
    title: "지금 필요한 것만",
    body: "데이터는 많이 모으고 화면에는 다음 경기 포인트 몇 개만. 선수는 자기 기록과 감독님 한 마디만 봐요.",
    links: [
      { href: "/demo", label: "감독 화면 보기" },
      { href: "/demo/m/m6", label: "선수 경기 화면 보기" },
    ],
  },
];

const LEARN = [
  { href: "/learn/counterpress-5s.html", title: "공 뺏긴 직후 5초", sub: "레버쿠젠 23/24 전환 분석" },
  { href: "/learn/low-block-atm.html", title: "적게 주고, 먼저 넣고, 지킨다", sub: "아틀레티코 15/16 실리 축구 분석" },
  { href: "/learn/counter-leicester.html", title: "공 없이, 빠르게 이긴다", sub: "레스터 15/16 역습 우승 분석" },
  { href: "/learn/unbeaten-arsenal.html", title: "먼저 맞아도, 지지 않는다", sub: "아스널 03/04 무패 우승 분석" },
  { href: "/learn/possession-barca.html", title: "공을 놓지 않으면, 덜 맞는다", sub: "바르사 10/11 점유 축구 분석" },
];

const MENUS: Partial<Record<Role, { label: string; links: { href: string; label: string }[] }>> = {
  coach: {
    label: "감독",
    links: [
      { href: "/coach", label: "감독 홈" },
      { href: "/coach/matches/new", label: "경기 기록" },
      { href: "/coach/matches", label: "경기 목록" },
      { href: "/coach/players", label: "선수" },
      { href: "/coach/resources", label: "자료" },
      { href: "/coach/team", label: "팀원 관리" },
    ],
  },
  recorder: {
    label: "기록원",
    links: [
      { href: "/coach", label: "홈" },
      { href: "/coach/matches/new", label: "경기 기록" },
      { href: "/coach/matches", label: "경기 목록" },
    ],
  },
  player: { label: "선수", links: [{ href: "/me", label: "내 기록" }] },
};

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const role = user ? await getRole() : null;
  const menu = role ? MENUS[role] : undefined;


  return (
    <main className="mx-auto max-w-md px-5 pt-4 pb-12">
      <header className="flex min-h-12 items-center justify-between">
        <p className="font-bold text-pitch">pitch-note</p>
        {user ? (
          menu && (
            <span className="rounded-full bg-pitch-soft px-3 py-1 text-xs font-semibold text-pitch">{menu.label}로 로그인됨</span>
          )
        ) : (
          <Link href="/login" className="rounded-full border border-line px-3 py-1.5 text-sm font-medium">
            로그인
          </Link>
        )}
      </header>

      {user && (
        <section className="card mt-3 p-4">
          {menu ? (
            <>
              <h2 className="text-sm font-semibold text-pitch">우리 팀</h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {menu.links.map((l, i) => (
                  <Link key={l.href} href={l.href} className={i === 0 ? "btn-primary" : "btn-ghost"}>
                    {l.label}
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">
              {role === "pending" ? "감독님 승인을 기다리고 있어요. 승인되면 여기에 우리 팀 메뉴가 나와요." : "이 계정은 아직 팀에 연결되지 않았어요."}
            </p>
          )}
        </section>
      )}

      <h1 className="mt-8 text-3xl leading-tight font-bold">
        이번 주 경기,
        <br />
        우리 팀이 같이 준비해요.
      </h1>
      <p className="mt-3 text-muted">
        아마추어 풋살팀 감독과 선수를 위한 팀 운영 공간. 참가 응답, 작전판과 세트피스 약속, 경기 기록과 소감까지 단톡방에 흩어지던 것을 한
        곳에서 챙겨요.
      </p>

      <section className="mt-8">
        <Link href="/demo/tactics" className="card block p-4">
          <p className="font-semibold">감독 유형 시뮬레이션</p>
          <p className="mt-1 text-sm text-muted">유형을 고르면 선수들이 단계별로 움직여요. 세트피스 약속도 같이. 로그인 없이 눌러 보세요.</p>
        </Link>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {COACH_STYLES.map((c) => (
            <Link
              key={c.id}
              href={`/demo/tactics?style=${c.id}`}
              className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm"
            >
              {c.kind}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-semibold">프로 경기에서 배우기</h2>
        <p className="mt-1 text-sm text-muted">프로 데이터로 분석하고, 우리 팀이 기록하는 태그로 다시 세어 봐요.</p>
        <ul className="mt-2 space-y-2">
          {LEARN.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="card block p-4">
                <p className="font-medium">{l.title}</p>
                <p className="text-sm text-muted">{l.sub}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 space-y-2">
        <h2 className="font-semibold">이런 걸 해요</h2>
        {FEATURES.map((f, i) => (
          <div key={f.title} className="card p-4">
            <p className="font-semibold">
              <span className="mr-2 text-pitch">{i + 1}</span>
              {f.title}
            </p>
            <p className="mt-1 text-sm text-muted">{f.body}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {f.links.map((l) => (
                <Link key={l.href} href={l.href} className="inline-flex min-h-9 items-center rounded-full border border-pitch px-3 text-sm font-medium text-pitch">
                  {l.label} →
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>

      {!user && (
        <p className="mt-8 text-center text-sm text-muted">
          우리 팀 감독·선수라면{" "}
          <Link href="/login" className="font-medium text-pitch underline">
            로그인
          </Link>
          {" · "}
          <Link href="/signup" className="font-medium text-pitch underline">
            선수 가입
          </Link>
        </p>
      )}

      <div className="mt-6">
        <InstallApp variant="button" />
      </div>
    </main>
  );
}
