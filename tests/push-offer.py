"""Simulated devices. No real network requests or permission prompts."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
fixtures=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {demoApi} from './assets/apam-v4/demo.js';import {guidesFor} from './server/guides.js';console.log(JSON.stringify({g_president:guidesFor('president'),g_admin2:guidesFor('admin2'),g_admin:guidesFor('admin'),me:await demoApi('me'),data:await demoApi('data'),admin:await demoApi('admin')}))"""]))
def fixture(name):return {**fixtures['me'],'data':fixtures['data']} if name=='start' else fixtures.get(name,{})
origin='https://apam-v4-preview.pages.dev'
def route(r):
 name=r.request.url[len(origin)+1:].split('?')[0]
 if not r.request.url.startswith(origin+'/'):return r.abort()
 if name=='api/v4/push/subscribe':
  calls.append(r.request.post_data_json)
  return r.fulfill(json={'ok':True})
 if name=='api/v4/push/state':return r.fulfill(json={'enabled':action=='existing','publicKey':'AAAA','news':False,'fleet':True})
 if name=='api/v4/guide':return r.fulfill(json=fixtures['g_'+fixtures['me']['user']['role']])
 if name.startswith('api/v4/'):return r.fulfill(json=fixture(name[7:]))
 if name in ('mon-compte.html','assets/apam-v4/app.js','assets/apam-v4/app.css','assets/apam-v4/icons.js','release.json'):return r.fulfill(path=Path(name))
 return r.abort()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('APAM_CHROMIUM'),args=['--no-sandbox'])
 for role,action in [('member','later'),('member','accept'),('admin','accept'),('admin','existing'),('president','accept'),('admin2','accept'),('member','denied'),('president','link')]:
  fixtures['me']['user']['role']=role
  page=b.new_page(viewport={'width':320,'height':680},is_mobile=True,has_touch=True)
  page.set_default_timeout(3000)
  page.route('**/*',route)
  calls=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""
  const reg={active:true,pushManager:{getSubscription:async()=>EXISTING,subscribe:async()=>({toJSON:()=>({endpoint:'fake'})})},addEventListener(){}};
  Object.defineProperty(navigator,'serviceWorker',{value:{ready:Promise.resolve(reg),register:async()=>reg,addEventListener(){},getRegistration:async()=>reg}});
  window.PushManager=class {};
  window.permissionsCalled=0;
  window.Notification={permission:'STATE',requestPermission:async()=>{if(!navigator.userActivation.isActive)throw Error('missing user gesture');window.permissionsCalled++;return 'granted'}};
  """.replace('EXISTING',"({options:{applicationServerKey:new Uint8Array(3).buffer},toJSON:()=>({endpoint:'known'})})" if action=='existing' else 'null').replace('STATE','granted' if action=='existing' else 'denied' if action=='denied' else 'default'))
  page.goto(origin+'/mon-compte.html'+('#members' if action=='link' else ''))
  page.wait_for_selector('#main')
  assert page.evaluate('permissionsCalled')==0
  if action in ['denied','link']:
   page.wait_for_load_state('networkidle')
   assert not page.locator('dialog').count()
   if action=='link':assert page.locator('h1').inner_text()=='Membres'
  else:
   dialog=page.locator('dialog')
   dialog.wait_for()
   if role!='member':
    # Le guide du rôle passe avant la question sur les notifications.
    assert 'Bienvenue' in dialog.inner_text() and page.locator('dialog').count()==1
    if role!='admin2':dialog.get_by_text('Plus tard').click()
    else:
     dialog.get_by_text('Ouvrir mon guide').click()
     page.locator('.guide-topic').first.wait_for()
     assert not page.locator('dialog').count()
     page.locator('[data-action=home]').first.click()
    dialog=page.locator('dialog:not(.welcome)')
    dialog.wait_for()
   assert ('écran verrouillé' in dialog.inner_text())==(role in ['admin','admin2','president'])
   assert dialog.evaluate('d=>d.scrollWidth<=d.clientWidth')
   if action=='later':
    dialog.get_by_text('Plus tard').click()
    page.reload(wait_until='networkidle')
    assert not calls and not page.locator('dialog').count()
   else:
    dialog.locator('.primary').click()
    page.get_by_text('Notifications activées sur cet appareil.',exact=True).wait_for()
    assert page.evaluate('permissionsCalled')==(0 if action=='existing' else 1)
    if action=='existing':assert calls[0]['news']==False and calls[0]['fleet']==True
    assert len(calls)==1 and calls[0]['registration']==(role in ['admin','admin2','president'])
  assert not errors,errors
  page.close()
  print(role,action,'OK')
 b.close()
