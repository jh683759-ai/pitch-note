"use client";

import { useState } from "react";
import { TapChip } from "@/app/coach/matches/ui";
import { DEMO_ROSTER } from "@/lib/demo";

// 쿼터마다 작전판에 넣어 둔 선수 (가짜). 실제 화면도 쿼터를 고르면 그 쿼터 작전판 선수가 코트 위로 들어간다.
const LINEUPS: Record<number, { gk: string; court: string[] }> = {
  1: { gk: "김골키", court: ["박픽소", "이아라", "최아라", "정피보"] },
  2: { gk: "김골키", court: ["오수비", "한유틸", "이아라", "정피보"] },
  3: { gk: "김골키", court: ["박픽소", "한유틸", "최아라", "정피보"] },
  4: { gk: "김골키", court: ["오수비", "이아라", "최아라", "정피보"] },
};
const FOR_TAGS = ["빌드업", "역습", "킥인", "코너킥", "압박으로 뺏어서", "개인 돌파"];
const AGAINST_TAGS = ["뺏긴 직후", "세트피스", "역습 허용", "개인 돌파", "GK 실수"];

type Saved = { q: number; side: "for" | "against"; scorer: string | null; assist: string | null; tags: string[] };

export function DemoRecord() {
  const [side, setSide] = useState<"for" | "against">("for");
  const [q, setQ] = useState(1);
  const [scorer, setScorer] = useState<string | null>(null);
  const [assist, setAssist] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [list, setList] = useState<Saved[]>([
    { q: 1, side: "for", scorer: "정피보", assist: "이아라", tags: ["빌드업"] },
    { q: 1, side: "against", scorer: null, assist: null, tags: ["뺏긴 직후"] },
  ]);
  const lineup = LINEUPS[q];
  const field = DEMO_ROSTER.filter((p) => p.position !== "GK");
  const toggleTag = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  const save = () => {
    setList((l) => [...l, { q, side, scorer: side === "for" ? scorer : null, assist: side === "for" ? assist : null, tags }]);
    setScorer(null);
    setAssist(null);
    setTags([]);
  };

  const quarters = [...new Set(list.map((s) => s.q))].sort((a, b) => a - b);
  const total = (s: "for" | "against") => list.filter((x) => x.side === s).length;

  return (
    <>
      <section className="card p-5 text-center">
        <p className="text-sm text-muted">vs 토요 풋살회</p>
        <p className="mt-1 text-5xl font-bold tabular-nums">
          {total("for")} <span className="text-2xl text-muted">:</span> {total("against")}
        </p>
      </section>

      <section className="card space-y-4 p-4">
        <div className="grid grid-cols-2 gap-2">
          <TapChip selected={side === "for"} onClick={() => setSide("for")}>
            ⚽ 우리 골
          </TapChip>
          <TapChip selected={side === "against"} onClick={() => setSide("against")} tone="danger">
            실점
          </TapChip>
        </div>

        <div>
          <p className="mb-1 text-sm font-semibold">몇 쿼터</p>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <TapChip key={n} selected={q === n} onClick={() => setQ(n)}>
                {n}쿼터
              </TapChip>
            ))}
          </div>
        </div>

        <p className="rounded-xl bg-line/50 px-3 py-2 text-sm">
          <span className="text-muted">코트 위 · {q}쿼터 작전판대로:</span> {lineup.court.join(", ")} · GK {lineup.gk}
          <span className="block text-xs text-muted">쿼터를 바꾸면 그 쿼터 작전판 선수로 바뀌어요. 따로 안 적어도 돼요.</span>
        </p>

        {side === "for" && (
          <>
            <div>
              <p className="mb-1 text-sm font-semibold">누가 넣었나요</p>
              <div className="grid grid-cols-3 gap-2">
                {field.map((p) => (
                  <TapChip key={p.name} selected={scorer === p.name} onClick={() => setScorer(scorer === p.name ? null : p.name)}>
                    {p.name}
                  </TapChip>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold">
                어시스트 <span className="font-normal text-muted">(선택)</span>
              </p>
              <div className="grid grid-cols-3 gap-2">
                {field
                  .filter((p) => p.name !== scorer)
                  .map((p) => (
                    <TapChip key={p.name} selected={assist === p.name} onClick={() => setAssist(assist === p.name ? null : p.name)}>
                      {p.name}
                    </TapChip>
                  ))}
              </div>
            </div>
          </>
        )}

        <div>
          <p className="mb-1 text-sm font-semibold">{side === "for" ? "어떻게 넣었나요" : "왜 먹었나요"}</p>
          <div className="flex flex-wrap gap-2">
            {(side === "for" ? FOR_TAGS : AGAINST_TAGS).map((t) => (
              <TapChip key={t} selected={tags.includes(t)} onClick={() => toggleTag(t)} tone={side === "for" ? "pitch" : "danger"}>
                {t}
              </TapChip>
            ))}
          </div>
        </div>

        <button type="button" onClick={save} className="btn-primary w-full">
          {side === "for" ? "골 저장" : "실점 저장"}
        </button>
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">쿼터별 기록</h2>
        <div className="mt-2 space-y-3">
          {quarters.map((n) => {
            const rows = list.filter((x) => x.q === n);
            const f = rows.filter((x) => x.side === "for").length;
            return (
              <div key={n}>
                <p className="text-xs font-semibold text-muted">
                  {n}쿼터 · <span className="tabular-nums">{f}:{rows.length - f}</span>
                </p>
                <ul className="mt-1 space-y-1 text-sm">
                  {rows.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      {r.side === "for" ? <span className="text-pitch">⚽</span> : <span className="text-muted">✕</span>}
                      <span>
                        {r.side === "for" ? <b>{r.scorer ?? "득점자 안 적음"}</b> : <span className="text-muted">실점</span>}
                        {r.assist && <span className="text-muted"> · 어시 {r.assist}</span>}
                        {r.tags.length > 0 && <span className="text-muted"> · {r.tags.join(" · ")}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">쌓이면 통계 화면에서 어디서 넣고 어디서 먹는지, 어떤 조합일 때 강한지 보여요.</p>
      </section>
    </>
  );
}
