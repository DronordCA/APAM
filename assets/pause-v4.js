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
    if(release==='1754a1277975026e'){
      notice.textContent='L’application est à jour. La maintenance est toujours en cours.';
    }else{
      try{const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.update();reg?.waiting?.postMessage({type:'SKIP_WAITING'});}catch{}
      location.replace('/mon-compte.html?_v='+encodeURIComponent(release));
    }
  }catch{notice.textContent='Vérification impossible. Réessayez lorsque vous serez en ligne.'}
  finally{clearTimeout(timeout);button.disabled=false}
});
