import Link from "next/link";
import { InstallApp } from "@/components/install-app";

const FEATURES = [
  {
    title: "경기 후 5분 기록",
    body: "출석, 골·실점, 득점 유형과 실점 원인, 그때 코트 위에 있던 선수까지. 쌓이면 우리 팀이 어디서 넣고 어디서 먹는지 보여요.",
  },
  {
    title: "지금 필요한 것만",
    body: "데이터는 많이 모으고 화면에는 다음 경기 포인트 몇 개만. 선수는 자기 기록과 감독님 한 마디만 봐요.",
  },
  {
    title: "작전판 시뮬레이션",
    body: "팀의 축구 유형을 고르면 공격·수비·전환 장면이 단계별로 움직여요. 킥인·코너 세트피스 약속도 같이.",
  },
];

const LEARN = [
  { href: "/learn/counterpress-5s.html", title: "공 뺏긴 직후 5초", sub: "레버쿠젠 23/24 압박형 점유 축구 분석" },
  { href: "/learn/low-block-atm.html", title: "적게 주고, 먼저 넣고, 지킨다", sub: "아틀레티코 15/16 실리 축구 분석" },
  { href: "/learn/counter-leicester.html", title: "측면으로, 빠르게 이긴다", sub: "레스터 15/16 측면 축구 분석" },
  { href: "/learn/possession-barca.html", title: "공을 놓지 않으면, 덜 맞는다", sub: "바르사 10/11 점유 축구 분석" },
  { href: "/learn/gegenpress-liverpool.html", title: "앞에서 뺏고, 바로 찬다", sub: "리버풀 19/20 게겐프레싱 분석" },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <p className="text-sm font-semibold text-pitch">pitch-note</p>
      <h1 className="mt-2 text-3xl leading-tight font-bold">
        아마추어 팀에도
        <br />
        체계가 필요하다.
      </h1>
      <p className="mt-4 text-muted">
        아마추어 풋살팀 감독을 위한 경기 기록. 많이 모으고, 지금 필요한 것만 봐요.
      </p>

      <div className="mt-8 grid gap-2">
        <Link href="/demo" className="btn-primary">
          데모 팀 둘러보기
        </Link>
        <Link href="/login" className="btn-ghost">
          팀 로그인 (감독·선수)
        </Link>
      </div>
      <p className="mt-2 text-center text-xs text-muted">데모는 가짜 데이터라 로그인 없이 눌러 봐도 돼요.</p>

      <section className="mt-10 space-y-3">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="card p-4">
            <p className="font-semibold">
              <span className="mr-2 text-pitch">{i + 1}</span>
              {f.title}
            </p>
            <p className="mt-1 text-sm text-muted">{f.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">프로 경기에서 배우기</h2>
        <p className="mt-1 text-sm text-muted">프로 데이터로 분석하고, 우리 팀이 기록하는 태그로 다시 세어 봐요.</p>
        <ul className="mt-3 space-y-2">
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

      <div className="mt-10">
        <InstallApp variant="button" />
      </div>
    </main>
  );
}
