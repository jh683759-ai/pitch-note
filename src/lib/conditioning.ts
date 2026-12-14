import type { SetBoard } from "./set-play-board";
/**
 * 프로 구단 운영을 아마추어 크기로.
 *  - 경기 전 10분 부상 예방 워밍업 (FIFA 11+를 줄인 판)
 *  - 경기 다음 날 30초 컨디션 체크 (RPE × 분 = sRPE, 몸 상태, 아픈 부위)
 *  - 세트피스 약속 (킥인·코너)
 * 근거·우선순위: '아마추어 팀에 프로 구단 운영 가져오기' 문서.
 */

/** 경기 전 10분 워밍업. 인조잔디에서 엎드리는 동작은 뺐다. */
export const WARMUP: { min: number; name: string; how: string }[] = [
  { min: 2, name: "가볍게 달리기", how: "코트 두 바퀴, 무릎 들기·엉덩이 차기 섞어서" },
  { min: 1, name: "스쿼트 + 런지", how: "천천히 10개씩. 무릎이 안쪽으로 모이지 않게" },
  { min: 1, name: "서서 햄스트링 늘리기", how: "한 발로 서서 상체를 앞으로 숙였다 펴기, 양쪽 6개" },
  { min: 1, name: "한 발 균형", how: "한 발로 서서 공 주고받기, 양쪽 30초" },
  { min: 1, name: "옆 점프·착지", how: "옆으로 뛰고 무릎 굽혀 2초 버티기, 양쪽 5개" },
  { min: 2, name: "방향 전환 달리기", how: "5m 달리고 꺾기, 점점 빠르게" },
  { min: 2, name: "볼 터치", how: "2인 패스, 마지막 30초는 경기 속도로" },
];

export const WARMUP_SOURCE = "FIFA가 만든 부상 예방 운동(11+)을 10분으로 줄였어요. 꾸준히 할수록 부상이 줄어요(연구에서 약 30~46%).";

/**
 * 경기 후 몸 관리 (정현님 12/11: 컨디션 체크 대신 워밍업처럼 안내만. 경기 사이가 길어 회복은 거의 된다).
 * 근거: 축구 회복 리뷰 — 수분·식사가 근거 가장 강하고 수면은 중간 (Nédélec 2013 Sports Med 'Recovery in soccer II', PMC9465732 2022 리뷰).
 * 우유·1시간 안 식사는 Nédélec 2013. '며칠 아프면 감독님께'는 [판단].
 */
export const RECOVERY: { name: string; how: string }[] = [
  { name: "물 충분히", how: "끝나고 바로, 땀 흘린 만큼. 그날 저녁까지 조금씩 계속" },
  { name: "1시간 안에 밥", how: "밥·면 같은 탄수화물 + 고기·달걀·두부. 우유 한 잔도 좋아요" },
  { name: "그날 밤 푹 자기", how: "평소 시간에 눕고 자기 전 휴대폰은 줄이기" },
  { name: "다음 날 가볍게 움직이기", how: "걷기·가벼운 스트레칭 정도. 무리한 운동은 하루 쉬기" },
  { name: "아픈 곳은 쉬게", how: "붓거나 며칠 지나도 아프면 감독님께 말해 주세요" },
];
export const RECOVERY_SOURCE = "축구 회복 연구에서 효과가 가장 확실한 건 물·식사, 그다음이 잠이에요.";

export type Body = "good" | "ok" | "sore" | "hurt";
export const BODY: { value: Body; label: string }[] = [
  { value: "good", label: "좋음" },
  { value: "ok", label: "보통" },
  { value: "sore", label: "뻐근함" },
  { value: "hurt", label: "아픔" },
];
export const bodyLabel = (b: string) => BODY.find((x) => x.value === b)?.label ?? b;

export const PARTS: { value: string; label: string }[] = [
  { value: "hamstring", label: "허벅지 뒤" },
  { value: "thigh", label: "허벅지 앞" },
  { value: "groin", label: "사타구니" },
  { value: "knee", label: "무릎" },
  { value: "calf", label: "종아리" },
  { value: "ankle", label: "발목" },
  { value: "back", label: "허리" },
  { value: "other", label: "기타" },
];
export const partLabel = (p: string) => PARTS.find((x) => x.value === p)?.label ?? p;

export const MINUTES = [20, 40, 60, 80] as const;

/** 답한 뒤 보여 주는 회복 한 줄 */
export function recoveryTip(body: Body, parts: string[]) {
  const where = parts.length ? parts.map(partLabel).join("·") : "아픈 곳";
  // 받침에 맞춘 은/는 (12/11: '허리은'처럼 틀리던 것)
  const last = where.charCodeAt(where.length - 1) - 0xac00;
  const topic = `${where}${last >= 0 && last < 11172 && last % 28 !== 0 ? "은" : "는"}`;
  switch (body) {
    case "good":
      return "좋아요. 오늘은 10분 걷기나 가벼운 스트레칭이면 충분해요.";
    case "ok":
      return "물 자주 마시고, 오늘 밤은 평소보다 조금 일찍 자요.";
    case "sore":
      return `${topic} 오늘 가볍게 풀어만 주고, 이틀 뒤에도 뻐근하면 감독님께 말해 주세요.`;
    case "hurt":
      return `${topic} 쉬어 주세요. 3일 넘게 아프거나 붓기가 있으면 병원에 가 보세요.`;
  }
}

export type MyCheckin = {
  match_id: string;
  played_on: string;
  opponent: string;
  answered: { rpe: number; minutes: number | null; body: Body; sore_parts: string[] } | null;
};

export type Situation = "kick_in" | "corner" | "free_kick";
export type Side = "attack" | "defense";
export const SITUATIONS: { value: Situation; label: string }[] = [
  { value: "kick_in", label: "킥인" },
  { value: "corner", label: "코너" },
  { value: "free_kick", label: "프리킥" },
];
export const SIDES: { value: Side; label: string }[] = [
  { value: "attack", label: "공격" },
  { value: "defense", label: "수비" },
];
export const playTag = (s: string, d: string) =>
  `${SITUATIONS.find((x) => x.value === s)?.label ?? s} ${SIDES.find((x) => x.value === d)?.label ?? d}`;

/** board: 세트피스 판 (읽을 때 빈 판은 상황별 기본 자리로 채운다) */
export type SetPlay = {
  id: string;
  situation: Situation;
  side: Side;
  title: string;
  steps: string[];
  board: SetBoard;
  /** 축구 유형 약속 번호 (12/10): 선수 화면 쿼터 칩에서 그 쿼터 인원으로 다시 그린다 */
  tpl?: { style: string; i: number };
};

export type CheckinRow = { player_id: string; rpe: number; minutes: number | null; body: Body; sore_parts: string[] };

/** 조심할 선수: 아픔 먼저, 그다음 뻐근함 */
export function watchList(rows: CheckinRow[]) {
  return rows
    .filter((r) => r.body === "hurt" || r.body === "sore")
    .sort((a, b) => (a.body === b.body ? b.rpe - a.rpe : a.body === "hurt" ? -1 : 1));
}
