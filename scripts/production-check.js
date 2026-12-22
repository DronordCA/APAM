// Recette de la liaison Pages Functions + D1 avant la bascule du site.
// Ne servir aucun doublon du site, formulaire ou service worker sur pages.dev.
import {mkdirSync,writeFileSync} from 'node:fs';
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
mkdirSync(out,{recursive:true});
writeFileSync(out+'/_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: default-src \'none\'; style-src \'unsafe-inline\'; frame-ancestors \'none\'\n');
writeFileSync(out+'/index.html',`<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>APAM · Accès membres</title>
<style>body{font:1.05rem/1.5 system-ui;background:#f7f6f2;color:#1b1a18;padding:10vh 24px;max-width:34rem;margin:auto}h1{line-height:1.1;letter-spacing:-.04em}a{color:#1555a8;font-weight:600}</style>
<main><h1>Espace membres en maintenance</h1><p>Vous pouvez toujours consulter la flotte et réserver un avion depuis l’application du club.</p><a href="https://aeroclubapam.fr/mon-compte.html">Ouvrir APAM</a></main></html>`);
