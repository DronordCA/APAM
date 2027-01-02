"""Chromium, real worker and IndexedDB, loopback only. No APAM account."""
import json, os, threading, subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
fixtures=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {demoApi} from './assets/apam-v4/demo.js';console.log(JSON.stringify({me:await demoApi('me'),data:await demoApi('data')}))"""]))
def fixture(name):return {**fixtures['me'],'data':fixtures['data']} if name=='start' else fixtures.get(name,{})
attempts=[];posts=[]
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def reply(self,body):
  self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(body).encode())
 def do_GET(self):
  if self.path.startswith('/api/v4/'):return self.reply(fixture(self.path.split('/')[-1]))
  if self.path.startswith('/release.json'):return self.reply({'release':'future'})
  super().do_GET()
 def do_POST(self):
  if self.path=='/api/v4/post':
   posts.append(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
   return self.reply({'ok':True})
  if self.path=='/api/v4/fuel/pending':return self.reply({'ok':True})
  assert self.path=='/api/v4/fuel'
  b=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  attempts.append(b)
  if len(attempts)==1:return
  self.reply({'ok':True,'id':b['id']})
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('APAM_CHROMIUM'),args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True)
 ctx.set_default_timeout(5000)
 ctx.add_init_script("""localStorage.setItem('apam:guide:v2:demo-user:admin','read');localStorage.setItem('apam:guide:v2:other:admin','read')""")
 url='http://127.0.0.1:%d/mon-compte.html'%server.server_port
 def start():
  pg=ctx.new_page();pg.on('pageerror',lambda e:print(str(e)));pg.goto(url);return pg
 page=start()
 page.wait_for_function('!!navigator.serviceWorker.controller')
 page.click('.has-update[data-action=account]')
 page.wait_for_selector('.has-update[data-action=update]')
 assert not page.locator('.offline [data-action=update]').count()
 page.click('[data-action=home]');page.click('[data-action=fuel]')
 assert page.locator('[name=reg]').input_value()==''
 assert not page.locator('[name=reg]').evaluate('(e)=>e.checkValidity()')
 ctx.set_offline(True)
 def add():
  page.select_option('[name=reg]',index=1);page.fill('[name=litres]','1.001');page.click('[data-form=fuel] button');page.click('dialog [value=yes]')
 add();page.wait_for_selector('[data-action=fuel-sync]')
 page.close();page=start();page.wait_for_selector('[data-action=fuel-sync]')
 assert '1,001' in page.inner_text('body')
 add();page.get_by_text('Une ligne identique',exact=False).wait_for()
 fixtures['me']['user']['uid']='other'
 ctx.set_offline(False)
 page.wait_for_selector('[data-action=fuel]');page.click('[data-action=fuel]')
 assert not attempts and not page.locator('[data-action=fuel-sync]').count()
 fixtures['me']['user']['uid']='demo-user'
 page.reload();page.click('[data-action=fuel]');page.wait_for_selector('[data-action=fuel-sync]')
 page.click('[data-action=fuel-sync]');page.wait_for_selector('[data-action=fuel-sync]',state='detached')
 assert len(attempts)==2 and attempts[0]==attempts[1] and attempts[0]['litres']==1.001
 print('OK offline cold restart, duplicates, uid isolation, retry after lost response, dots')
 page.click('[data-action=news]');page.click('[data-action=compose]')
 page.fill('[name=title]','Réunion');page.fill('[name=body]','Essai sans réseau')
 ctx.set_offline(True);page.wait_for_function('!navigator.onLine')
 page.click('form[data-form=post] button.primary')
 page.get_by_text('Ton texte est conservé',exact=False).wait_for()
 assert not posts
 ctx.set_offline(False);page.wait_for_function('navigator.onLine')
 page.click('form[data-form=post] button.primary')
 page.get_by_text('Actualité publiée.',exact=True).wait_for()
 assert len(posts)==1 and posts[0]['body']=='Essai sans réseau'
 print('OK brouillon conservé et publié une seule fois après reconnexion')
 browser.close()
server.shutdown()
