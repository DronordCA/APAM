import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {onRequest} from '../functions/mon-compte.html.js';
const shell=fs.readFileSync(new URL('../mon-compte.html',import.meta.url),'utf8');
for(const hostname of ['aeroclubapam.fr','www.aeroclubapam.fr','apam-v4-production.pages.dev','apam-v4-preview.pages.dev']){
 test('Raccourci historique : réponse 200 sans changement d’origine ni chemin ('+hostname+')',async()=>{
  const origin='https://'+hostname;
  const request=new Request(origin+'/mon-compte.html?_v=old',{headers:{Cookie:'private'}});
  const response=await onRequest({request,env:{ASSETS:{fetch:async r=>{
   assert.equal(r.url,origin+'/assets/apam-v4/shell.txt');
   assert.equal(r.headers.get('Cookie'),null);
   assert.equal(r.redirect,'error');
   return new Response(shell,{status:200});
  }}}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Location'),null);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  assert.equal(response.headers.get('X-Robots-Tag'),'noindex');
  const html=await response.text();
  assert.match(html,/\/assets\/apam-v4\/app\.js\?v=/);
  assert.doesNotMatch(html,/pause-v4\.js|<script>const APP_VERSION/);
 });
}
test('Raccourci historique : refus des redirections et des pages incorrectes',async()=>{
 const request=new Request('https://aeroclubapam.fr/mon-compte.html');
 for(const asset of [new Response('',{status:302,headers:{Location:'https://apam-v4-production.pages.dev/mon-compte.html'}}),new Response('<html>ancien pont</html>')]){
  const response=await onRequest({request,env:{ASSETS:{fetch:async()=>asset}}});
  assert.equal(response.status,503);
  assert.equal(response.headers.get('Location'),null);
 }
});
