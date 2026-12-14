import Link from "next/link";
import { notFound } from "next/navigation";
import { DEMO_MATCHES, demoMatch } from "@/lib/demo";
import { MatchReview } from "@/components/match-review";

export function generateStaticParams() {
  return DEMO_MATCHES.map((m) => ({ id: m.id }));
}

export default async function DemoMatch({ params }: { params: Promise<{ id: string }> }) {
  const m = demoMatch((await params).id);
  if (!m) notFound();
  return (
    <main className="space-y-4">
      <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted">
        ← 처음으로
      </Link>
      <MatchReview m={m} />
    </main>
  );
}
