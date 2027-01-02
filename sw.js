// CIF 2.0 — cache de l'application pour démarrer vite et fonctionner hors ligne. Aucune donnée de fiche ne passe ici.
// v2.1.8 : l'appli démarre depuis le cache du téléphone (plus d'attente du réseau au lancement).
//  - version.js : cache tout de suite, et vérifiée en arrière-plan ; si elle a changé, tous les fichiers
//    de base sont rafraîchis et le bandeau « Version disponible » le signale (un toucher pour l'appliquer).
//  - modules en « ?v=x.y.z » : servis depuis le cache (une nouvelle version change l'adresse, donc ils sont rechargés).
//  - autres fichiers (index.html, app.js, style.css, images) : cache tout de suite, mise à jour en arrière-plan.
//  - « Mettre à jour » dans les réglages (cache:'reload') va toujours au réseau.
// v3.5.7 : cache renommé (cif-v6) : à l'installation de ce fichier, chaque téléphone jette tout l'ancien cache et recharge
//   l'appli depuis internet (débloque les appareils restés sur une ancienne version, ex. 3.0.0 sur Android).
//   Un fichier qui ne peut pas être mis en cache (mémoire pleine…) est quand même servi à jour depuis internet.
importScripts('./canal-sw.js');   // v4.0.0 : canal développeur, éteint sauf choix dans le mode développeur
Canal.setup({ name: 'canal-cif', repo: 'Raz0rLegend/CIF2.0' });
const CACHE = 'cif-v6';
const CORE = ['./', './index.html', './app.js', './data.js', './style.css', './version.js', './manifest.webmanifest',
  './logo.png', './logo-controle.png', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cif-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Met en cache ; pour un module versionné, retire les anciennes versions du même fichier.
async function store(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return;
  try {
    const c = await caches.open(CACHE), u = new URL(req.url);
    if (u.search) for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await c.delete(k); }
    await c.put(req, res);
  } catch (e) {}   // cache plein ou refusé : le fichier reste servi depuis internet
}
async function net(req) {
  /* page (navigation) : certains navigateurs Android refusent de recopier une requête de navigation avec des options */
  const res = await fetch(req.mode === 'navigate' ? new Request(req.url, { credentials: 'same-origin' }) : req, { cache: 'no-cache' });
  await store(req, res.clone());
  return res;
}
async function fromCache(req) {
  return (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true })) ||
    (req.mode === 'navigate' ? (await caches.match('./')) || caches.match('./index.html') : undefined);
}
async function refreshCore() {
  await Promise.all(CORE.filter(u => u !== './version.js').map(u => net(new Request(u)).catch(() => {})));
}
// Nouvelle version.js reçue : on la garde et, si elle a changé, on rafraîchit les fichiers de base.
async function gotVersion(res) {
  if (!res.ok) return;
  const c = await caches.open(CACHE), prev = await c.match('./version.js');
  const old = prev ? await prev.text() : null, txt = await res.clone().text();
  try { await c.put('./version.js', res.clone()); } catch (e) {}
  if (old !== null && txt !== old) await refreshCore();
}
async function versionFirst(req, e, reload) {
  const cached = await caches.match('./version.js');
  const live = fetch(req, { cache: 'no-cache' });
  e.waitUntil(live.then(res => gotVersion(res.clone())).catch(() => {}));
  if (!cached || reload) return live.catch(() => cached || Response.error());
  return cached;   // démarrage immédiat ; la nouvelle version éventuelle est signalée par le bandeau « Version disponible »
}

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/lib/')) return;   // v3.9.17 : modules volumineux, déjà rangés (et vérifiés) dans la base du téléphone
  const reload = req.cache === 'reload' || req.cache === 'no-store';
  const normal = () => serve(req, e, u, reload);
  e.respondWith(Canal.off() ? normal() : Canal.get(req, u).then(r => r || normal()));
});
async function serve(req, e, u, reload) {
  if (u.pathname.includes('/moteur/') || u.pathname.endsWith('/villes-monde.json')) return fetch(req);   // v4.0.0 : lecture des plaques et villes, rangées et vérifiées dans la base du téléphone
  if (u.pathname.endsWith('/version.js')) return versionFirst(req, e, reload);
  // Bouton « Mettre à jour » : réseau obligatoire
  if (reload) return net(req).catch(() => fromCache(req).then(r => r || Response.error()));
  {
    const hit = await caches.match(req);
    if (hit) {
      if (!u.search) e.waitUntil(net(req).catch(() => {}));   // fichier non versionné : mise à jour discrète pour le prochain lancement
      return hit;
    }
    try { return await net(req); }
    catch { return (await fromCache(req)) || Response.error(); }
  }
}

// v3.8.0 (préparé) : notifications envoyées par le relais (texte neutre, chiffré de bout en bout ; aucune donnée de fiche)
/* titre = le sujet (« Campagnes », « Missions du jour »…) : le nom de l'appli est déjà affiché par le téléphone */
const NTITLE = { mis: 'Missions du jour', mist: 'Missions du jour', soon: 'Missions du jour', now: 'Missions du jour', campn: 'Campagnes', campok: 'Campagnes', abn: 'Stationnements abusifs', abus: 'Stationnements abusifs', diff: 'Diffusions de recherche', testc: 'Notifications' };
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(NTITLE[d.kind] || d.title || 'CIF 2.0', { body: d.body || 'Nouvelle notification', tag: 'cif-' + (d.kind || 'info'), icon: './icon-192.png', badge: './icon-192.png', data: { kind: d.kind || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    return c ? c.focus() : self.clients.openWindow('./');
  }));
});
