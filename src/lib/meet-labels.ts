import { formatKickoff, formatMatchDate, type RsvpAnswer } from "@/lib/matches";

export type MeetSlot = "weekday" | "weekend";
export type MeetResult = "match" | "train" | "game" | "find" | "cancel";

export type MeetSettings = { min_match: number; min_train: number; low_action: "find" | "cancel"; open_days: number };
export type MeetSeries = { slot: MeetSlot; is_active: boolean; first_on: string; start_time: string; venue: string | null };
export type Meet = {
  id: string;
  slot: MeetSlot;
  meet_on: string;
  start_time: string;
  venue: string | null;
  closes_at: string;
  guests: number;
  /** null = 투표 중 */
  result: MeetResult | null;
  by_coach: boolean;
  going: number;
  my_answer: RsvpAnswer | null;
  /** 감독에게만 온다 */
  players: { id: string; name: string; answer: RsvpAnswer | null }[] | null;
};
export type MeetsPage = {
  settings: MeetSettings;
  series: MeetSeries[] | null;
  meets: Meet[];
  past: { id: string; meet_on: string; result: MeetResult; going: number }[];
};

export const MEET_SLOTS: Record<MeetSlot, string> = { weekday: "평일 모임", weekend: "주말 모임" };

export const MEET_RESULTS: { value: MeetResult; label: string; line: string }[] = [
  { value: "match", label: "자체전", line: "자체전으로 진행해요" },
  { value: "train", label: "훈련", line: "훈련으로 진행해요" },
  { value: "game", label: "팀 경기", line: "다른 팀과 경기해요" },
  { value: "find", label: "상대 찾기", line: "인원이 모자라 같이할 팀을 찾고 있어요" },
  { value: "cancel", label: "취소", line: "이번 모임은 쉬어요" },
];
export const meetResult = (v: MeetResult) => MEET_RESULTS.find((r) => r.value === v) ?? MEET_RESULTS[0];

/** 지금 인원으로 마감되면 무엇이 되는지 (DB의 sync_meets와 같은 규칙) */
export function resultFor(going: number, s: MeetSettings): MeetResult {
  return going >= s.min_match ? "match" : going >= s.min_train ? "train" : s.low_action;
}

/** "지금 7명이면 훈련 · 3명 더 오면 자체전" */
export function forecast(going: number, s: MeetSettings) {
  const now = `지금 ${going}명이면 ${meetResult(resultFor(going, s)).label}`;
  if (going >= s.min_match) return now;
  const [need, next] = going >= s.min_train ? [s.min_match - going, "자체전"] : [s.min_train - going, "훈련"];
  return `${now} · ${need}명 더 오면 ${next}`;
}

/** "1월 5일 (화) 오후 8:00 · 풋살장" */
export function meetWhen(m: { meet_on: string; start_time: string; venue?: string | null }) {
  return `${formatMatchDate(m.meet_on)} ${formatKickoff(m.start_time)}${m.venue ? ` · ${m.venue}` : ""}`;
}

/** 마감 = 전날 저녁 6시 */
export function closesLabel(closesAt: string) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(closesAt));
  return `${formatMatchDate(day)} 오후 6시 마감`;
}

/** 단톡방에 붙여 넣을 말 */
export function kakaoText(m: Meet, s: MeetSettings, url: string) {
  if (m.result) return `[${MEET_SLOTS[m.slot]}] ${meetWhen(m)}\n${meetResult(m.result).line} (${m.going}명)`;
  const waiting = (m.players ?? []).filter((p) => !p.answer).map((p) => p.name);
  return [
    `[${MEET_SLOTS[m.slot]} 투표] ${meetWhen(m)}`,
    forecast(m.going, s),
    waiting.length ? `아직 답 안 한 사람: ${waiting.join(", ")}` : "",
    closesLabel(m.closes_at),
    url,
  ]
    .filter(Boolean)
    .join("\n");
}
