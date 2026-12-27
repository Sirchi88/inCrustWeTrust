// Nur für Mitteilungen an Dani. Es wird nichts zwischengespeichert.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('Es gibt Neues bei den Bestellungen', { body: 'Tipp drauf, dann siehst du sie.', icon: 'img/icon-192.png', tag: 'bestellung', renotify: true })));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./#admin'))); });
