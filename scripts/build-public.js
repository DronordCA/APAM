import {createHash} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/release.js'],{stdio:'inherit'});const required=['index.html','404.html','activite.html','devenir-pilote.html','tarifs.html','contact.html','mentions-legales.html','confidentialite.html','cgu.html','cookies.html','install.html','icon-180x180.png','icon-192x192.png','icon-512x512.png'];for(const f of required)if(!fs.existsSync(f))throw Error('Appliquer le kit sur le dépôt historique complet avant le build : '+f);
if(!fs.readFileSync('activite.html','utf8').includes('/api/v4/public/posts'))throw Error('Adapter le site public avant build (scripts/adapter-site.py).');
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');const files=[...required,'mon-compte.html','connexion-membres-password.html','admin.html','presidence.html','manifest.json','sw.js','release.json','_headers'];
// La liste des fichiers distribués est fermée. Aucun répertoire copié en bloc.
files.push('qr-install-simple.png','icon-72x72.png','icon-96x96.png','icon-128x128.png',
 'icon-144x144.png','icon-152x152.png','icon-384x384.png','icon-1024x1024.png',
 'assets/public-v4.css','assets/public-v4.js','assets/apam-v4/app.css','assets/apam-v4/app.js',
 'assets/apam-v4/icons.js','assets/fonts/Swiss911-ExtraCompressed.otf',
 'assets/fonts/Helvetica Neue LT Pro 93 Black Extended.otf','assets/images/qr-preview.svg',
 ...['C172','TB200M','FGHKE2','apam-logo2','image1','imagehist1','imagehist2','imagehist3'].map(name=>'assets/images/'+name+'.png'));
files.push('assets/images/vol.webp',...['F-GBQH','F-GHKE','F-GSZA'].map(reg=>'assets/images/avion-'+reg+'.svg'));
function stripMetadata(bytes){
 // Quatre photos historiques portent une extension PNG, mais sont encodées en JPEG.
 if(bytes.readUInt16BE(0)===0xffd8){
  const parts=[bytes.subarray(0,2)];
  for(let pos=2;pos<bytes.length;){
   const marker=bytes.readUInt16BE(pos);
   if(marker===0xffda)return Buffer.concat([...parts,bytes.subarray(pos)]);
   const end=pos+2+bytes.readUInt16BE(pos+2);
   if(end>bytes.length||marker<0xff00)throw Error('Image JPEG invalide');
   if(![0xffe1,0xffed,0xfffe].includes(marker))parts.push(bytes.subarray(pos,end));
   pos=end;
  }
  throw Error('Image JPEG tronquée');
 }
 if(bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Format inconnu');
 const chunks=[bytes.subarray(0,8)];
 for(let pos=8;pos<bytes.length;){
  const end=pos+12+bytes.readUInt32BE(pos);
  if(end>bytes.length)throw Error('Image PNG tronquée');
  const type=bytes.toString('ascii',pos+4,pos+8);
  if(!['eXIf','iTXt','zTXt','tEXt'].includes(type))chunks.push(bytes.subarray(pos,end));
  pos=end;
 }
 return Buffer.concat(chunks);
}
for(const file of files){
 const dest=path.join('dist',file);
 const bytes=fs.readFileSync(file);
 if(/\.(html|js|css|json|svg)$/.test(file)&&/-----BEGIN [^\n]*PRIVATE KEY-----|AIza[\w-]{35}|gh[pousr]_\w{36}|github_pat_|script\.google\.com\/macros\/s\/|firebaseio\.com|firebaseapp\.com/.test(bytes.toString()))throw Error('Publication bloquée, vérifier '+file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,file.endsWith('.png')?stripMetadata(bytes):bytes);
}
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
