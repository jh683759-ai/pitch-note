import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { coachStyle } from "@/lib/tactics";
import { LEARN } from "@/lib/learn";
import { BASICS } from "@/lib/basics";
import { TypeRow } from "./type-row";
import { createClient } from "@/lib/supabase/server";
import { getRole, type Role } from "@/lib/role";

// 홈: 누구나 보는 공개 콘텐츠가 중심, 로그인은 오른쪽 위에 작게.
// 로그인하면 오른쪽 위 로그인 표시 아래 「내 팀 가기」 (정현님 12/15).

// 축구를 전문적으로 배우지 않은 사람이 우리 팀 경기로 배우는 순서 (정현님 12/14 컨셉): 보는 눈 → 돌아보기 → 같이 준비 (개인 통계는 뺌, 정현님 12/31)
const FEATURES = [
  {
    title: "경기를 보는 눈",
    body: "골·실점마다 어떻게 넣고 왜 먹었는지, 그때 코트 위에 누가 있었는지 적어요. 쌓이면 우리 팀이 어디서 강하고 약한지 보여요.",
    links: [
      { href: "/demo/record", label: "기록 화면 보기" },
      { href: "/demo", label: "팀 기록 보기" },
    ],
  },
  {
    title: "돌아보고, 한 가지씩",
    body: "경기가 끝나면 선수는 소감을 쓰고 감독은 한 사람씩 답해요. 경기 전엔 한 사람에게 한 가지만 부탁해요.",
    links: [
      { href: "/demo/talk", label: "주고받아 보기" },
      { href: "/demo/m/m6", label: "경기 돌아보기 화면" },
    ],
  },
  {
    title: "같이 준비하기",
    body: "경기가 잡히면 참여·미참여부터. 누가 오는지 알아야 쿼터마다 누구를 어디에 둘지 정할 수 있어요.",
    links: [{ href: "/demo/vote", label: "투표해 보기" }],
  },
];


