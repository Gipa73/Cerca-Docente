const CACHE = 'cerca-docente-v2.7';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './tailwind.css',
  './fonts/inter.css',
  './fonts/inter-latin-300-normal.woff2',
  './fonts/inter-latin-400-normal.woff2',
  './fonts/inter-latin-500-normal.woff2',
  './fonts/inter-latin-600-normal.woff2',
  './fonts/inter-latin-700-normal.woff2',
  './fonts/inter-latin-800-normal.woff2',
  './fonts/inter-latin-900-normal.woff2',
  './lib/pdf-6.5.438.min.js',
  './lib/pdf-6.5.438.worker.min.js',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;

  // La pagina (navigazione): rete-prima, così gli aggiornamenti arrivano subito.
  // Senza rete si ripiega sulla copia in cache.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Tutto il resto (script, worker, icone): cache-prima, poi rete.
  // IMPORTANTE: in caso di errore NON si restituisce l'HTML, altrimenti pdf.js
  // riceverebbe una pagina al posto del suo script e il PDF non si aprirebbe.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      // Si salvano solo risposte valide: mai pagine di errore (404, 500...).
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
