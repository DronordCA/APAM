import fs from 'node:fs';import crypto from 'node:crypto';
// Run from repository root. Fingerprint content, not date; deterministic on rerun.
const files=['assets/views.js','server/push.js','server/mail.js','server/guides.js','mon-compte.html','assets/apam-v4/app.js','assets/apam-v4/icons.js','assets/apam-v4/demo.js','assets/apam-v4/app.css','manifest.json','sw.template.js','functions/api/v4/[[route]].js','functions/mon-compte.html.js','db/001.sql','scripts/assemble-pages.js'];
const old=fs.existsSync('release.json')?JSON.parse(fs.readFileSync('release.json')).release:null;
const norm=s=>old?s.replaceAll(old,'__RELEASE__'):s;
const release=crypto.createHash('sha256').update(files.map(f=>f+'\n'+norm(fs.readFileSync(f,'utf8'))).join('\n')).digest('hex').slice(0,16);
for(const f of files.filter(x=>x.endsWith('.html')||x.endsWith('/app.js'))){fs.writeFileSync(f,norm(fs.readFileSync(f,'utf8')).replaceAll('__RELEASE__',release))}
fs.writeFileSync('sw.js',fs.readFileSync('sw.template.js','utf8').replaceAll('__RELEASE__',release));fs.writeFileSync('release.json',JSON.stringify({version:'1.0.0',release},null,2)+'\n');
const inline=fs.readFileSync('mon-compte.html','utf8').match(/<script>(.*?)<\/script>/s)[1];const h=crypto.createHash('sha256').update(inline).digest('base64');const headers=fs.readFileSync('_headers','utf8').replace(/sha256-(?:__INLINE_HASH__|[A-Za-z0-9+/=]+)/g,'sha256-'+h);fs.writeFileSync('_headers',headers);console.log(release);

fs.writeFileSync('scripts/generated-shell.js','// Généré par le build, ne pas modifier.\nexport default '+JSON.stringify(fs.readFileSync('mon-compte.html','utf8'))+';\n');
