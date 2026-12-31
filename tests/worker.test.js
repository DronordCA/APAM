import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
const src=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');const release=JSON.parse(fs.readFileSync(new URL('../release.json',import.meta.url))).release;const handlers={};const deleted=[],added=[];let claimed=false,skipped=false,legacy=false;const context={URL,Request,Response,self:{location:{origin:'https://apam.example'},addEventListener:(n,fn)=>handlers[n]=fn,clients:{claim:async()=>{claimed=true}},skipWaiting:async()=>{skipped=true}},caches:{keys:async()=>[...(legacy?['apam-cache-v10']:[]),'apam-v4-old','unrelated','apam-v4-'+release],delete:async k=>deleted.push(k),open:async()=>({addAll:async r=>added.push(...r.map(x=>x.url)),match:async()=>null}),match:async()=>null},fetch:async()=>new Response('network')};
// Request requires absolute URL in Node, unlike browsers; use equivalent constructor for test.
context.Request=function(u,o){return new Request(new URL(u,context.self.location.origin),o)};vm.runInNewContext(src,context);
const event=async(name,props={})=>{let p;handlers[name]({...props,waitUntil:x=>p=x});await p};
test('Worker précharge shell versionné, conserve scope et attend activation',async()=>{await event('install');assert.equal(added.length,4);assert(added.some(u=>u.endsWith('/mon-compte.html')));assert(added.filter(u=>u.includes('/assets/')).every(u=>u.endsWith(release)));assert.equal(skipped,false);await event('message',{data:{type:'SKIP_WAITING'}});assert.equal(skipped,true)});
test('Migration du worker historique : activation immédiate après préchargement',async()=>{legacy=true;skipped=false;await event('install');assert.equal(skipped,true)});
test('Activation supprime uniquement les anciens caches APAM',async()=>{await event('activate');assert.deepEqual(deleted,['apam-cache-v10','apam-v4-old']);assert.equal(claimed,true)});
test('API, release.json, requêtes POST et sites externes jamais interceptés',()=>{for(const [url,method] of [['https://apam.example/api/v4/data','GET'],['https://apam.example/api/v4/document/a','GET'],['https://apam.example/release.json?check=1','GET'],['https://apam.example/mon-compte.html','POST'],['https://openflyers.com/apam/','GET']]){let intercepted=false;handlers.fetch({request:new Request(url,{method}),respondWith:()=>intercepted=true});assert.equal(intercepted,false)}});
test('APAM Test : message générique et destination interne imposée',async()=>{
 const shown=[],opened=[];
 context.self.registration={showNotification:(title,options)=>shown.push({title,...options})};
 context.self.clients.openWindow=url=>opened.push(url);
 const e={data:{json:()=>({kind:'fleet',text:'Donnée privée',url:'https://example.org'})},waitUntil:()=>{}};
 handlers.push(e);assert.equal(shown.length,0);
 context.self.location.origin='https://apam-v4-preview.pages.dev';
 handlers.push(e);assert.equal(shown.length,1);assert.doesNotMatch(JSON.stringify(shown),/privée|example.org/);
 handlers.notificationclick({notification:{...shown[0],close(){}},waitUntil:()=>{}});
 assert.deepEqual(opened,['/mon-compte.html#fleet']);
 context.self.location.origin='https://aeroclubapam.fr';handlers.push(e);assert.equal(shown[1].title,'APAM');
 context.self.location.origin='https://apam-v4-production.pages.dev';handlers.push(e);assert.equal(shown[2].title,'APAM');
});
test('Inscription avec nom déclaré, sans URL externe ni e-mail, ouvre la gestion des membres',()=>{
 const shown=[],opened=[];
 context.self.location.origin='https://apam-v4-preview.pages.dev';
 context.self.registration={showNotification:(title,options)=>shown.push(options)};
 context.self.clients.openWindow=url=>opened.push(url);
 for(const applicant of ['Alex Dupont','alex@example.invalid']){
  handlers.push({data:{json:()=>({kind:'registration',applicant,url:'https://example.invalid'})},waitUntil(){}});
 }
 assert.match(shown[0].body,/Alex Dupont a demandé/);
 assert.doesNotMatch(JSON.stringify(shown),/example.invalid/);
 handlers.notificationclick({notification:{...shown[0],close(){}},waitUntil(){}});
 assert.deepEqual(opened,['/mon-compte.html#members']);
});
