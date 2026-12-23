from pathlib import Path
import re, shutil,hashlib,json
import subprocess
base=Path(__file__).resolve().parent
out=Path('dist-public')
if out.exists():shutil.rmtree(out)
shutil.copytree('dist',out)
def write(path,text): (out/path).write_text(text)
def digest(b):return hashlib.sha256(b).hexdigest()[:16]
for p in ['assets/images/qr-preview.svg','_headers','assets/public-v4.js','assets/public-v4.css']:
 (out/p).unlink()
shutil.rmtree(out/'assets/apam-v4')
write('CNAME','aeroclubapam.fr')
write('.nojekyll','')
js=next(out.glob('assets/public-v4.*.js'))
s=js.read_text()
s=s[:s.index('const dateFormat')] + s[s.index('const contact ='):]
s=s[:s.index('  const preview =')] + """  if (['aeroclubapam.fr','www.aeroclubapam.fr'].includes(location.hostname)) {
    qr.querySelector("img").src = "/qr-install-simple.png";
    qr.querySelector("small").textContent = "aeroclubapam.fr";
    qr.hidden = false;
  }

""" + s[s.index('  const agent ='):]
s=s.replace("APAM est installée. Ouvrez l’application pour accéder à votre compte.","APAM est installée. Ouvrez l’espace membres pour créer votre nouvel accès.")
# Do not offer installation of the historical origin. The guide links to the live app.
s=s[:s.index('  let pending;')] + '''  if (navigator.standalone || browser.matchMedia?.("(display-mode: standalone)").matches) {
    browser.location.replace("/mon-compte.html");
  }
}
const installGuide = document.querySelector(".install-guide");
if (installGuide) setupInstall(installGuide, window);
'''+s[s.index('if (installGuide) setupInstall(installGuide, window);')+len('if (installGuide) setupInstall(installGuide, window);'):]
s+="""\nif ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(()=>{});\n"""
newjs='public-v4.'+digest(s.encode())+'.js'
write('assets/'+newjs,s)
js.unlink()
for p in out.glob('*.html'):
 s=p.read_text().replace(js.name,newjs)
 s=s.replace('>Connexion</a>','>Ouvrir l’application</a>').replace('>Mon compte</a>','>Espace membres</a>')
 s=s.replace("Retrouvez les publications publiques du bureau de l’APAM.","Suivez la vie de l’association et retrouvez les informations du bureau.")
 s=re.sub(r'<div class="news-list" data-posts-url=.*?</noscript>',"""<article class="feed-message"><div><h3>Le site du club fait peau neuve</h3><p>Le nouvel espace membres est accessible depuis l’application. Les réservations restent accessibles sur OpenFlyers.</p></div><a class="text-link" href="https://openflyers.com/apam/" rel="noreferrer">Réserver un avion <span aria-hidden="true">↗</span></a></article>""",s)
 s=s.replace('Réservez un avion sur OpenFlyers, consultez la flotte et suivez les nouvelles du club depuis votre écran d’accueil.','Réservez sur OpenFlyers, découvrez la flotte et contactez le club depuis votre écran d’accueil. Les anciens comptes doivent être recréés avec une adresse e-mail personnelle.')
 s=s.replace('Pour vérifier la version, ouvrez l’application puis allez dans <strong>Compte → Mise à jour</strong>.','Ouvrez l’application avec une connexion Internet et allez dans <strong>Compte → Vérifier la mise à jour</strong>. Si ton raccourci provient de l’ancienne version, ouvre le nouvel espace membres dans Safari ou Chrome puis ajoute-le à ton écran d’accueil pour l’utiliser en mode application.')
 if p.name=='install.html':s=re.sub(r'<button class="button light" id="install-action" hidden>.*?</button>','',s)
 # Les liens publics ouvrent directement la production; l’ancienne PWA garde son URL de départ.
 s=s.replace('href="mon-compte.html"','href="https://apam-v4-production.pages.dev/mon-compte.html"').replace('href="/mon-compte.html"','href="https://apam-v4-production.pages.dev/mon-compte.html"')
 s=re.sub(r'<p class="legal-notice">.*?</p>','<p class="legal-notice">Le nouvel espace membres nécessite une réinscription par e-mail et une validation du bureau. Les réservations sur OpenFlyers restent accessibles.</p>',s)
 s=s.replace(' La direction de la publication reste à valider avant la mise en ligne.','')
 s=s.replace('Cette préproduction est hébergée sur <strong>Cloudflare Pages</strong>. Le code source est conservé sur GitHub.','Ce site est hébergé par <strong>GitHub Pages</strong>, un service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. <a href="https://support.github.com/">Contacter GitHub</a>.')
 s=s.replace('La connexion utilise un cookie de session. Les préférences d’affichage sont conservées sur l’appareil.',"Les fichiers nécessaires à l’installation et à la mise à jour peuvent être stockés sur votre appareil.")
 s=s.replace('La version de test','Le site public').replace('Les nouvelles pages publiques V4','Les pages du site')
 s=re.sub(r'<p>Les fonctions de connexion,.*?</p>',"<p>Aucune session membre n’est créée sur le site public. L’authentification se fait dans l’espace membres séparé. L’application peut conserver sur votre appareil votre choix d’apparence et les fichiers de l’application pour l’afficher hors connexion. Des préférences ou des données de l’ancienne application peuvent subsister sur votre appareil.</p>",s)
 s=s.replace('Vous pouvez effacer les cookies et les données du site dans les réglages de votre navigateur, ce qui peut entraîner la déconnexion et la perte des préférences locales.',"Vous pouvez gérer les données du site dans votre navigateur. Avant de les effacer, vérifiez auprès du club que tous vos avitaillements ont été pris en compte.")
 s=re.sub(r'<h3>— Espace membres V4</h3><p>.*?</p>',"<h3>— Espace membres</h3><p>La connexion et l’inscription se font dans le nouvel espace membres. L’installation du raccourci ne nécessite aucun identifiant. Pour toute question sur des données déjà confiées au club, contactez le bureau.</p>",s)
 s=re.sub(r'<p>Les coordonnées permettent.*?</p>',"<p>Le club utilise vos coordonnées et votre message pour répondre à votre demande. Évitez de communiquer des documents d’identité, des informations médicales ou des codes personnels via le formulaire.</p>",s)
 s=re.sub(r'<p>La V4 utilise Cloudflare.*?</p>',"""<p>Le site est hébergé sur GitHub Pages. GitHub traite notamment des adresses IP pour la sécurité de son service. <a href="https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement">Politique de confidentialité de GitHub</a>.</p><p>Lorsque vous envoyez le formulaire, FormSubmit transmet votre message au club. Vous pouvez aussi nous écrire directement. La réservation sur OpenFlyers et les liens externes relèvent des services concernés.</p>""",s)
 if p.name=='confidentialite.html':
  s=s.replace('L’authentification se fait dans l’espace membres séparé.', 'L’authentification se fait dans l’espace membres séparé.')
  s=s.replace('La connexion et l’inscription se font dans le nouvel espace membres.', 'Pour l’espace membres, le club traite le nom, l’adresse e-mail, le rôle, l’état du compte, les publications, réactions, commentaires et les opérations de carburant, selon les fonctions utilisées. Les identifiants de connexion sont gérés par Firebase Authentication (Google). Les données et sessions de l’application sont hébergées par Cloudflare Pages et D1. La vérification de l’e-mail et la validation par le bureau conditionnent l’accès aux données privées.')
 s=s.replace("Le serveur contrôle les accès à l’espace membres et aux outils de gestion selon le rôle du compte.","Aucun identifiant de connexion n’est demandé sur le site public.")
 s=s.replace("L'accès à l'espace membres et aux outils OpenFlyers est réservé aux adhérents à jour de leur cotisation, sur présentation d'identifiants personnels et confidentiels.", "Les comptes APAM se gèrent dans l’espace membres séparé. Les identifiants OpenFlyers restent personnels et confidentiels.")
 p.write_text(s)
