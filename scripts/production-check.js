// Recette de la liaison Pages Functions + D1 avant la bascule du site.
// Ne servir aucun doublon du site public sur pages.dev. Application membre installable, serveur verrouillé sans configuration.
import {mkdirSync,writeFileSync,copyFileSync,rmSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {verifyProductionFirebase} from './verify-production-firebase.js';
const host='apam-v4-production.pages.dev';
const url=new URL(process.env.CF_PAGES_URL);
if(process.env.CF_PAGES!=='1'||process.env.CF_PAGES_BRANCH!=='v4-production'||
   url.protocol!=='https:'||url.username||url.password||url.port||url.pathname!=='/'||url.search||url.hash||
   !(url.hostname===host||url.hostname.endsWith('.'+host))){
 throw Error('Projet ou branche de production incorrect.');
}
await verifyProductionFirebase(process.env);
console.log('Firebase : identité du projet de production vérifiée. La base de production détermine l’ouverture.');
execFileSync('npm',['run','build:closed'],{stdio:'inherit'});
const out='dist-access-check';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
const pilot=Boolean(process.env.APAM_PILOT_UID&&process.env.APAM_PILOT_EMAIL);
{
 // Ne conserver que le shell membre, les ressources locales et la version.
 // Le service worker ne garde que le shell; aucun contenu membre en cache.
 for(const file of ['mon-compte.html','assets/apam-v4/app.css','assets/apam-v4/app.js','assets/apam-v4/icons.js','release.json','icon-180x180.png','icon-192x192.png','icon-512x512.png','manifest.json','sw.js']){
  mkdirSync(out+'/'+file.split('/').slice(0,-1).join('/'),{recursive:true});
  copyFileSync('dist/'+file,out+'/'+file);
 }
 let html=readFileSync(out+'/mon-compte.html','utf8').replace(/<script>const APP_VERSION=.*?<\/script>/,'');
 writeFileSync(out+'/mon-compte.html',html);
}

const commit=process.env.CF_PAGES_COMMIT_SHA;
if(!/^[0-9a-f]{40}$/.test(commit||''))throw Error('Révision Git de production absente.');
// Cette attestation statique est émise uniquement après contrôle Firebase et tests réussis.
writeFileSync(out+'/verification.json',JSON.stringify({
 commit, firebaseProjectVerified:true, accounts:'database-gated', adminPilot:pilot
})+'\n');
writeFileSync(out+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src \'self\'; object-src \'none\'; base-uri \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'self\'; frame-ancestors \'none\'; form-action \'self\'; worker-src \'self\'; manifest-src \'self\'\n');
const guide=(title,content)=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#F7F6F2"><title>APAM · ${title}</title><link rel="stylesheet" href="/assets/apam-v4/app.css"><link rel="manifest" href="/manifest.json"><link rel="apple-touch-icon" href="/icon-180x180.png"></head><body><main class="login"><img src="/icon-180x180.png" alt="APAM" width="72" height="72"><div class="intro"><h1>${title}</h1></div>${content}<a class="public-link" href="https://aeroclubapam.fr/">Site de l’aéroclub</a></main></body></html>`;
writeFileSync(out+'/index.html',guide('Espace membres','<div class="card"><h2>Un nouvel accès</h2><p>Les anciens identifiants ne sont plus valables. Crée ton compte avec ton adresse e-mail personnelle, vérifie le lien reçu puis attends la validation du bureau.</p></div><a class="primary" href="/mon-compte.html">Ouvrir l’application</a><a class="secondary" href="/install.html">Installer l’application</a>'));
writeFileSync(out+'/install.html',guide('Installer APAM','<div class="card"><h2>iPhone · Safari</h2><p>Ouvre l’application dans Safari. Dans Partager, sélectionne Sur l’écran d’accueil, puis Ajouter.</p></div><div class="card"><h2>Android · Chrome</h2><p>Ouvre le menu ⋮ puis Installer l’application ou Ajouter à l’écran d’accueil.</p></div><a class="primary" href="/mon-compte.html">Ouvrir APAM</a><p class="muted">Si tu as un ancien raccourci, garde-le jusqu’à avoir testé le nouveau. Les anciennes saisies ne sont pas transférées automatiquement.</p>'));
