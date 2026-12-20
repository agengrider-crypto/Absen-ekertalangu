/* Service worker E-Kertalangu — khusus Web Push.
   Tidak melakukan caching/fetch agar tidak mengganggu tombol Unduh dan cache yang sudah ada. */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { title: "E-Kertalangu", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "E-Kertalangu";
  const options = {
    body: data.body || "",
    icon: data.icon || "/logo192.png",
    badge: "/logo192.png",
    tag: data.tag || "ekertalangu",
    renotify: false,
    data: { url: data.url || "/area/peserta" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/area/peserta";
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of all) {
      try {
        const url = new URL(client.url);
        if (url.origin === self.location.origin) {
          await client.focus();
          if ("navigate" in client) {
            try { await client.navigate(target); } catch (_) { /* abaikan */ }
          }
          return;
        }
      } catch (_) { /* lanjut */ }
    }
    if (self.clients.openWindow) {
      await self.clients.openWindow(target);
    }
  })());
});
