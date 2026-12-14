/* CampusFlow Service Worker Notification Click Handler */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPage = event.notification?.data?.targetPage || 'dashboard';
  const targetUrl = `/?page=${encodeURIComponent(targetPage)}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'NOTIFICATION_NAVIGATE', page: targetPage });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
