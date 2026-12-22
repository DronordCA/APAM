'use strict';
// Ne pas effacer les saisies locales de carburant qui pourraient rester à rapprocher.
for(const area of ['localStorage','sessionStorage']){
  try{
    for(const key of ['apam_pin','apam_role','apam_perms','apam_prenom','apam_nom','apam_tel','apam_phone']){
      window[area].removeItem(key);
    }
  }catch{}
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
}
if(navigator.standalone)document.querySelector('.install').hidden=true;
const button=document.querySelector('#refresh'), notice=document.querySelector('#status');
button.hidden=false;
button.addEventListener('click',async()=>{
  button.disabled=true;
  notice.textContent='Recherche d’une mise à jour…';
  const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),8000);
  try{
    const res=await fetch('/release.json?t='+Date.now(),{cache:'no-store',signal:controller.signal});
    if(!res.ok)throw Error();
    const {release}=await res.json();
    if(typeof release!=='string'||!release)throw Error();
    if(release==='__PAUSE_RELEASE__'){
      notice.textContent='L’application est à jour.';
    }else{
      try{const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.update();reg?.waiting?.postMessage({type:'SKIP_WAITING'});}catch{}
      location.replace('/mon-compte.html?_v='+encodeURIComponent(release));
    }
  }catch{notice.textContent='Vérification impossible. Réessayez lorsque vous serez en ligne.'}
  finally{clearTimeout(timeout);button.disabled=false}
});

function initApp(){
  const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const screens=all('.screen'), tabs=all('.tabbar button');
  function navigate(focus){
    const current=screens.find(el=>el.id===location.hash.slice(1))||one('#home');
    for(const s of screens)s.hidden=s!==current;
    for(const tab of tabs){
      const active=tab.dataset.action===current.id;
      tab.classList.toggle('active',active);
      if(active)tab.setAttribute('aria-current','page');
      else tab.removeAttribute('aria-current');
    }
    one('.tabbar-glass').dataset.selected=current.id;
    document.title='APAM · '+tabs.find(t=>t.dataset.action===current.id).textContent.trim();
    if(focus)current.querySelector('h1').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  for(const tab of tabs)tab.addEventListener('click',()=>{
    if(location.hash==='#'+tab.dataset.action)navigate(true);
    else location.hash='#'+tab.dataset.action;
  });
  window.addEventListener('hashchange',()=>navigate(true));
  navigate(false);
  one('.tabbar').hidden=false;
  const select=one('#theme'), system=matchMedia('(prefers-color-scheme: dark)');
  try{const saved=localStorage.getItem('apam-v4-theme');if(['dark','light','system'].includes(saved))select.value=saved}catch{}
  function paint(){
    const t=select.value, dark=t==='dark'||(t==='system'&&system.matches);
    document.documentElement.dataset.theme=dark?'dark':'light';
    for(const meta of all('meta[name="theme-color"]'))meta.content=dark?'#0c0c0e':'#f7f6f2';
  }
  select.addEventListener('change',()=>{paint();try{localStorage.setItem('apam-v4-theme',select.value)}catch{}});
  system.addEventListener?.('change',paint);
  paint();
  one('#appearance').hidden=false;
  function date(){
    const now=new Date(),fmt=options=>new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',...options}).format(now);
    one('#today').textContent=fmt({weekday:'long',day:'numeric',month:'long'});
    one('#home h1').textContent=Number(fmt({hour:'numeric',hourCycle:'h23'}))>=18?'Bonsoir':'Bonjour';
  }
  date();
  window.addEventListener('pageshow',date);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)date()});
}
initApp();
