const key='lab-1.7.0',files=['./','index.html','game.js','engine.js','maze.svg','icon.png','small.png','apple.png','manifest.webmanifest','hall.webp','tall.webp','win.mp3','lose.mp3','music.mp3','beast.webp','gallery.webp','chasers.webp']
self.oninstall=e=>e.waitUntil((async()=>{const cache=await caches.open(key);await cache.addAll(files.map(f=>new Request(f,{cache:'reload'})));await self.skipWaiting()})())
self.onactivate=e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('lab-')&&k!==key)await caches.delete(k);await clients.claim()})())
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith((async()=>{const cache=await caches.open(key);return await cache.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request)})())}
