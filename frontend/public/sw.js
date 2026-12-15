// Studify service worker: shows chat alerts while the site is closed, and opens Connect when one is tapped.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { /* plain text push */ }
  event.waitUntil(self.registration.showNotification(data.title || "Studify", {
    body: data.body || "You have a new message",
    tag: data.tag || "studify-chat",
    icon: "studify-logo.svg",
    data: { url: data.url || "connect" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "connect", self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const client of list) {
      if (client.url.startsWith(self.registration.scope) && "focus" in client) { client.navigate(target); return client.focus(); }
    }
    return self.clients.openWindow(target);
  }));
});
