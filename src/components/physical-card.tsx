import Link from "next/link";

/** 혼자 하는 피지컬 훈련 안내로 가는 카드 (정현님 12/31). 안내만, 입력·저장 없음 */
export function PhysicalCard() {
  return (
    <Link href="/me/train" className="card flex items-center gap-3 p-4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">혼자 하는 피지컬 놀이</span>
        <span className="block text-xs text-muted">공 하나로 20분 · 하고 싶은 것 하나만</span>
      </span>
      <span className="shrink-0 text-sm text-muted">보기 ›</span>
    </Link>
  );
}
