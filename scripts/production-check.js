// Recette de la liaison Pages Functions + D1 avant la bascule du site.
// Site et application sur la même origine, sans données privées dans les fichiers statiques.
import {mkdirSync,writeFileSync,copyFileSync,rmSync,readFileSync,cpSync,readdirSync} from 'node:fs';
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
// dist-public est produit par la liste fermée de build-public.js et son audit.
// Le shell membre, le manifeste et le worker authentifiés remplacent le pont historique.
cpSync('dist-public',out,{recursive:true});
for(const file of ['CNAME','.nojekyll'])rmSync(out+'/'+file,{force:true});
for(const file of ['mon-compte.html','assets/apam-v4/app.css','assets/apam-v4/app.js','assets/apam-v4/icons.js','release.json','manifest.json','sw.js','_headers']){
 mkdirSync(out+'/'+file.split('/').slice(0,-1).join('/'),{recursive:true});
 copyFileSync('dist/'+file,out+'/'+file);
}
for(const file of readdirSync(out).filter(f=>f.endsWith('.html')&&f!=='mon-compte.html')){
 const path=out+'/'+file;
 let html=readFileSync(path,'utf8')
  .replaceAll('href="https://apam-v4-production.pages.dev/mon-compte.html"','href="/mon-compte.html"')
  .replace('Si ton raccourci provient de l’ancienne version, ouvre le nouvel espace membres dans Safari ou Chrome puis ajoute-le à ton écran d’accueil pour l’utiliser en mode application.','Si vous avez déjà un raccourci sur ce domaine, conservez-le et ouvrez-le avec une connexion Internet.')
  .replace('Compte → Vérifier la mise à jour','Compte → Mise à jour')
  .replace('Ce site est hébergé par <strong>GitHub Pages</strong>, un service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. <a href="https://support.github.com/">Contacter GitHub</a>.','Ce site est hébergé par <strong>Cloudflare Pages</strong>, un service de Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, États-Unis. <a href="https://www.cloudflare.com/">Contacter Cloudflare</a>.')
  .replace('Le site est hébergé sur GitHub Pages. GitHub traite notamment des adresses IP pour la sécurité de son service. <a href="https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement">Politique de confidentialité de GitHub</a>.','Le site est hébergé sur Cloudflare Pages. Cloudflare traite notamment des adresses IP pour la sécurité de son service. <a href="https://www.cloudflare.com/privacypolicy/">Politique de confidentialité de Cloudflare</a>.')
  .replace('Aucune session membre n’est créée sur le site public. L’authentification se fait dans l’espace membres séparé.','La connexion dans l’espace membres crée un cookie de session sécurisé nécessaire à l’authentification.')
  .replace('Les comptes APAM se gèrent dans l’espace membres séparé.','Les comptes APAM se gèrent dans l’espace membres.');
 writeFileSync(path,html);
}
// Compatibilité avec un ancien document de transition encore ouvert : rester sur l’origine.
writeFileSync(out+'/assets/pause-v4.js',"if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});location.replace('/mon-compte.html');\n");
// Static pages and assets remain unlimited; only these backend routes invoke Functions.
writeFileSync(out+'/_routes.json',JSON.stringify({version:1,include:['/api/*','/mon-compte.html'],exclude:[]})+'\n');
const headers=readFileSync(out+'/_headers','utf8');
writeFileSync(out+'/_headers',headers+'\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n/mon-compte.html\n  X-Robots-Tag: noindex\n/mon-compte\n  X-Robots-Tag: noindex\n/assets/pause-v4.js\n  Cache-Control: no-store\n/verification.json\n  Cache-Control: no-store\n');
// Vérification supplémentaire : le portail historique ne doit plus être livré.
if(readFileSync(out+'/mon-compte.html','utf8').includes('pause-v4.js')||
   !readFileSync(out+'/index.html','utf8').includes('href="/mon-compte.html"')||
   JSON.parse(readFileSync(out+'/manifest.json','utf8')).start_url!=='/mon-compte.html'||
   JSON.parse(readFileSync(out+'/release.json','utf8')).redirect)
 throw Error('Origine commune : sortie incohérente.');
const commit=process.env.CF_PAGES_COMMIT_SHA;
if(!/^[0-9a-f]{40}$/.test(commit||''))throw Error('Révision Git de production absente.');
// Cette attestation statique est émise uniquement après contrôle Firebase et tests réussis.
writeFileSync(out+'/verification.json',JSON.stringify({
 commit, firebaseProjectVerified:true, accounts:'database-gated', adminPilot:pilot
})+'\n');
