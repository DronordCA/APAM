// Recette de la liaison Pages Functions + D1 avant la bascule du site.
// Site et application sur la même origine, sans données privées dans les fichiers statiques.
import {writeFileSync} from 'node:fs';
import {assemblePages} from './assemble-pages.js';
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
const pilot=Boolean(process.env.APAM_PILOT_UID&&process.env.APAM_PILOT_EMAIL);
assemblePages(out);
const commit=process.env.CF_PAGES_COMMIT_SHA;
if(!/^[0-9a-f]{40}$/.test(commit||''))throw Error('Révision Git de production absente.');
// Cette attestation statique est émise uniquement après contrôle Firebase et tests réussis.
writeFileSync(out+'/verification.json',JSON.stringify({
 commit, firebaseProjectVerified:true, accounts:'database-gated', adminPilot:pilot
})+'\n');
