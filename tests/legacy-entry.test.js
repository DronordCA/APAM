import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onRequest} from '../functions/mon-compte.html.js';
import shell from '../scripts/generated-shell.js';
for(const hostname of ['aeroclubapam.fr','www.aeroclubapam.fr','apam-v4-production.pages.dev','apam-v4-preview.pages.dev']){
 test('Raccourci historique : réponse 200 locale sans redirection ('+hostname+')',async()=>{
  const request=new Request('https://'+hostname+'/mon-compte.html?_v=old',{headers:{Cookie:'private'}});
  const response=await onRequest({request,env:{ASSETS:{fetch:async()=>{throw Error('Aucun appel ASSETS autorisé')}}}});
  assert.equal(response.status,200);assert.equal(response.headers.get('Location'),null);
  assert.equal(response.headers.get('Cache-Control'),'no-store');assert.equal(response.headers.get('X-Robots-Tag'),'noindex');
  const html=await response.text();
  assert.equal(html,shell.replace(/<script>const APP_VERSION='[^']*';<\/script>/,''));
  assert.match(html,/\/assets\/apam-v4\/(?:[a-f0-9]{16}\/)?app\.js\?v=/);assert.doesNotMatch(html,/pause-v4\.js|<script>const APP_VERSION/);
 });
}
test('Raccourci historique : HEAD sans corps, POST refusé',async()=>{
 const url='https://aeroclubapam.fr/mon-compte.html';
 const head=await onRequest({request:new Request(url,{method:'HEAD'})});assert.equal(head.status,200);assert.equal(await head.text(),'');
 const post=await onRequest({request:new Request(url,{method:'POST'})});assert.equal(post.status,405);
});
