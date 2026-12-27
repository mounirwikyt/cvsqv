{
// ---------- état ----------
const D={exos:{},programmes:{},seances:{},reglages:{},poids:{}},pret={};
let db=null,edit=null,filtre={g:'',s:'',q:''},S=lire('cvsqv-seance'),mois='';
const $=s=>document.querySelector(s),vue=$('#vue'),dlg=$('#dlg');
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// une séance lancée il y a plus de 12 h n'est plus « en cours » ; vide, elle disparaît
const vieille=()=>!!S&&Date.now()-S.t>432e5,actuelle=()=>S&&!vieille()?S:null;
if(vieille()&&!S.items.some(i=>i.sets.some(x=>x.ok))){S=null;garder('cvsqv-seance',null)}
const PLUS='<svg class="plus" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const CV=window.CVSQV; // présent seulement dans la version installée sur le téléphone
const JOURS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const GROUPES=['Pecs','Dos','Épaules','Biceps','Triceps','Jambes','Abdos & gainage','Boxe & explosif','Cardio'];
function lire(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function garder(k,v){try{v?localStorage.setItem(k,JSON.stringify(v)):localStorage.removeItem(k)}catch{}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
const norm=s=>slug(s).replaceAll('-',' ');
const iso=(d=new Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dte=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const fd=(s,o={day:'numeric',month:'short',year:'numeric'})=>s?dte(s).toLocaleDateString('fr-FR',o):'date non notée';
const nb=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const lu=v=>{const n=parseFloat(String(v).replace(',','.'));return Number.isFinite(n)&&n>=0?n:null};
const R=()=>({prog:'',salles:[],repos:90,...D.reglages.moi});
const lundi=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
const poidsLe=d=>{const l=Object.values(D.poids).sort((a,b)=>a.d.localeCompare(b.d));return(l.filter(x=>!d||x.d<=d).pop()||l[0])?.kg||0};
const estMin=i=>D.exos[i]?.t==='min',sansKg=i=>!!D.exos[i]&&D.exos[i].t!=='kg';
const nomE=i=>D.exos[i]?.n||(pret.exos?'Exercice supprimé':'Chargement…');
const copie=o=>JSON.parse(JSON.stringify(o));

// ---------- records ----------
// un exo sans salle (disques, haltères, poids du corps) vaut partout : ses records sont communs à toutes les salles
const partout=i=>!D.exos[i]?.s?.length,dispo=(i,salle)=>!salle||partout(i)||D.exos[i].s.includes(salle);
let index=null;
function perfs(id){
  if(!index){index={};
    for(const[i,e]of Object.entries(D.exos))index[i]=(e.p||[]).map(p=>({...p,s:partout(i)?'':p.s||'',kg:sansKg(i)?0:p.kg,src:'exo'}));
    for(const[sid,s]of Object.entries(D.seances))for(const it of s.items||[])for(const x of it.sets||[])(index[it.e]??=[]).push({s:partout(it.e)?'':s.salle||'',kg:sansKg(it.e)?0:x.kg,r:x.r,d:s.d,src:'seance',sid});
  }return index[id]||[];
}
const mieux=(a,b,t)=>!b||(t==='min'?a.r>b.r:(a.kg||0)>(b.kg||0)||((a.kg||0)===(b.kg||0)&&(a.r||0)>(b.r||0)));
function records(id){const t=D.exos[id]?.t,o={};for(const p of perfs(id))if(mieux(p,o[p.s||''],t))o[p.s||'']=p;return o}
function meilleur(id){const t=D.exos[id]?.t;let m=null;for(const p of Object.values(records(id)))if(mieux(p,m,t))m=p;return m}
function reference(id,salle){const r=records(id);return r[salle]||r['']||null}
const cls=s=>{const i=R().salles.indexOf(s);return i<0?'':'s'+Math.min(i,2)};
const puce=(s,i)=>!s&&i&&partout(i)?'':`<span class="sa ${cls(s)}">${h(s||'Ailleurs')}</span>`;
function val(p,t){if(!p)return'<span class="mut">à poser</span>';
  if(t==='min')return`<span class="kg">${nb(p.r)} <small>min</small></span>`;
  if(!p.kg)return`<span class="kg">${p.r||0} <small>reps</small></span>`;
  return`<span class="kg">${nb(p.kg)} kg${p.r?` <small>× ${p.r}</small>`:''}</span>`}
const txt=(p,t)=>!p?'':t==='min'?nb(p.r)+' min':p.kg?nb(p.kg)+' kg'+(p.r?' × '+p.r:''):(p.r||0)+' reps';
const lourd=id=>{const m=meilleur(id);return m?`<span class="rec">${puce(m.s||'',id)}${val(m,D.exos[id].t)}</span>`:''}; // le record le plus lourd, toutes salles
function recsHTML(id,seule){const e=D.exos[id],r=records(id);let k=Object.keys(r);if(seule&&r[seule])k=[seule];
  const ord=s=>s?R().salles.indexOf(s)+1||50:99;k.sort((a,b)=>ord(a)-ord(b));
  return k.length?k.map(s=>`<span class="rec">${puce(s,id)}${val(r[s],e?.t)}</span>`).join(''):'<span class="mut pe">Pas de record</span>'}
// charge totale déplacée, selon la façon de noter le poids
const total=(e,kg,d)=>e.m==='leste'?(poidsLe(d)?kg+poidsLe(d):0):kg;
const epley=(e,p)=>p?.kg&&p.r&&p.r<=12?total(e,p.kg,p.d)*(1+p.r/30):0;
const palier=e=>e?.inc||(/dumbell|dumbbell|halt|hammer/i.test(e?.n||'')?2:2.5);
// charge depuis un % 1RM, estimation Epley
function depuisPct(id,c,salle){const m=/(\d+)(?:-(\d+))?\s*%/.exec(c||''),p=reference(id,salle)||meilleur(id),e=D.exos[id];
  if(!m||!e)return null;const rm=epley(e,p);if(!rm)return null;const i=palier(e);
  const f=x=>{let v=rm*x/100;v=e.m==='leste'?v-poidsLe():v;return Math.max(0,Math.round(v/i)*i)};return{lo:f(+m[1]),hi:f(+(m[2]||m[1])),e}}
function conseil(id,c,salle){const x=depuisPct(id,c,salle);return x?`environ ${nb(x.lo)}${x.hi!==x.lo?' à '+nb(x.hi):''} kg${x.e.m==='leste'?' de lest':''}`:''}
// ---------- stagnation : 6 semaines sans mieux que les 12 semaines d'avant, malgré au moins 3 passages
const jours=n=>{const d=new Date;d.setDate(d.getDate()+n);return iso(d)};
const score=p=>p.kg?p.kg*(1+Math.min(p.r||1,15)/30):p.r||0;
function stagne(id){
  const e=D.exos[id];if(!e||e.t==='min'||e.ign>iso())return[];const a=jours(-42),b=jours(-126),o={};
  for(const p of perfs(id))if(p.d>b&&p.d<=iso())(o[p.s||'']??=[]).push(p);
  return Object.entries(o).flatMap(([salle,l])=>{const rec=l.filter(p=>p.d>a),av=l.filter(p=>p.d<=a),n=new Set(rec.map(p=>p.d)).size;if(n<3||!av.length)return[];
    const top=x=>x.reduce((m,p)=>!m||score(p)>score(m)||score(p)===score(m)&&p.d<m.d?p:m,null),v=top(av),w=top(rec);if(score(w)>score(v))return[];
    const f={id,salle,n,best:v,sem:Math.floor((dte(iso())-dte(v.d))/6048e5)},rm=epley(e,w);
    if(rm){const rp=(objectif(id,salle)||w.r)<=6?8:5,i=palier(e);let k=rm/(1+rp/30)*.95;k=e.m==='leste'?k-poidsLe():k;f.rel={s:salle,r:rp,kg:Math.max(0,Math.floor(k/i+1e-9)*i),d:iso()};if(!f.rel.kg)delete f.rel}
    return[f]})}
const stagHTML=f=>{const e=D.exos[f.id];return`<div class="stg"><p>${puce(f.salle,f.id)} <strong>Rien de mieux depuis ${f.sem} semaines</strong></p><p class="pe">Meilleure perf : ${txt(f.best,e.t)} le ${fd(f.best.d)}, et ${f.n} passages sans la dépasser sur les 6 dernières semaines.</p><div class="rg w">${f.rel?`<button class="bt n" data-a="relance" data-e="${h(f.id)}" data-s="${h(f.salle)}">Passer à ${nb(f.rel.kg)} kg × ${f.rel.r}</button>`:''}${D.programmes[R().prog]?.j.some(j=>j.i.some(i=>i.e===f.id))?`<button class="bt n" data-a="st-exo" data-e="${h(f.id)}" data-s="${h(f.salle)}">Changer d’exo</button>`:''}<button class="bt l" data-a="st-ign" data-e="${h(f.id)}">Ignorer un mois</button></div></div>`};
// exos du même muscle, seulement ceux de la salle : ses machines d'abord, puis ce qui se fait partout ; les plus récents en tête
function rempl(id,salle,exclus){const g=D.exos[id]?.g,der=i=>perfs(i).map(p=>p.d||'0').sort().pop()||'',l=Object.keys(D.exos).filter(i=>i!==id&&D.exos[i].g===g&&!exclus.includes(i)&&dispo(i,salle)).sort((a,b)=>der(b).localeCompare(der(a))||nomE(a).localeCompare(nomE(b),'fr'));
  return{g,ici:l.filter(i=>!partout(i)),sans:l.filter(partout)}}
function dRempl(id,salle,exclus,titre,f){choisi=f;choixSalle=salle;const x=rempl(id,salle,exclus),li=(t,a)=>a.length?`<div><h3 class="gr" style="padding-top:4px">${h(t)}</h3><ul class="li">${a.map(i=>{const m=salle?reference(i,salle):meilleur(i);return`<li><button type="button" class="ex" data-a="c-ok" data-e="${h(i)}"><strong>${h(D.exos[i].n)}</strong><span class="recs">${m?val(m,D.exos[i].t):'<span class="mut pe">Pas de record</span>'}</span></button></li>`}).join('')}</ul></div>`:'';
  ouvrir(`<h2>${h(titre)}</h2>${li(salle?'Machines de '+salle:'Machines',x.ici)}${li('Partout',x.sans)}${x.ici.length+x.sans.length?'':`<p class="mut">Aucun autre exo « ${h(x.g)} »${salle?' à '+h(salle):''}.</p>`}<div class="rg"><button type="button" class="bt s" data-a="c-tous">Un autre muscle</button></div>`)}

// reps visées sans consigne du programme : celles choisies sur l'exo, sinon celles de la toute première perf (stable dans le temps)
function objectif(id,salle){const e=D.exos[id];if(e.obj)return e.obj;const l=perfs(id).filter(p=>p.r&&(p.s||'')===(partout(id)?'':salle)),a=(l.length?l:perfs(id).filter(p=>p.r&&!p.s)).slice().sort((x,y)=>(x.d||'9').localeCompare(y.d||'9')||(y.kg||0)-(x.kg||0))[0];return a?Math.min(15,Math.max(1,Math.floor(a.r))):0}
const relance=(id,salle)=>{const e=D.exos[id],ici=x=>partout(id)||(x.salle||'')===(salle||'');return e?.rel&&(partout(id)||e.rel.s===salle)&&!Object.values(D.seances).some(x=>ici(x)&&x.d>=e.rel.d&&x.t>(e.rel.t||0)&&x.items?.some(i=>i.e===id))?{kg:e.rel.kg,r:e.rel.r}:null};
// cases d'une séance : ce qui a été écrit la fois d'avant ; sans fois d'avant, ou si la charge du jour est autre, la série qu'on vient de faire
function propo(id,salle,n,it){const r=relance(id,salle),l=r?null:derniere(id,salle),v=n>0&&it.sets[n-1];
  if(v?.ok){const p={kg:sansKg(id)?0:lu(v.kg)||0,r:lu(v.r)||0},av=r||l&&l[Math.min(n-1,l.length-1)];if(!av||!sansKg(id)&&(av.kg||0)!==p.kg)return p}
  if(r)return r;if(l){const x=l[Math.min(n,l.length-1)];return{kg:sansKg(id)?0:x.kg,r:x.r}}
  const m=/^\s*(\d+)/.exec(it.tr||''),k=!sansKg(id)&&/(\d+(?:[.,]\d+)?)\s*kg/.exec(it.pc||'');return m||k?{kg:k?lu(k[1]):0,r:m?+m[1]:0}:null} // jamais fait : la cible du programme

// ---------- stockage ----------
let tt;function toast(m,b,f,ms=8000){const t=$('#toast');t.textContent=m;
  if(b){const x=document.createElement('button');x.type='button';x.textContent=b;x.onclick=()=>{t.classList.remove('v');f()};t.append(x)}try{t.popover='manual';if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}catch{}t.classList.add('v');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('v'),b?ms:3200)}
// après une suppression : « Annuler » remet les fiches telles qu'elles étaient
const annulable=(m,l)=>{const c=l.map(([a,b,d])=>[a,b,copie(d)]);toast(m,'Annuler',async()=>{for(const[a,b,d]of c)if(!await ecrire(a,b,d))return;dessiner();toast('C’est remis')})};
async function ecrire(col,id,data){
  if(!db){toast('Stockage indisponible pour le moment, réessaie');return false}
  try{const r=db.doc(col+'/'+id);data?await r.set(data):await r.delete();
    if(data)D[col][id]=data;else delete D[col][id];index=null;return true}
  catch(e){toast(e.code==='invalid_argument'?'Seul le propriétaire peut modifier':'Pas enregistré, vérifie ta connexion et réessaie');return false}
}
async function demarrer(){
  let minut=setTimeout(()=>etat('Les données ne répondent pas encore. Ta séance en cours reste gardée sur cet appareil.'),10000);
  dessiner();
  db=await window.claude?.use('db')??null;
  if(!db){clearTimeout(minut);etat('Connecte-toi à Claude pour voir et enregistrer tes données.');return}
  for(const c of Object.keys(D))db.collection(c).limit(1000).onSnapshot(s=>{
    D[c]=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));index=null;
    if(!s.metadata.fromCache||s.size)pret[c]=1;
    if(!s.metadata.fromCache&&Object.keys(D).every(k=>pret[k])){clearTimeout(minut);etat('')}
    if(!edit&&route()!=='seance')dessiner();else if(route()==='seance'&&(!sPrete||!vue.querySelector('.bloc')))dessiner();
  },()=>{clearTimeout(minut);etat('Connexion aux données perdue. Recharge la page.')});
  const u=await window.claude.use('user');if(u&&await u.isOwner()===false)document.body.classList.add('ro');
}
function etat(m){const e=$('#etat');e.textContent=m;e.hidden=!m}

// ---------- vues ----------
const route=()=>location.hash.slice(1)||'accueil';
function dessiner(){
  const r=route(),nav=r.startsWith('exo-')?'exos':r.startsWith('prog-')?'programmes':['poids','historique'].includes(r)?'bilan':r;
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+nav));
  if(r==='seance'&&S){vSeance();barre();return}
  if(!pret.exos||!pret.programmes||!pret.reglages){barre();return}
  if(r.startsWith('exo-'))vExo(r.slice(4));else if(r.startsWith('prog-'))vProg(r.slice(5));
  else if(r==='exos')vExos();else if(r==='programmes')vProgs();else if(r==='bilan'||r==='historique')vBilan();else if(r==='poids')vPoids();else vAccueil();
  barre();
}
const jourDe=(p,nom)=>p?.j.findIndex(j=>norm(j.n)===norm(nom||''))??-1;
// blocs du type « (S5-S7) »
const plage=b=>{const m=/S(\d+)\s*-\s*S?(\d+)/.exec(b||'');return m&&[+m[1],+m[2]]};
const aBlocs=p=>!!p?.j.some(j=>plage(j.b));
function cycle(id){const p=D.programmes[id];if(!aBlocs(p))return null;const deb=R().debut?.[id],fin=Math.max(...p.j.map(j=>plage(j.b)?.[1]||0));if(!deb)return{fin};
  const n=Math.round((lundi(new Date)-lundi(dte(deb)))/6048e5)+1,b=p.j.find(j=>{const x=plage(j.b);return x&&n>=x[0]&&n<=x[1]})?.b;return{deb,fin,n,b}}
