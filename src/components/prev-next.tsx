import Link from "next/link";

/**
 * 묶음 안 카드 넘기기 (12/15 정현님: 숫자 1·공간 2·질적 3·위치 4 — 2에서는 1이 ←, 3이 →, 4에서는 ←만).
 * GOV.UK 디자인 시스템 페이지 넘김(이전·다음 + 제목, 끝 쪽은 하나만) 방식
 * https://design-system.service.gov.uk/components/pagination/
 */
type Item = { href: string; title: string };
export function PrevNext({ prev, next, pos, total, group }: { prev?: Item; next?: Item; pos: number; total: number; group: string }) {
  return (
    <nav aria-label={`${group} 카드 넘기기`} className="space-y-2">
      <p className="text-center text-xs text-muted">
        {group} · {pos} / {total}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {prev ? (
          <Link href={prev.href} className="card flex min-h-14 flex-col justify-center px-3 py-2">
            <span className="text-xs text-muted">← 이전</span>
            <span className="text-sm font-semibold">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={next.href} className="card flex min-h-14 flex-col items-end justify-center px-3 py-2 text-right">
            <span className="text-xs text-muted">다음 →</span>
            <span className="text-sm font-semibold">{next.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}
