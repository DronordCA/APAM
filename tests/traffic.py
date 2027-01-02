"""Browser checks with intercepted requests only, fictional records."""
import json, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
fixtures=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {demoApi} from './assets/apam-v4/demo.js';console.log(JSON.stringify({me:await demoApi('me'),data:await demoApi('data'),admin:await demoApi('admin')}))"""]))
def fixture(name):return {**fixtures['me'],'data':fixtures['data']} if name=='start' else fixtures.get(name,{})
days=['2026-12-%02d'%i for i in range(1,31)]
fixtures['traffic']={'days':days,'rows':[dict(day=days[i],page='index',views=i+1) for i in range(30)]+[dict(day=days[-1],page='contact',views=5)]}
origin='https://apam-v4-preview.pages.dev'
views=[];errors=[]
def intercept(route):
 req=route.request
 if not req.url.startswith(origin+'/'):return route.abort()
 name=req.url[len(origin)+1:].split('?')[0]
 if name=='api/v4/public/view':
  views.append((req.headers,req.post_data))
  return route.fulfill(json={'ok':True})
 if name.startswith('api/v4/'):
  return route.fulfill(json=fixture(name[7:]))
 if name.startswith('contact'):
  return route.fulfill(content_type='text/html',body='<script src="/assets/views.js"></script>')
 if name=='mon-compte.html' or name in ('assets/views.js','assets/apam-v4/app.js','assets/apam-v4/icons.js','assets/apam-v4/app.css','release.json'):
  return route.fulfill(path=Path(name))
 return route.abort()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('APAM_CHROMIUM'),args=['--no-sandbox'])
 ctx=b.new_context(service_workers='block',viewport={'width':1440,'height':900})
 ctx.route('**/*',intercept)
 ctx.add_init_script("""localStorage.setItem('apam:guide:v2:demo-user:admin','read');localStorage.setItem('apam:guide:v2:other:admin','read')""")
 ctx.add_cookies([dict(name='fixture',value='test',url=origin)])
 page=ctx.new_page();page.set_default_timeout(4000)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin+'/contact.html?private=test')
 page.wait_for_load_state('networkidle')
 assert len(views)==1
 h,body=views[0]
 assert h.get('origin')==origin and 'referer' not in h and 'cookie' not in h and json.loads(body)=={'page':'contact'},views
 page.goto(origin+'/mon-compte.html')
 for a in ['side:admin:traffic']:page.locator('[data-action="'+a+'"]:visible').first.click()
 page.wait_for_selector('[data-chart=views] .bar')
 assert [page.locator('[data-views]').inner_text(),*page.locator('.tiles .number').all_inner_texts()]==['470','35','194']
 for w in [1440,1024,768,430,390,375,320]:
  page.set_viewport_size({'width':w,'height':800})
  page.emulate_media(color_scheme='dark' if w%3 else 'light')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  page.wait_for_timeout(150);plot=page.locator('[data-chart=views] svg').bounding_box();card=page.locator('[data-chart=views]').bounding_box()
  assert abs(plot['width']-card['width'])<2,w
  if w==390:page.screenshot(path='/tmp/traffic390.png')
 assert not errors,errors
 print('OK stats, origine, cookies exclus, cumul et affichage 320–1440')
 page.route('**/app.js*',lambda route:route.abort())
 page.goto(origin+'/mon-compte.html')
 retry=page.get_by_role('link',name='Réessayer')
 retry.wait_for(state='visible',timeout=11000)
 page.unroute('**/app.js*')
 retry.click()
 page.wait_for_selector('[data-action=account]')
 print('OK retour au compte après échec simulé du module')
 b.close()
