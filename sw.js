// Triângulo S — cache offline (o mesmo jeito do sw.js do StompBox Remote).
// Ao publicar uma versão nova, mude o número do CACHE para forçar a atualização.
//
// v3.0 (30/12/2026 22:23) — só o número (o modo AT).
// v2.0 (30/12/2026 01:22) — primeira versão do app. Guarda a página (os sons estão dentro dela),
//         o manifest e o ícone. Os PNGs do ícone ficam fora da lista de propósito: quem os
//         busca é o Android, ao instalar ou atualizar o app.
//  1) A instalação busca os arquivos pulando o cache HTTP do navegador (cache: 'reload'),
//     pra o cache novo não nascer com a página velha dentro.
//  2) Abrindo o app, a cópia guardada aparece na hora; em segundo plano ele pergunta ao
//     servidor se mudou (cache: 'no-cache') e guarda a nova pra próxima abertura.
//  3) Só mexe em pedidos do próprio site.
//  4) Sem internet, uma navegação que não bate com o que está guardado recebe o index.html.
const CACHE = 'triangulo-s-v3.0';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', ev => {
  ev.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;   // (3)
  const navegacao = req.mode === 'navigate';

  const atualizar = fetch(req.url, { cache: 'no-cache' }).then(res => {   // (2)
    if (res && res.ok) {
      const copia = res.clone();
      return caches.open(CACHE).then(c => c.put(req, copia)).then(() => res);
    }
    return res;
  });
  ev.waitUntil(atualizar.catch(() => {}));

  ev.respondWith(
    caches.match(req, { ignoreSearch: navegacao }).then(hit => {
      if (hit) return hit;
      return atualizar.catch(() => navegacao ? caches.match('./index.html') : Response.error());   // (4)
    })
  );
});
