"use client";

import { useState } from "react";
import { DEMO_ROSTER } from "@/lib/demo";
import { ViewLabel } from "../_ui/view-label";

const ME = "이아라";
const FIELD = DEMO_ROSTER.slice(0, 5);

export function DemoTalk() {
  // 경기 전: 선수별 요구 사항
  const [reqs, setReqs] = useState<Record<string, string>>({
    김골키: "킥인 수비 때 벽 위치 먼저 불러 주기",
    박픽소: "뺏기면 바로 내 자리로",
    이아라: "",
    최아라: "측면에서 한 번 더 안으로 치고 들어가기",
    정피보: "",
  });
  const [sentReq, setSentReq] = useState<Record<string, string>>({ ...reqs });

  // 경기 후: 선수 소감 ↔ 감독 한 마디
  const [feelDraft, setFeelDraft] = useState("");
  const [myFeel, setMyFeel] = useState<string | null>(null);
  const feels: Record<string, string | null> = {
    김골키: "후반에 소리를 덜 질렀다. 다음엔 끝까지.",
    박픽소: null,
    이아라: myFeel,
    최아라: "크로스 두 번 다 짧았다.",
    정피보: "골은 넣었는데 압박을 늦게 갔다.",
  };
  const [msgs, setMsgs] = useState<Record<string, string>>({ 김골키: "", 박픽소: "", 이아라: "", 최아라: "", 정피보: "" });
  const [sentMsg, setSentMsg] = useState<Record<string, string>>({});

  return (
    <>
      <h2 className="px-1 pt-2 text-lg font-bold">① 경기 전 · 선수별 요구 사항</h2>
      <ViewLabel who="감독" note="경기 화면 「경기 전」 탭" />
      <section className="card space-y-3 p-4">
        <div>
          <h3 className="font-semibold">선수별 요구 사항</h3>
          <p className="text-xs text-muted">한 사람에게 한 가지만. 선수는 자기 것만 봐요.</p>
        </div>
        <ul className="space-y-2">
          {FIELD.map((p) => (
            <li key={p.name} className="flex items-center gap-2">
              <span className={`w-16 shrink-0 truncate text-sm ${p.name === ME ? "font-semibold" : ""}`}>{p.name}</span>
              <input
                value={reqs[p.name]}
                onChange={(e) => setReqs((x) => ({ ...x, [p.name]: e.target.value }))}
                placeholder={p.name === ME ? "예) 수비 때 오른쪽 먼저 막기" : ""}
                className="input"
                maxLength={300}
              />
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setSentReq({ ...reqs })} className="btn-primary w-full">
          요구 사항 저장
        </button>
      </section>
      <ViewLabel who="선수" note={`${ME} 선수 「다음 경기 준비」`} />
      <section className="rounded-2xl bg-pitch-soft p-4">
        <p className="text-sm font-semibold text-pitch">감독님이 나에게</p>
        <p className="mt-1">{sentReq[ME] || <span className="text-sm text-muted">위에서 {ME} 칸에 적고 저장해 보세요.</span>}</p>
      </section>

      <h2 className="px-1 pt-6 text-lg font-bold">② 경기 후 · 소감과 한 마디</h2>
      <ViewLabel who="선수" note={`${ME} 선수 경기 화면`} />
      <section className="card space-y-3 p-4">
        {sentMsg[ME] && (
          <div className="rounded-xl bg-pitch-soft p-3">
            <p className="text-sm font-semibold text-pitch">감독님이 나에게</p>
            <p className="mt-1 whitespace-pre-line">{sentMsg[ME]}</p>
          </div>
        )}
        <div>
          <h3 className="font-semibold">경기 소감</h3>
          <p className="text-xs text-muted">감독님께 가요. 나와 감독님만 봐요.</p>
        </div>
        <textarea
          value={feelDraft}
          onChange={(e) => setFeelDraft(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="예) 압박은 잘 됐는데 슈팅 전에 고개를 못 들었다"
          className="input"
        />
        <button type="button" disabled={!feelDraft.trim()} onClick={() => setMyFeel(feelDraft.trim())} className="btn-primary w-full disabled:opacity-50">
          {myFeel && myFeel === feelDraft.trim() ? "보냈어요" : "저장"}
        </button>
      </section>

      <ViewLabel who="감독" note="경기 화면 「경기 후」 탭" />
      <section className="card space-y-3 p-4">
        <div>
          <h3 className="font-semibold">
            선수 소감 · 감독 한 마디{" "}
            <span className="text-sm font-normal text-muted">
              소감 {Object.values(feels).filter(Boolean).length}/{FIELD.length}명
            </span>
          </h3>
          <p className="text-xs text-muted">한 마디는 그 선수만 경기 화면에서 봐요.</p>
        </div>
        <ul className="divide-y divide-line">
          {FIELD.map((p) => (
            <li key={p.name} className="space-y-1.5 py-3">
              <p className={`text-sm font-semibold ${p.name === ME ? "text-pitch" : ""}`}>{p.name}</p>
              {feels[p.name] ? (
                <p className="whitespace-pre-line rounded-xl bg-line/50 px-3 py-2 text-sm">{feels[p.name]}</p>
              ) : (
                <p className="text-xs text-muted">아직 소감 안 씀{p.name === ME ? " · 위에서 소감을 저장해 보세요" : ""}</p>
              )}
              <textarea
                value={msgs[p.name]}
                onChange={(e) => setMsgs((x) => ({ ...x, [p.name]: e.target.value }))}
                rows={2}
                maxLength={500}
                placeholder="감독 한 마디"
                className="input"
              />
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setSentMsg({ ...msgs })} className="btn-primary w-full">
          한 마디 저장
        </button>
        <p className="text-xs text-muted">{ME} 칸에 적고 저장하면 위 선수 화면에 「감독님이 나에게」가 떠요.</p>
      </section>
    </>
  );
}
