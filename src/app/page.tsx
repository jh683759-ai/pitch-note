import Link from "next/link";
import { InstallApp } from "@/components/install-app";
import { coachStyle } from "@/lib/tactics";
import { LEARN } from "@/lib/learn";
import { BASICS } from "@/lib/basics";
import { createClient } from "@/lib/supabase/server";
import { getRole, type Role } from "@/lib/role";

// 홈: 누구나 보는 공개 콘텐츠가 중심, 로그인은 오른쪽 위에 작게.
// 로그인하면 오른쪽 위 로그인 표시 아래 「내 팀 가기」 (정현님 12/15).

// 축구를 전문적으로 배우지 않은 사람이 우리 팀 경기로 배우는 순서 (정현님 12/14 컨셉): 보는 눈 → 돌아보기 → 같이 준비 → 내 성장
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
  {
    title: "내 기록으로 보는 성장",
    body: "순위 비교 없이 내 출전·골·어시, 내가 뛸 때 팀이 넣은 골. 어제의 나와 비교해요.",
    links: [{ href: "/demo/player", label: "선수 통계 보기" }],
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
      <p className="mt-3 text-muted">
        좋아하는 축구를 고르면, 상대가 움직이는 시뮬레이션으로 익히고 경기 데이터로 우리 팀에 맞는지 확인해요.
      </p>

      {/* 정현님 12/15: 홈은 섹션마다 가로로 넘기는 줄 하나 (카드가 많아 보기 편하게). 전술의 기본 전체는 /basics */}
      {/* 전술의 기본 — 사이트 홈에만 (감독·선수 화면에는 넣지 않음) */}
      <section id="basics" className="mt-8 scroll-mt-4">
        <SectionHead title="전술의 기본: 우위 만들기" more={{ href: "/basics", label: "전체 보기" }} />
        <p className="mt-1 text-sm text-muted">경기의 네 순간마다 상대보다 유리한 곳을 만드는 법. 한 단계씩 넘겨 봐요.</p>
        <Row>
          {BASICS.map((b) => (
            <li key={b.id} className={ROW_ITEM}>
              <Link href={`/basics/${b.id}`} className="card block h-full p-3">
                <p className="text-xs font-semibold text-pitch">{GROUP_SHORT[b.group]}</p>
                <p className="mt-0.5 font-medium">{b.name}</p>
                <p className="mt-0.5 text-xs text-muted">{b.one.split(".")[0]}</p>
              </Link>
            </li>
          ))}
        </Row>
      </section>

      <section className="mt-8">
        <SectionHead title="프로 경기로 전술 배우기" />
        <p className="mt-1 text-sm text-muted">축구 유형마다 프로 한 팀. 글 끝에서 그 유형 시뮬레이션으로 이어져요.</p>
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
      </section>

      <section className="mt-8">
        <SectionHead title="우리 팀 경기로 배우기" />
        <p className="mt-1 text-sm text-muted">우리 팀 기록으로 보는 눈을 키워요. 데모 팀으로 눌러 봐요.</p>
        <Row>
          {FEATURES.map((f, i) => (
            <li key={f.title} className={`${ROW_ITEM} card flex flex-col p-3`}>
              <p className="font-medium">
                <span className="mr-1.5 text-pitch">{i + 1}</span>
                {f.title}
              </p>
              <p className="mt-1 flex-1 text-xs text-muted">{f.body}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {f.links.map((l) => (
                  <Link key={l.href} href={l.href} className="inline-flex min-h-8 items-center rounded-full border border-pitch px-2.5 text-xs font-medium text-pitch">
                    {l.label} →
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </Row>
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

const ROW_ITEM = "w-56 shrink-0 snap-start";
const GROUP_SHORT = { edge: "우위", how: "기본 개념", vs: "비교" } as const;

function SectionHead({ title, more }: { title: string; more?: { href: string; label: string } }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="font-semibold">{title}</h2>
      {more && (
        <Link href={more.href} className="shrink-0 text-sm font-medium text-pitch">
          {more.label} ›
        </Link>
      )}
    </div>
  );
}

/** 가로로 넘기는 카드 줄 (화면 끝까지 붙여 넘긴다) */
function Row({ children }: { children: React.ReactNode }) {
  return <ul className="-mx-5 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</ul>;
}
