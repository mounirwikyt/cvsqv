// Hors ligne : on sert la dernière version connue. En ligne : on prend la nouvelle, avec 3 s d'attente au plus.
const V='cvsqv-0dc86e5531',FIXES=['polices/bricolage.woff2','polices/bricolage-ext.woff2','polices/roboto.woff2','polices/roboto-ext.woff2','icone-192.png','icone-512.png','icone-masque.png'];
const TOUT=['./','index.html','app.css','polices.css','app.js','local.js','manifest.webmanifest',...FIXES];
addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(TOUT.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting()))});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const garde=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):undefined));
  if(FIXES.some(f=>u.pathname.endsWith(f))){e.respondWith(garde().then(r=>r||fetch(e.request)));return}
  e.respondWith((async()=>{const vieux=await garde(),net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
    if(!vieux)return net;net.catch(()=>{});return Promise.race([net.catch(()=>vieux),new Promise(ok=>setTimeout(()=>ok(vieux),3000))])})())});
