// Recette de la liaison Pages Functions + D1 avant la bascule du site.
// Ne servir aucun doublon du site ni service worker sur pages.dev. Shell de recette accessible, serveur verrouillé sans configuration.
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
console.log('Firebase : identité du projet de production vérifiée. Comptes fermés.');
execFileSync('npm',['run','build:closed'],{stdio:'inherit'});
const out='dist-access-check';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
const pilot=Boolean(process.env.APAM_PILOT_UID&&process.env.APAM_PILOT_EMAIL);
{
 // Ne conserver que le shell membre, les ressources locales et la version.
 // Aucun service worker, manifeste d'installation, ni formulaire public.
 for(const file of ['mon-compte.html','assets/apam-v4/app.css','assets/apam-v4/app.js','assets/apam-v4/icons.js','release.json','icon-180x180.png']){
  mkdirSync(out+'/'+file.split('/').slice(0,-1).join('/'),{recursive:true});
  copyFileSync('dist/'+file,out+'/'+file);
 }
 let html=readFileSync(out+'/mon-compte.html','utf8').replace(/<link rel="manifest"[^>]*>/,'')
   .replace(/<script>const APP_VERSION=.*?<\/script>/,'');
 writeFileSync(out+'/mon-compte.html',html);
}

const commit=process.env.CF_PAGES_COMMIT_SHA;
if(!/^[0-9a-f]{40}$/.test(commit||''))throw Error('Révision Git de production absente.');
// Cette attestation statique est émise uniquement après contrôle Firebase et tests réussis.
writeFileSync(out+'/verification.json',JSON.stringify({
 commit, firebaseProjectVerified:true, accounts:'closed', adminPilot:pilot
})+'\n');
writeFileSync(out+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src \'self\'; object-src \'none\'; base-uri \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'self\'; frame-ancestors \'none\'; form-action \'self\'\n');
writeFileSync(out+'/index.html',`<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>APAM · Accès membres</title>
<style>body{font:1.05rem/1.5 system-ui;background:#f7f6f2;color:#1b1a18;padding:10vh 24px;max-width:34rem;margin:auto}h1{line-height:1.1;letter-spacing:-.04em}a{color:#1555a8;font-weight:600}</style>
<main><h1>Espace membres en maintenance</h1><p>Vous pouvez toujours consulter la flotte et réserver un avion depuis l’application du club.</p><a href="https://aeroclubapam.fr/mon-compte.html">Ouvrir APAM</a><p><a href="/mon-compte.html">Se connecter · Accès administrateur</a></p></main></html>`);
