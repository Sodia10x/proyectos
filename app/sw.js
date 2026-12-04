/* SODIA: guarda la app para abrirla sin señal. Los datos y las fotos NO pasan por aquí (van directo a OneDrive). */
const V='sodia-v1';
const BASE=['./','index.html','campo.html','oficina.html','config.js','manifest.webmanifest','icon-192.png','icon-512.png','logo.png','vendor/msal-browser.min.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(V).then(c=>Promise.all(BASE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const r=e.request, u=new URL(r.url);
  if(r.method!=='GET') return;
  const fuentes=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!fuentes) return; // Microsoft y OneDrive van directo
  const fija=fuentes||/\/(vendor\/|icon-|logo\.png|apple-touch)/.test(u.pathname);
  if(fija){ e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{ if(res.ok||res.type==='opaque'){ const cp=res.clone(); caches.open(V).then(c=>c.put(r,cp)); } return res; }))); return; }
  // páginas y config: primero la red (para tener lo último), si no hay señal la copia guardada
  e.respondWith(fetch(r).then(res=>{ if(res.ok){ const cp=res.clone(); caches.open(V).then(c=>c.put(r,cp)); } return res; })
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('campo.html'))));
});