template=(base/'mon-compte.html').read_text()
names=sorted(set(re.findall(r'{{([a-z]+)}}',template)))
render="""import {I} from './assets/apam-v4/icons.js';
console.log(JSON.stringify(JSON.parse(process.argv[1]).map(k=>I(k,k==='chev'?'chev':''))))"""
icons=json.loads(subprocess.check_output(['node','--input-type=module','-e',render,json.dumps(names)]))
for name,svg in zip(names,icons):template=template.replace('{{'+name+'}}',svg)
write('mon-compte.html',template.replace('__APP_CSS__',Path('assets/apam-v4/app.css').read_text()))
manifest=json.loads((out/'manifest.json').read_text())
manifest['description']='Aéroclub de L’Aigle Saint-Michel · Réservation, flotte et contacts'
write('manifest.json',json.dumps(manifest,ensure_ascii=False)+'\n')
for page in ['admin','presidence','connexion-membres-password','connexion-membres','espace-membres','eleves','inscription-membres','boutique']:
 dest='/contact.html' if page=='boutique' else '/mon-compte.html'
 label='Contacter le club' if page=='boutique' else 'Nouvel espace membres'
 write(page+'.html',f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url={dest}"><title>APAM · {label}</title></head><body><a href="{dest}">{label}</a></body></html>')
for name in ['sw.js','pause-v4.js']:write(('assets/' if name.startswith('pause') else '')+name,(base/name).read_text())
(out/'release.json').unlink()
h=hashlib.sha256()
for f in sorted(out.rglob('*')):
 if f.is_file():h.update(str(f.relative_to(out)).encode()+b'\0'+f.read_bytes())
release=h.hexdigest()[:16]
for f in ['sw.js','assets/pause-v4.js','mon-compte.html']:write(f,(out/f).read_text().replace('__PAUSE_RELEASE__',release))
write('release.json',json.dumps(dict(version='4.0.0',release=release,maintenance=False,redirect=True))+'\n')
print('Release',release)
