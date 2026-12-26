// Necessário para as notificações no celular
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(abas => abas[0] ? abas[0].focus() : clients.openWindow('./')));
});
