#!/usr/bin/env python3
"""Adaptation ciblée du site historique. Ne touche ni au hero ni aux polices.
Usage: python scripts/adapter-site.py /chemin/clone [--apply]
Le mode par défaut imprime les différences, sans écriture.
"""
import argparse, pathlib, re, difflib, sys
p=argparse.ArgumentParser();p.add_argument('repo',type=pathlib.Path);p.add_argument('--apply',action='store_true');a=p.parse_args()
files=['index.html','activite.html','devenir-pilote.html','tarifs.html','contact.html']; changes={}
css='''<style id="apam-v4-public-accessibility">
:focus-visible{outline:2px solid #76a9ff;outline-offset:4px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}[data-r],[data-sweep]{opacity:1!important;transform:none!important}}
</style>'''
for name in files:
 path=a.repo/name
 if not path.is_file():sys.exit(f'Fichier historique absent : {path}. Aucun changement appliqué.')
 old=path.read_text(encoding='utf-8');new=old
 if 'apam-v4-public-accessibility' in old:sys.exit(f'{name} déjà adapté : vérifier le diff avant toute nouvelle exécution.')
 new=re.sub(r'<li>\s*<a href="boutique\.html">Boutique</a>\s*</li>','',new)
 new=re.sub(r'<a href="boutique\.html">Boutique\s*<span class="arr">.*?</span>\s*</a>','',new)
 new=new.replace('connexion-membres-password.html?next=mon-compte.html','mon-compte.html')
 if '</head>' not in new:sys.exit(f'{name}: balise head absente.')
 new=new.replace('</head>',css+'\n</head>',1)
 if name=='index.html':
  new,n=re.subn(r'\(async function metar\(\)\{.*?\}\)\(\); /\* END METAR \*/', '''(function terrainInfo(){
  const track=document.getElementById('ticker-track');
  if(track){track.replaceChildren();for(let i=0;i<2;i++){const s=document.createElement('span');s.className='ticker-item';s.textContent="APAM · LFOL · L’AIGle Saint-Michel · Consultez les sources aéronautiques officielles avant vol";track.appendChild(s);}}
})(); /* APAM V4 : aucun indicateur météo automatique */''',new,flags=re.S)
  if n!=1:sys.exit('Bloc météo historique introuvable ou ambigu. Aucun changement appliqué.')
  new=new.replace('<span class="chip-dot" id="terrain-dot"></span>Terrain actif','Informations terrain').replace("label:'Terrain actif'","label:'Informations terrain'")
 if name=='activite.html':
  new,n=re.subn(r"const APAM_API='[^']+';", "const APAM_API='/api/v4/public/posts';",new,count=1)
  if n!=1:sys.exit('API historique introuvable.')
  start='async function chargerContenuAPAM(){';end='chargerContenuAPAM();';i=new.find(start);j=new.find(end,i+len(start))
  if i<0 or j<0:sys.exit('Chargeur historique introuvable.')
  new=new[:i]+'''async function chargerContenuAPAM(){
  try{const response=await fetch(APAM_API,{cache:'no-store'});if(!response.ok)throw Error('Service indisponible');const data=await response.json();if(!Array.isArray(data.posts))throw Error('Réponse invalide');renderActualites(data.posts.map(p=>({titre:p.title,texte:p.body,date:String(p.created_at).slice(0,10),categorie:p.event_at?'Événement':'Vie du club',auteur:'APAM',image:p.has_photo?'/api/v4/public/photo/'+encodeURIComponent(p.id):''})));}
  catch(e){const g=document.getElementById('news-grid');if(g)g.textContent='Actualités temporairement indisponibles.';}
}
'''+new[j:]
  # Galerie locale : uniquement photos de référence du dépôt, pas de données navigateur historiques.
  new=new.replace('const custom=getPhotos();','const custom=[];')
 changes[path]=(old,new)
for path,(old,new) in changes.items():
 print(''.join(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile=str(path),tofile=str(path)+' (V4)')))
if a.apply:
 for path,(_,new) in changes.items():path.write_text(new,encoding='utf-8')
 print('Adaptation écrite localement. Vérifier git diff et tester le site avant publication.')
else:print('Simulation uniquement. Ajouter --apply pour écrire les fichiers locaux.')
