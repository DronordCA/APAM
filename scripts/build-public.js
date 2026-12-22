import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/release.js'],{stdio:'inherit'});const required=['index.html','404.html','activite.html','devenir-pilote.html','tarifs.html','contact.html','mentions-legales.html','confidentialite.html','cgu.html','cookies.html','install.html','icon-180x180.png','icon-192x192.png','icon-512x512.png'];for(const f of required)if(!fs.existsSync(f))throw Error('Appliquer le kit sur le dépôt historique complet avant le build : '+f);
if(!fs.readFileSync('activite.html','utf8').includes('/api/v4/public/posts'))throw Error('Adapter le site public avant build (scripts/adapter-site.py).');
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');const files=[...required,'mon-compte.html','connexion-membres-password.html','admin.html','presidence.html','manifest.json','sw.js','release.json','_headers'];for(const f of files)fs.copyFileSync(f,path.join('dist',f));for(const f of fs.readdirSync('.').filter(f=>/^icon-\d+x\d+\.png$/.test(f)||f==='qr-install-simple.png'))fs.copyFileSync(f,path.join('dist',f));fs.cpSync('assets','dist/assets',{recursive:true,filter:src=>!['assets/access-config.js','assets/prelaunch-lock.js'].includes(src.replaceAll('\\','/'))});

// Éviter le mélange de deux versions lors du passage d’un déploiement à l’autre.
// Conserver les anciens chemins pour les pages déjà ouvertes.
for (const ext of ['css', 'js']) {
  const original = 'assets/public-v4.' + ext;
  const bytes = fs.readFileSync(path.join('dist', original));
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const asset = 'assets/public-v4.' + version + '.' + ext;
  fs.writeFileSync(path.join('dist', asset), bytes);
  for (const name of required.filter(file => file.endsWith('.html'))) {
    const dest = path.join('dist', name);
    const html = fs.readFileSync(dest, 'utf8');
    if (html.includes(original)) fs.writeFileSync(dest, html.replaceAll(original, asset));
  }
}
console.log('dist/ prêt (sources serveur et documentation exclues).');
