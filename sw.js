/* APAM V4. Same URL and scope as V3; never cache authenticated data. */
const RELEASE='99e03205333d6bbc',CACHE='apam-v4-'+RELEASE;
const SHELL=['/mon-compte.html','/assets/apam-v4/app.css?v='+RELEASE,'/assets/apam-v4/app.js?v='+RELEASE,'/assets/apam-v4/icons.js?v='+RELEASE];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const legacy=(await caches.keys()).some(k=>k.startsWith('apam-cache-'))||Boolean(await caches.match('/assets/pause-v4.js',{ignoreSearch:true}));const c=await caches.open(CACHE);await c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));if(legacy)await self.skipWaiting()})())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE&&(k.startsWith('apam-cache-')||k.startsWith('apam-v4-')))await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting());if(e.data?.type==='CLEAR_CACHE')e.waitUntil(caches.delete(CACHE))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/')||u.pathname==='/release.json')return;if(['/mon-compte.html','/mon-compte'].includes(u.pathname)&&r.mode==='navigate'){e.respondWith((async()=>{const saved=()=>caches.match('/mon-compte.html',{cacheName:CACHE});const live=fetch(r,{cache:'no-store'});live.catch(()=>{});try{/* Réseau faible au terrain : ouvrir la copie locale après 2,5 s. */const quick=await Promise.race([live,new Promise(ok=>setTimeout(ok,2500))]);return quick||await saved()||await live}catch{return (await saved())||new Response('APAM : connexion requise.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}})());return}if(u.pathname.startsWith('/assets/apam-v4/')&&u.searchParams.get('v')===RELEASE){e.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(r);return hit||fetch(r)})())}});

// Only a validated applicant name may enter the local registration message.
self.addEventListener('push',event=>{
 if(!['https://apam-v4-preview.pages.dev','https://aeroclubapam.fr','https://www.aeroclubapam.fr','https://apam-v4-production.pages.dev'].includes(self.location.origin))return;
 let kind,applicant;
 try{({kind,applicant}=event.data.json())}catch{}
 const name=typeof applicant==='string'&&/^[\p{L}\p{M} ’'.-]{1,70}$/u.test(applicant)?applicant.trim():'';
 const messages={registration:name?name+' a demandé à rejoindre le club.':'Une inscription attend ta validation.',news:'Une nouvelle actualité est disponible.',fleet:'Le statut d’un avion a changé.',test:'Les notifications fonctionnent sur cet appareil.'};
 const safe=Object.hasOwn(messages,kind)?kind:'test';
 const shown=self.registration.showNotification(self.location.origin==='https://apam-v4-preview.pages.dev'?'APAM Test':'APAM',{
  body:messages[safe],icon:'/icon-192x192.png',...(safe==='registration'?{}:{tag:'apam-'+safe}),data:{kind:safe}
 });
 event.waitUntil((async()=>{await shown;await tell({type:'REFRESH'});if(safe!=='test')await relay()})());
});
// Chaque téléphone qui reçoit une alerte fait partir les suivantes, même application fermée.
// Le serveur choisit les destinataires : ce relais ne transmet ni texte ni adresse.
async function tell(message){
 try{for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage(message)}catch{}
}
async function relay(){
 try{
  for(let i=0;i<20;i++){
   const r=await fetch('/api/v4/push/drain',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:'{}'});
   if(!r.ok||!(await r.json()).more)return;
  }
 }catch{/* Un autre téléphone ou une ouverture de l'application prendra la suite. */}
}
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const kind=event.notification.data?.kind;
 const hash=kind==='registration'?'#members':kind==='fleet'?'#fleet':kind==='news'?'#news':'#notifications';
 event.waitUntil((async()=>{
  const open=(await self.clients.matchAll({type:'window'})).find(c=>new URL(c.url).pathname.startsWith('/mon-compte'));
  if(!open)return self.clients.openWindow('/mon-compte.html'+hash);
  try{await (await caches.open('apam-target')).put('/target',new Response(hash+'|'+Date.now()))}catch{}
  await open.focus();open.postMessage({type:'OPEN',hash});
 })());
});
