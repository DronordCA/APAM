from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import io
import os
import re
root=Path(__file__).resolve().parents[1]; out=root.parent
html=(out/'APAM-V4-demo.html').read_text(); admin_html=(out/'APAM-V4-demo-administration.html').read_text()
with sync_playwright() as p:
 chromium=os.environ.get('APAM_CHROMIUM') or ('/usr/bin/chromium' if Path('/usr/lib/chromium/chromium').is_file() else None)
 browser=p.chromium.launch(executable_path=chromium,args=['--no-sandbox'])
 errors=[]
 def page_for(w,h,source,mobile=False):
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,timezone_id='America/Montreal');page.set_default_timeout(5000);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(source);return page
 def ready(page): page.wait_for_function("document.querySelector('#app').getAttribute('aria-busy') !== 'true'")
 def act(page,name): ready(page);page.locator(f'[data-action="{name}"]:visible').first.click();ready(page)
 def shot(page,name): page.screenshot(path=str(out/f'APAM-V4-{name}.png'))
 page=page_for(390,844,html,True);page.get_by_role('heading',name=re.compile(r'^(Bonjour|Bonsoir) Camille')).wait_for();assert page.locator('header.top').count()==0;assert page.get_by_role('link',name='Réserver un avion').get_attribute('href')=='https://openflyers.com/apam/';shot(page,'accueil');print('Accueil sans bandeau : OK',flush=True)
 # Simulate iPhone's bottom safe-area in Chromium. The dock must finish at the
 # viewport edge and the inner pill must keep the system gesture area clear.
 page.evaluate("document.documentElement.style.setProperty('--app-safe-bottom','34px')")
 dock=page.locator('.tabbar').bounding_box();glass=page.locator('.tabbar-glass').bounding_box()
 assert abs(dock['y']+dock['height']-844)<1 and dock['x']==0 and dock['width']==390
 assert abs(glass['y']+glass['height']-(844-27))<1
 assert all(b.bounding_box()['height']>=44 for b in page.locator('.tabbar button').all())
 assert page.locator('.tabbar [aria-current=page]').count()==1
 assert page.locator('.tabbar [aria-current=page] .nav-icon').count()==1
 assert page.evaluate("getComputedStyle(document.querySelector('.tabbar button.active')).backgroundColor==='rgba(0, 0, 0, 0)'")
 assert page.evaluate("getComputedStyle(document.querySelector('h1')).fontSize==='34px'")
 assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase()==='#F2F2F7'")
 assert page.evaluate("getComputedStyle(document.querySelector('.stat')).borderTopLeftRadius==='22px'")
 act(page,'fuel');back=page.get_by_role('button',name='Retour · Accueil');assert back.bounding_box()['width']>=44 and back.bounding_box()['height']>=44
 assert back.locator('svg').is_visible();back.click();page.get_by_role('heading',name=re.compile(r'^(Bonjour|Bonsoir) Camille')).wait_for();print('Dock bord à bord, safe-area, retour accessible : OK',flush=True)
 shot(page,'accueil');act(page,'fuel');page.select_option('[name=reg]',index=1);page.locator('input[name=litres]').fill('35.5');page.get_by_role('button',name='Vérifier le mouvement').click();page.get_by_role('button',name='Confirmer',exact=True).click();page.get_by_text('Mouvement enregistré.').wait_for();ready(page);assert '1\u202f384,5' in page.locator('.tank-reading').inner_text().replace('\xa0','\u202f');shot(page,'carburant');print('Avitaillement : OK',flush=True)
 act(page,'news');shot(page,'actualites');act(page,'compose');page.get_by_role('heading',name='Nouvelle actualité').wait_for();assert not page.locator('.tabbar').is_visible();assert page.locator('input[value=members]').is_checked();shot(page,'publication');page.get_by_label('Titre',exact=True).fill('Essai de publication');page.get_by_label('Ton message').fill('Message de test.');page.get_by_text('Ajouter un événement').click();page.locator('input[name=event_at]').fill('2027-01-16T18:00');page.get_by_label('Lieu',exact=True).fill('Club-house');page.get_by_role('button',name='Publier l’actualité').click();page.get_by_text('Actualité publiée.').wait_for();ready(page);assert page.get_by_role('heading',name='Essai de publication').is_visible();assert '18:00' in page.locator('.event').first.inner_text();print('Publication directe et fuseau France depuis Montréal : OK',flush=True)
 act(page,'compose');page.get_by_label('Titre',exact=True).fill('Actualité publique');page.get_by_label('Ton message').fill('Message public.');page.locator('input[value=public]').check();page.get_by_role('button',name='Publier l’actualité').click();page.get_by_role('heading',name='Publier sur le site public ?').wait_for();page.get_by_role('dialog').get_by_role('button',name='Annuler',exact=True).click();assert page.get_by_label('Titre',exact=True).input_value()=='Actualité publique';page.get_by_role('button',name='Publier l’actualité').click();page.get_by_role('button',name='Confirmer',exact=True).click();page.get_by_text('Actualité publiée.').wait_for();ready(page);page.get_by_role('heading',name='Actualité publique').wait_for();print('Confirmation publique et conservation du texte : OK',flush=True)
 act(page,'compose');page.get_by_label('Titre',exact=True).fill('Brouillon');act(page,'cancel-compose');page.get_by_role('heading',name='Abandonner cette actualité ?').wait_for();page.get_by_role('dialog').get_by_role('button',name='Annuler',exact=True).click();assert page.get_by_label('Titre',exact=True).input_value()=='Brouillon';act(page,'cancel-compose');page.get_by_role('button',name='Confirmer',exact=True).click();page.get_by_role('heading',name='Actualités').wait_for();ready(page);print('Protection contre abandon involontaire : OK',flush=True)
 page.wait_for_function("!document.querySelector('.toast')")
 page.get_by_role('button',name='0 commentaire').first.click();ready(page)
 page.get_by_role('textbox',name='Commentaire').fill('Merci !')
 page.evaluate("window.originalPost=document.querySelector('.post')")
 heart=page.get_by_role('button',name='J’aime').first
 heart.click();assert heart.get_attribute('aria-pressed')=='true'
 ready(page);assert page.locator('.toast').count()==0
 assert page.evaluate("window.originalPost===document.querySelector('.post') && getComputedStyle(document.querySelector('#app')).opacity==='1'")
 assert page.get_by_role('textbox',name='Commentaire').input_value()=='Merci !'
 heart.click();ready(page);assert heart.get_attribute('aria-pressed')=='false'
 page.get_by_role('button',name='Envoyer').click();page.get_by_text('Merci !',exact=True).wait_for();ready(page)
 assert page.locator('.toast').count()==0;print('Like instantané, brouillon préservé et commentaire sans confirmation : OK',flush=True)
 act(page,'account')
 tile=page.locator('.account-page .group .symbol').first.bounding_box()
 assert abs(tile['width']-28)<1 and abs(tile['height']-28)<1
 assert page.evaluate("getComputedStyle(document.querySelector('.account-page .group .symbol')).borderTopLeftRadius==='7px'")
 act(page,'admin');page.get_by_role('heading',name='Gestion du club').wait_for();assert not page.locator('.admin-menu').is_visible();shot(page,'administration-mobile');act(page,'admin:members');page.get_by_role('button',name='Valider l’inscription').click();page.get_by_role('button',name='Confirmer',exact=True).click();page.get_by_text('Accès actif. Le membre doit se reconnecter.').wait_for();ready(page);assert page.get_by_text('Aucune inscription en attente.').is_visible();print('Administration mobile et validation membre : OK',flush=True)
 act(page,'admin:overview');act(page,'admin:fleet');page.locator('.plane-edit summary').first.click();page.locator('select[name=status]').first.select_option('unavailable');page.locator('textarea[name=note]').first.fill('Maintenance de démonstration');page.locator('form[data-form=fleet] button').first.click();page.get_by_text('Statut de l’avion mis à jour.').wait_for();ready(page);assert 'Indisponible' in page.locator('.admin-main .card').first.inner_text();act(page,'admin:overview');act(page,'exit-admin');act(page,'demorole');act(page,'role:member');assert page.locator('[data-action=admin]').count()==0;act(page,'news');assert page.locator('[data-action=compose]').count()==0;assert page.locator('.post-menu').count()==2;assert page.locator('.post').filter(has_text='Assemblée générale').locator('.post-menu').count()==0
 own=page.locator('.post').filter(has_text='Essai de publication');own.get_by_label('Options de la publication').click();own.get_by_role('button',name='Modifier la publication').click();page.get_by_role('heading',name='Modifier la publication').wait_for();assert page.get_by_label('Titre',exact=True).input_value()=='Essai de publication';assert page.locator('input[name=event_at]').input_value()=='2027-01-16T18:00';page.get_by_label('Titre',exact=True).fill('Publication corrigée');page.get_by_role('button',name='Enregistrer les modifications').click();page.get_by_text('Publication modifiée.').wait_for();ready(page)
 own=page.locator('.post').filter(has_text='Publication corrigée');own.get_by_label('Options de la publication').click();own.get_by_role('button',name='Supprimer la publication').click();page.get_by_role('heading',name='Supprimer cette publication ?').wait_for();page.get_by_role('dialog').get_by_role('button',name='Annuler',exact=True).click();assert own.is_visible();own.get_by_label('Options de la publication').click();own.get_by_role('button',name='Supprimer la publication').click();page.get_by_role('button',name='Confirmer',exact=True).click();page.get_by_text('Publication supprimée.').wait_for();ready(page);assert page.get_by_role('heading',name='Publication corrigée').count()==0;print('Menu, auteur, modification et suppression confirmée : OK',flush=True)
 act(page,'club');assert page.locator('[data-action=docs]').count()==0;print('Flotte et permissions : OK',flush=True)
 act(page,'account');act(page,'appearance');act(page,'theme:dark');act(page,'home')
 assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase()==='#000000'")
 shot(page,'sombre');print('Mode sombre : OK',flush=True)
 desk=page_for(1280,900,admin_html);desk.get_by_role('heading',name='Gestion du club').wait_for();assert desk.locator('.side').is_visible() and not desk.locator('.tabbar').is_visible();shot(desk,'administration');act(desk,'side:admin:posts');act(desk,'compose');desk.get_by_role('heading',name='Nouvelle actualité').wait_for();print('Administration bureau directe et accès publication : OK',flush=True)
 # Responsive geometry with deliberately long identities, not production data.
 stress=html.replace('Alex Exemple','Alexandre de la Roche Exemple Nom Très Long').replace('alex@example.invalid','adresse-email-tres-longue-sans-espace-pour-tester-la-mise-en-page@example.invalid').replace('Camille Martin','Camille Alexandre Martin avec un nom de famille particulièrement long')
 for width,height in [(320,568),(390,844),(430,932),(768,1024),(1280,900)]:
  q=page_for(width,height,stress,width<700);q.get_by_role('heading',name=re.compile(r'^(Bonjour|Bonsoir) Camille')).wait_for()
  if width<700:q.evaluate("document.documentElement.style.setProperty('--app-safe-bottom','34px')")
  def fit():
   over=q.evaluate('''()=>[...document.querySelectorAll('.card,.group,.post,.stat,.cells')].flatMap(c=>{const b=c.getBoundingClientRect();return b.width?[...c.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&!e.closest('svg,.post-menu-panel,.spark,.sr-only')&&(r.right>b.right+1||r.left<b.left-1)}).map(e=>c.className+' > '+e.tagName+'.'+e.className):[]}).slice(0,4)''')
   assert not over,(width,over)
   assert q.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),(width,q.locator('h1').first.inner_text())
   assert q.evaluate("[...document.querySelectorAll('.fill,.member-info,.field,.section-head,.row,.tabbar button')].filter(e=>e.getBoundingClientRect().width>0).every(e=>e.scrollWidth<=e.clientWidth+2)"),(width,q.locator('h1').first.inner_text())
  fit()
  if width>=1000:
   # Version ordinateur : menu latéral toujours visible, réglages en deux volets.
   for action in ['side:fuel','side:fleet','side:contacts','side:links','side:news','compose','cancel-compose','side:account','appearance','security','about','profile','side:home']+['side:admin:'+x for x in ('overview','members','requests','posts','fuel','fleet','docs','settings','traffic','audit')]:
    act(q,action);fit();assert q.locator('.side [aria-current=page]').count()==1,action
    if action=='side:admin:members':q.locator('.member-card').filter(has_text='Alexandre de la Roche').first.locator('summary').click();fit()
   q.close();continue
  for action in ['fuel','home','fleet','home','news','compose','cancel-compose','club','contacts','back','links','back','docs','back','account','profile','back','appearance','back','security','back','about','back','admin']:
   act(q,action);fit()
  act(q,'exit-admin');act(q,'news');q.locator('[data-action^="comments:"]').first.click();q.locator('.comment-form').wait_for();fit();act(q,'account');act(q,'admin')
  act(q,'admin:members');fit();q.wait_for_timeout(400)
  member=q.locator('.member-card').filter(has_text='Alexandre de la Roche').first
  name=member.locator('.member-name').bounding_box();email=member.locator('.member-email').bounding_box();meta=member.locator('.member-meta').bounding_box()
  assert abs(name['x']-email['x'])<1 and abs(name['x']-meta['x'])<1
  assert email['y']>=name['y']+name['height'] and meta['y']>=email['y']+email['height']
  member.locator('summary').click();fit()
  for action in ['admin:posts','admin:fuel','admin:fleet','admin:docs','admin:settings','admin:traffic','admin:audit']:
   if width<=680:act(q,'admin:overview')
   act(q,action);fit()
  q.close()
 print('Largeurs 320–1280 px : pages, formulaires, longues identités et alignements',flush=True)
 assert not errors,errors
 print('PASS — parcours Chromium et contrôles adaptatifs, aucune exception JS. Données fictives, pas de réseau ni PWA physique.',flush=True)
 browser.close()