const MENUS: Partial<Record<Role, { label: string; home: string; go: string }>> = {
  coach: { label: "감독", home: "/coach", go: "내 팀 가기" },
  recorder: { label: "기록원", home: "/coach", go: "내 팀 가기" },
  player: { label: "선수", home: "/me", go: "내 기록 가기" },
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
          // 정현님 12/15: 로그인 표시 아래 작게 「내 팀 가기」 → 역할 첫 화면
          menu && (
            <div className="flex flex-col items-end gap-1">
              <span className="rounded-full bg-pitch-soft px-3 py-1 text-xs font-semibold text-pitch">{menu.label}로 로그인됨</span>
              <Link href={menu.home} className="px-1 text-xs font-medium text-pitch underline underline-offset-2">
                {menu.go} ›
              </Link>
            </div>
          )
        ) : (
          <Link href="/login" className="rounded-full border border-line px-3 py-1.5 text-sm font-medium">
            로그인
          </Link>
        )}
      </header>

      {/* 정현님 12/15: 「우리 팀」 바로가기 카드는 뺌, 팀 화면은 오른쪽 위 「내 팀 가기」로만. 승인 전·팀 없는 계정만 안내 한 줄 */}
      {user && !menu && (
        <p className="card mt-3 p-4 text-sm text-muted">
          {role === "pending" ? "감독님 승인을 기다리고 있어요. 승인되면 오른쪽 위에 「내 팀 가기」가 나와요." : "이 계정은 아직 팀에 연결되지 않았어요."}
        </p>
      )}

      <h1 className="mt-8 text-3xl leading-tight font-bold">
        좋아하는 축구를,
        <br />
        우리 팀의 축구로.
      </h1>
      <Philosophy />
      <p className="mt-3 text-muted">
        좋아하는 축구를 고르면, 상대가 움직이는 시뮬레이션으로 익히고 경기 데이터로 우리 팀에 맞는지 확인해요.
      </p>

      {/*
        정현님 12/15 홈 구조 (섹션이 계속 늘어날 것: 선수 유형 등)
        - 바로 가기 칩은 12/15 정현님 요청으로 뺌
        - 펼쳐 둘 것: 우리 팀 기능 3개(짧은 목록). 전술의 기본은 세로 3장 + 전체 보기(우위 4장 포함 나머지는 /basics, 정현님 12/15)
        - 옆으로 넘길 것: 골라 보는 것 = 프로 분석 글. 다음 카드가 살짝 보이게 + 「전체 보기」 (NN/g 모바일 캐러셀, Baymard)
        - 새 섹션은 같은 HomeSection 틀로
      */}
      {/* 전술의 기본 — 사이트 홈에만 (감독·선수 화면에는 넣지 않음) */}
      <HomeSection id="basics" title="전술의 기본: 우위 만들기" sub="경기의 네 순간마다 상대보다 유리한 곳을 만드는 법. 한 단계씩 넘겨 봐요.">
        {/* 배우는 카드는 순서가 있어 캐러셀 대신 세로 3장 + 전체 보기 (정현님 12/15: 골라 보는 건 캐러셀, 배우는 건 세로 3장) */}
        <ul className="card mt-3 divide-y divide-line">
          {BASICS.filter((b) => b.group !== "edge").slice(0, 3).map((b) => (
            <li key={b.id}>
              <Link href={`/basics/${b.id}`} className="flex items-center gap-3 p-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-pitch">{GROUP_SHORT[b.group]}</span>
                  <span className="mt-0.5 block font-medium">{b.name}</span>
                  <span className="mt-0.5 block text-xs text-muted">{b.one.split(".")[0]}</span>
                </span>
                <span className="text-muted">›</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/basics" className="mt-2 flex min-h-10 items-center justify-center rounded-full border border-line text-sm font-medium text-pitch">
          전체 보기 · {BASICS.length - 3}장 더 ›
        </Link>
      </HomeSection>

      {/* 선수 유형 (정현님 12/15) — 자리 칩으로 고르고, 골라 보는 카드라 옆으로 넘김 */}
      <HomeSection id="types" title="선수 유형" sub="자리를 골라, 프로 선수의 역할을 풋살 자리에 대 봐요.">
        <TypeRow />
      </HomeSection>

      <HomeSection id="pro" title="프로 경기로 전술 배우기" sub="축구 유형마다 프로 한 팀. 글 끝에서 그 유형 시뮬레이션으로 이어져요.">
        <Row>
          {LEARN.map((l) => (
            <li key={l.href} className={ROW_ITEM}>
              <a href={l.href} className="card block h-full p-3">
                <p className="text-xs font-semibold text-pitch">{coachStyle(l.style)?.kind}</p>
                <p className="mt-0.5 font-medium">{l.title}</p>
                <p className="mt-0.5 text-xs text-muted">{l.sub}</p>
              </a>
            </li>
          ))}
        </Row>
      </HomeSection>

      <HomeSection id="team" title="우리 팀 경기로 배우기" sub="우리 팀 기록으로 보는 눈을 키워요. 데모 팀으로 눌러 봐요.">
        <ul className="card mt-3 divide-y divide-line">
          {FEATURES.map((f, i) => (
            <li key={f.title} className="p-3">
              <p className="font-medium">
                <span className="mr-1.5 text-pitch">{i + 1}</span>
                {f.title}
              </p>
              <p className="mt-0.5 text-xs text-muted">{f.body}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {f.links.map((l) => (
                  <Link key={l.href} href={l.href} className="inline-flex min-h-8 items-center rounded-full border border-pitch px-2.5 text-xs font-medium text-pitch">
                    {l.label} →
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </HomeSection>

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

/**
 * 핵심 철학 (정현님 12/31). 문구는 정현님이 고른 1안 그대로.
 * 유소년 정책은 팀 순위표 이야기라 「개인 통계 금지」로 읽히지 않게 쓴다. 근거:
 * - The FA 유소년 표준 규정 2026-27 21(D): U7~U11 결과·순위표는 모을 수는 있어도 공개 금지
 * - DFB: G·F-Jugend(U6~U9)는 우승을 가리는 리그 없음. E-Jugend(U10·U11)는 지역 협회에 따라 순위표가 있어 9세까지만 적음
 */
function Philosophy() {
  const src = "font-medium text-pitch underline underline-offset-2";
  return (
    <section className="mt-4 rounded-2xl bg-pitch-soft p-4">
      <p className="text-lg font-bold">즐겁게 축구하고, 즐겁게 배웁니다.</p>
      <p className="mt-1 text-sm">그래서 개인 통계는 없습니다. 누가 더 잘했는지보다, 우리 팀이 어떤 축구를 했는지를 봅니다.</p>
      <details className="group mt-1">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1 text-sm font-medium text-pitch [&::-webkit-details-marker]:hidden">
          왜 개인 통계가 없나요?
          <span aria-hidden className="transition group-open:rotate-90">›</span>
        </summary>
        <div className="space-y-2 border-t border-pitch/20 pt-3 text-sm">
          <p>
            유럽 유소년 축구에서 배웠습니다. 잉글랜드는 11세 이하 리그의 경기 결과와 팀 순위표를 공개하지 않고, 독일은 9세 이하에서 우승을 가리는 리그를 치르지 않습니다. 부담을 덜고, 즐기며 성장하는 것을 앞에 두기 때문입니다.
          </p>
          <p>개인 통계가 아니라 팀 순위에 대한 정책이지만, 우리는 그 생각을 아마추어 팀에 가져왔습니다. 승부는 그대로 즐기고, 팀 안에서 서로를 숫자로 비교하지 않습니다.</p>
          <p className="text-xs text-muted">
            출처:{" "}
            <a className={src} href="https://www.thefa.com/news/2015/dec/09/fa-reiterates-youth-league-results-position-091215" target="_blank" rel="noreferrer">
              잉글랜드 축구협회
            </a>
            {" · "}
            <a className={src} href="https://www.dfb.de/news/detail/bundestag-bestaetigt-neue-spielformen-im-kinderfussball-ab-2024-237711/" target="_blank" rel="noreferrer">
              독일 축구협회
            </a>
          </p>
        </div>
      </details>
    </section>
  );
}

const ROW_ITEM = "w-56 shrink-0 snap-start";
const GROUP_SHORT = { edge: "우위", how: "기본 개념", vs: "비교" } as const;

/** 홈 섹션 한 칸: 제목 + 한 줄 설명 + (있으면) 전체 보기 */
function HomeSection({ id, title, sub, more, children }: { id: string; title: string; sub: string; more?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        {more && (
          <Link href={more.href} className="shrink-0 text-sm font-medium text-pitch">
            {more.label} ›
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">{sub}</p>
      {children}
    </section>
  );
}

/** 가로로 넘기는 카드 줄 (화면 끝까지 붙여 넘긴다) */
function Row({ children }: { children: React.ReactNode }) {
  return <ul className="-mx-5 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</ul>;
}
