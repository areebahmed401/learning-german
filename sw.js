// Offline cache so Deutschweg works as a home-screen app (iPhone: Safari → Share → Add to Home Screen).
// Install saves the app shell plus every lesson, place and dictionary file that roadmap.json and
// alltag.json list, so new content is cached without editing this file. Requests go to the network
// first (so updates show at once) and fall back to the cache when offline or after TIMEOUT ms.
// Bump VERSION to drop old caches; tests/sw.test.mjs checks SHELL lists every js/css file.
const VERSION = 'v1';
const CACHE = `deutschweg-${VERSION}`;
const FONTS = 'deutschweg-fonts';
const TIMEOUT = 3000;

const SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'css/app.css', 'css/translator.css',
  'js/adapt.js', 'js/anki.js', 'js/app.js', 'js/cards.js', 'js/daily.js', 'js/exercises.js',
  'js/lesson.js', 'js/mindmap-modal.js', 'js/mindmap.js', 'js/place.js', 'js/prep.js',
  'js/prepview.js', 'js/progress.js', 'js/quiz.js', 'js/road.js', 'js/settings.js', 'js/sheet.js',
  'js/speech.js', 'js/srs.js', 'js/umlaut.js', 'js/util.js', 'js/wordorder.js',
  'js/translator/conjugate.js', 'js/translator/decline.js', 'js/translator/dictionary.js',
  'js/translator/online.js', 'js/translator/panel.js',
  'data/roadmap.json', 'data/alltag.json', 'data/prepositions.json',
  'data/dictionary/core.json', 'data/dictionary/strong-verbs.json',
];

async function contentFiles() {
  const get = (u) => fetch(u, { cache: 'reload' }).then((r) => r.json());
  const [roadmap, alltag] = await Promise.all([get('data/roadmap.json'), get('data/alltag.json')]);
  const lessons = roadmap.levels.flatMap((l) =>
    (l.milestones || []).map((m) => `data/lessons/${l.id.toLowerCase()}/${m.id}.json`));
  const places = alltag.chapters.flatMap((c) =>
    c.stops.filter((s) => !s.soon).map((s) => `data/places/${s.id}.json`));
  return [...lessons, ...places];
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const files = [...SHELL, ...(await contentFiles())];
    await cache.addAll(files.map((u) => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== FONTS) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Network first; on failure or timeout, the cached copy. Fresh responses refresh the cache.
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const timer = new Promise((resolve) => setTimeout(resolve, TIMEOUT));
  try {
    const res = await Promise.race([net, timer]);
    if (res) return res;
  } catch {}
  const hit = await cache.match(req, { ignoreSearch: true })
    || (req.mode === 'navigate' ? await cache.match('index.html') : undefined);
  return hit || net; // nothing cached: keep waiting for the network
}

// Google Fonts: cache first, so the font also shows offline once seen.
async function cacheFirst(req) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req));
  else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(cacheFirst(req));
  // anything else (the online translator lookup) goes straight to the network
});
