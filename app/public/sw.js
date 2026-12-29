// Nur für Mitteilungen an Dani. Es wird nichts zwischengespeichert.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Je Bestellung eine Mitteilung: Ändert oder storniert jemand, ersetzt die neue die alte
self.addEventListener('push', e => { let m = {}; try { m = e.data?.json() || {}; } catch { } e.waitUntil(self.registration.showNotification(m.titel || 'Es gibt Neues bei den Bestellungen', { body: m.text || 'Tipp drauf, dann siehst du sie.', icon: 'img/icon-192.png', tag: m.id || 'bestellung', renotify: true })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./#admin'))); });
