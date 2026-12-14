import { RECOVERY, RECOVERY_SOURCE } from "@/lib/conditioning";

/** 경기 후 몸 관리 안내 (워밍업 카드처럼 안내만, 입력 없음). 정현님 12/11 */
export function RecoveryCard({ open = false }: { open?: boolean }) {
  return (
    <details className="card group p-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">경기 후 몸 관리</span>
          <span className="block text-xs text-muted">다음 경기까지 이것만 챙겨요</span>
        </span>
        <span className="text-sm text-muted group-open:hidden">펼치기</span>
        <span className="hidden text-sm text-muted group-open:inline">접기</span>
      </summary>
      <ol className="mt-3 divide-y divide-line">
        {RECOVERY.map((r, i) => (
          <li key={r.name} className="flex gap-3 py-2">
            <span className="w-5 shrink-0 font-semibold text-pitch tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{r.name}</span>
              <span className="block text-xs text-muted">{r.how}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">{RECOVERY_SOURCE}</p>
    </details>
  );
}
