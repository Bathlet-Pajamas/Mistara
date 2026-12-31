/* Uses the newest files when there is internet, and the last saved copy when there isn't. */
const CACHE = 'mistara-files';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'battle.js', 'summons.js', 'music.js', 'map.js', 'orbs.js', 'book.js', 'chest.js', 'dm.js', 'pics.js', 'things.js', 'sprites.js', 'font.woff', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', ...['icon', 'sky', 'waves', 'ship', 'float', 'spray', 'props', 'clouds'].map(n => `highwind/${n}.png`),
  ...['characters', 'items', 'weapons', 'armor', 'spells', 'enemies', 'bosses'].map(n => `data/${n}.json`),
  ...['meadow', 'forest', 'waterfall', 'snowy-forest', 'rocky-mountain', 'cave', 'city', 'reactor', 'train-station', 'slums', 'flower-church', 'dorfer-lab', 'bird-farm', 'swamp', 'beach', 'desert', 'gold-saucer', 'red-canyon', 'spooky-mansion', 'jungle-temple', 'crystal-forest', 'harbor', 'airship', 'underwater', 'snow', 'volcano', 'lifestream'].map(n => `scenes/${n}.png`)];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = () => cache.match(e.request, { ignoreSearch: true });
    const slow = new AbortController();
    const timer = setTimeout(() => slow.abort(), 4000); // weak signal: don't leave the table waiting
    try {
      const fresh = await fetch(e.request.url, { cache: 'no-cache', signal: slow.signal });
      if (fresh.ok) await cache.put(e.request, fresh.clone());
      return fresh.ok ? fresh : (await saved()) || fresh;
    } catch (err) {
      return (await saved()) || Response.error();
    } finally {
      clearTimeout(timer);
    }
  })());
});
