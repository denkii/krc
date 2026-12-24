/* KRC! Service Worker: Huelle sofort offline, Bilder und Modelle beim ersten Ansehen */
const V = 'krc-3', HUELLE = V + '-huelle', GUT = V + '-inhalt';
const KERN = ['./app/', './assets/css/basis.css', './assets/css/app.css', './assets/js/app.js', './assets/js/common.js', './assets/js/i18n.js', './assets/js/builder.js', './assets/js/krach.js', './assets/data/menu.json', './assets/fonts/geologica-krc.woff2', './assets/img/krc-hell.svg', './assets/img/krc-mk-hell.svg', './assets/img/icon.svg', './assets/img/stempel.webp', './manifest.webmanifest'];
addEventListener('install', e => e.waitUntil(caches.open(HUELLE).then(c => c.addAll(KERN))));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('krc-') && !n.startsWith(V)).map(n => caches.delete(n)))).then(() => clients.claim())));
const merke = async (r, a) => { if (a.ok && a.type === 'basic') { const c = await caches.open(GUT); c.put(r, a.clone()); } return a; };
// Bild in einer anderen Groesse nehmen, wenn die verlangte ohne Empfang fehlt
const ersatz = async u => { const m = u.pathname.match(/^(.*\/cut\/.+-)(?:420|720|1200)\.webp$/); if (m) for (const w of [720, 420, 1200]) { const t = await caches.match(`${m[1]}${w}.webp`); if (t) return t; } return Response.error(); };
// Die App schickt nach dem ersten Oeffnen eine Liste mit Bildern, damit sie danach auch ohne Empfang vollstaendig ist
addEventListener('message', e => { if (!Array.isArray(e.data?.vorrat)) return; e.waitUntil(caches.open(GUT).then(async c => { for (const p of e.data.vorrat) { const u = new URL(p, location); if (u.origin === location.origin && !(await caches.match(u))) await c.add(u).catch(() => {}); } })); });
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname) || u.pathname.endsWith('.mp4') || r.headers.has('range')) return;      // Film nie speichern: zu gross, und Safari braucht dafuer Teilantworten
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(a => merke(r, a)).catch(async () => (await caches.match(r, { ignoreSearch: true })) || caches.match('./app/'))); return; }
  if (/\.(webp|glb|woff2|svg|png|jpg)$/.test(u.pathname)) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(t => t || fetch(r).then(a => merke(r, a)).catch(() => ersatz(u)))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(t => { const n = fetch(r).then(a => merke(r, a)).catch(() => t); return t || n; }));
});
