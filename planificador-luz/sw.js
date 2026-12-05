const CACHE='canvas90-luz-v12';
const FILES=['./','./index.html','./styles.css','./app.js','./camera-view.js','./core.js','./vendor/three.min.js','./equipo.json','./manifest.webmanifest','./icon.svg','./modelos/maniqui.glb'];
// Instala sin esperar y salta la caché HTTP del navegador para no guardar archivos viejos.
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
// Red primero: con conexión siempre llega la última versión; sin conexión usa la copia guardada.
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;event.respondWith(fetch(event.request,{cache:'no-cache'}).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;}).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./index.html'))));});
