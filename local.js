// Stockage dans le téléphone (IndexedDB), avec la même forme que la base utilisée par app.js.
{
const COLS=['exos','programmes','seances','reglages','poids'],ecoute={};
const base=new Promise((ok,ko)=>{const r=indexedDB.open('cvsqv',1);r.onupgradeneeded=()=>COLS.forEach(c=>r.result.createObjectStore(c));r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const faire=(cols,mode,f)=>base.then(b=>new Promise((ok,ko)=>{const t=b.transaction(cols,mode),v=f(t);t.oncomplete=()=>ok(v?.result??v);t.onerror=t.onabort=()=>ko(t.error)}));
const lire=c=>base.then(b=>new Promise((ok,ko)=>{const s=b.transaction(c).objectStore(c),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>ok(k.result.map((id,i)=>({id,data:()=>v.result[i]})));v.onerror=()=>ko(v.error)}));
const dire=async c=>{if(ecoute[c]){const docs=await lire(c);ecoute[c]({docs,size:docs.length,metadata:{fromCache:false}})}};
const db={
  collection:c=>({limit:()=>({onSnapshot:(f,ko)=>{ecoute[c]=f;dire(c).catch(ko)}})}),
  doc:p=>{const[c,i]=p.split('/');return{
    set:async d=>{await faire([c],'readwrite',t=>{t.objectStore(c).put(d,i)});dire(c);change()},
    delete:async()=>{await faire([c],'readwrite',t=>{t.objectStore(c).delete(i)});dire(c);change()}}}};
window.claude={use:async n=>n==='db'?db:null};
navigator.storage?.persist?.().catch(()=>{}); // demande au téléphone de ne pas faire le ménage dans ces données
const date=()=>{const d=new Date;return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const tout=async()=>{const o={app:'CVSQV',v:1,le:new Date().toISOString(),jour:date()};for(const c of COLS)o[c]=Object.fromEntries((await lire(c)).map(x=>[x.id,x.data()]));return o};
// copie automatique dans Google Drive, par un petit script dans le compte de la personne ; le lien reste dans ce téléphone
const LIEN='cvsqv-drive',FAIRE='cvsqv-drive-a-faire';let tm,envoi=null;
const lien=()=>localStorage.getItem(LIEN)||'';
function change(){if(!lien())return;localStorage.setItem(FAIRE,String(Date.now()));clearTimeout(tm);tm=setTimeout(()=>envoyer().catch(()=>{}),4000)}
async function poster(u){const o=await tout();if(!Object.keys(o.exos).length)throw Error('Il n’y a rien à sauvegarder');
  const r=await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),signal:AbortSignal.timeout(30000)}),x=await r.json();if(!x.ok)throw Error(x.erreur||'refus')}
// un seul envoi à la fois ; ce qui change pendant l'envoi repart juste après
async function envoyer(){if(envoi)await envoi.catch(()=>{});const v=localStorage.getItem(FAIRE);
  envoi=poster(lien());try{await envoi;localStorage.setItem('cvsqv-sauvegarde',date());localStorage.setItem('cvsqv-drive-heure',String(Date.now()));if(localStorage.getItem(FAIRE)===v)localStorage.removeItem(FAIRE)}finally{envoi=null}}
const rattraper=()=>{if(lien()&&localStorage.getItem(FAIRE)&&navigator.onLine&&!envoi)envoyer().catch(()=>{})};
addEventListener('online',rattraper);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')rattraper()});setTimeout(rattraper,3000);
window.CVSQV={
  drive:{lien,envoyer,heure:()=>+localStorage.getItem('cvsqv-drive-heure')||0,attente:()=>!!localStorage.getItem(FAIRE),
    async relier(u){u=u.trim();if(!u){localStorage.removeItem(LIEN);localStorage.removeItem(FAIRE);return}
      if(!/^https:\/\/script\.google\.com\/(a\/[\w.-]+\/)?macros\/s\/[\w-]+\/exec$/.test(u))throw Error('Ce lien ne convient pas, il finit par /exec');
      try{await poster(u)}catch{throw Error('Le lien ne répond pas. Vérifie « Tout le monde » dans le déploiement')}
      localStorage.setItem(LIEN,u);localStorage.setItem('cvsqv-sauvegarde',date());localStorage.setItem('cvsqv-drive-heure',String(Date.now()))}},
  derniere:()=>localStorage.getItem('cvsqv-sauvegarde')||'',
  async sauver(){
    const o=await tout();
    const nom=`cvsqv-${date()}.json`,f=new File([JSON.stringify(o)],nom,{type:'application/json'}),t=new File([f],nom.replace('.json','.txt'),{type:'text/plain'});
    const p=[f,t].find(x=>navigator.canShare?.({files:[x]}));
    if(p)try{await navigator.share({files:[p],title:'Sauvegarde CVSQV'})}catch(e){if(e.name==='AbortError')return false;telecharger(f,nom)}else telecharger(f,nom);
    localStorage.setItem('cvsqv-sauvegarde',date());return true},
  // remplace tout le contenu par celui du fichier, en une seule fois : tout passe ou rien ne change
  async restaurer(fichier){
    let o;try{o=JSON.parse(await fichier.text())}catch{throw Error('Ce fichier n’est pas une sauvegarde CVSQV')}
    if(o?.app!=='CVSQV'||!o.exos||!o.programmes)throw Error('Ce fichier n’est pas une sauvegarde CVSQV');
    await faire(COLS,'readwrite',t=>{for(const c of COLS){const s=t.objectStore(c);s.clear();for(const[i,d]of Object.entries(o[c]||{}))s.put(d,i)}});
    for(const c of COLS)await dire(c);change();return{exos:Object.keys(o.exos).length,seances:Object.keys(o.seances||{}).length}}
};
function telecharger(f,nom){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
if('serviceWorker'in navigator){
  const sw=navigator.serviceWorker,ici=document.querySelector('meta[name=version]')?.content;let dire2;
  addEventListener('load',()=>sw.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
  // à chaque retour dans l'app : y a-t-il une version plus récente que celle affichée ?
  const voir=async()=>{try{const r=await sw.getRegistration();await r?.update()}catch{}};
  let vu=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-vu>6e4){vu=Date.now();voir()}});
  sw.addEventListener('message',e=>{if(e.data?.version&&ici&&e.data.version!==ici)dire2?.()});
  CVSQV.nouvelle=f=>{dire2=()=>{dire2=null;f()}};
  // fin de repos : le service worker prévient si l'app n'est pas à l'écran
  CVSQV.repos=f=>{if(self.Notification?.permission==='granted')sw.ready.then(r=>r.active?.postMessage({repos:f})).catch(()=>{})};
  CVSQV.autoriser=()=>{if(self.Notification?.permission==='default')Notification.requestPermission().catch(()=>{})};
}
}
