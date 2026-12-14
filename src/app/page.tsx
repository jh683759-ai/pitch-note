import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { coachStyle } from "@/lib/tactics";
import { LEARN } from "@/lib/learn";
import { createClient } from "@/lib/supabase/server";
import { getRole, type Role } from "@/lib/role";

// 홈: 누구나 보는 공개 콘텐츠가 중심, 로그인은 오른쪽 위에 작게.
// 로그인하면 바로 아래에 역할별 메뉴 (정현님 12/14).

// 비선출 감독에게 필요한 것 순서 (정현님 12/14 컨셉): 경기 보는 눈 → 선수에게 말 걸기 → 인원 챙기기 → 선수 자기 기록
const FEATURES = [
  {
    title: "경기를 보는 눈",
    body: "쿼터별 골·실점에 득점 방식, 실점 원인, 그때 코트 위 4명까지 5분이면 적어요. 쌓이면 어디서 넣고 어디서 먹는지, 어떤 조합이 강한지 보여요.",
    links: [
      { href: "/demo/record", label: "기록 화면 보기" },
      { href: "/demo", label: "감독 화면 보기" },
    ],
  },
  {
    title: "선수에게 건네는 한 마디",
    body: "경기 전엔 선수마다 요구 한 줄, 경기 후엔 선수 소감에 답장. 단톡방이 아니라 그 선수에게만 가요.",
    links: [
      { href: "/demo/talk", label: "주고받아 보기" },
      { href: "/demo/m/m6", label: "선수 경기 화면 보기" },
    ],
  },
  {
    title: "누가 오는지 미리",
    body: "경기를 잡으면 선수 화면 맨 위에 참여·미참여. 답이 출석 체크에 바로 모여요.",
    links: [{ href: "/demo/vote", label: "투표해 보기" }],
  },
  {
    title: "선수는 자기 기록만",
    body: "순위 비교 없이 내 출전·골·어시와 내가 뛸 때 팀이 넣은 골. 다음 경기 포인트 몇 개만 봐요.",
    links: [{ href: "/demo/player", label: "선수 통계 보기" }],
  },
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
        선수 출신이 아니어도,
        <br />
        감독할 수 있게.
      </h1>
      <p className="mt-3 text-muted">
        전술을 배운 적 없는 아마추어 풋살팀 감독을 위해. 프로 경기로 전술을 쉬운 말로 배우고, 우리 경기를 보는 눈을 기르고, 선수에게 한 마디
        건네는 것까지 도와요.
      </p>

      <section className="mt-8">
        <h2 className="font-semibold">전술, 프로 경기로 쉽게 배우기</h2>
        <p className="mt-1 text-sm text-muted">축구 유형마다 프로 한 팀을 쉬운 말로 풀었어요. 글 끝에서 그 유형대로 우리 선수들이 움직이는 시뮬레이션을 해 봐요.</p>
        <ul className="mt-2 space-y-2">
          {LEARN.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="card block p-4">
                <p className="font-medium">{l.title}</p>
                <p className="text-sm text-muted">{l.sub}</p>
                <p className="mt-1 text-xs font-medium text-pitch">시뮬레이션 · {coachStyle(l.style)?.kind}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 space-y-2">
        <h2 className="font-semibold">감독 일, 이렇게 도와요</h2>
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
