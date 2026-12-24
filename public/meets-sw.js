// 정기 모임 투표 알림 전용 서비스 워커 (범위: /me/meets, /coach/meets). 페이지 요청에는 끼어들지 않는다.
self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("push", (event) => {
  let d = {};
  try {
    d = event.data ? event.data.json() : {};
  } catch {}
  event.waitUntil(
    self.registration.showNotification(d.title || "정기 모임", {
      body: d.body || "",
      icon: "/icons/icon-192.png",
      tag: d.tag, // 같은 모임 알림은 새것으로 바뀐다
      data: { url: d.url || "/me/meets" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const tab = tabs.find((t) => t.url === url);
      return tab ? tab.focus() : self.clients.openWindow(url);
    }),
  );
});
