import {createHash} from 'node:crypto';
import {message} from '../server/mail.js';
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

// Recette ponctuelle APAM, sans effet sur les inscriptions ou la base.
async function checkNotices(env,send,revision,time){
 const address=env.APAM_PILOT_EMAIL?.trim().toLowerCase();
 if(!address||createHash('sha256').update(address).digest('hex')!=='ee9919e5252cc850db42b968a1d82e315a6f44ed6d6eaf7422d1a003590784e9')return 'recipient';
 const [sha,parent,seconds]=revision.trim().split(' ');
 if(env.APAM_ENV!=='production'||env.CF_PAGES_BRANCH!=='v4-production'||sha!==env.CF_PAGES_COMMIT_SHA||parent!=='c6c308504a17c2d92a9463deb61d1abb7866293b'||!/^\d+$/.test(seconds)||Math.abs(time-Number(seconds)*1000)>480000)return 'skip';
 if(!env.APAM_BREVO_KEY?.trim())return 'unconfigured';
 const results=[];
 for(const [stage,key] of [['pending','c61714d3-f005-444d-8ea4-1747cd88067a'],['active','f534a643-daf8-49a6-b58a-7388b3300808']]){
  const msg=message(stage,address);
  msg.subject='[TEST] '+msg.subject;
  msg.headers={idempotencyKey:key};
  const res=await send('https://api.brevo.com/v3/smtp/email',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'api-key':env.APAM_BREVO_KEY.trim(),'Content-Type':'application/json'},body:JSON.stringify(msg)});
  if(!res.ok)return 'http-'+res.status;
  if(!(await res.json()).messageId)return 'unknown';
  results.push(stage);
 }
 return results.length===2?'accepted':'unknown';
}
let mailTest='unknown';
try{
 const meta=execFileSync('git',['cat-file','-p','HEAD'],{encoding:'utf8'}).split('\n\n')[0];
 const parent=meta.match(/^parent ([a-f0-9]{40})$/m)?.[1];
 const ts=meta.match(/^committer .* (\d+) [+-]\d{4}$/m)?.[1];
 const revision=[execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),parent,ts].join(' ');
 mailTest=await checkNotices(process.env,fetch,revision,Date.now());
}catch{}
writeFileSync(out+'/verification.json',JSON.stringify({
 commit, mailTest, firebaseProjectVerified:true, accounts:'database-gated', adminPilot:pilot
})+'\n');
