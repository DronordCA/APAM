// APAM — raccourci historique vers l’espace membres, même chemin que la PWA installée.
const cacheName='apam-v4-__PAUSE_RELEASE__';
const memberPath=/^\/(?:mon-compte|admin|presidence|connexion-membres(?:-password)?|inscription-membres|espace-membres|eleves)(?:\.html)?\/?$/i;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(['/mon-compte.html','/assets/pause-v4.js?v=__PAUSE_RELEASE__','/icon-180x180.png'].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name!==cacheName && /^apam-(cache-|v4-)/.test(name))await caches.delete(name);
  }
  await self.clients.claim();
  const windows=await self.clients.matchAll({type:'window'});
  // Une navigation contrôlée peut attendre la fin de l’activation.
  // Déclencher la transition sans la rattacher à waitUntil.
  for(const w of windows){
    const url=new URL(w.url);
    if(memberPath.test(url.pathname)&&url.searchParams.get('_v')!=='__PAUSE_RELEASE__'){
      void w.navigate('/mon-compte.html?_v=__PAUSE_RELEASE__').catch(()=>{});
    }
  }
})()));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')e.waitUntil(self.skipWaiting())});
self.addEventListener('fetch',e=>{
  const r=e.request,url=new URL(r.url);
  if(url.origin!==self.location.origin)return;
  if(url.pathname.startsWith('/api/')){
    e.respondWith(new Response(JSON.stringify({error:'Utiliser le nouvel espace membres.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}}));return;
  }
  if(r.method!=='GET')return;
  const doc=r.mode==='navigate'&&memberPath.test(url.pathname);
  if(!doc&&!['/assets/pause-v4.js','/icon-180x180.png'].includes(url.pathname))return;
  e.respondWith((async()=>{
    const path=doc?'/mon-compte.html':url.pathname==='/assets/pause-v4.js'?'/assets/pause-v4.js?v=__PAUSE_RELEASE__':url.pathname;
    try{const res=await fetch(r,{cache:'no-store'});if(res.ok)return res;}catch{}
    return (await caches.match(path,{cacheName}))||new Response('APAM · Connexion Internet requise',{status:503});
  })());
});
