"""Local browser test of the fixed historical shortcut; no request to the live backend."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
os.chdir('dist-public')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
target='https://apam-v4-production.pages.dev/mon-compte.html'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 context=browser.new_context(reduced_motion='reduce',locale='fr-FR')
 context.route(target,lambda route:route.fulfill(status=200,content_type='text/html',body='<h1>Login mock</h1>'))
 page=context.new_page()
 page.goto(url+'/mon-compte.html?old=true#account')
 page.wait_for_url(target)
 assert page.get_by_text('Login mock').is_visible()
 page.goto(url+'/install.html')
 assert page.locator('a#open-app').get_attribute('href')==target
 assert page.locator('#install-action').count()==0
 browser.close()
server.shutdown()
print('Redirection historique et installation sur la bonne origine OK')
