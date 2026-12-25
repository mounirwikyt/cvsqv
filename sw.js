// Hors ligne : on sert la dernière version connue. En ligne : on prend la nouvelle, avec 3 s d'attente au plus.
const V='cvsqv-3997666799',FIXES=['polices/bricolage.woff2','polices/bricolage-ext.woff2','polices/roboto.woff2','polices/roboto-ext.woff2','icone-192.png','icone-512.png','icone-masque.png'];
const TOUT=['./','index.html','app.css','polices.css','app.js','local.js','manifest.webmanifest',...FIXES];
addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(TOUT.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting()))});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim()).then(()=>clients.matchAll({type:'window'})).then(l=>l.forEach(c=>c.postMessage({version:V.slice(6)}))))});
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const garde=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):undefined));
  if(FIXES.some(f=>u.pathname.endsWith(f))){e.respondWith(garde().then(r=>r||fetch(e.request)));return}
  e.respondWith((async()=>{const vieux=await garde(),net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
    if(!vieux)return net;net.catch(()=>{});return Promise.race([net.catch(()=>vieux),new Promise(ok=>setTimeout(()=>ok(vieux),3000))])})())});
// fin de repos : une notification, seulement si l'app n'est pas à l'écran ; un nouveau repos remplace l'ancien
let tour=0;
addEventListener('message',e=>{if(!('repos'in(e.data||{})))return;const n=++tour,d=e.data.repos-Date.now();
  if(d<=0){e.waitUntil(registration.getNotifications({tag:'repos'}).then(l=>l.forEach(x=>x.close())));return}
  if(d>29e4)return; // au-delà de 5 min, le téléphone arrête le service worker
  e.waitUntil(new Promise(ok=>setTimeout(ok,d)).then(async()=>{if(n!==tour)return;
    if((await clients.matchAll({type:'window'})).some(c=>c.visibilityState==='visible'))return;
    await registration.showNotification('Repos fini',{body:'C’est reparti',tag:'repos',renotify:true,icon:'icone-192.png',vibrate:[200,100,200]})}))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l[0]?l[0].focus():clients.openWindow('./#seance')))});
