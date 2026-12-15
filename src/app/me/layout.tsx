import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRole } from "@/lib/role";
import { AccountMenu } from "@/components/account-menu";
import { InstallApp } from "@/components/install-app";
import { UnsavedGuard } from "@/components/unsaved-guard";

// 선수 계정 화면. 감독·기록원·승인 대기는 /coach가 맡는다.
export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if ((await getRole()) !== "player") redirect("/coach");
  const { data: me } = await supabase.from("members").select("display_name").eq("user_id", user.id).maybeSingle();
  const displayName = me?.display_name ?? String(user.user_metadata?.display_name ?? "");

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-line bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <Link href="/" aria-label="사이트 홈으로" className="-ml-2 flex min-h-10 items-center px-2 font-bold text-pitch">
            pitch-note
          </Link>
          <AccountMenu initial={displayName.trim().charAt(0) || "나"} role={`${displayName || "내 계정"} · 선수`} links={[{ href: "/", label: "사이트 홈" }]} />
        </div>
      </header>
      <div className="mx-auto max-w-xl px-4 pt-6 pb-28">
        <InstallApp />
        {children}
      </div>
      <Suspense>
        <UnsavedGuard />
      </Suspense>
      {/* 정현님 12/10: 연습·자료 탭을 뺐다. 내 기록 하나라 아래 탭 줄도 없다 */}
    </div>
  );
}
