"""Essais locaux sur le résultat de build.py avec Chromium et Playwright."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
os.chdir('dist-public')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 context=browser.new_context(reduced_motion='reduce',locale='fr-FR')
 page=context.new_page()
 errors=[]
 page.on('pageerror',lambda err: errors.append(str(err)))
 page.goto(url+'/mon-compte.html')
 page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 page.wait_for_function('navigator.serviceWorker.controller !== null')
 page.wait_for_selector('.tabbar button.active')
 for width in (320,360,390,430,768,821,1024,1366):
  page.set_viewport_size(dict(width=width,height=800))
  for tab in ['home','club','news','account']:
   page.locator('[data-action="'+tab+'"]').click()
   page.wait_for_selector('#'+tab)
   assert page.locator('[aria-current=page]').count()==1
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(tab,width)
   assert not page.evaluate('[...document.querySelectorAll(".tabbar button,.fill,.row-meta")].some(b=>b.scrollWidth>b.clientWidth+1&&b.clientWidth>0)'),(tab,width)
   if width==390:page.screenshot(path='/tmp/apam-'+tab+'.png')
  page.locator('#theme').select_option('dark')
  assert page.locator('html').get_attribute('data-theme')=='dark'
  page.locator('#theme').select_option('light')
  page.locator('#refresh').click()
  page.get_by_text('L’application est à jour.').wait_for()
  page.goto(url+'/index.html')
  page.wait_for_selector('.field-radio')
  assert page.evaluate("""()=>{let r=document.querySelector('.field-radio').getBoundingClientRect(),a=document.querySelector('.hero-actions a:last-child').getBoundingClientRect();return r.right<=innerWidth && (r.top>=a.bottom || r.left>=a.right)}"""),width
  if width==390 or width==1366:page.screenshot(path='/tmp/terrain-'+str(width)+'.png')
  page.goto(url+'/mon-compte.html')
 page.locator('a[href="#club"]').click()
 page.locator('#club').wait_for()
 page.go_back()
 page.locator('#home').wait_for()
 context.set_offline(True)
 page.reload()
 page.locator('.tabbar button.active').wait_for()
 page.locator('[data-action=account]').click()
 page.locator('#refresh').click()
 page.get_by_text('Vérification impossible.',exact=False).wait_for()
 assert page.evaluate('fetch("/api/v4/me").then(r=>r.status)')==503
 assert not errors,errors
 print('8 largeurs, 4 onglets, navigation, thèmes, mises à jour, hors ligne et fermeture API OK')
 browser.close()
server.shutdown()
