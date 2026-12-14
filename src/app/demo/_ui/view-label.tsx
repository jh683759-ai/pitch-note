/** 데모 화면에서 「선수 화면」「감독 화면」 구역 이름표 */
export function ViewLabel({ who, note }: { who: "선수" | "감독"; note?: string }) {
  return (
    <p className="mt-2 flex items-baseline gap-2 px-1">
      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${who === "선수" ? "bg-pitch-soft text-pitch" : "bg-line text-foreground"}`}>{who} 화면</span>
      {note && <span className="text-xs text-muted">{note}</span>}
    </p>
  );
}
