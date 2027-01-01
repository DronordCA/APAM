"""Exercise real app + API against a synthetic in-memory ledger. No live endpoints."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
server=subprocess.Popen(['node','tests/club-fixture.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
origin='https://apam-v4-preview.pages.dev'
errors=[]
def intercept(r):
 req=r.request
 if not req.url.startswith(origin+'/'):return r.abort()
 name=req.url[len(origin)+1:]
 if name.startswith('api/v4/'):
  server.stdin.write(json.dumps([name[7:],req.post_data_json if req.post_data else None])+'\n')
  server.stdin.flush()
  res=json.loads(server.stdout.readline())
  if res['status']>=400:errors.append((name,res))
  return r.fulfill(status=res['status'],json=res['body'])
 name=name.split('?')[0]
 if name in ('mon-compte.html','release.json','assets/apam-v4/app.js','assets/apam-v4/app.css','assets/apam-v4/icons.js'):return r.fulfill(path=Path(name))
 return r.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('APAM_CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},service_workers='block')
 p.set_default_timeout(12000)
 p.route('**/*',intercept);p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("Object.defineProperty(Notification,'permission',{value:'denied'})")
 def act(a):
  p.locator('[data-action="'+a+'"]:visible').first.click()
  p.wait_for_function('document.querySelector("#app").getAttribute("aria-busy")!=="true"')
 def fit():
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.locator('h1').first.inner_text()
 def shot(n):
  if os.getenv('QA_SHOTS'):p.screenshot(path='/tmp/'+n+'.png')
 p.goto(origin+'/mon-compte.html')
 reading=p.locator('.tank-reading')
 reading.wait_for()
 for w in (320,375,390,430,768,1440):
  p.set_viewport_size(dict(width=w,height=900))
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
  assert reading.evaluate('el=>el.scrollWidth<=el.clientWidth && el.offsetHeight<parseFloat(getComputedStyle(el).lineHeight)*1.5 && el.innerText.replace(/\\s/g,"")==="1522,875L"'),reading.inner_text()
  if w==375:shot('stock421')
 p.set_viewport_size(dict(width=390,height=844))
 act('news');act('compose')
 p.fill('[name=title]','Sortie du club');p.fill('[name=body]','Retrouvons-nous au hangar.')
 p.get_by_text('Ajouter un événement').click();p.fill('[name=event_at]','2030-06-10T16:30')
 p.get_by_text('Ajouter un sondage').click()
 for key,value in [('question','Où déjeuner ?'),('choice1','Au club'),('choice2','À la campagne')]:p.fill('[name='+key+']',value)
 p.reload();act('news');act('compose')
 assert p.input_value('[name=choice2]')=='À la campagne'
 assert p.input_value('[name=title]')=='Sortie du club'
 p.click('[data-form=post] button[type=submit]')
 p.get_by_text('Je participe',exact=True).click()
 p.get_by_text('Annuler ma participation',exact=True).wait_for()
 p.get_by_text('Au club',exact=True).click()
 p.wait_for_selector('.ballot button[aria-pressed=true]')
 fit();shot('vote42')
 heart=p.locator('[data-action^="like:"]').first
 heart.click()
 p.wait_for_function('document.querySelector("#app").getAttribute("aria-busy")!=="true"')
 p.locator('.like-count').first.click()
 p.locator('dialog li').filter(has_text='admin').wait_for()
 fit();shot('names421')
 p.get_by_role('button',name='Fermer',exact=True).click()
 assert heart.get_attribute('aria-pressed')=='true'
 heart.click()
 p.wait_for_function('document.querySelector("#app").getAttribute("aria-busy")!=="true"')
 p.locator('.like-count').first.click()
 p.get_by_text('Personne n’a encore aimé cette publication.').wait_for()
 p.keyboard.press('Escape')
 act('compose');assert p.input_value('[name=title]')==''
 act('cancel-compose');act('account');act('changes');act('back');act('admin:diagnostic')
 p.get_by_text('Lecture réussie').wait_for();fit();shot('diag42')
 act('admin:overview');act('admin:report')
 p.get_by_text('F-GHKE',exact=True).wait_for()
 p.get_by_text('Modifier le seuil').click()
 p.fill('[data-form=threshold] input','1600');p.click('[data-form=threshold] button')
 p.get_by_text('Seuil de stock atteint',exact=False).wait_for()
 for w in (320,390,768,1024,1440):
  p.set_viewport_size(dict(width=w,height=960));fit()
 shot('dash42')
 p.fill('[name=month]','2024-01')
 p.get_by_text('janvier 2024',exact=True).wait_for()
 act('admin:traffic');p.get_by_text('Historique mensuel').wait_for()
 assert not errors,errors
 print('OK drafts / poll / RSVP / diagnostics / dashboard / archive')
 b.close()
server.terminate()
