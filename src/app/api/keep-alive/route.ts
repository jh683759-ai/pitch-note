import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

// 없는 공유 링크. 32자가 넘어야 DB가 share_links 표를 실제로 찾아본다(share_token_ok). 결과는 늘 null.
const NO_SUCH_LINK = "keep-alive-no-such-share-link-0000000000";

/**
 * Supabase 무료 플랜은 7일 동안 DB 요청이 적으면 프로젝트를 멈춘다.
 * Vercel이 하루 네 번(vercel.json) 불러 DB를 한 번씩 읽기만 한다. 쓰는 것도, 밖으로 내보내는 팀 데이터도 없다.
 * 기준: https://supabase.com/docs/guides/platform/free-project-pausing (하루 몇 번이면 보통 충분, 보장은 Pro만)
 */
export async function GET(request: Request) {
  // CRON_SECRET이 있으면 Vercel이 이 값을 같이 보낸다. 없어도 읽기 한 번뿐이라 그대로 동작한다.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

  const env = supabaseEnv();
  if (!env) return Response.json({ ok: false }, { status: 503 });

  const supabase = createClient<Database>(env.url, env.key, { auth: { persistSession: false } });
  const { error } = await supabase.rpc("shared_overview", { p_token: NO_SUCH_LINK });
  if (error) {
    console.error("keep-alive", error.message);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true });
}
