// 「프로 경기에서 배우기」 글 목록 (public/learn/*.html). 축구 유형마다 그 유형의 프로 분석 글 하나 (정현님 12/14).
// 시뮬레이션에서 유형을 고르면 그 유형 글이 뜨고, 글 끝에는 그 유형 시뮬레이션 버튼이 있다.
export type LearnLink = {
  href: string;
  title: string;
  sub: string;
  /** 이 글의 축구 유형 id (tactics.ts COACH_STYLES) */
  style: string;
};

export const LEARN: LearnLink[] = [
  { href: "/learn/low-block-atm.html", title: "적게 주고, 먼저 넣고, 지킨다", sub: "아틀레티코 15/16 실리 축구 분석", style: "simeone" },
  { href: "/learn/counterpress-5s.html", title: "공 뺏긴 직후 5초", sub: "레버쿠젠 23/24 압박형 점유 축구 분석", style: "alonso" },
  { href: "/learn/possession-barca.html", title: "공을 놓지 않으면, 덜 맞는다", sub: "바르사 10/11 점유 축구 분석", style: "pep" },
  { href: "/learn/gegenpress-liverpool.html", title: "앞에서 뺏고, 바로 찬다", sub: "리버풀 19/20 게겐프레싱 분석", style: "klopp" },
  { href: "/learn/counter-leicester.html", title: "측면으로, 빠르게 이긴다", sub: "레스터 15/16 측면 축구 분석", style: "ferguson" },
];

export const learnFor = (styleId: string) => LEARN.filter((l) => l.style === styleId);
