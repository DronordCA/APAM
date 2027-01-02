"""Synthetic sign-up, verification, approval and revoked session. No network."""
import os
from playwright.sync_api import sync_playwright
origin='https://apam-v4-preview.pages.dev'
address='test@example.invalid'
calls=[]
errors=[]
member=dict(name='Essai',email=address,uid='test',state='pending',role='member')
state='new'
empty=dict(aircraft=[],tank=dict(stock_ml=None),posts=[],fuel=[],contacts=[])
def intercept(r):
 if not r.request.url.startswith(origin+'/'):return r.abort()
 path=r.request.url[len(origin)+1:].split('?')[0]
 if path in ('mon-compte.html','release.json','assets/apam-v4/app.js','assets/apam-v4/app.css','assets/apam-v4/icons.js'):return r.fulfill(path=path)
 if not path.startswith('api/v4/'):return r.abort()
 endpoint=path[7:]
 calls.append(endpoint)
 if endpoint in ('me','start'):
  if state in ('pending','active'):return r.fulfill(json={'user':member,'data':empty if state=='active' else None})
  return r.fulfill(status=401,json={'error':'Session expirée.'})
 if endpoint=='data':return r.fulfill(json=empty)
 if endpoint=='register':return r.fulfill(json=dict(message='Demande acceptée par Firebase.',verificationSent=True,retryAfter=60))
 if endpoint=='login':
  if state=='new':return r.fulfill(status=403,json=dict(code='verify_required',error='Adresse à vérifier.'))
  return r.fulfill(json={'user':member})
 return r.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('APAM_CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':780},service_workers='block')
 p.route('**/*',intercept)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(12000)
 p.add_init_script("Object.defineProperty(Notification,'permission',{value:'denied'})")
 p.goto(origin+'/mon-compte.html')
 def act(k):p.locator('[data-action="'+k+'"]').first.click()
 def submit():
  assert p.input_value('[name=email]')==address
  p.fill('[name=password]','synthetic-only')
  p.click('button[type=submit]')
 def fits():assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.fill('[name=email]',address)
 act('login:register')
 p.fill('[name=first]','Camille');p.fill('[name=last]','Essai')
 submit()
 p.locator('dialog').get_by_text('Annuler').click()
 assert 'register' not in calls
 submit()
 p.locator('dialog').get_by_text('Confirmer').click()
 p.get_by_text('Demande acceptée par Firebase.').wait_for()
 fits()
 assert p.locator('[data-wait]').is_disabled()
 act('login:login')
 submit()
 p.get_by_text('Adresse à vérifier.',exact=True).wait_for()
 assert calls.count('register')==1 and 'resend' not in calls
 state='pending'
 act('login:login')
 submit()
 p.get_by_text('Compte en attente').wait_for()
 fits()
 state='expired'
 act('reload')
 p.get_by_text('Reconnecte-toi pour vérifier',exact=False).wait_for()
 state='active'
 member.update(state='active',approvedAt='2027-01-01T00:00:00Z')
 submit()
 act('account')
 p.get_by_text('Inscription validée par le bureau',exact=False).wait_for()
 fits()
 assert not errors,errors
 print('OK registration verification approval 320px')
 b.close()
