import {mkdirSync,writeFileSync,copyFileSync,rmSync,readFileSync,cpSync,readdirSync} from 'node:fs';
// Assemble the same released website and authenticated shell in both environments.
export function assemblePages(out,{preview=false}={}){
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
// dist-public est produit par la liste fermée de build-public.js et son audit.
// Le shell membre, le manifeste et le worker authentifiés remplacent le pont historique.
cpSync('dist-public',out,{recursive:true});
for(const file of ['CNAME','.nojekyll'])rmSync(out+'/'+file,{force:true});
for(const file of ['mon-compte.html','admin.html','presidence.html','connexion-membres-password.html','assets/apam-v4/app.css','assets/apam-v4/app.js','assets/apam-v4/icons.js','release.json','manifest.json','sw.js','_headers']){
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
// The closed static fallback deliberately has no API. Restore both parts
// of the live feed only when assembling a Pages deployment with Functions.
const liveAsset=readdirSync('dist/assets').find(f=>/^public-v4\.[a-f0-9]{16}\.js$/.test(f));
if(!liveAsset||!readFileSync('dist/assets/'+liveAsset,'utf8').includes('fetch("/api/v4/public/posts"'))
 throw Error('Script des actualités publiques absent.');
copyFileSync('dist/assets/'+liveAsset,out+'/assets/'+liveAsset);
for(const [file,limit] of [['index.html',3],['activite.html',50]]){
 const src=readFileSync('dist/'+file,'utf8');
 const feed=src.match(/<div class="news-list" data-posts-url=[\s\S]*?<\/noscript>/)?.[0];
 if(!feed?.includes('data-posts-url="/api/v4/public/posts" data-limit="'+limit+'"'))
  throw Error('Flux public absent dans '+file);
 const html=readFileSync(out+'/'+file,'utf8')
  .replace(/<article class="feed-message">[\s\S]*?<\/article>/,()=>feed)
  .replace(/assets\/public-v4\.[a-f0-9]{16}\.js/,'assets/'+liveAsset);
 if(!html.includes(feed)||!html.includes('assets/'+liveAsset)||html.includes('Le site du club fait peau neuve'))
  throw Error('Actualités publiques non raccordées dans '+file);
 writeFileSync(out+'/'+file,html);
}
// Add the counter only to public pages backed by the API.
const viewScript='assets/views-'+JSON.parse(readFileSync(out+'/release.json','utf8')).release+'.js';
copyFileSync('assets/views.js',out+'/'+viewScript);
for(const name of ['index','activite','tarifs','contact','devenir-pilote','install','cookies','confidentialite','cgu','mentions-legales']){
 const path=out+'/'+name+'.html';
 const html=readFileSync(path,'utf8').replace('</head>',`<script defer src="/${viewScript}"></script></head>`);
 if(!html.includes(viewScript))throw Error('Statistiques non raccordées sur '+name);
 writeFileSync(path,html);
}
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

if(preview){
 const note='<span class="apam-preview-label" role="status">APAM TEST · données fictives</span>';
 // Labels are injected only into actual site/app pages, not compatibility redirects.
 for(const file of readdirSync(out).filter(f=>f.endsWith('.html'))){
  const path=out+'/'+file;let html=readFileSync(path,'utf8');
  if(file==='mon-compte.html'||html.includes('class="site-header"')){
   html=html.replace(/<html(?=\s|>)/,'<html data-environment="preview"').replace(/<body([^>]*)>/,'<body$1>'+note);
   if(file==='mon-compte.html'){
    html=html.replace('<title>APAM — Espace membres</title>','<meta name="apple-mobile-web-app-title" content="APAM Test"><title>APAM Test — Espace membres</title>');
   }
   // Even if JS fails/disabled, never submit to the real mail service.
   if(file==='contact.html')html=html.replace('action="https://formsubmit.co/apam61@orange.fr"','action="/api/v4/test-contact"').replace('L’envoi utilise le service FormSubmit.','Version de test : aucun message réel ne sera envoyé.');
   if(file==='install.html'){
    html=html.replace('<aside class="phone-qr" hidden>','<aside class="phone-qr">')
      .replace('<img width="178" height="178" alt="Code QR de la page d’installation APAM">','<img src="/assets/images/qr-preview.svg" width="178" height="178" alt="Code QR APAM Test">')
      .replace('<small></small></div>','<small>Version de test · apam-v4-preview.pages.dev</small></div>');
   }
   writeFileSync(path,html);
  }
 }
 const manifest=JSON.parse(readFileSync(out+'/manifest.json','utf8'));manifest.name='APAM Test';manifest.short_name='APAM Test';manifest.description='Préproduction APAM — données fictives uniquement';
 writeFileSync(out+'/manifest.json',JSON.stringify(manifest)+'\n');
 copyFileSync('dist/assets/images/qr-preview.svg',out+'/assets/images/qr-preview.svg');
 const previewHeaders=readFileSync(out+'/_headers','utf8');
 writeFileSync(out+'/_headers',previewHeaders+'\n/*\n  X-Robots-Tag: noindex, nofollow\n');
 // Do not redirect test users to production from a historic cached bridge.
 if(!readFileSync(out+'/install.html','utf8').includes('src="/assets/images/qr-preview.svg"')||readFileSync(out+'/contact.html','utf8').includes('action="https://formsubmit.co/')||!readFileSync(out+'/mon-compte.html','utf8').includes('APAM TEST'))throw Error('Isolation visuelle du test incorrecte.');
}
// A CDN can serve a previous asset during deployment even with a new query.
// Give each release its own physical paths, including relative module imports.
const stamp=JSON.parse(readFileSync(out+'/release.json','utf8')).release;
if(!/^[a-f0-9]{16}$/.test(stamp))throw Error('Référence de livraison invalide');
const prefix='/assets/apam-v4/', scoped=prefix+stamp+'/';
mkdirSync(out+scoped,{recursive:true});
for(const name of ['app.css','app.js','icons.js'])copyFileSync(out+prefix+name,out+scoped+name);
for(const name of ['/mon-compte.html','/sw.js']){
 const text=readFileSync(out+name,'utf8').replaceAll(prefix,scoped);
 if(!text.includes(scoped+'app.js?v=')||!text.includes(scoped+'app.css?v='))throw Error('Ressources de version absentes');
 writeFileSync(out+name,text);
}
// Embed the exact static shell in the compatibility Function at Pages build time.
writeFileSync('scripts/generated-shell.js','// Généré par le build, ne pas modifier.\nexport default '+JSON.stringify(readFileSync(out+'/mon-compte.html','utf8'))+';\n');

}
