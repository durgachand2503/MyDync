/* MyDync Web Push & Notification Click Handler (imported by Workbox SW) */
self.addEventListener('push', (event) => {
  let payload = {
    title: 'MyDync Reminder',
    body: 'You have an upcoming update.',
    route: '/',
    tag: 'mydync-push',
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    }
  } catch {
    const text = event.data ? event.data.text() : '';
    if (text) payload.body = text;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/pwa-192.png',
      badge: '/icons/pwa-192.png',
      tag: payload.tag || 'mydync-push',
      renotify: false,
      data: { route: payload.route || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetRoute = (event.notification.data && event.notification.data.route) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetRoute);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetRoute);
      }
      return undefined;
    }),
  );
});
