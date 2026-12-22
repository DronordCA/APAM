import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readdirSync,appendFileSync,readFileSync,writeFileSync} from 'node:fs';

// The Firebase Console identifies this one isolated test project by both values.
// Identity Toolkit's legacy public config endpoint can return the project number
// in its projectId field. Keep the number pinned here, not user-configurable.
const PREVIEW_FIREBASE_PROJECT_ID='apam-v4-preproduction';
const PREVIEW_FIREBASE_PROJECT_NUMBER='21627040273';

// Deliberately fail closed if the Cloudflare Git integration is pointed at the
// wrong project or branch. Production is deployed via a separate procedure.
export function validatePreviewEnvironment(env) {
 if(env.CF_PAGES!=='1') throw Error('Build réservé à Cloudflare Pages.');
 if(env.CF_PAGES_BRANCH!=='v4-development') throw Error('Branche de préproduction incorrecte.');
 let url;
 try{url=new URL(env.CF_PAGES_URL)}catch{throw Error('URL de déploiement absente ou invalide.')}
 const suffix='apam-v4-preview.pages.dev';
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.pathname!=='/'||url.search||url.hash||
   !(url.hostname===suffix||url.hostname.endsWith('.'+suffix)))throw Error('Projet de préproduction incorrect.');
 if(!env.FIREBASE_API_KEY?.trim())throw Error('Configuration Firebase de test absente.');
 if(env.FIREBASE_PROJECT_ID!==PREVIEW_FIREBASE_PROJECT_ID)throw Error('Identifiant Firebase de test incorrect.');
 if(env.APAM_ENV!=='preview')throw Error('Environnement APAM de test incorrect.');
}

// Verify the actual Firebase key, rather than trusting a label configured by hand.
// The build never prints the key or the Google response.
export async function verifyFirebaseProject(env,fetcher=fetch){
 let info;
 try{
  const url=new URL('https://identitytoolkit.googleapis.com/v1/projects');
  url.searchParams.set('key',env.FIREBASE_API_KEY);
  const result=await fetcher(url,{method:'GET',signal:AbortSignal.timeout(10000),redirect:'error'});
  if(!result.ok)throw Error();
  info=await result.json();
 }catch{throw Error('Vérification Firebase indisponible : aucun déploiement.');}
 if(info?.projectId!==PREVIEW_FIREBASE_PROJECT_ID&&info?.projectId!==PREVIEW_FIREBASE_PROJECT_NUMBER)throw Error('La clé Firebase correspond à un autre projet ou son identité ne peut pas être confirmée.');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  validatePreviewEnvironment(process.env);
  await verifyFirebaseProject(process.env);
  const files=readdirSync('tests').filter(f=>f.endsWith('.test.js')).map(f=>'tests/'+f);
  execFileSync(process.execPath,['--test',...files],{stdio:'inherit'});
  execFileSync(process.execPath,['scripts/build-public.js'],{stdio:'inherit'});
  writeFileSync('dist/controle-format.html',readFileSync('tests/public-layout.html','utf8').replace("show('install')","show('index')").replace('.hero-actions,.install-copy','.hero-actions,.field-radio,.install-copy'));
  appendFileSync('dist/_headers','\n/*\n  X-Robots-Tag: noindex, nofollow\n');
 }catch(e){console.error('Préproduction refusée : '+(e.status?'tests ou compilation en échec.':e.message));process.exitCode=1}
}
