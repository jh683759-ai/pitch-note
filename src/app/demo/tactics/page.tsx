import Link from "next/link";
import { DemoTactics } from "./demo-tactics";

export default function DemoTacticsPage() {
  return (
    <main className="space-y-4">
      <Link href="/demo" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 데모 팀
      </Link>
      <DemoTactics />
    </main>
  );
}