function semaine(id){ // 7 jours, avec l'index de la séance à lancer
  const p=D.programmes[id];if(!p)return null;const c=cycle(id);
  if(c)return c.b?JOURS.map(J=>{const k=p.j.findIndex(j=>j.b===c.b&&j.n.includes(J));return{am:k<0?'':p.j[k].n.split(' · ')[0],pm:'',ka:k,kp:-1}}):null;
  return p.sem?.length?p.sem.map(s=>({...s,ka:jourDe(p,s.am),kp:jourDe(p,s.pm)})):null}
function prevu(){ // séance conseillée aujourd'hui
  const id=R().prog,p=D.programmes[id];if(!p)return null;const sem=semaine(id),c=cycle(id);
  if(sem){const s=sem[(new Date().getDay()+6)%7];return{id,p,s,sem,c,k:s.ka>=0?s.ka:s.kp}}
  if(c)return{id,p,c,k:-1};
  const d=Object.values(D.seances).filter(x=>x.prog===id).sort((a,b)=>b.t-a.t)[0];return{id,p,k:d?(d.k+1)%p.j.length:0};
}
function seriesSemaine(){const a=iso(lundi(new Date)),o={};for(const s of Object.values(D.seances))if(s.d>=a)for(const i of s.items||[]){const g=D.exos[i.e]?.g;o[g]=(o[g]||0)+i.sets.length}return o}
// ---------- pictos : une silhouette par type de séance, zone travaillée en couleur
const PIC=(()=>{
  const p=(d,c='')=>`<path d="${d}"${c?` class="${c}"`:''}/>`,t=(x,y)=>`<circle class="pl" cx="${x}" cy="${y}" r="14"/>`,
  dis=(x,y,r=23)=>`<circle class="pl" cx="${x}" cy="${y}" r="${r}"/><circle class="trou" cx="${x}" cy="${y}" r="6"/>`,
  g=(x,y,r)=>`<circle class="pl r gant" cx="${x}" cy="${y}" r="${r}"/>`,
  tronc=(y,c)=>`<path class="pl jo ${c}" d="M84 ${y}H116L108 ${y+38}H92Z"/>`,
  barre=y=>p(`M22 ${y}H178`,'fin')+p(`M36 ${y-16}V${y+16}M164 ${y-16}V${y+16}`);
  const garde=p('M84 122L112 146L104 182H116')+p('M84 122L62 150L42 182H54')+p('M92 76L84 120','gros')+t(98,48);
  return{
    presse:barre(24)+p('M94 130L84 184M106 130L116 184')+tronc(90,'r')+p('M84 88L58 66L64 26M116 88L142 66L136 26','r')+t(100,62),
    flex:p('M94 128L84 184M106 128L116 184')+tronc(88,'r')+p('M84 86L46 88L50 46M116 86L154 88L150 46','r')+p('M32 40H68M132 40H168','fin')+p('M32 32V48M68 32V48M132 32V48M168 32V48')+t(100,56),
    traction:p('M22 22H178','fin')+p('M94 130L88 162L98 186M106 130L112 162L102 186')+tronc(90,'r')+p('M84 88L58 62L66 24M116 88L142 62L134 24','r')+t(100,58),
    couche:p('M34 142H146M56 142V182M126 142V182','fin')+p('M118 120L156 128L154 182H168')+p('M66 120H116','gros r')+p('M80 116L82 64','r')+t(38,118)+dis(82,48,25),
    squat:p('M98 88L72 124','gros')+p('M72 126L130 122L112 180H130','r')+p('M100 88L128 98')+dis(84,74,24)+t(122,52)+'<circle class="bord" cx="122" cy="52" r="17"/>',
    terre:p('M78 104L108 136L92 182H108','r')+p('M124 84L80 102','gros r')+p('M120 90L118 142')+t(146,70)+dis(118,156,25),
    corde:p('M46 100C-6 22 52 8 100 8S206 22 154 100','fin r')+p('M94 122L84 148L92 174M106 122L116 148L108 174')+tronc(82,'')+p('M84 80L66 106L46 100M116 80L134 106L154 100')+t(100,50)+p('M64 192H136','fin r'),
    boxe:p('M136 8L156 42','fin')+'<path class="r" style="stroke-width:38" d="M160 62L176 138"/>'+p('M72 84L54 124','gros')+p('M52 126L28 142L14 176M56 126L88 138L86 178H100')+p('M74 80L102 78L124 82')+p('M70 84L52 98L62 74')+t(84,50)+'<circle class="pl gant" cx="132" cy="84" r="17"/><circle class="pl gant" cx="62" cy="66" r="13"/>'+p('M124 54L117 41M122 113L113 124','fin'),
    direct:garde+p('M92 80L104 106L116 84M94 80L146 72')+g(118,76,13)+g(160,70,18)+p('M178 40L190 30M186 70H198M178 100L190 110','fin r'),
    course:p('M114 76L90 118','gros')+p('M92 120L124 132L116 166L134 168M88 122L64 142L30 136M116 76L142 98L162 80M110 78L78 76L66 100')+t(134,46)+p('M58 58H28M48 78H14M40 98H20M96 184H40','fin r'),
    foot:p('M108 66L134 88L154 72M106 66L78 78L64 104')+p('M110 64L94 110','gros')+p('M94 114L130 130L142 164M94 114L80 148L44 154')+t(124,38)+g(168,176,15),
    repos:p('M78 74H92L78 88H92M106 48H126L106 68H126M140 14H167L140 41H167','fin r')+p('M22 84V176M178 126V176M22 154H178','r')+p('M42 134H58','gros r')+p('M82 134H112','gros')+p('M112 137H160V122')+t(55,113),
    haltere:p('M52 100H148','fin')+p('M58 66V134M142 66V134','gros r')+p('M36 80V120M164 80V120','gros r')}
})();
function picto(nom,j){const n=norm(nom);
  let k=[[/^repos/,'repos'],[/hupper ?trophy|hypertroph/,'flex'],[/push/,'couche'],[/pull/,'traction'],[/hupper|upper/,'presse'],[/lower|leg|jambe/,'squat'],[/condition|cardio|corde/,'corde'],[/on air|sparring/,'direct'],[/box|sac/,'boxe'],[/foot/,'foot'],[/cour|run|tapis|velo/,'course'],[/full|maintien|activation|force|puissance/,'terre']].find(([r])=>r.test(n))?.[1];
  if(!k&&j?.i.length){const c={};for(const x of j.i){const g=D.exos[x.e]?.g;c[g]=(c[g]||0)+1}k={Pecs:'couche',Dos:'traction','Épaules':'presse',Biceps:'flex',Triceps:'flex',Jambes:'squat','Boxe & explosif':'direct',Cardio:'course'}[Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0]]}
  return`<svg class="pic" viewBox="0 0 200 200" aria-hidden="true">${PIC[k||'haltere']}</svg>`}
// les cinq types de séance ; hors séance d'un programme, le type se lit dans le nom
const TYPES=['Gym','Boxe','Conditionning','Foot','Running'];
const famille=s=>{const n=norm(s.n);return!s.type?/condition/.test(n)?'Conditionning':'Gym':/box|sac|sparring/.test(n)?'Boxe':/footing/.test(n)?'Running':/foot/.test(n)?'Foot':/cour|run|jog/.test(n)?'Running':/muscu|gym/.test(n)?'Gym':'Conditionning'};
// « Run / Foot » : foot s'il y en a, sinon course ; on valide celui qu'on a fait
const auChoix=n=>/foot/i.test(n)&&/\b(run|running|courir|course)\b/i.test(n);
// boxe, foot, running : rien à saisir, juste fait ou pas fait
const faiteAuj=n=>Object.entries(D.seances).find(([,x])=>x.d===iso()&&x.type&&(auChoix(n)?/Foot|Running/.test(famille(x)):famille(x)===famille({n,type:1})))?.[0];
const btFait=n=>{const i=faiteAuj(n),ok=!!i;if(auChoix(n))return ok?`<button class="bt s ok2" data-a="boxe" data-n="${h(n)}" aria-pressed="true">✓ ${famille(D.seances[i])} fait</button>`:['Foot','Running'].map(t=>`<button class="bt n" data-a="boxe" data-n="${t}">${t}</button>`).join('');return`<button class="bt ${ok?'s ok2':'n'}" data-a="boxe" data-n="${h(n)}" aria-pressed="${ok}">${ok?'✓ Fait':'Valider'}</button>`};
// séances prévues déjà faites un jour donné ; chaque séance du suivi ne compte que pour une prévue
// large : une autre séance du même type compte aussi (jours échangés)
function faits(d,s,id,large){const l=Object.entries(D.seances).filter(([,x])=>x.d===d),pris=new Set,
  un=(nom,k)=>{if(!nom)return'';const t=f=>l.find(([i,x])=>!pris.has(i)&&f(x)),v=famille({n:nom,type:k<0}),meme=x=>k<0&&auChoix(nom)?/Foot|Running/.test(famille(x)):famille(x)===v,
    r=k>=0&&(t(x=>x.prog===id&&x.k===k)||t(x=>!x.prog&&!x.type&&norm(x.n)===norm(nom)))||t(x=>meme(x)&&(large||x.type||x.sansSalle));
    if(r)pris.add(r[0]);return r?r[0]:''};
  return{am:un(s.am,s.ka),pm:un(s.pm,s.kp)}}
const ENC='<span class="bt enc">En cours</span>';
const FAIT='<span class="bt s ok2">✓ Fait</span>';
function duo(pv){ // deux séances le même jour, côte à côte
  const ok=faits(iso(),pv.s,pv.id),col=(nom,k,mo,id)=>{
    const j=k>=0&&pv.p.j[k],fait=j&&id;
    const img=picto(j?j.n:nom,j||undefined),bt=j?(actuelle()?(S.prog===pv.id&&S.k===k?ENC:''):`<button class="bt n" data-a="lancer" data-p="${h(pv.id)}" data-k="${k}">Démarrer</button>`):btFait(nom);
    return`<div><p class="mut pe">${mo}</p><h2>${h(j?j.n.split(' · ')[0]:nom)}</h2>${img}<div class="w act">${fait?FAIT:bt}</div></div>`};
  return`<div class="hero"><p class="npg">${h(pv.p.n)}</p><p class="jr">${h(new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}</p><div class="duo">${col(pv.s.am,pv.s.ka,'Matin',ok.am)}${col(pv.s.pm,pv.s.kp,'Soir',ok.pm)}</div>${lienLibre()}</div>`}
const lienLibre=()=>`<div class="w">${actuelle()?'':'<button class="bt l" data-a="libre">Faire une séance libre</button>'}</div>`;
function choix(pv){ // « Run / Foot » : on valide celui qu'on a fait, l'autre s'efface
  const f={Running:faiteAuj('Running'),Foot:faiteAuj('Foot')},un=f.Running||f.Foot;
  return`<div class="hero"><p class="npg">${h(pv.p.n)}</p><p class="jr">${h(new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}</p><div class="duo ou">${['Running','Foot'].map(n=>`<div${un&&!f[n]?' class="non"':''}><h2>${n}</h2>${picto(n)}<div class="w act">${un&&!f[n]?'':btFait(n)}</div></div>`).join('')}</div>${lienLibre()}</div>`}
// ---------- mise à jour de programme livrée avec l'app : un appui l'installe, sans toucher au reste
const MAJ={"id":"rtb-1","prog":"boxing-2","nom":"Road to bagarre","j":[["Hupper Contrast","",[["chestzer-barre-squat","4","4",[0.9,2.5],"",""],["pompes-claquees","4","5","","contrast",""],["pull-up-biceps","4","5",[1.25,2.5],"",""],["single-arm-db-row","3","8 par bras","","",""],["rotation-press","3","6 par côté","Légère, explosif","",""],["paloff-press","3","10 par côté","","",""]]],["Lower Contrast","",[["box-jump","4","3","","",""],["souleve-de-terre-hexagonale","4","4",[0.915,2.5],"",""],["squat-sautee","4","4","","contrast",""],["walking-lunge-db","4","8 par jambe","22 kg par main","",""]]],["Conditioning","Un round : 1 min de sac ou shadow, 1 min de corde rapide, 1 min de circuit épaules",[["corde-a-sauter","1","5 min","","",""],["round-sac-corde-epaules","6","3 min","","",""],["abdos","1","10 min","","",""]]],["Huppertrophy","",[["incline-dumbell-chest","3","8",[0.83,2],"",""],["tirage-disque-dos","3","10",[0.89,2.5],"",""],["overhead-shoulders-dumbell","3","10",[0.75,2],"",""],["face-pulls","3","15","Légère","",""],["poulie-mono-triceps-en-y","3","12","","","Neoness"],["curl-poulie","3","12","","superset","Neoness"]]]],"notes":"Toutes les reps propres : + 2,5 kg la fois d’après\nSemaine 4 : moitié moins de séries","repos":{"chestzer-barre-squat":120,"souleve-de-terre-hexagonale":120},"exos":{"round-sac-corde-epaules":{"n":"Round sac, corde, épaules","g":"Boxe & explosif","t":"min","m":"total","s":[],"sp":"","p":[],"repos":60}}};
const majDispo=()=>CV&&!S&&D.programmes[MAJ.prog]&&R().maj!==MAJ.id&&!D.programmes[MAJ.prog].j.some(j=>j.i.some(i=>MAJ.exos[i.e]));
const majCarte=()=>majDispo()?`<section class="maj"><h2>${h(MAJ.nom)}</h2><p>Tes 4 nouvelles séances sont prêtes. Tes records et tes séances ne bougent pas.</p><div class="rg"><button class="bt" data-a="maj">Installer</button><button class="bt l" data-a="maj-non">Non merci</button></div></section>`:'';
async function majInstalle(){
  if(!majDispo())return;const id=MAJ.prog,av=D.programmes[id],p=copie(av),l=[['programmes',id,av],['reglages','moi',{...R(),maj:MAJ.id}]];
  const kg=(e,c)=>{if(!Array.isArray(c))return c;const m=meilleur(e);return m?.kg?nb(Math.round(m.kg*c[0]/c[1])*c[1])+' kg':''};
  p.j=MAJ.j.map(([n,notes,i])=>({n,b:'',notes,i:i.map(([e,s,r,c,l,sa])=>({e,s,r,c:kg(e,c),l,n:'',sa}))}));
  p.notes=[(p.notes||'').trim(),MAJ.notes].filter(Boolean).join('\n');if(p.sem?.[2]?.am==='Conditioning')p.sem[2].am='';
  for(const[e,x]of Object.entries(MAJ.exos)){l.push(['exos',e,null]);if(!await ecrire('exos',e,copie(x)))return}
  for(const[e,r]of Object.entries(MAJ.repos))if(D.exos[e]){l.push(['exos',e,D.exos[e]]);if(!await ecrire('exos',e,{...copie(D.exos[e]),repos:r}))return}
  if(!await ecrire('programmes',id,p)||!await ecrire('reglages','moi',{...R(),maj:MAJ.id}))return;
  l[1][2]=(({maj,...r})=>r)(l[1][2]);dessiner();annulable('C’est installé',l)}
