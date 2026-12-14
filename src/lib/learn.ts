// 「프로 경기에서 배우기」 글 목록 (public/learn/*.html) + 감독 유형 시뮬레이션과의 연결 (정현님 12/14).
// 연결은 같은 팀·같은 감독이거나, 글의 핵심이 유형의 핵심과 같은 원리일 때만. 아스널 03/04는 맞는 유형이 없어 연결하지 않는다.
export type LearnLink = {
  href: string;
  title: string;
  sub: string;
  /** 연결된 감독 유형 id와 이유 (첫 번째가 대표) */
  styles: { id: string; why: string }[];
};

export const LEARN: LearnLink[] = [
  {
    href: "/learn/counterpress-5s.html",
    title: "공 뺏긴 직후 5초",
    sub: "레버쿠젠 23/24 전환 분석",
    styles: [
      { id: "alonso", why: "같은 팀 (알론소 레버쿠젠)" },
      // [판단] 뺏긴 직후 바로 다시 누르기 = 게겐프레싱의 핵심 원리
      { id: "klopp", why: "같은 원리 (뺏기면 바로 다시 누르기)" },
    ],
  },
  { href: "/learn/low-block-atm.html", title: "적게 주고, 먼저 넣고, 지킨다", sub: "아틀레티코 15/16 실리 축구 분석", styles: [{ id: "simeone", why: "같은 팀 (시메오네 아틀레티코)" }] },
  {
    href: "/learn/counter-leicester.html",
    title: "공 없이, 빠르게 이긴다",
    sub: "레스터 15/16 역습 우승 분석",
    // [판단] 레스터(라니에리)는 유형 대표 감독은 아니지만 공을 적게 갖고 역습으로 이긴 방식이 실리 축구와 가깝다
    styles: [{ id: "simeone", why: "비슷한 방식 (공 적게 갖고 역습)" }],
  },
  { href: "/learn/unbeaten-arsenal.html", title: "먼저 맞아도, 지지 않는다", sub: "아스널 03/04 무패 우승 분석", styles: [] },
  { href: "/learn/possession-barca.html", title: "공을 놓지 않으면, 덜 맞는다", sub: "바르사 10/11 점유 축구 분석", styles: [{ id: "pep", why: "같은 팀 (펩 바르사)" }] },
];

export const learnFor = (styleId: string) =>
  LEARN.flatMap((l) => l.styles.filter((s) => s.id === styleId).map((s) => ({ ...l, why: s.why })));
