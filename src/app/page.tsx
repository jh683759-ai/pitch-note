import Link from "next/link";
import { InstallApp } from "@/components/install-app";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <p className="text-sm font-semibold text-pitch">pitch-note</p>
      <h1 className="mt-2 text-3xl leading-tight font-bold">
        이번 주 경기,
        <br />
        우리 팀이 같이 준비해요.
      </h1>
      <p className="mt-4 text-muted">
        아마추어 풋살팀 감독과 선수를 위한 팀 운영 공간. 참가 응답, 작전판과 세트피스 약속, 경기 기록과 소감까지 단톡방에 흩어지던 것을 한
        곳에서 챙겨요.
      </p>
      <Link href="/login" className="btn-primary mt-8">
        팀 로그인
      </Link>
      <InstallApp variant="button" />
    </main>
  );
}