function vAccueil(){
  if(CV&&!Object.keys(D.exos).length&&!Object.keys(D.programmes).length){vue.innerHTML='<div class="hero solo"><h1>Bienvenue</h1>'+picto('Gym')+'<p class="mut">Importe ton fichier de sauvegarde pour retrouver tes exos, tes programmes et tes records.</p><div class="rg" style="margin-top:20px"><button class="bt" data-a="restaurer">Importer mes données</button></div></div>';return}
  const pv=prevu(),j=pv&&pv.p.j[pv.k],auj=new Date();
  const cy=pv?.c,titre=j?j.n.split(' · ')[0]:pv?.s?.am||pv?.s?.pm||(cy&&!cy.deb?'Quand tu commences ?':cy&&cy.n<1?'Début le '+fd(cy.deb,{day:'numeric',month:'long'}):cy&&cy.n>cy.fin?'Programme terminé':pv?'Repos':'Choisis un programme');
  const act=pv?.s?[pv.s.ka<0&&pv.s.am,pv.s.kp<0&&pv.s.pm].filter(Boolean):[];
  const deux=pv?.s?.am&&pv.s.pm;
  const ok=j&&pv.s&&faits(iso(),pv.s,pv.id),fj=ok&&(pv.s.ka>=0?ok.am:ok.pm);
  let H=deux?duo(pv):act.length===1&&!j&&auChoix(act[0])?choix(pv):`<div class="hero solo">${pv?`<p class="npg">${h(pv.p.n)}</p>`:''}<p class="jr">${h(auj.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}${cy?.b?`<br>Semaine ${cy.n} sur ${cy.fin}, ${h(cy.b.replace(/\s*\(.*/,''))}`:''}</p><h1>${h(titre)}</h1>${picto(titre,j)}
  <div class="rg w">${fj?FAIT:actuelle()?(j?S.prog===pv.id&&S.k===pv.k:!act.length)?ENC:'':j?`<button class="bt n" data-a="lancer" data-p="${h(pv.id)}" data-k="${pv.k}">Démarrer la séance</button>`:cy&&!cy.b?`<button class="bt n" data-a="debut" data-p="${h(pv.id)}">${cy.deb?'Changer la date de début':'Choisir la date de début'}</button>`:''}${act.map(a=>btFait(a)).join('')}</div>${lienLibre()}</div>`;
  if(pv?.s){const lun=new Date(auj);lun.setDate(auj.getDate()-(auj.getDay()+6)%7);
    H+=`<section><h2>Ta semaine</h2><div class="sem">${pv.sem.map((s,i)=>{const d=new Date(lun);d.setDate(lun.getDate()+i);const nf=Object.values(D.seances).filter(x=>x.d===iso(d)).length,np=[s.am,s.pm].filter(Boolean).length,f=faits(iso(d),s,pv.id,true),no=[f.am,f.pm].filter(Boolean).length,fait=np?no>=np:nf>0,t=(auj.getDay()+6)%7,a=i===t,mq=i<t&&np&&!fait;
      return`<div class="${[fait?'fait':'',a?'auj':''].join(' ').trim()}"${a?' aria-current="date"':''}><b>${JOURS[i].slice(0,3)}</b>${[[s.am,f.am],[s.pm,f.pm]].filter(x=>x[0]).map(([x,ok])=>`<p${fait?'':ok?' class="fa"':mq?' class="nf"':''}>${h(x)}</p>`).join('')||'<p>Repos</p>'}${fait?'<p class="et vu-ok" role="img" aria-label="Fait"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7 12.5l3.5 3.5L17 9"/></svg></p>':no||mq?`<p class="et">${no} sur ${np}</p>`:''}</div>`}).join('')}</div></section>`}
  const sg=Object.keys(D.exos).flatMap(stagne).sort((a,b)=>b.sem-a.sem);
  if(sg.length)H+=`<section><h2>Ça stagne</h2>${sg.slice(0,4).map(f=>`<div class="stw"><a href="#exo-${h(f.id)}"><h3>${h(nomE(f.id))}</h3></a>${stagHTML(f)}</div>`).join('')}</section>`;
  const fa=seriesSemaine(),pr={};if(pv?.sem)for(const s of pv.sem)for(const k of [s.ka,s.kp])if(k>=0)for(const it of pv.p.j[k].i){const g=D.exos[it.e]?.g;pr[g]=(pr[g]||0)+nbSeries(it,pv.id,k)}
  const mu=GROUPES.slice(0,6),mx=Math.max(1,...mu.map(g=>fa[g]||0));
  H+=`<section><h2>Séries par muscle cette semaine</h2>${muscles(mu.map(g=>[g,fa[g]||0,pr[g]||0]),mx)}</section>`;
  vue.innerHTML=majCarte()+H;
}
const muscles=(a,mx)=>`<div class="mus">${a.map(([g,f,p])=>`<div><span>${h(g)}</span><span class="ba"><i style="width:${a.some(x=>x[2])?100:0}%"></i><b style="width:${p?Math.min(100,f/p*100):f/mx*100}%"></b></span><span><strong>${f}</strong>${p?` <span class="mut">sur ${p}</span>`:''}</span></div>`).join('')}</div>`;
function vExos(){
  const ch=(k,v,l)=>`<button class="ch ${filtre[k]===v?'on':''}" data-a="filtre" data-k="${k}" data-v="${h(v)}">${h(l)}</button>`;
  vue.innerHTML=`<section><div class="ptop ptit" style="margin-bottom:14px"><h1>Exos</h1><button data-a="exo-edit" aria-label="Ajouter un exo">${PLUS}</button></div>
  <div class="qs"><input id="q" type="search" placeholder="Chercher un exo" aria-label="Chercher un exo" value="${h(filtre.q)}"><select id="fs" aria-label="Salle">${[['','Toutes les salles'],...R().salles.map(x=>[x,x]),['?','Partout']].map(([v,l])=>`<option value="${h(v)}" ${filtre.s===v?'selected':''}>${h(l)}</option>`).join('')}</select></div>
  <div class="scroll">${ch('g','','Tout')}${GROUPES.map(g=>ch('g',g,g)).join('')}</div>
  <div id="liste"></div></section>`;liste();
}
function liste(){
  const f=filtre,s=f.s==='?'?'':f.s,ids=Object.keys(D.exos).filter(i=>{const e=D.exos[i];return(!f.g||e.g===f.g)&&(!f.q||norm(e.n+' '+e.g).includes(norm(f.q)))&&(!f.s||(f.s==='?'?partout(i):dispo(i,s)||records(i)[s]))});
  ids.sort((a,b)=>!!meilleur(b)-!!meilleur(a)||D.exos[a].n.localeCompare(D.exos[b].n,'fr'));
  const li=a=>`<ul class="li">${a.map(i=>`<li><a class="ex" href="#exo-${h(i)}"><strong>${h(D.exos[i].n)}</strong><span class="recs">${f.s||!meilleur(i)?recsHTML(i,s):lourd(i)}</span></a></li>`).join('')}</ul>`;
  $('#liste').innerHTML=!ids.length?'<p class="attente">Aucun exo ne correspond.</p>':GROUPES.map(g=>{const a=ids.filter(i=>D.exos[i].g===g);if(!a.length)return'';const av=f.q?a:a.filter(meilleur),sans=f.q?[]:a.filter(i=>!meilleur(i));return`<h3 class="gr">${h(g)}</h3>${av.length?li(av):''}${sans.length?`<details class="sans"><summary>${sans.length} sans record</summary>${li(sans)}</details>`:''}`}).join('');
}
const CRAYON='<svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.500 19zM13.500 7l3.500 3.500"/></svg>';
let pfOuv=false;
function vExo(id){
  const e=D.exos[id];if(!e){vue.innerHTML='<p class="attente">Cet exo n’existe plus. <a href="#exos">Voir tous les exos</a></p>';return}
  const r=records(id),sal=[...new Set([...R().salles.filter(s=>r[s]||e.s?.includes(s)),...Object.keys(r).filter(Boolean),...(r['']||!Object.keys(r).length&&!e.s?.length?['']:[])])];
  const pf=perfs(id),av=e.t!=='min'&&pf.some(p=>p.kg),pl=Object.entries(D.programmes).filter(([,p])=>p.j.some(j=>j.i.some(x=>x.e===id)));
  const m=meilleur(id),les=e.m==='leste',rm=m?epley(e,m):0,cel=(l,v,b)=>`<div><span>${l}</span><strong>${v}</strong><span>${b}</span></div>`;
  const chif=p=>p.kg?nb(p.kg)+' <small>kg</small>':e.t==='min'?nb(p.r)+' <small>min</small>':(p.r||0)+' <small>reps</small>',sous=p=>[p.kg?(p.r?'× '+p.r:'reps ?'):'',p.d?ct(p.d):''].filter(Boolean).join(', ')||'&nbsp;';
  const cels=[...sal.map(v=>r[v]?cel(h(v||(sal.length>1?'Ailleurs':'Record')),chif(r[v]),sous(r[v])):cel(h(v||'Record'),'–','à poser')),...(rm?[cel('1RM estimé',nb(Math.round(rm))+' <small>kg</small>',les?'avec ton poids':'sur 1 rep')]:[])];
  // une ligne par jour et par salle : la meilleure série ; une perf notée à la main se modifie ici, une séance s'ouvre
  const jo={};for(const p of pf){const c=p.src==='exo'?'x'+p.id:p.sid;if(mieux(p,jo[c],e.t))jo[c]=p}
  const li=Object.values(jo).sort((a,b)=>(b.d||'').localeCompare(a.d||''));
  vue.innerHTML=`<section class="fx"><div class="ptop"><a href="#exos" class="mut">Tous les exos</a><div class="hb hf w"><button data-a="exo-edit" data-e="${h(id)}" aria-label="Modifier l’exo">${CRAYON}</button><button data-a="exo-suppr" data-e="${h(id)}" aria-label="Supprimer l’exo"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div><div class="ptop ptit"><h1>${h(e.n)}</h1><button data-a="perf" data-e="${h(id)}" aria-label="Noter une perf">${PLUS}</button></div><p class="mut pe">${h(e.g)}${e.sp?', '+h(e.sp):''}</p>
  ${stagne(id).map(stagHTML).join('')}<div class="pds n${cels.length}">${cels.join('')}</div>${les&&m&&!rm&&m.r?'<p class="mut pe" style="margin-top:12px">Note ton <a href="#poids">poids de corps</a> pour voir ton 1RM estimé.</p>':''}</section>
  ${new Set(pf.filter(p=>p.d&&(!av||p.kg)).map(p=>p.d)).size>1?'<section class="pc"><svg id="courbe" role="img" aria-label="Évolution des poids dans le temps"></svg></section>':''}
  ${li.length?`<section class="sm"><div class="smt"><button class="smb" data-a="xm" data-e="${h(id)}" aria-expanded="${pfOuv}"><h2>${li.length} perf${li.length>1?'s':''}</h2></button><button class="smc" data-a="xm" data-e="${h(id)}" aria-label="${pfOuv?'Replier':'Déplier'} les perfs" aria-expanded="${pfOuv}"><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>
  ${pfOuv?li.slice(0,80).map(p=>`<div class="bloc hs"><p class="hl"><strong>${txt(p,e.t)}</strong>${p.kg&&!p.r?'<span class="mut pe">reps ?</span>':''}${partout(id)?'':puce(p.s,id)}<time datetime="${h(p.d||'')}">${p.d?ct(p.d):'sans date'}</time></p><div class="hb w">${p.src==='exo'?`<button data-a="perf" data-e="${h(id)}" data-i="${h(p.id)}" aria-label="Modifier cette perf">${CRAYON}</button><button data-a="perf-suppr" data-e="${h(id)}" data-i="${h(p.id)}" aria-label="Supprimer cette perf"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:`<button data-a="s-edit" data-i="${h(p.sid)}" aria-label="Modifier la séance de ce jour">${CRAYON}</button>`}</div></div>`).join(''):''}</section>`:''}
  ${pl.length?`<p class="mut pe dans">Dans ${pl.map(([i,p])=>`<a href="#prog-${h(i)}">${h(p.n)}</a>`).join(', ')}</p>`:''}`;
  courbe(id);
}
function courbe(id){
  const e=D.exos[id],pf=perfs(id),av=!estMin(id)&&pf.some(p=>p.kg),y=p=>av?p.kg:p.r||0,ser={};if(!e)return;
  for(const p of pf)if(p.d&&(!av||p.kg)){const o=ser[p.s||'']??={};if(!o[p.d]||y(p)>o[p.d])o[p.d]=y(p)}
  tracer(Object.entries(ser).map(([s,o])=>({c:{s0:'var(--o)',s1:'var(--b)',s2:'var(--s2)'}[cls(s)]||'var(--o)',o})));
}
function tracer(ser,but){
  const svg=$('#courbe');if(!svg||!ser.length)return;const W=svg.clientWidth,H=svg.clientHeight||210,ks=ser.flatMap(s=>Object.keys(s.o)),vs=ser.flatMap(s=>Object.values(s.o)).concat(but||[]);
  const xs=ks.map(d=>+dte(d)),x0=Math.min(...xs),x1=Math.max(...xs),v1=Math.max(...vs),v0=Math.min(...vs),pad=(v1-v0)*.25||v1*.2||1;
  const X=d=>48+(+dte(d)-x0)/(x1-x0||1)*(W-74),Y=v=>H-34-(v-(v0-pad))/((v1+pad)-(v0-pad))*(H-54);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=[...new Set([v0,v1])].map(v=>`<path d="M48 ${Y(v)}H${W-12}" stroke="var(--ba)"/><text x="8" y="${Y(v)+4}">${nb(v)}</text>`).join('')+(but?`<path d="M48 ${Y(but)}H${W-12}" stroke="var(--g)" stroke-dasharray="6 6"/><text x="${W-14}" y="${Y(but)-7}" text-anchor="end">Cible</text>`:'')+`<text x="48" y="${H-10}">${ct(iso(new Date(x0)))}</text><text x="${W-12}" y="${H-10}" text-anchor="end">${ct(iso(new Date(x1)))}</text>`+
  ser.map(({c,o})=>{const k=Object.keys(o).sort();return`<path d="M${k.map(d=>X(d)+' '+Y(o[d])).join('L')}" stroke="${c}" stroke-width="3"/>`+k.map(d=>`<circle cx="${X(d)}" cy="${Y(o[d])}" r="5" fill="${c}" stroke="none"/>`).join('')}).join('');
}
new ResizeObserver(()=>{if(route().startsWith('exo-'))courbe(route().slice(4));else if(route()==='poids')courbeP()}).observe(vue);
function vProgs(){
  const act=R().prog,l=Object.entries(D.programmes).sort((a,b)=>(b[0]===act)-(a[0]===act)||(a[1].o||9)-(b[1].o||9));
  vue.innerHTML=`<section><div class="ptop ptit" style="margin-bottom:18px"><h1>Programmes</h1><button data-a="prog-new" aria-label="Ajouter un programme">${PLUS}</button></div>${l.map(([i,p])=>`<a class="pg ${i===act?'act':''}" ${i===act?'aria-current="true"':''} href="#prog-${h(i)}"><h2>${h(p.n)}</h2></a>`).join('')||'<p class="mut">Aucun programme pour le moment.</p>'}</section>`;
}
// séries prévues : celles du programme, sinon autant que la dernière fois, sinon 3 (1 pour un exo au temps)
function nbSeries(it,prog,k){const x=parseInt(it.s);if(x)return x;const l=Object.values(D.seances).filter(s=>s.items?.some(i=>i.e===it.e)).sort((a,b)=>b.t-a.t),d=l.find(s=>s.prog===prog&&s.k===k)||l[0];
  return d?d.items.filter(i=>i.e===it.e).reduce((a,i)=>a+i.sets.length,0):estMin(it.e)?1:3}
const cibleT=it=>[it.s&&it.r?`${it.s} × ${it.r}`:it.s?`${it.s} séries`:it.r,it.c].filter(Boolean).join(', ');
const ouvertes=new Set(); // séances dépliées, gardées tant que l'app est ouverte
function vProg(id){
  if(edit&&edit.id===id)return vEdit();
  const p=D.programmes[id];if(!p){vue.innerHTML='<p class="attente">Ce programme n’existe plus. <a href="#programmes">Voir les programmes</a></p>';return}
  let bl='';const cy=cycle(id);
  vue.innerHTML=`<section><div class="ptop"><a href="#programmes" class="mut">Tous les programmes</a><div class="hb hf w"><button data-a="editer" data-p="${h(id)}" aria-label="Modifier le programme">${CRAYON}</button><button data-a="dupliquer" data-p="${h(id)}" aria-label="Dupliquer le programme"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/></svg></button></div></div><div class="ptop ptit"><h1>${h(p.n)}</h1>${R().prog===id?'':`<button data-a="activer" data-p="${h(id)}" aria-label="Suivre ce programme">Suivre</button>`}</div><p class="mut cpr">${compte(p)}</p>
  ${cy?`<p class="note">${cy.deb?`Début le ${fd(cy.deb)}. ${cy.b?`Tu es en semaine ${cy.n} sur ${cy.fin}.`:cy.n<1?'Pas encore commencé.':'Cycle terminé.'}`:'Donne une date de début et l’app te place dans le bon bloc chaque semaine.'} <button class="bt l w" data-a="debut" data-p="${h(id)}">${cy.deb?'Changer la date':'Choisir la date'}</button></p>`:''}</section>
  <section>${p.j.map((j,k)=>{const t=j.b&&j.b!==bl?`<h2 style="margin:34px 0 14px">${h(bl=j.b)}${cy?.b===j.b?' <span class="sa s0">En cours</span>':''}</h2>`:'';
    const o=ouvertes.has(id+k);
    return`${t}<div class="jour pli"><div class="rg sp tj"><button class="dep" data-a="deplier" data-v="${h(id+k)}" aria-expanded="${o}" aria-controls="sj${k}">${picto(j.n,j)}<h3>${h(j.n)}</h3><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><button class="bt w" data-a="lancer" data-p="${h(id)}" data-k="${k}">Démarrer</button></div><div id="sj${k}" ${o?'':'hidden'}>${j.notes?`<p class="note">${h(j.notes)}</p>`:''}
    <ul class="li" style="margin-top:12px">${j.i.map(it=>{const c=conseil(it.e,it.c,'');return`<li${it.l?' class="lk"':''}>${it.l?`<span class="lie">+ ${it.l==='contrast'?'Contrast':'Superset'}</span>`:''}<a class="ex" href="#exo-${h(it.e)}"><span><strong>${h(nomE(it.e))}</strong>${[cibleT(it),c,it.n].filter(Boolean).map(x=>`<br><span class="mut pe">${h(x)}</span>`).join('')}</span><span class="recs">${lourd(it.e)}</span></a></li>`}).join('')}</ul></div></div>`}).join('')}</section>
  ${p.sem?.length?`<section><h2>Semaine type</h2><div class="sem">${p.sem.map((s,i)=>`<div><b>${JOURS[i].slice(0,3)}</b>${[s.am,s.pm].filter(Boolean).map(x=>`<p>${h(x)}</p>`).join('')||'<p class="mut">Repos</p>'}</div>`).join('')}</div></section>`:''}
  ${p.notes?`<section><h2>Notes</h2><p class="note">${h(p.notes)}</p></section>`:''}`;
}
const ouvEd=new WeakSet; // séances et exos dépliés pendant la modification
function vEdit(){
  edit.av??=JSON.stringify(edit.p);
  const p=edit.p,opt=(a,v)=>a.map(([x,l])=>`<option value="${h(x)}" ${x===v?'selected':''}>${h(l)}</option>`).join(''),inp=(ch,v,l)=>`<label>${l}<input data-ch="${ch}" value="${h(v)}"></label>`;
  // chaque demi-journée se choisit : une séance du programme (repérée par son nom de départ), un type, ou repos
  const choixJ=(ch,v,l)=>{const se=p.j.map(j=>[j.av||j.n,j.n]),ty=['Boxe','Conditionning','Foot','Running','Run / Foot'].filter(t=>!se.some(([a])=>norm(a)===norm(t))).map(t=>[t,t==='Run / Foot'?'Foot ou running':t]),tt=[...se,...ty],x=tt.find(([a])=>norm(a)===norm(v||''));
    if(v&&!x)tt.push([v,v]);return`<label>${l}<select data-ch="${ch}"><option value="">Repos</option>${tt.map(([a,n],i)=>`<option value="${h(a)}"${i<se.length?` data-av="${h(a)}"`:''} ${v&&(x?x[0]:v)===a?'selected':''}>${h(n)}</option>`).join('')}</select></label>`};
  vue.innerHTML=`<div class="ebar"><h1>${edit.neuf?'Nouveau':'Modifier'}</h1><button class="bt" data-a="e-ok">Enregistrer</button><button class="ic" data-a="e-x" aria-label="Quitter sans enregistrer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><section class="f">${inp('n',p.n,'Nom du programme')}<label>Notes<textarea data-ch="notes" rows="4">${h(p.notes)}</textarea></label>
  ${p.sem?.length?`<div class="ej"><button class="ejt" data-a="e-ouv" data-k="sem" aria-expanded="${ouvEd.has(p.sem)}"><strong>Semaine type</strong><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${ouvEd.has(p.sem)?`<div class="f ejc">${p.sem.map((s,i)=>`<div class="f2">${choixJ(`sem.${i}.am`,s.am,JOURS[i]+' matin')}${choixJ(`sem.${i}.pm`,s.pm,JOURS[i]+' soir')}</div>`).join('')}</div>`:''}</div>`:'<button class="bt s" data-a="e-sem">Ajouter une semaine type</button>'}
  </section><section class="eds"><h2>Séances</h2>${p.j.map((j,k)=>{const o=ouvEd.has(j);return`<div class="ej"><button class="ejt" data-a="e-ouv" data-k="${k}" aria-expanded="${o}"><strong data-nj="${k}">${h(j.n)}</strong><span class="mut pe">${j.i.length} exo${j.i.length>1?'s':''}</span><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${!o?'':`<div class="f ejc">${aBlocs(p)?`<div class="f2">${inp(`j.${k}.n`,j.n,'Nom')}${inp(`j.${k}.b`,j.b,'Bloc')}</div>`:inp(`j.${k}.n`,j.n,'Nom')}<label>Notes<textarea data-ch="j.${k}.notes" rows="2">${h(j.notes)}</textarea></label>
  <div>${j.i.map((it,x)=>{const oo=ouvEd.has(it),inf=[it.l?(it.l==='contrast'?'Contrast':'Superset'):'',cibleT(it)].filter(Boolean).join(', ');return`<div class="ed"><div class="edl"><button class="edn" data-a="e-ouv" data-k="${k}" data-x="${x}" aria-expanded="${oo}"><span><strong>${h(nomE(it.e))}</strong>${inf?`<br><span class="mut pe">${h(inf)}</span>`:''}</span><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><span class="mv"><button data-a="e-mv" data-k="${k}" data-x="${x}" data-s="-1" aria-label="Monter" ${x?'':'disabled'}>↑</button><button data-a="e-mv" data-k="${k}" data-x="${x}" data-s="1" aria-label="Descendre" ${x<j.i.length-1?'':'disabled'}>↓</button><button data-a="e-rm" data-k="${k}" data-x="${x}" aria-label="Retirer">×</button></span></div>
  ${oo?`<div class="f3">${inp(`j.${k}.i.${x}.s`,it.s,'Séries')}${inp(`j.${k}.i.${x}.r`,it.r,'Reps')}${inp(`j.${k}.i.${x}.c`,it.c,'Charge')}</div>${x?`<label>Enchaînement<select data-ch="j.${k}.i.${x}.l">${opt([['','Seul'],['superset','Superset avec le précédent'],['contrast','Contrast avec le précédent']],it.l)}</select></label>`:''}`:''}</div>`}).join('')}</div>
  <div class="rg"><button class="bt s" data-a="e-add" data-k="${k}">Ajouter un exo</button><button class="bt l" data-a="e-jrm" data-k="${k}">Supprimer la séance</button></div></div>`}</div>`}).join('')}
  <div class="rg" style="padding:24px 0"><button class="bt s" data-a="e-jour">Ajouter une séance</button></div>
  <div class="rg">${edit.neuf?'':'<button class="bt l" data-a="e-suppr">Supprimer le programme</button>'}</div></section>`;
}
const onglets=r=>`<div class="ptop ptit sv"><h1>Suivi</h1><div class="tabs">${[['bilan','Récap'],['poids','Poids']].map(([k,l])=>`<a class="ch ${k===r?'on':''}" href="#${k}">${l}</a>`).join('')}</div>${r==='poids'?'<button data-a="poids" aria-label="Noter mon poids">'+PLUS+'</button>':'<button data-a="ajout" aria-label="Ajouter une séance">'+PLUS+'</button>'}</div>`;
const ct=d=>`${d.slice(8)}/${d.slice(5,7)}/${d.slice(2,4)}`; // JJ/MM/AA
const allure=s=>{if(!s.km||!/cour|run/i.test(s.n))return'';const x=Math.round(s.dur*60/s.km);return`${Math.floor(x/60)}:${String(x%60).padStart(2,'0')} /km`};
const resume=s=>[s.dur?s.dur+' min':'',s.km?nb(s.km)+' km':'',allure(s),s.int?'intensité '+s.int:''].filter(Boolean).join(', ');
const ligneS=([i,s])=>{const res=resume(s),plus=s.items?.length||s.note||res,t=`<strong>${h(s.n)}</strong><time datetime="${h(s.d)}">${ct(s.d)}</time>`;
    return`<div class="bloc hs">${plus?`<details><summary>${t}</summary><p class="mut pe">${s.type||s.sansSalle?'':puce(s.salle)+' '}${h(res)}</p>${s.items?.length?`<ul class="li" style="margin:12px 0 0">${s.items.map(it=>`<li style="padding:10px 0"><strong>${h(nomE(it.e))}</strong><br><span class="mut">${it.sets.map(x=>txt(x,D.exos[it.e]?.t)).join(' · ')}</span></li>`).join('')}</ul>`:''}${s.note?`<p class="note">${h(s.note)}</p>`:''}</details>`:`<p class="hl">${t}</p>`}<div class="hb w"><button data-a="${s.type?'activite':'s-edit'}" data-i="${h(i)}" aria-label="Modifier ${h(s.n)} du ${fd(s.d)}">${CRAYON}</button><button data-a="s-suppr" data-i="${h(i)}" aria-label="Supprimer ${h(s.n)} du ${fd(s.d)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>`};
function dActivite(d){
  const x=D.seances[d.i]||{n:d.n||'Running',dur:'',km:'',int:'',d:d.d||iso(),note:''},noms=['Boxe','Foot','Running'],sansDet=n=>famille({n,type:1})!=='Running';if(!noms.includes(x.n))noms.push(x.n);
  ouvrir(`<h2>Modifier la séance</h2><label>Activité<select name="n">${noms.map(n=>`<option ${n===x.n?'selected':''}>${h(n)}</option>`).join('')}</select></label><label>Date<input type="date" name="d" required max="${iso()}" value="${h(x.d)}"></label><div class="det f"><div class="f2"><label>Durée (min)<input name="dur" inputmode="numeric" value="${h(x.dur||'')}"></label><label>Distance (km)<input name="km" inputmode="decimal" value="${x.km?nb(x.km):''}" placeholder="Facultatif"></label></div><label>Intensité<select name="int">${[['','Non notée'],['faible','Faible'],['moyenne','Moyenne'],['forte','Forte']].map(([v,l])=>`<option value="${v}" ${v===x.int?'selected':''}>${l}</option>`).join('')}</select></label><label>Note<textarea name="note" rows="2">${h(x.note)}</textarea></label></div>${pied()}`,async f=>{
    const n=f.get('n'),bx=sansDet(n),dur=bx?0:Math.round(lu(f.get('dur'))||0),j=f.get('d');
    if(await ecrire('seances',d.i||uid(),{type:'activite',n,dur,km:bx?0:lu(f.get('km'))||0,int:bx?'':f.get('int'),d:j,t:d.i&&x.d===j?x.t:j===iso()?Date.now():+dte(j)+432e5,note:bx?'':f.get('note').trim(),items:[],salle:'',prog:'',k:0})){dlg.close();dessiner();toast('Séance modifiée')}});
  const sel=dlg.querySelector('[name=n]'),maj=()=>{dlg.querySelector('.det').hidden=sansDet(sel.value)};sel.onchange=maj;maj();
}
async function basculeBoxe(n){const i=faiteAuj(n);
  if(i?await ecrire('seances',i,null):await ecrire('seances',uid(),{type:'activite',n,dur:0,km:0,int:'',d:iso(),t:Date.now(),note:'',items:[],salle:'',prog:'',k:0}))dessiner()}
function dSeance(i){const x=D.seances[i];if(!x)return;const its=x.items||[],sal=[...new Set([...R().salles,x.salle||'',''])];
  ouvrir(`<h2>Modifier ${h(x.n)}</h2><div class="f2"><label>Date<input type="date" name="d" required max="${iso()}" value="${h(x.d)}"></label><label>Durée (min)<input name="dur" inputmode="numeric" value="${h(x.dur||'')}"></label></div>${x.sansSalle?'':`<label>Salle<select name="salle">${sal.map(v=>`<option value="${h(v)}" ${v===(x.salle||'')?'selected':''}>${h(v||'Ailleurs')}</option>`).join('')}</select></label>`}
  ${its.map((it,a)=>{const sk=sansKg(it.e),mn=estMin(it.e);return`<fieldset><legend>${h(nomE(it.e))}</legend>${[...it.sets,{}].map((s,n)=>`<div class="st me ${sk?'m':''}"><b>${n<it.sets.length?n+1:'+'}</b>${sk?'':`<input name="k-${a}-${n}" inputmode="decimal" aria-label="Poids série ${n+1}" placeholder="kg" value="${s.kg?nb(s.kg):''}">`}<input name="r-${a}-${n}" inputmode="decimal" aria-label="${mn?'Minutes':'Reps'} série ${n+1}" placeholder="${mn?'min':'reps'}" value="${s.r?nb(s.r):''}"></div>`).join('')}</fieldset>`}).join('')}
  ${its.length?`<p class="mut pe">Vide les ${its.every(t=>estMin(t.e))?'minutes':'reps'} d’une série pour la supprimer.</p>`:''}<label>Note<textarea name="note" rows="2">${h(x.note)}</textarea></label>${pied()}`,async f=>{
    const items=its.map((it,a)=>({...it,sets:[...it.sets,{}].map((_,n)=>({kg:sansKg(it.e)?0:lu(f.get(`k-${a}-${n}`)||'')||0,r:lu(f.get(`r-${a}-${n}`)||'')||0})).filter(s=>s.r)})).filter(it=>it.sets.length),d=f.get('d');
    if(!items.length&&its.length)return toast('Garde au moins une série, ou supprime la séance');
    if(await ecrire('seances',i,{...x,items,d,t:d===x.d?x.t:+dte(d)+432e5,dur:Math.round(lu(f.get('dur'))||0),salle:f.get('salle')||'',note:f.get('note').trim()})){dlg.close();dessiner();toast('Séance modifiée')}})}
// ---------- bilan ----------
function battus(m){ // records battus pendant le mois, au plus un par exo, salle et jour
  const out=[];for(const id of Object.keys(D.exos)){const t=D.exos[id].t,b={},jour={};
    for(const p of perfs(id)){const k=(p.d||'')+'|'+(p.s||'');if(mieux(p,jour[k],t))jour[k]=p}
    for(const p of Object.values(jour).sort((a,b)=>(a.d||'').localeCompare(b.d||''))){const s=p.s||'',av=[b[s],s?b['']:null].filter(Boolean).reduce((a,x)=>mieux(x,a,t)?x:a,null);
      if(p.d&&av&&mieux(p,av,t)&&p.d.startsWith(m))out.push({id,p,av});if(mieux(p,b[s],t))b[s]=p}}
  return out.sort((a,b)=>b.p.d.localeCompare(a.p.d))}
// séances d'une semaine du programme, par famille ; sans semaine type : ses séances, ou le bloc le plus chargé
function compte(p){const n={},plus=f=>n[f]=(n[f]||0)+1;
  if(p.sem?.some(s=>s.am||s.pm))for(const s of p.sem)for(const x of[s.am,s.pm])x&&plus(jourDe(p,x)<0&&auChoix(x)?'Foot ou running':famille({n:x,type:jourDe(p,x)<0}));
  else{const b={};for(const j of p.j)(b[j.b||'']??=[]).push(j);(Object.values(b).sort((a,c)=>c.length-a.length)[0]||[]).forEach(j=>plus(famille({n:j.n})))}
  return['Gym','Conditionning','Foot','Foot ou running','Boxe','Running'].filter(f=>n[f]).map(f=>`<span>${n[f]} ${f.toLowerCase()}</span>`).join('')||'Aucune séance'}
let annee=false,jourSel='',smOuv=false,smType=''; // jour touché dans le calendrier, liste du mois dépliée
const voir=d=>{annee=false;mois=d.slice(0,7);jourSel=d};
// séances prévues par le programme et faites, depuis qu'on le suit ; aujourd'hui ne compte que ce qui est déjà fait
function tenue(per){const id=R().prog,sem=semaine(id),dep=R().depuis,auj=iso();let fa=0,pr=0;if(!sem||!dep)return null;
  for(let d=dte(dep);iso(d)<=auj;d.setDate(d.getDate()+1)){const i=iso(d);if(!i.startsWith(per))continue;
    const s=sem[(d.getDay()+6)%7],f=faits(i,s,id,true),n=[f.am,f.pm].filter(Boolean).length;fa+=n;pr+=i===auj?n:[s.am,s.pm].filter(Boolean).length}
  return pr?{fa,pr}:null}
function vBilan(){
  const auj=iso(),now=auj.slice(0,7);mois||=now;const Y=+mois.slice(0,4),M=+mois.slice(5),per=annee?String(Y):mois,l=Object.values(D.seances).filter(s=>s.d.startsWith(per)),rec=battus(per);
  const va=n=>annee?`${Y+n}-${mois.slice(5)}`:iso(new Date(Y,M-1+n,1)).slice(0,7),fin=annee?Y>=+now.slice(0,4):mois>=now,nf={};for(const s of l){const f=famille(s);nf[f]=(nf[f]||0)+1}
  const pc={Gym:'upper',Boxe:'boxe',Foot:'foot',Conditionning:'condition',Running:'courir'},fam=TYPES;
  let vueP;
  if(annee){const t=Array(12).fill(0);for(const s of l)t[+s.d.slice(5,7)-1]++;const mx=Math.max(1,...t);
    vueP=`<div class="an">${t.map((n,m)=>{const v=`${Y}-${String(m+1).padStart(2,'0')}`;return`<button data-a="mois" data-v="${v}" data-m="1" ${v>now?'disabled':''} aria-label="${h(dte(v+'-01').toLocaleDateString('fr-FR',{month:'long'}))}, ${n} séance${n>1?'s':''}"><span>${n||''}</span><i style="height:${Math.round(n/mx*126)}px"></i><b>${['janv','fév','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'][m]}</b></button>`}).join('')}</div>`}
  else{const nb=new Date(Y,M,0).getDate(),dec=(new Date(Y,M-1,1).getDay()+6)%7,j=new Set(l.map(s=>s.d));
    vueP=`<div class="cal">${JOURS.map(d=>`<b aria-hidden="true">${d[0]}</b>`).join('')}${'<i></i>'.repeat(dec)}${Array.from({length:nb},(_,x)=>{const d=`${mois}-${String(x+1).padStart(2,'0')}`;const c=`${j.has(d)?'oui':''}${d===auj?' auj':''}`;return j.has(d)?`<button class="${c}${d===jourSel?' sel':''}" data-a="jour" data-v="${d}" aria-pressed="${d===jourSel}" aria-label="${x+1}, voir les séances">${x+1}</button>`:`<span class="${c}">${x+1}</span>`}).join('')}</div>`}
  const tr=Object.entries(D.seances).filter(([,s])=>s.d.startsWith(per)).sort((a,b)=>b[1].d.localeCompare(a[1].d)||b[1].t-a[1].t),dj=tr.filter(([,s])=>s.d===jourSel),tn=tenue(per),tf=smType?tr.filter(([,s])=>famille(s)===smType):tr;if(!dj.length)jourSel='';
  const vueS=annee||!tr.length?'':jourSel?`<section class="sm"><div class="smt"><h2>${h(fd(jourSel,{weekday:'long',day:'numeric',month:'long'}))}</h2><button class="bt l" data-a="jour" data-v="">Fermer</button></div>${dj.map(ligneS).join('')}</section>`
    :`<section class="sm"><div class="smt"><button class="smb" data-a="sm" aria-expanded="${smOuv}"><h2>${tf.length} séance${tf.length>1?'s':''}</h2></button><label class="fil${smType?' on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>${smType?`<span>${smType}</span>`:''}<select id="smf" aria-label="Type de séance">${['',...TYPES].map(t=>`<option value="${t}" ${t===smType?'selected':''}>${t||'Toutes'}</option>`).join('')}</select></label><button class="smc" data-a="sm" aria-label="${smOuv?'Replier':'Déplier'} les séances" aria-expanded="${smOuv}"><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>${smOuv?tf.map(ligneS).join('')||`<p class="mut">Pas de ${smType.toLowerCase()} ce mois-ci.</p>`:''}</section>`;
  const se={};for(const s of l)for(const i of s.items||[]){const g=D.exos[i.e]?.g;se[g]=(se[g]||0)+i.sets.length}const mu=GROUPES.slice(0,6).map(g=>[g,se[g]||0,0]);
  vue.innerHTML=`<section>${onglets('bilan')}<div class="bper"><div class="seg"><button data-a="periode" data-v="" aria-pressed="${!annee}">Mois</button><button data-a="periode" data-v="1" aria-pressed="${annee}">Année</button></div>
  <button class="ic" data-a="mois" data-v="${va(-1)}" aria-label="${annee?'Année précédente':'Mois précédent'}">←</button><h2>${annee?Y:h(dte(mois+'-01').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}))}</h2><button class="ic" data-a="mois" data-v="${va(1)>now?now:va(1)}" aria-label="${annee?'Année suivante':'Mois suivant'}" ${fin?'disabled':''}>→</button></div>
  <ul class="cpt">${fam.map(f=>`<li>${picto(pc[f])}<strong>${nf[f]||0}</strong><span>${f}</span></li>`).join('')}</ul>${tn?`<p class="tn"><b>${tn.fa}</b> séance${tn.fa>1?'s':''} sur <b>${tn.pr}</b> prévue${tn.pr>1?'s':''}</p>`:''}</section>
  <section>${vueP}</section>
  ${vueS}
  <section><h2>${rec.length?`${rec.length} record${rec.length>1?'s':''} battu${rec.length>1?'s':''}`:'Aucun record battu'}</h2>${rec.length?`<ul class="li">${rec.map(({id,p,av})=>`<li><a class="ex" href="#exo-${h(id)}"><span><strong>${h(nomE(id))}</strong><br><span class="mut pe">${fd(p.d)}, avant : ${txt(av,D.exos[id].t)}</span></span><span class="rec">${puce(p.s,id)}${val(p,D.exos[id].t)}</span></a></li>`).join('')}</ul>`:''}</section>
  ${mu.some(x=>x[1])?`<section><h2>Séries par muscle</h2>${muscles(mu,Math.max(...mu.map(x=>x[1])))}</section>`:''}`;
}
// ---------- poids ----------
function courbeP(){const l=Object.values(D.poids);if(l.length>1)tracer([{c:'var(--o)',o:Object.fromEntries(l.map(x=>[x.d,x.kg]))}],R().cible||0)}
let pdOuv=false;
function vPoids(){
  const l=Object.values(D.poids).sort((a,b)=>b.d.localeCompare(a.d)),x=l[0],il=new Date;il.setDate(il.getDate()-30);const ref=l.filter(p=>p.d<=iso(il))[0]||l.at(-1),e=x&&ref!==x?Math.round((x.kg-ref.kg)*10)/10:null,c=R().cible;
  const auj=iso(),sg=n=>(n>0?'+':n<0?'−':'')+nb(Math.abs(n)),ec=x&&c?Math.round((c-x.kg)*10)/10:0;
  vue.innerHTML=`<section>${onglets('poids')}${x?`<div class="pds"><div><span>Actuel</span><strong>${nb(x.kg)} <small>kg</small></strong><span>${x.d===auj?'aujourd’hui':ct(x.d)}</span></div>
  <div><span>Évolution</span><strong>${e===null?'–':sg(e)+' <small>kg</small>'}</strong><span>${e===null?'dès 2 pesées':'depuis '+ct(ref.d)}</span></div>
  <button class="w" data-a="cible" aria-label="${c?'Changer la cible':'Fixer une cible'}"><span>Cible</span><strong>${c?nb(c)+' <small>kg</small>':'–'}</strong><span class="li2">${!c?'Fixer':ec?`${sg(ec)} kg à faire`:'atteinte'}</span></button></div>`:'<p class="mut pe">Note une première pesée. Elle sert aussi à calculer ta charge totale sur les tractions et les dips lestés.</p>'}</section>
  ${l.length>1?'<section class="pc"><svg id="courbe" role="img" aria-label="Évolution du poids de corps"></svg></section>':''}
  ${x?`<section class="sm"><div class="smt"><button class="smb" data-a="pm" aria-expanded="${pdOuv}"><h2>${l.length} pesée${l.length>1?'s':''}</h2></button><button class="smc" data-a="pm" aria-label="${pdOuv?'Replier':'Déplier'} les pesées" aria-expanded="${pdOuv}"><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>
  ${pdOuv?l.map(p=>`<div class="bloc hs"><p class="hl"><strong>${nb(p.kg)} kg</strong><time datetime="${h(p.d)}">${ct(p.d)}</time></p><div class="hb w"><button data-a="poids" data-i="${h(p.d)}" aria-label="Modifier la pesée du ${fd(p.d)}">${CRAYON}</button><button data-a="poids-suppr" data-i="${h(p.d)}" aria-label="Supprimer la pesée du ${fd(p.d)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>`).join(''):''}</section>`:''}`;courbeP();
}
// ---------- séance en direct ----------
function remplacer(x,e){const it=S.items[x],ok=it.sets.filter(s=>s.ok),neuf={e,l:it.l,c:it.pc&&/%/.test(it.pc)?(it.c||'').split(', ')[0]:it.c,pc:'',tr:it.tr,sets:nv(Math.max(1,it.sets.length-ok.length))};
  if(ok.length){it.sets=ok;neuf.l='';S.items.splice(x+1,0,neuf)}else S.items[x]=neuf;sv();toast('Remplacé par '+nomE(e))}
let salleOK=null;
function dSalle(titre,items,f){salleOK=f;const manque=v=>new Set(items.filter(i=>D.exos[i.e]&&!dispo(i.e,v)).map(i=>i.e)).size;
  ouvrir(`<h2>${h(titre)}</h2><div class="lieux">${[...R().salles,''].map(v=>{const n=v?manque(v):0;return`<button type="button" data-a="salle-ok" data-v="${h(v)}"><strong>${h(v||'Ailleurs')}</strong>${n?`<span class="pe">${n} exo${n>1?'s':''} à remplacer</span>`:''}</button>`}).join('')}</div>`)}
// séance hors programme : la gym demande la salle, le conditionning se lance direct, boxe, foot et running se notent d'un appui
const LIBRES=[['Gym','upper'],['Boxe','boxe'],['Conditionning','condition'],['Foot','foot'],['Running','courir']];
// depuis Suivi, on choisit aussi la date : tout est juste noté, sans lancer de séance ni demander la salle
function dLibre(suivi){ouvrir(`<h2>Quelle séance ?</h2>${suivi===true?`<label>Date<input type="date" name="d" required max="${iso()}" value="${iso()}"></label>`:''}<div class="types">${LIBRES.map(([n,p])=>`<button type="button" data-a="libre-t" data-v="${n}">${picto(p)}<strong>${n}</strong></button>`).join('')}</div>`)}
async function noterSimple(n,j){const a=j===iso();
  if(await ecrire('seances',uid(),{...(n==='Gym'||n==='Conditionning'?{sansSalle:1}:{type:'activite',km:0,int:''}),n,dur:0,d:j,t:a?Date.now():+dte(j)+432e5,note:'',items:[],salle:'',prog:'',k:0})){dlg.close();if(route()!=='accueil')voir(j);dessiner();toast(`${n} : c’est noté${a?'':' pour le '+fd(j)}`)}}
function libre(n,j){
  if(!j&&(n==='Gym'||n==='Conditionning'))return lancer('',0,n);
  j||=iso();const deja=Object.values(D.seances).some(x=>x.d===j&&norm(x.n)===norm(n));
  deja?demander(`${n} déjà noté${/^(Boxe|Gym)$/.test(n)?'e':''} ${j===iso()?'aujourd’hui':'ce jour-là'}`,'Tu veux en ajouter une deuxième ?','Ajouter',()=>noterSimple(n,j)):noterSimple(n,j)}
function lancer(prog,k,type=''){
  if(vieille())return demander('Supprimer l’ancienne séance ?',`Tu as une séance ${S.n} du ${fd(iso(new Date(S.t)))} jamais terminée. La démarrer efface ses séries.`.replace('La démarrer','En démarrer une nouvelle'),'Supprimer et démarrer',()=>{S=null;garder('cvsqv-seance',null);lancer(prog,k,type)});
  if(S){location.hash='seance';toast('Une séance est déjà en cours');return}
  const p=D.programmes[prog],j=p?.j[k],cond=famille({n:j?.n||type})==='Conditionning'; // le conditionning se fait partout
  const go=salle=>{
  S={prog:p?prog:'',k:k||0,n:j?j.n.split(' · ')[0]:type||'Séance libre',...(cond?{sansSalle:1}:{}),salle,t:Date.now(),notes:j?.notes||'',note:'',items:(j?.i||[]).map(it=>({e:it.e,l:it.l,c:cibleT(it),pc:it.c,tr:it.r,sets:nv(nbSeries(it,prog,k))}))};
  garder('cvsqv-seance',S);location.hash='seance';CV?.autoriser?.()};
  cond?go(''):dSalle('Où est la séance ?',j?.i||[],go);
}
const nv=n=>Array.from({length:Math.min(n,12)},()=>({kg:'',r:'',ok:false}));
function derniere(id,salle){const s=Object.values(D.seances).filter(x=>(partout(id)||(x.salle||'')===(salle||''))&&x.items?.some(i=>i.e===id&&i.sets.length)).sort((a,b)=>b.t-a.t)[0];return s?s.items.filter(i=>i.e===id).flatMap(i=>i.sets):null}
function duree(d,auj=iso()){const a=dte(d),b=dte(auj),j=Math.round((b-a)/864e5),m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth()-(b.getDate()<a.getDate()?1:0),y=Math.floor(m/12),n=(x,u)=>x+' '+u+(x>1&&u!=='mois'?'s':'');
  return j<1?'aujourd’hui':j<7?n(j,'jour'):m<1?n(Math.floor(j/7),'semaine'):y<1?n(m,'mois'):n(y,'an')+(m%12?' et '+n(m%12,'mois'):'')}
const dep=p=>p.d?`, depuis ${duree(p.d)}`:'';
let notOuv=false,sPrete=false; // faux tant que l'écran a été dessiné sans toutes les données
const absent=it=>!!D.exos[it.e]&&!dispo(it.e,S.salle)&&!it.sets.some(s=>s.ok);
// exos enchaînés (superset, contrast) réunis : [[0,1],[2],…]
function groupes(){const g=[];S.items.forEach((it,x)=>{const p=g.at(-1);if(it.l&&p&&!absent(it)&&!absent(S.items[p.at(-1)]))p.push(x);else g.push([x])});return g}
const groupeDe=x=>groupes().find(g=>g.includes(x)),fini=g=>g.every(x=>S.items[x].sets.length&&S.items[x].sets.every(s=>s.ok));
const COCHE='<svg viewBox="0 0 24 24"><path d="M5 13l5 5L20 7"/></svg>';
function ligne(x,n,lab){const it=S.items[x],s=it.sets[n],mn=estMin(it.e),sk=sansKg(it.e),d=propo(it.e,S.salle,n,it);
  return`<div class="st ${sk?'m':''}"><b>${lab}</b>${sk?'':`<input id="k-${x}-${n}" inputmode="decimal" aria-label="${h(nomE(it.e))}, poids série ${n+1}" placeholder="${d?.kg?nb(d.kg)+' kg':'kg'}" value="${h(s.kg)}" data-s="kg" data-x="${x}" data-n="${n}">`}<input id="r-${x}-${n}" inputmode="decimal" aria-label="${h(nomE(it.e))}, ${mn?'minutes':'reps'} série ${n+1}" placeholder="${d?.r?d.r+(mn?' min':' reps'):mn?'min':'reps'}" value="${h(s.r)}" data-s="r" data-x="${x}" data-n="${n}"><button class="ok" data-a="s-ok" data-x="${x}" data-n="${n}" aria-pressed="${s.ok}" aria-label="Valider ${h(nomE(it.e))}, série ${n+1}">${COCHE}</button>${s.pr?'<span class="pr">Nouveau record</span>':''}</div>`}
function tete(x,lab){const it=S.items[x],e=D.exos[it.e],c=conseil(it.e,it.pc,S.salle),rf=reference(it.e,S.salle),au=!rf&&meilleur(it.e),info=[it.c,c].filter(Boolean).join(', ');
  return`<div class="tx"><div class="rg sp" style="flex-wrap:nowrap"><h3${lab?' class="ah"':''}>${lab?`<span class="ab">${lab}</span>`:''}<span>${h(nomE(it.e))}</span></h3><button class="ic" data-a="s-menu" data-x="${x}" aria-label="Options de ${h(nomE(it.e))}"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></button></div>
  ${info?`<p class="mut pe">${h(info)}</p>`:''}${rf||au?`<p class="pe">${rf?`À battre : <b>${txt(rf,e?.t)}</b>${dep(rf)}`:au?`Pas encore de record ici. Meilleur à ${h(au.s||'une autre salle')} : <b>${txt(au,e?.t)}</b>${dep(au)}`:''}</p>`:''}${stagne(it.e).some(f=>partout(it.e)||f.salle===S.salle)?`<p class="pe lie">Ça stagne ici, <a href="#exo-${h(it.e)}">voir quoi changer</a></p>`:''}</div>`}
function bloc(g){const x=g[0],it=S.items[x],e=D.exos[it.e];
  if(absent(it)){const y=rempl(it.e,S.salle,S.items.map(i=>i.e)),l=[...y.ici,...y.sans].slice(0,3);
    return`<div class="bloc"><div class="rg sp" style="flex-wrap:nowrap"><h3>${h(e.n)}</h3><button class="ic" data-a="s-rm" data-x="${x}" aria-label="Retirer ${h(e.n)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><p class="pe">Pas à ${h(S.salle)}. ${l.length?'À la place :':''}</p><div class="alt">${l.map(i=>`<button data-a="s-prend" data-x="${x}" data-e="${h(i)}"><strong>${h(nomE(i))}</strong><span class="mut pe">${txt(reference(i,S.salle),D.exos[i].t)}</span></button>`).join('')}</div><div class="rg" style="margin-top:6px"><button class="bt l" data-a="s-rempl" data-x="${x}">Voir les autres</button><button class="bt l" data-a="s-dispo" data-e="${h(it.e)}">Il y est aussi</button></div></div>`}
  if(fini(g)&&!it.ouv)return`<button class="bloc plie" data-a="s-ouvre" data-x="${x}" aria-label="Rouvrir ${h(g.map(i=>nomE(S.items[i].e)).join(' et '))}"><span>${g.map(i=>{const t=S.items[i];return`<strong>${h(nomE(t.e))}</strong><span class="mut pe">${t.sets.map(s=>txt({kg:sansKg(t.e)?0:lu(s.kg)||0,r:lu(s.r)||0},D.exos[t.e]?.t)).join(' · ')}</span>${t.sets.some(s=>s.pr)?'<span class="pr">Nouveau record</span>':''}`}).join('')}</span>${COCHE}</button>`;
  if(g.length===1)return`<div class="bloc" data-g="${x}">${tete(x,'')}${it.sets.map((s,n)=>ligne(x,n,n+1)).join('')}</div>`;
  const L='ABCDEF',tours=Math.max(...g.map(i=>S.items[i].sets.length));
  return`<div class="bloc" data-g="${x}"><span class="lie">${S.items[g[1]].l==='contrast'?'Contrast':'Superset'}</span>${g.map((i,a)=>tete(i,L[a])).join('')}${Array.from({length:tours},(_,n)=>`<div class="tour">${g.map((i,a)=>S.items[i].sets[n]?ligne(i,n,(n+1)+L[a]):'').join('')}</div>`).join('')}</div>`}
function vSeance(){
  sPrete=Object.keys(D).every(c=>pret[c]);
  vue.innerHTML=`<section><h1>${h(S.n)}</h1><div class="rg lieu"><p id="duree" role="timer" aria-label="Durée de la séance"></p>${S.sansSalle?'':`<button class="sa ${cls(S.salle)}" data-a="s-lieu" aria-label="Changer de salle">${h(S.salle||'Ailleurs')}</button>`}</div>
  ${S.notes?`<div class="nots"><button data-a="s-notes" aria-expanded="${notOuv}"><span>${notOuv?'Notes':'Notes : '+h(S.notes.replace(/\n/g,', '))}</span><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${notOuv?`<p>${h(S.notes)}</p>`:''}</div>`:''}
  ${groupes().map(bloc).join('')}
  <div class="rg" style="margin:16px 0"><button class="bt s" data-a="s-add">Ajouter un exo</button></div>
  <label>Note de séance<textarea id="s-note" rows="2">${h(S.note)}</textarea></label>
  <div class="rg" style="margin-top:18px"><button class="bt" data-a="s-fin">Terminer la séance</button><button class="bt l" data-a="s-abandon">Abandonner</button></div></section>`;tic();
}
function dMenu(x){const it=S.items[x],g=groupeDe(x),b=(a,l)=>`<button type="button" data-a="s-m" data-f="${a}" data-x="${x}"><strong>${l}</strong></button>`;
  ouvrir(`<h2>${h(nomE(it.e))}</h2><div class="lieux">${b('s-rempl','Remplacer')}${b('s-plus','Ajouter une série')}${g.some(i=>S.items[i].sets.length>1)?b('s-moins','Enlever une série'):''}${D.exos[it.e]&&!estMin(it.e)?b('repos',`Repos : ${reposDe([x])} s`):''}${b('s-rm','Retirer de la séance')}${D.exos[it.e]?b('fiche','Voir la fiche'):''}</div>${g.length>1?'<p class="mut pe">Ajouter ou enlever une série vaut pour tout l’enchaînement.</p>':''}`)}
function valider(x,n){
  const it=S.items[x],s=it.sets[n],mn=estMin(it.e),g=groupeDe(x);let plie=false;
  if(s.ok){s.ok=false;s.pr=false}
  else{const d=propo(it.e,S.salle,n,it);if(s.kg===''&&d?.kg&&!sansKg(it.e))s.kg=nb(d.kg);if(s.r===''&&d?.r)s.r=String(d.r);
    const kg=sansKg(it.e)?0:lu(s.kg)||0,r=Math.round((lu(s.r)||0)*10)/10;if(!r){toast(mn?'Mets une durée':'Mets un nombre de reps');garder('cvsqv-seance',S);return vSeance()}
    if(!kg&&!sansKg(it.e)&&String(s.kg).trim()===''&&D.exos[it.e]?.m!=='leste'){toast('Mets le poids, ou 0 si c’est sans charge');garder('cvsqv-seance',S);return vSeance()}
    s.ok=true;S.fin=Date.now();const rf=reference(it.e,S.salle),av=S.items.flatMap(i=>i.e===it.e?i.sets.filter(y=>y!==s&&y.ok):[]).map(y=>({kg:lu(y.kg)||0,r:lu(y.r)||0}));
    s.pr=!!rf&&mieux({kg,r},rf,mn?'min':'')&&av.every(a=>mieux({kg,r},a,mn?'min':''));
    // en superset, le repos ne part qu'une fois le tour complet
    const reste=g.find(i=>S.items[i].sets[n]&&!S.items[i].sets[n].ok);
    const ctr=reste!==undefined&&S.items[reste].l==='contrast'; // lourd puis explosif : 3 min entre les deux
    if(s.pr)toast(`Nouveau record : ${txt({kg,r},mn?'min':'')}`);else if(reste!==undefined)toast((ctr?'3 min, puis ':'Enchaîne : ')+nomE(S.items[reste].e));
    S.repos=ctr?Date.now()+18e4:reste===undefined&&g.some(i=>!estMin(S.items[i].e)||D.exos[S.items[i].e]?.repos)?Date.now()+reposDe(g)*1000:0;son();
    if(fini(g)){S.items[g[0]].ouv=false;plie=true}}
  garder('cvsqv-seance',S);vSeance();barre();
  if(plie){const q=groupes().find(y=>y[0]>g[0]&&!fini(y)&&!absent(S.items[y[0]])),z=q&&vue.querySelector(`[data-g="${q[0]}"]`);z?.scrollIntoView({block:'start',behavior:'smooth'})}
}
let ac;function son(){try{ac??=new AudioContext;ac.resume()}catch{}}
// le bip est posé d'avance sur l'horloge audio : il part même si la page tourne au ralenti
let bips=[],bipA=0,reposPour=0;
const couper=()=>{bips.forEach(o=>{try{o.stop()}catch{}});bips=[]};
function sonner(d){couper();if(!ac)return;try{const t0=ac.currentTime+Math.max(0,d);bipA=t0;for(const t of[0,.25,.5]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(ac.destination);o.start(t0+t);o.stop(t0+t+.14);bips.push(o)}}catch{}}
function programmer(){const f=S?.repos||0;if(f===reposPour)return;reposPour=f;const d=(f-Date.now())/1000;d>0?sonner(d):couper();CV?.repos?.(d>0?f:0)}
function bip(){if(ac&&(ac.state!=='running'||bipA-ac.currentTime>.5)){son();sonner(0)}try{navigator.vibrate?.([200,100,200])}catch{}}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const chrono=s=>(s>=3600?Math.floor(s/3600)+':':'')+[Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');
function barre(){programmer();const b=$('#barre');if(!S){b.hidden=true;return}
  if(S.repos>Date.now()){b.hidden=false;b.innerHTML='<span>Repos</span><b></b><button data-a="r-m">−15 s</button><button data-a="r-p">+15 s</button>'+(route()==='seance'?'<button data-a="r-x">Passer</button>':'<a href="#seance">Reprendre</a>')}
  else if(route()!=='seance'){b.hidden=false;b.innerHTML=`<span><strong>${h(S.n)}</strong> ${vieille()?'du '+fd(iso(new Date(S.t)),{day:'numeric',month:'short'})+', pas terminée':'en cours'}</span><a href="#seance">${vieille()?'Voir':'Reprendre'}</a>`}else b.hidden=true;tic()}
function tic(){if(!S)return;const d=$('#duree');if(d)d.textContent=vieille()?'Pas terminée':chrono(Math.max(0,Math.floor((Date.now()-S.t)/1000)));
  if(S.repos){const r=Math.ceil((S.repos-Date.now())/1000);if(r<=0){S.repos=0;reposPour=0;garder('cvsqv-seance',S);bip();toast('Repos fini, c’est reparti');barre()}else{const b=$('#barre b');if(b)b.textContent=mmss(r)}}}
setInterval(tic,500);
// écran allumé tant que la page de séance est ouverte ; le téléphone peut refuser, on le dit une fois
let veille=null,veilleNon=false,veilleDem=false;
async function eveil(){const veut=!!S&&!vieille()&&route()==='seance'&&document.visibilityState==='visible';
  if(!veut){veille?.release().catch(()=>{});veille=null;return}
  if(veille||veilleDem||veilleNon)return;veilleDem=true;
  try{const w=await navigator.wakeLock.request('screen');veille=w;w.addEventListener('release',()=>{if(veille===w)veille=null})}
  catch(e){if(document.visibilityState==='visible'){veilleNon=true;toast('Ton téléphone ne laisse pas l’app garder l’écran allumé')}}
  veilleDem=false}
setInterval(eveil,1000);document.addEventListener('visibilitychange',eveil);
// l'app rouverte le lendemain se remet sur le bon jour
CV?.nouvelle?.(function dit(){edit||dlg.open||S?.repos?setTimeout(dit,15000):toast('Nouvelle version de l’app','Mettre à jour',()=>location.reload(),30000)});
let jourVu=iso();setInterval(()=>{if(jourVu===iso())return;jourVu=iso();mois='';if(!edit&&!dlg.open&&route()!=='seance')dessiner()},5000);
async function finir(){
  const items=S.items.map(i=>({e:i.e,sets:i.sets.filter(s=>s.ok).map(s=>({kg:sansKg(i.e)?0:lu(s.kg)||0,r:lu(s.r)||0}))})).filter(i=>i.sets.length);
  if(!items.length&&!S.sansSalle)return toast('Valide au moins une série avant de terminer');
  const pr=S.items.flatMap(i=>i.sets).filter(s=>s.ok&&s.pr).length;S.id??=uid();garder('cvsqv-seance',S);
  if(await ecrire('seances',S.id,{n:S.n,prog:S.prog,k:S.k,salle:S.salle,...(S.sansSalle?{sansSalle:1}:{}),d:iso(new Date(S.t)),t:S.t,dur:Math.max(1,Math.round(((vieille()&&S.fin||Date.now())-S.t)/60000)),items,note:S.note||''})){
    const t0=S.t;S=null;garder('cvsqv-seance',null);dlg.close();voir(iso(new Date(t0)));location.hash='bilan';const m=pr?`Séance enregistrée, ${pr} record${pr>1?'s':''} battu${pr>1?'s':''}`:'Séance enregistrée';CV&&!CV.drive.lien()?toast(m,'Sauvegarder',sauver,12000):toast(m)}
}
// ---------- dialogues ----------
let surOK=null;
function ouvrir(html,ok){surOK=ok;dlg.innerHTML=`<form method="dialog" class="f">${html}<button type="button" class="ic quit" data-a="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></form>`;if(!dlg.open)dlg.showModal();if(!dlg.querySelector('[autofocus]')){const f=dlg.firstElementChild;f.tabIndex=-1;f.focus({preventScroll:true})}}
const pied=(l='Enregistrer')=>`<div class="rg"><button class="bt" type="submit" value="ok">${l}</button>${l==='Enregistrer'?'':'<button class="bt s" type="button" data-a="fermer">Annuler</button>'}</div>`;
const demander=(t,m,l,f)=>ouvrir(`<h2>${h(t)}</h2><p>${h(m)}</p>${pied(l)}`,async()=>{const x=surOK;await f();if(surOK===x)dlg.close()});
dlg.addEventListener('submit',async e=>{e.preventDefault();const b=dlg.querySelector('[type=submit]');if(b.disabled)return;b.disabled=true;try{await surOK?.(new FormData(e.target))}finally{b.disabled=false}});
function dPerf(id,pid){const e=D.exos[id],mn=e.t==='min',o=pid&&e.p.find(p=>p.id===pid);ouvrir(`<h2>${o?'Modifier la perf':h(e.n)}</h2><div class="${sansKg(id)?'':'f2'}">${sansKg(id)?'':'<label>Poids (kg)<input name="kg" inputmode="decimal" autofocus value="'+(o?.kg?nb(o.kg):'')+'"></label>'}<label>${mn?'Minutes':'Reps'}<input name="r" inputmode="decimal" required value="${o?.r?nb(o.r):''}"></label></div><div class="${partout(id)?'':'f2'}">${partout(id)?'':`<label>Salle<select name="s">${[...new Set([...e.s,...R().salles])].map(s=>`<option ${s===o?.s?'selected':''}>${h(s)}</option>`).join('')}</select></label>`}<label>Date${o&&!o.d?' (si tu la connais)':''}<input type="date" name="d" value="${o?o.d||'':iso()}" max="${iso()}"></label></div>${pied()}`,async f=>{
  const p={id:o?o.id:uid(),s:f.get('s')||'',kg:sansKg(id)?0:lu(f.get('kg'))||0,r:lu(f.get('r'))||0,d:f.get('d')};if(!p.r)return toast('Mets un nombre valide');
  const rf=reference(id,p.s),x=copie(D.exos[id]);x.p=o?x.p.map(y=>y.id===o.id?p:y):[...(x.p||[]),p];if(p.s&&!x.s.includes(p.s))x.s.push(p.s);if(await ecrire('exos',id,x)){dlg.close();toast(o?'Perf modifiée':rf&&mieux(p,rf,e.t)?'Nouveau record':'Perf notée');dessiner()}})}
const reposOK=v=>{const x=Math.round(lu(v||'')||0);return x?Math.min(900,Math.max(10,x)):0},reposDe=g=>Math.max(...g.map(i=>D.exos[S.items[i].e]?.repos||R().repos));
function dRepos(x){const id=S.items[x].e;ouvrir(`<h2>Repos, ${h(nomE(id))}</h2><label>En secondes<input name="repos" inputmode="numeric" value="${D.exos[id].repos||R().repos}"></label>${pied()}`,async f=>{const v=reposOK(f.get('repos')),n=nomE(id);if(await ecrire('exos',id,{...copie(D.exos[id]),repos:v===R().repos?0:v})){dlg.close();toast(`${n} : ${v||R().repos} s de repos`)}})}
function dExo(id,apres){const e=D.exos[id]||{n:'',g:filtre.g||'Pecs',t:'kg',m:'total',s:[],sp:'',p:[]},o=(a,v)=>a.map(([x,l])=>`<option value="${h(x)}" ${x===v?'selected':''}>${h(l)}</option>`).join('');
  ouvrir(`<h2>${id?'Modifier l’exo':'Nouvel exo'}</h2><label>Nom<input name="n" required maxlength="80" value="${h(e.n)}"></label><div class="f2"><label>Groupe<select name="g">${o(GROUPES.map(g=>[g,g]),e.g)}</select></label><label>Mesure<select name="t">${o([['kg','Poids et reps'],['reps','Reps, sans kg'],['min','Durée']],e.t)}</select></label></div><label>Comment tu notes le poids<select name="m">${o([['total','Poids total, barre comprise'],['leste','Lest, en plus du poids du corps']],e.m)}</select></label><div class="f2"><label>Repos (s)<input name="repos" inputmode="numeric" value="${e.repos||''}" placeholder="${R().repos}"></label><label>Spécificités<input name="sp" value="${h(e.sp)}" placeholder="Pyramidal, réglages…"></label></div><fieldset><legend>Où tu peux le faire</legend><div class="rg">${[...new Set([...R().salles,...(e.s||[])])].map(v=>`<label class="co"><input type="checkbox" name="s" value="${h(v)}" ${e.s?.includes(v)?'checked':''}>${h(v)}</label>`).join('')}</div><p class="mut pe">Rien de coché : faisable partout, avec un seul record.</p></fieldset>${pied()}`,async f=>{
    const n=f.get('n').trim();if(!slug(n))return toast('Donne un nom à l’exo');let i=id;if(!i){i=slug(n);if(D.exos[i])return toast('Cet exo existe déjà')}
    if(await ecrire('exos',i,{...copie(e),n,s:f.getAll('s'),g:f.get('g'),t:f.get('t'),m:f.get('m'),sp:f.get('sp').trim(),repos:reposOK(f.get('repos'))})){dlg.close();if(apres)apres(i);else{location.hash='exo-'+i;dessiner()}}})}
// supprimer un exo : on propose par quoi le remplacer dans les programmes qui l'utilisent
function dSuppr(id){const e=D.exos[id];if(!e)return;const ou=Object.entries(D.programmes).filter(([,p])=>p.j.some(j=>j.i.some(i=>i.e===id))),n=(e.p||[]).length,se=Object.values(D.seances).filter(x=>x.items?.some(i=>i.e===id)).length;
  if(S?.items.some(i=>i.e===id))return toast('Cet exo est dans ta séance en cours, retire-le d’abord');
  const l=Object.keys(D.exos).filter(i=>i!==id).sort((a,b)=>(D.exos[b].g===e.g)-(D.exos[a].g===e.g)||nomE(a).localeCompare(nomE(b),'fr'));
  ouvrir(`<h2>Supprimer ${h(e.n)} ?</h2><p>${n?`${n} perf${n>1?'s':''} notée${n>1?'s':''} à la main ${n>1?'disparaissent':'disparaît'} avec lui. `:''}${se?`Il apparaît dans ${se} séance${se>1?'s':''} de ton suivi, où il s’affichera comme supprimé. `:''}</p>${ou.length?`<label>Utilisé dans ${h(ou.map(([,p])=>p.n).join(', '))}. Le remplacer par<select name="par"><option value="">Rien, le retirer</option>${l.map(i=>`<option value="${h(i)}">${h(nomE(i))}</option>`).join('')}</select></label>`:''}${pied('Supprimer')}`,async f=>{
    const par=f.get('par')||'',av=[['exos',id,copie(e)],...ou.map(([i,p])=>['programmes',i,copie(p)])];
    for(const[pid,p]of ou){const q=copie(p);for(const j of q.j)for(let x=j.i.length-1;x>=0;x--)if(j.i[x].e===id){if(par)Object.assign(j.i[x],{e:par,sa:''});else{if(!j.i[x].l&&j.i[x+1])j.i[x+1].l='';j.i.splice(x,1)}}if(!await ecrire('programmes',pid,q))return}
    if(await ecrire('exos',id,null)){dlg.close();location.hash='exos';annulable(e.n+' supprimé',av)}})}
function dDebut(id,activer){const c=R().debut?.[id];ouvrir(`<h2>Début du programme</h2><p>L’app compte les semaines à partir du lundi de cette date et change de bloc toute seule.</p><label>Date de début<input type="date" name="d" required value="${h(c||iso(lundi(new Date)))}"></label>${pied()}`,async f=>{
  const d=f.get('d');if(!d)return;const r=R();if(await ecrire('reglages','moi',{...r,prog:activer?id:r.prog,...(activer?{depuis:iso()}:{}),debut:{...r.debut,[id]:d}})){dlg.close();toast('Date enregistrée');dessiner()}})}
function dPoids(a){const o=D.poids[a?.i];ouvrir(`<h2>${o?'Modifier la pesée':'Mon poids'}</h2><div class="f2"><label>Poids (kg)<input name="kg" inputmode="decimal" required autofocus value="${o?nb(o.kg):''}"></label><label>Date<input type="date" name="d" required max="${iso()}" value="${o?h(o.d):iso()}"></label></div>${pied()}`,async f=>{const kg=lu(f.get('kg'));if(!kg||kg<25||kg>300)return toast('Mets un poids valide');const d=f.get('d');if(o&&d!==o.d&&D.poids[d])return toast('Tu as déjà une pesée ce jour-là');if(await ecrire('poids',d,{d,kg})&&(!o||d===o.d||await ecrire('poids',o.d,null))){dlg.close();dessiner();toast(o?'Pesée modifiée':'Poids noté')}})}
function dCible(){ouvrir(`<h2>Poids cible</h2><label>Cible ou catégorie (kg)<input name="c" inputmode="decimal" value="${R().cible?nb(R().cible):''}" placeholder="Vide pour l’enlever"></label>${pied()}`,async f=>{if(await ecrire('reglages','moi',{...R(),cible:lu(f.get('c'))||0})){dlg.close();dessiner()}})}
let choisi=null,choixSalle='',choixG='';
function dChoix(f,salle=''){choisi=f;choixSalle=salle;choixG='';ouvrir('<h2>'+(salle?'Exos à '+h(salle):'Choisir un exo')+'</h2><input id="cq" type="search" placeholder="Chercher" aria-label="Chercher un exo"><div class="scroll" id="cg" role="group" aria-label="Muscle"></div><div id="cl"></div><div class="rg"><button type="button" class="bt" data-a="c-new">Créer un exo</button></div>');
  const l=Object.keys(D.exos).filter(i=>dispo(i,salle));$('#cg').innerHTML=['',...GROUPES.filter(g=>l.some(i=>D.exos[i].g===g))].map(g=>`<button type="button" class="ch ${g?'':'on'}" data-a="c-g" data-v="${h(g)}" aria-pressed="${!g}">${h(g||'Tout')}</button>`).join('');lc()}
function lc(){const q=norm($('#cq').value),l=Object.keys(D.exos).filter(i=>dispo(i,choixSalle)&&(!choixG||D.exos[i].g===choixG)&&norm(D.exos[i].n+' '+D.exos[i].g).includes(q)).sort((a,b)=>D.exos[a].n.localeCompare(D.exos[b].n,'fr'));
  $('#cl').innerHTML=GROUPES.map(g=>{const a=l.filter(i=>D.exos[i].g===g);return a.length?`${choixG?'':`<h3 class="gr">${h(g)}</h3>`}<ul class="li">${a.map(i=>{const m=choixSalle?reference(i,choixSalle):meilleur(i);return`<li><button type="button" class="ex" data-a="c-ok" data-e="${h(i)}"><strong>${h(D.exos[i].n)}</strong><span class="recs">${m?val(m,D.exos[i].t):'<span class="mut pe">Pas de record</span>'}</span></button></li>`}).join('')}</ul>`:''}).join('')||'<p class="mut">Aucun exo ne correspond.</p>'}
// version installée sur le téléphone : sauvegarde et restauration par fichier (local.js)
const quand=t=>{const d=new Date(t);return ct(iso(d))+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})};
function dDrive(){ouvrir(`<h2>Relier à Drive</h2><label>Lien de ton script Google<input name="u" type="url" autocomplete="off" placeholder="https://script.google.com/…/exec" value="${h(CV.drive.lien())}"></label>${CV.drive.lien()?'<p class="mut pe">Vide le champ pour arrêter la copie automatique.</p>':''}${pied()}`,async f=>{const u=f.get('u');if(!u.trim()&&!CV.drive.lien())return toast('Colle le lien de ton script');toast('Je vérifie le lien…');try{await CV.drive.relier(u);dlg.close();toast(u.trim()?'Relié : ta première copie est dans ton Drive':'Copie automatique arrêtée')}catch(e){toast(e.message)}})}
async function sauver(){if(CV.drive.lien()){toast('Envoi vers Drive…');try{await CV.drive.envoyer();if(dlg.open)dlg.close();return toast('Copié dans ton Drive, dossier CVSQV')}catch{return toast('Drive ne répond pas. Ça repartira tout seul avec du réseau')}}
  try{if(await CV.sauver()){if(dlg.open)dlg.close();dessiner();toast('Sauvegarde créée')}}catch{toast('La sauvegarde n’a pas marché, réessaie')}}
function restaurer(){const i=document.createElement('input');i.type='file';i.accept='.json,.txt,application/json,text/plain';i.onchange=()=>{const f=i.files[0];if(!f)return;
  const go=async()=>{try{const n=await CV.restaurer(f);if(dlg.open)dlg.close();location.hash='accueil';dessiner();toast(`C’est bon : ${n.exos} exos et ${n.seances} séances`)}catch(e){toast(e.message||'La restauration n’a pas marché')}};
  Object.keys(D.exos).length?demander('Restaurer cette sauvegarde ?','Elle remplace tout ce qu’il y a dans l’app en ce moment.','Restaurer',go):go()};i.click()}
function dReglages(){const r=R();ouvrir(`<h2>Réglages</h2><label class="w">Tes salles, une par ligne<textarea name="salles" rows="4">${h(r.salles.join('\n'))}</textarea></label><label class="w">Repos entre les séries, en secondes<input name="repos" inputmode="numeric" value="${r.repos}"></label><div class="w">${pied()}</div>${CV?`<div class="svg"><strong>Sauvegarde</strong><p class="mut pe">${CV.drive.lien()?`Automatique sur Drive. ${CV.drive.attente()?'Un changement attend le réseau.':'Dernière copie le '+quand(CV.drive.heure())+'.'}`:`Tes données sont dans ce téléphone. ${CV.derniere()?'Dernière sauvegarde le '+ct(CV.derniere())+'.':'Aucune sauvegarde pour le moment.'}`}</p><div class="rg"><button type="button" class="bt s" data-a="sauver">Sauvegarder</button><button type="button" class="bt s" data-a="drive">${CV.drive.lien()?'Lien Drive':'Relier à Drive'}</button><button type="button" class="bt l" data-a="restaurer">Restaurer</button></div></div>`:''}`,async f=>{
  if(await ecrire('reglages','moi',{...r,salles:[...new Set(f.get('salles').split('\n').map(x=>x.trim()).filter(Boolean))],repos:Math.min(900,Math.max(10,lu(f.get('repos'))||90))})){dlg.close();toast('Réglages enregistrés');dessiner()}})}
// ---------- actions ----------
const A={
  sauver,drive:dDrive,restaurer,reglages:dReglages,fermer:()=>dlg.close(),
  filtre:d=>{filtre[d.k]=d.v;const sc=[...vue.querySelectorAll('.scroll')].map(x=>x.scrollLeft);vExos();vue.querySelectorAll('.scroll').forEach((x,i)=>x.scrollLeft=sc[i])},
  boxe:d=>basculeBoxe(d.n),lancer:d=>lancer(d.p,+d.k),libre:()=>dLibre(),ajout:()=>dLibre(true),'libre-t':d=>{const j=dlg.querySelector('[name=d]')?.value||(dlg.querySelector('[name=d]')?iso():'');if(j>iso())return toast('Choisis une date passée ou aujourd’hui');dlg.close();libre(d.v,j)},
  deplier:d=>{const o=!ouvertes.has(d.v);ouvertes[o?'add':'delete'](d.v);const b=vue.querySelector(`[data-a=deplier][data-v="${CSS.escape(d.v)}"]`);b.setAttribute('aria-expanded',o);b.closest('.jour').querySelector('[id^=sj]').hidden=!o},
  perf:d=>dPerf(d.e,d.i),'exo-edit':d=>dExo(d.e),
  'exo-suppr':d=>dSuppr(d.e),
  'perf-suppr':d=>demander('Supprimer cette perf ?','Elle ne comptera plus dans tes records.','Supprimer',async()=>{const o=D.exos[d.e],x=copie(o);x.p=x.p.filter(p=>p.id!==d.i);if(await ecrire('exos',d.e,x)){dlg.close();dessiner();annulable('Perf supprimée',[['exos',d.e,o]])}}),
  activite:dActivite,debut:d=>dDebut(d.p),poids:dPoids,cible:dCible,jour:d=>{jourSel=d.v===jourSel?'':d.v;vBilan()},xm:d=>{pfOuv=!pfOuv;vExo(d.e)},pm:()=>{pdOuv=!pdOuv;vPoids()},sm:()=>{smOuv=!smOuv;vBilan()},mois:d=>{if(d.v<=iso().slice(0,7)){mois=d.v;jourSel='';if(d.m)annee=false;vBilan()}},periode:d=>{annee=!!d.v;vBilan()},
  'poids-suppr':d=>demander('Supprimer cette pesée ?',fd(d.i),'Supprimer',async()=>{const o=D.poids[d.i];if(await ecrire('poids',d.i,null)){dlg.close();dessiner();annulable('Pesée supprimée',[['poids',d.i,o]])}}),
  activer:async d=>{if(aBlocs(D.programmes[d.p])&&!R().debut?.[d.p])return dDebut(d.p,1);if(await ecrire('reglages','moi',{...R(),prog:d.p,depuis:iso()})){toast('Programme suivi');dessiner()}},
  editer:d=>{edit={id:d.p,p:copie(D.programmes[d.p])};edit.p.j.forEach(j=>j.av=j.n);vEdit();scrollTo(0,0)},
  dupliquer:async d=>{const p=copie(D.programmes[d.p]),i=uid();p.n+=' (copie)';p.o=9;if(await ecrire('programmes',i,p)){location.hash='prog-'+i}},
  'prog-new':()=>{const id=uid();edit={id,neuf:1,p:{n:'Nouveau programme',d:'',notes:'',o:9,sem:[],j:[{n:'Séance 1',av:'Séance 1',b:'',notes:'',i:[]}]}};ouvEd.add(edit.p.j[0]);location.hash='prog-'+id},
  'e-sem':()=>{edit.p.sem=JOURS.map(()=>({am:'',pm:''}));ouvEd.add(edit.p.sem);vEdit()},
  'e-ouv':d=>{const j=d.k==='sem'?edit.p.sem:edit.p.j[d.k],o=d.x===undefined?j:j.i[d.x];ouvEd.has(o)?ouvEd.delete(o):ouvEd.add(o);vEdit()},
  'e-mv':d=>{const a=edit.p.j[d.k].i,x=+d.x,y=x+ +d.s;if(a[y]){[a[x],a[y]]=[a[y],a[x]];vEdit()}},
  'e-rm':d=>{edit.p.j[d.k].i.splice(d.x,1);vEdit()},'e-jrm':d=>{const[o]=edit.p.j.splice(d.k,1),v=norm(o.av||o.n);if(v&&!edit.p.j.some(j=>norm(j.av||j.n)===v))for(const s of edit.p.sem||[])for(const c of['am','pm'])if(norm(s[c]||'')===v)s[c]='';vEdit()},
  'e-jour':()=>{let x=edit.p.j.length+1;while(edit.p.j.some(j=>[j.n,j.av].includes('Séance '+x)))x++;edit.p.j.push({n:'Séance '+x,av:'Séance '+x,b:'',notes:'',i:[]});ouvEd.add(edit.p.j.at(-1));vEdit()},
  'e-add':d=>dChoix(e=>{edit.p.j[d.k].i.push({e,s:'3',r:'10',c:'',l:'',sa:'',n:''});vEdit()}),
  'e-ok':async()=>{if(!edit.p.n.trim()||!edit.p.j.length)return toast('Il faut un nom et au moins une séance');if(edit.p.j.some(j=>!j.n.trim()))return toast('Donne un nom à chaque séance');
    for(const s of edit.p.sem||[])for(const c of['am','pm']){const j=edit.p.j.find(j=>j.av&&norm(j.av)===norm(s[c]||''));if(j)s[c]=j.n}
    edit.p.j.forEach(j=>{delete j.av;if(j.i[0])j.i[0].l=''});if(await ecrire('programmes',edit.id,edit.p)){edit=null;dessiner();scrollTo(0,0);toast('Programme enregistré')}},
  'e-x':()=>JSON.stringify(edit.p)===edit.av?A['e-non']():demander('Quitter sans enregistrer ?','Tes changements sur ce programme seront perdus.','Quitter',()=>A['e-non']()),
  'e-non':()=>{const n=edit.neuf;edit=null;if(n)location.hash='programmes';else dessiner()},
  'e-suppr':()=>demander('Supprimer ce programme ?','Tes records et tes séances restent.','Supprimer',async()=>{const i=edit.id,o=D.programmes[i];if(await ecrire('programmes',i,null)){edit=null;dlg.close();location.hash='programmes';if(o)annulable(o.n+' supprimé',[['programmes',i,o]])}}),
  'c-ok':d=>{dlg.close();choisi(d.e)},'c-new':()=>{const f=choisi;dExo('',f)},
  's-suppr':d=>demander('Supprimer cette séance ?','Ses séries ne compteront plus dans tes records.','Supprimer',async()=>{const o=D.seances[d.i];if(await ecrire('seances',d.i,null)){dlg.close();dessiner();annulable(o.n+' : séance supprimée',[['seances',d.i,o]])}}),
  's-salle':d=>{S.salle=d.v;S.items.forEach(i=>i.sets.forEach(s=>{if(s.ok){const rf=reference(i.e,d.v);s.pr=!!rf&&mieux({kg:lu(s.kg)||0,r:lu(s.r)||0},rf,D.exos[i.e]?.t)}}));sv()},
  's-rempl':d=>dRempl(S.items[d.x].e,S.salle,S.items.map(i=>i.e),'Remplacer '+nomE(S.items[d.x].e),e=>remplacer(+d.x,e)),
  's-prend':d=>remplacer(+d.x,d.e),
  's-dispo':async d=>{const e=copie(D.exos[d.e]);e.s=[...(e.s||[]),S.salle];if(await ecrire('exos',d.e,e)){toast(`${e.n} ajouté à ${S.salle}`);sv()}},
  's-lieu':()=>dSalle('Changer de salle',S.items,v=>A['s-salle']({v})),
  'salle-ok':d=>{dlg.close();salleOK(d.v)},
  'c-tous':()=>dChoix(choisi,choixSalle),'c-g':d=>{choixG=d.v;$('#cg').querySelectorAll('button').forEach(b=>{const o=b.dataset.v===choixG;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});lc()},
  relance:async d=>{const f=stagne(d.e).find(x=>x.salle===d.s);if(!f?.rel)return;if(await ecrire('exos',d.e,{...copie(D.exos[d.e]),obj:f.rel.r,rel:{...f.rel,t:Date.now()},ign:jours(42)})){toast('C’est réglé pour ta prochaine séance');dessiner()}},
  'st-ign':async d=>{if(await ecrire('exos',d.e,{...copie(D.exos[d.e]),ign:jours(30)})){toast('Mis de côté pour un mois');dessiner()}},
  'st-exo':d=>{const id=R().prog,p=D.programmes[id];dRempl(d.e,d.s,p.j.flatMap(j=>j.i.map(i=>i.e)),'Remplacer dans '+p.n,async e=>{const q=copie(p);for(const j of q.j)for(const i of j.i)if(i.e===d.e){i.e=e;i.sa=d.s&&records(e)[d.s]?d.s:''}
    if(await ecrire('programmes',id,q)){toast(`${nomE(d.e)} remplacé par ${nomE(e)}`);dessiner()}})},
  's-ok':d=>valider(+d.x,+d.n),'s-plus':d=>{const g=groupeDe(+d.x);g.forEach(i=>S.items[i].sets.push(...nv(1)));sv()},'s-moins':d=>{groupeDe(+d.x).forEach(i=>{if(S.items[i].sets.length>1)S.items[i].sets.pop()});sv()},
  's-rm':d=>{const x=+d.x,[o]=S.items.splice(x,1);if(!o.l&&S.items[x])S.items[x].l='';sv()},
  's-menu':d=>dMenu(+d.x),'s-m':d=>{dlg.close();if(d.f==='fiche')location.hash='exo-'+S.items[d.x].e;else if(d.f==='repos')dRepos(+d.x);else A[d.f]({x:d.x})},'s-ouvre':d=>{S.items[d.x].ouv=true;sv()},'s-edit':d=>dSeance(d.i),
  's-add':()=>dChoix(e=>{S.items.push({e,l:'',c:'',pc:'',sets:nv(3)});sv()},S.salle),
  's-fin':()=>{const t=S.items.filter(i=>!absent(i)).flatMap(i=>i.sets),r=t.filter(x=>!x.ok).length,n=t.filter(x=>!x.ok&&(x.kg!==''||x.r!=='')).length,p=n>1?'s':'';if(!r||!t.some(x=>x.ok))return finir();
    demander('Terminer la séance ?',n?`${n} série${p} remplie${p} mais pas cochée${p} : ${n>1?'elles ne seront pas enregistrées':'elle ne sera pas enregistrée'}.`:`Il reste ${r} série${r>1?'s':''} à faire. Seules celles que tu as cochées sont enregistrées.`,'Terminer',finir)},
  's-notes':()=>{notOuv=!notOuv;vSeance()},'s-abandon':()=>demander('Abandonner la séance ?','Les séries saisies seront perdues.','Abandonner',()=>{const o=copie(S);S=null;garder('cvsqv-seance',null);dlg.close();location.hash='accueil';toast('Séance abandonnée','Annuler',()=>{if(S)return;S=o;S.repos=0;garder('cvsqv-seance',S);location.hash='seance'})}),
  maj:()=>majInstalle(),'maj-non':async()=>{if(await ecrire('reglages','moi',{...R(),maj:MAJ.id}))dessiner()},
  'r-m':()=>{S.repos-=15000;sr()},'r-p':()=>{S.repos+=15000;sr()},'r-x':()=>{S.repos=0;sr()}
};
const sv=()=>{garder('cvsqv-seance',S);vSeance()},sr=()=>{garder('cvsqv-seance',S);barre()};
document.addEventListener('click',e=>{if(S?.repos>Date.now()&&!ac){son();reposPour=0;programmer()}const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a]){e.preventDefault();A[b.dataset.a](b.dataset)}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(t.id==='q'){filtre.q=t.value;liste()}else if(t.id==='smf'){smType=t.value;smOuv=true;vBilan()}else if(t.id==='fs'){filtre.s=t.value;liste()}else if(t.id==='cq')lc();
  else if(t.id==='s-note'){S.note=t.value;garder('cvsqv-seance',S)}
  else if(d.s&&S){const s=S.items[d.x].sets[d.n];s[d.s]=t.value;if(s.ok){s.ok=false;s.pr=false;t.closest('.st').querySelector('.ok').setAttribute('aria-pressed','false');t.closest('.st').querySelector('.pr')?.remove()}garder('cvsqv-seance',S)}
  else if(d.ch&&edit){const k=d.ch.split('.'),l=k.pop();const o=k.reduce((o,x)=>o[x],edit.p);o[l]=t.value;if(k[0]==='j'&&k.length===2&&l==='n')vue.querySelector(`[data-nj="${k[1]}"]`).textContent=t.value;if(k[0]==='j'&&k.length===2&&l==='n')vue.querySelectorAll('option[data-av]').forEach(x=>{if(x.dataset.av===o.av)x.textContent=t.value})}});
addEventListener('hashchange',()=>{
  if(edit&&route()!=='prog-'+edit.id){const v=location.hash;
    if(edit.av&&JSON.stringify(edit.p)!==edit.av){location.hash='prog-'+edit.id;return demander('Quitter sans enregistrer ?','Tes changements sur ce programme seront perdus.','Quitter',()=>{edit=null;location.hash=v})}
    edit=null}
  dessiner();scrollTo(0,0)});
addEventListener('claude:export',e=>{if(route()==='exos')e.detail.setRows('#liste',Object.keys(D.exos).flatMap(i=>{const r=Object.values(records(i));return(r.length?r:[null]).map(p=>({Exercice:D.exos[i].n,Groupe:D.exos[i].g,Salle:p?.s||'',Record:txt(p,D.exos[i].t),Date:p?.d||''}))}))});
// une nouvelle version ne perd ni les filtres ni une modification en cours
window.claude?.hot?.snapshot?.(()=>({filtre,edit,mois}));
const go=d=>{if(d?.filtre)filtre=d.filtre;if(d?.edit)edit=d.edit;if(d?.mois)mois=d.mois;demarrer()};
window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
}
