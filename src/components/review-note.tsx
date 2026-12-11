import Link from "next/link";

/** 경기 복습 노트 (12/11 정현님: 질문 대신 경기 끝나고 복습하는 노트만). 비어 있으면 조용히 한 줄 */
export function ReviewNote({ about, href, notes }: { about: string; href: string; notes: { kind: string; body: string }[] }) {
  const rows = [
    { label: "잘된 점", kind: "good" },
    { label: "안된 점", kind: "improve" },
    { label: "다음에 개선할 부분", kind: "next_focus" },
  ]
    .map((r) => ({ ...r, items: notes.filter((n) => n.kind === r.kind && n.body.trim()).map((n) => n.body) }))
    .filter((r) => r.items.length);
  return (
    <section className="card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">경기 복습 노트</h2>
        <Link href={href} className="shrink-0 text-sm text-muted">
          {rows.length ? "고치기 ›" : "적기 ›"}
        </Link>
      </div>
      <p className="mt-0.5 text-xs text-muted">{about}</p>
      {rows.length ? (
        <dl className="mt-3 space-y-2.5 text-sm">
          {rows.map((r) => (
            <div key={r.kind}>
              <dt className="text-xs font-semibold text-pitch">{r.label}</dt>
              {r.items.map((t, i) => (
                <dd key={i} className="mt-0.5 whitespace-pre-line">
                  {r.kind === "next_focus" && r.items.length > 1 ? `${i + 1}. ${t}` : t}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-muted">잘된 점 · 안된 점 · 다음에 개선할 부분을 적어 두면 여기서 다시 봐요.</p>
      )}
    </section>
  );
}
