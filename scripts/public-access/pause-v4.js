'use strict';
// L'ancien raccourci ne demande plus de coordonnées. Ne pas supprimer les données carburant.
for(const area of ['localStorage','sessionStorage']){
 try{
  for(const key of ['apam_pin','apam_role','apam_perms','apam_prenom','apam_nom','apam_tel','apam_phone'])window[area].removeItem(key);
 }catch{}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});
const destination='https://apam-v4-production.pages.dev/mon-compte.html';
function openApp(){
 if(navigator.onLine===false){
  document.querySelector('#status').textContent='Connecte-toi à Internet pour ouvrir l’espace membres.';
  return;
 }
 // Destination fixe : ne jamais transférer paramètres, fragment, identifiants ni données.
 location.replace(destination);
}
window.addEventListener('online',openApp);
openApp();
