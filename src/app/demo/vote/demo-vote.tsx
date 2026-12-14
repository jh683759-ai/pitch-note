"use client";

import { useState } from "react";
import { TapChip } from "@/app/coach/matches/ui";
import { DEMO_ROSTER } from "@/lib/demo";
import { ViewLabel } from "../_ui/view-label";

type Answer = "yes" | "no" | null;
const ME = "이아라";

export function DemoVote() {
  const [answers, setAnswers] = useState<Record<string, Answer>>({
    김골키: "yes",
    박픽소: "yes",
    이아라: null,
    최아라: "no",
    정피보: "yes",
    한유틸: null,
    오수비: "yes",
  });
  const set = (name: string, a: Answer) => setAnswers((x) => ({ ...x, [name]: a }));
  const going = Object.values(answers).filter((a) => a === "yes").length;
  const no = Object.values(answers).filter((a) => a === "no").length;
  const me = answers[ME];

  return (
    <>
      <ViewLabel who="선수" note={`${ME} 선수로 보고 있어요`} />
      <section className="card border-pitch p-4 ring-1 ring-pitch/30">
        <p className="text-xs font-semibold text-pitch">경기 참여 투표 · D-5</p>
        <p className="mt-0.5 font-bold">12월 19일 (토) 19:00 vs 강변 FS</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <TapChip selected={me === "yes"} onClick={() => set(ME, "yes")}>
            참여
          </TapChip>
          <TapChip selected={me === "no"} onClick={() => set(ME, "no")} tone="danger">
            미참여
          </TapChip>
        </div>
        <p className="mt-1 text-xs text-muted">
          {me ? "" : "감독님이 인원을 미리 알 수 있게 눌러 주세요. "}지금 {going}명 참여해요.
        </p>
        <p className="mt-1 text-xs text-muted">경기 당일에는 바꿀 수 없어요. 당일 변경은 감독님께.</p>
      </section>

      <ViewLabel who="감독" note="경기 화면 「출석 체크」 칩" />
      <section className="card p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">출석 체크</h2>
          <p className="text-sm tabular-nums text-muted">
            참가 {going} · 미참가 {no} · 아직 {DEMO_ROSTER.length - going - no}
          </p>
        </div>
        <ul className="mt-2 divide-y divide-line">
          {DEMO_ROSTER.map((p) => (
            <li key={p.name} className="flex items-center gap-2 py-2">
              <span className="w-6 text-right text-xs tabular-nums text-muted">{p.jersey}</span>
              <span className={`flex-1 text-sm ${p.name === ME ? "font-semibold" : ""}`}>
                {p.name}
                {!answers[p.name] && <span className="ml-1 text-xs text-muted">응답 없음</span>}
              </span>
              <TapChip selected={answers[p.name] === "yes"} onClick={() => set(p.name, "yes")} className="min-h-10 px-3 text-sm">
                참가
              </TapChip>
              <TapChip selected={answers[p.name] === "no"} onClick={() => set(p.name, "no")} tone="danger" className="min-h-10 px-3 text-sm">
                미참가
              </TapChip>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">감독은 응답 안 한 선수 대신 눌러 줄 수 있어요. 첫 기록을 저장하면 참가한 선수가 그대로 출전으로 들어가요.</p>
      </section>
    </>
  );
}
