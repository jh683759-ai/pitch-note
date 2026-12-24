"use client";

import { useEffect, useState } from "react";
import { deleteMeetPush, saveMeetPush } from "@/lib/meet-actions";

const SW = "/meets-sw.js";

function keyBytes(base64url: string) {
  const s = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** 켜지기를 기다린다 (방금 등록한 서비스 워커는 바로 구독이 안 된다) */
async function activeRegistration(scope: string) {
  const reg = await navigator.serviceWorker.register(SW, { scope });
  const worker = reg.installing ?? reg.waiting;
  if (!reg.active && worker) {
    await new Promise<void>((done) => worker.addEventListener("statechange", () => worker.state === "activated" && done()));
  }
  return reg;
}

/**
 * 휴대폰 알림 켜기. 모임 화면 전용 서비스 워커(범위 = 이 화면)라 기존 앱의 sw.js와 섞이지 않는다.
 * 아이폰은 홈 화면에 설치한 앱에서만 된다 (iOS 규칙).
 */
export function MeetPush({ vapidKey, scope, coach }: { vapidKey: string; scope: string; coach: boolean }) {
  const [state, setState] = useState<"checking" | "unsupported" | "off" | "on" | "busy">("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker
      .getRegistrations()
      .then((all) => all.find((r) => new URL(r.scope).pathname === scope)?.pushManager.getSubscription())
      .then((sub) => setState(sub && Notification.permission === "granted" ? "on" : "off"))
      .catch(() => setState("off"));
  }, [scope]);

  const turnOn = async () => {
    setError(null);
    setState("busy");
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        setState("off");
        setError("알림이 막혀 있어요. 휴대폰 설정에서 이 사이트의 알림을 허용해 주세요.");
        return;
      }
      const reg = await activeRegistration(scope);
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) });
      const { keys } = sub.toJSON();
      const res = await saveMeetPush({ endpoint: sub.endpoint, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "" });
      if (res.error) await sub.unsubscribe();
      setError(res.error);
      setState(res.error ? "off" : "on");
    } catch {
      setState("off");
      setError("알림을 켜지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    }
  };

  const turnOff = async () => {
    setError(null);
    setState("busy");
    try {
      const all = await navigator.serviceWorker.getRegistrations();
      const sub = await all.find((r) => new URL(r.scope).pathname === scope)?.pushManager.getSubscription();
      if (sub) {
        await deleteMeetPush(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("on");
      setError("알림을 끄지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    }
  };

  if (state === "checking") return null;
  return (
    <section className="card p-4">
      <h2 className="font-semibold">휴대폰 알림</h2>
      <p className="mt-0.5 text-sm text-muted">
        {coach ? "모임 결과가 정해지면 알려 드려요." : "투표가 열릴 때, 답을 안 했을 때, 결과가 정해졌을 때만 저녁 7시쯤 알려 드려요."}
      </p>
      {state === "unsupported" ? (
        <p className="mt-2 text-sm">아이폰은 이 사이트를 홈 화면에 추가한 뒤, 그 앱으로 열면 알림을 켤 수 있어요.</p>
      ) : (
        <button
          type="button"
          disabled={state === "busy"}
          onClick={state === "on" ? turnOff : turnOn}
          className="btn-ghost mt-3 min-h-11 w-full text-sm"
        >
          {state === "busy" ? "잠시만요…" : state === "on" ? "✓ 알림 켜짐 · 끄기" : "알림 켜기"}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
