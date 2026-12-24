import { createClient } from "@supabase/supabase-js";
import { sendNotification } from "web-push";
import type { Database } from "@/lib/database.types";
import { closesLabel, MEET_SLOTS, meetResult, meetWhen, type MeetResult } from "@/lib/meet-labels";
import { supabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Row = Database["public"]["Functions"]["meet_push_queue"]["Returns"][number];

/**
 * 하루 한 번(저녁 7시쯤, vercel.json) Vercel이 부른다: 투표를 열고, 마감된 투표를 정하고, 알림을 보낸다.
 * service_role 키는 쓰지 않는다. DB 함수가 CRON_SECRET(sha256로만 저장)을 확인하고 필요한 줄만 내준다.
 */
export async function GET(request: Request) {
  const { CRON_SECRET: secret, VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv } = process.env;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const env = supabaseEnv();
  // 알림 키가 없는데 대기열을 꺼내면 '보냄'으로 적혀 버린다
  if (!env || !pub || !priv) return Response.json({ error: "알림 환경변수가 없어요" }, { status: 503 });

  const supabase = createClient<Database>(env.url, env.key, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("meet_push_queue", { p_secret: secret });
  if (error) {
    console.error("meet_push_queue", error.message);
    return Response.json({ error: "알림 대기열을 읽지 못했어요" }, { status: 500 });
  }

  const subject = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pitch-note-seven.vercel.app";
  const gone: string[] = [];
  const sent = await Promise.allSettled(
    // async라 한 줄이 잘못돼도 나머지는 보낸다
    data.map(async (r) =>
      sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, JSON.stringify(notice(r)), {
        vapidDetails: { subject, publicKey: pub, privateKey: priv },
        TTL: 12 * 60 * 60,
        timeout: 10_000,
      }).catch((e: { statusCode?: number }) => {
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(r.endpoint);
        else console.error("push", new URL(r.endpoint).host, e.statusCode);
        throw e;
      }),
    ),
  );
  if (gone.length) await supabase.rpc("meet_push_gone", { p_secret: secret, p_endpoints: gone });
  const ok = sent.filter((s) => s.status === "fulfilled").length;
  return Response.json({ sent: ok, failed: sent.length - ok });
}

function notice(r: Row) {
  const slot = MEET_SLOTS[weekend(r.meet_on) ? "weekend" : "weekday"];
  const base = { tag: `meet-${r.meet_id}`, url: r.is_coach ? "/coach/meets" : "/me/meets" };
  const when = meetWhen(r);
  if (r.kind === "result")
    return { ...base, title: `${slot}: ${meetResult(r.result as MeetResult).label}`, body: `${when} · ${r.going}명` };
  if (r.kind === "open") return { ...base, title: `${slot} 투표가 열렸어요`, body: `${when}. 참여할지 눌러 주세요.` };
  return { ...base, title: `${slot}, 올 수 있어요?`, body: `${when} · 지금 ${r.going}명. ${closesLabel(closesAt(r.meet_on))}` };
}

const weekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());
const closesAt = (day: string) => new Date(new Date(`${day}T18:00:00+09:00`).getTime() - 86_400_000).toISOString();
