from pathlib import Path
from urllib.parse import urlsplit,unquote
import re,json
root=Path('dist-public');assert (root/'CNAME').read_text()=='aeroclubapam.fr'
n=0
for f in root.rglob('*'):
 if f.is_dir() or f.suffix in ('.png','.webp','.otf'):continue
 t=f.read_text()
 checked=t.replace('href="https://apam-v4-production.pages.dev/mon-compte.html"','') if f.suffix=='.html' else t
 if f==root/'assets/pause-v4.js':checked=checked.replace("const destination='https://apam-v4-production.pages.dev/mon-compte.html';",'')
 # Liens des prestataires, cités volontairement dans les pages légales.
 if f.name in ('confidentialite.html','mentions-legales.html'):
  for link in ('https://www.cloudflare.com/','https://firebase.google.com/support/privacy'):checked=checked.replace(link,'')
 assert not re.search(r'\.pages\.dev|firebase|cloudflare|script\.google|BEGIN [^ ]*PRIVATE|AIza[A-Za-z0-9_-]{35}|__PAUSE_RELEASE__|(?i:préproduction)|document de travail|__Host-apam_session',checked),(f,'info')
 if f.suffix=='.html':
  assert '/api/' not in t and 'name="password"' not in t
  if 'class="site-header"' in t:assert 'Installer l’application' in t and 'Ouvrir l’application' in t
  for link in re.findall('(?:href|src)="([^"]+)"',t):
   url=urlsplit(link)
   if url.scheme:continue
   target=root/((unquote(url.path).lstrip('/') or 'index.html') if url.path else f.name)
   assert target.is_file(),(link,f)
   if url.fragment:assert 'id="'+url.fragment+'"' in target.read_text(),(f,link)
   n+=1
 if f.suffix=='.css':
  for ref in re.findall('url\\("([^"]+)"',t):assert (f.parent/ref).is_file(),ref
for p in ['admin','presidence','connexion-membres-password','espace-membres','inscription-membres','connexion-membres','eleves']:
 s=(root/(p+'.html')).read_text()
 assert 'url=/mon-compte.html' in s and '<script' not in s
page=(root/'mon-compte.html').read_text()
assert page.count('href="https://apam-v4-production.pages.dev/mon-compte.html"')==1
assert 'Ouverture de l’application' in page and '<form' not in page and 'type="password"' not in page and 'Réserver un avion' not in page
assert json.loads((root/'manifest.json').read_text())['start_url']=='/mon-compte.html'
assert '{{' not in page and '__APP_CSS__' not in page
assert 'class="tabbar"' not in page
assert json.loads((root/'release.json').read_text())['redirect'] is True
print('references',n,'ok')
