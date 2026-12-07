import { WARMUP, WARMUP_SOURCE } from "@/lib/conditioning";

/** 경기 전 10분 부상 예방 워밍업. 접어 두고, 펼치면 순서대로. */
export function WarmupCard({ open = false }: { open?: boolean }) {
  const total = WARMUP.reduce((s, w) => s + w.min, 0);
  return (
    <details className="card group p-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">경기 전 {total}분 워밍업</span>
          <span className="block text-xs text-muted">부상 예방 · 장비 없이 · 다 같이</span>
        </span>
        <span className="text-sm text-muted group-open:hidden">펼치기</span>
        <span className="hidden text-sm text-muted group-open:inline">접기</span>
      </summary>
      <ol className="mt-3 divide-y divide-line">
        {WARMUP.map((w, i) => (
          <li key={w.name} className="flex gap-3 py-2">
            <span className="w-5 shrink-0 font-semibold text-pitch tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{w.name}</span>
              <span className="block text-xs text-muted">{w.how}</span>
            </span>
            <span className="shrink-0 text-xs text-muted tabular-nums">{w.min}분</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">{WARMUP_SOURCE}</p>
    </details>
  );
}
