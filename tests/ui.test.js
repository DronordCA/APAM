import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {demoApi,demoRole} from '../assets/apam-v4/demo.js';

// Run the real UI functions without the startup network/service worker.
// Layout geometry remains covered separately by tests/browser.py.
const source=fs.readFileSync(new URL('../assets/apam-v4/app.js',import.meta.url),'utf8')
 .replace(/^import .*?;\n/,'')
 .replace(/const demo=\[.*?;\nconst demoModule=.*?;\n/s,'const demo=false;\nconst demoModule=null;\n')
 .split("if(!demo&&'serviceWorker'in navigator)")[0];
function harness(){
 const attrs=new Map(),controlAttrs=new Map(),count={textContent:'12'};
 const button={dataset:{action:'like:test-post'},classList:{toggle:(name,value)=>{button[name]=value}},setAttribute:(k,v)=>controlAttrs.set(k,v),removeAttribute:k=>controlAttrs.delete(k),querySelector:()=>count};
 const app={setAttribute:(k,v)=>attrs.set(k,v),querySelectorAll:()=>[button],addEventListener:()=>{}};
 const context=vm.createContext({document:{querySelector:()=>app,documentElement:{dataset:{}},addEventListener:()=>{}},localStorage:{getItem:()=>null,setItem:()=>{}},I:()=>'<svg aria-hidden="true"></svg>',events:[],button,console,Intl,Date,URLSearchParams});
 vm.runInContext(source,context);
 vm.runInContext("let p={id:'test-post',likes:12,liked:0};toast=(message,kind)=>events.push(['toast',message,kind]);render=()=>events.push(['render']);load=async()=>events.push(['load']);",context);
 return {run:s=>vm.runInContext(s,context),context,attrs,controlAttrs,count,button};
}
test('Un J’aime est instantané, une seule écriture, sans rechargement ni confirmation',async()=>{
 const h=harness();
 const pending=h.run("let finish;api=(path,body)=>{events.push([path,body]);return new Promise(resolve=>finish=resolve)};task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,13);
 assert.equal(h.button.liked,true);
 assert.equal(h.controlAttrs.get('aria-pressed'),'true');
 assert.equal(h.attrs.get('aria-busy'),'true');
 assert.equal(h.controlAttrs.get('aria-busy'),'true');
 h.run('finish({ok:true})');
 await pending;
 assert.equal(h.attrs.get('aria-busy'),'false');
 assert.equal(h.controlAttrs.has('aria-busy'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['like',{post:'test-post',liked:true}]]);
 await h.run("api=async(path,body)=>events.push([path,body]);task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,12);
 assert.equal(h.controlAttrs.get('aria-pressed'),'false');
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events[1])),['like',{post:'test-post',liked:false}]);
});
test('Un J’aime refusé restaure le compteur et affiche une erreur accessible',async()=>{
 const h=harness();
 await h.run("api=async()=>{throw Error('Réseau indisponible')};task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,12);
 assert.equal(h.button.liked,false);
 assert.equal(h.controlAttrs.get('aria-pressed'),'false');
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['toast','Réseau indisponible','error']]);
 assert.equal(h.run('busy'),false);
});
test('Les commentaires restent silencieux; les opérations métier gardent un accusé spécifique',async()=>{
 const h=harness();
 await h.run("api=async()=>({ok:true});write('comment',{id:'c',post:'p',body:'Merci'})");
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['load'],['render']]);
 h.context.events.length=0;
 await h.run("write('fuel',{litres:25})");
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['load'],['render'],['toast','Mouvement enregistré.','success']]);
});
test('Identités membres sur des lignes distinctes, longues valeurs échappées, droits conservés',async()=>{
 const h=harness();demoRole('admin');
 h.context.fixture=await demoApi('data');h.context.adminFixture=await demoApi('admin');h.context.current=await demoApi('me');
 h.context.adminFixture.members.push({uid:'long-member',name:'Prénom très long <Nom>',email:'adresse-tres-longue-sans-espace@example.invalid',state:'active',role:'instructor'});
 const html=h.run("user=current.user;data=fixture;adminData=adminFixture;adminTab='members';admin()");
 assert.match(html,/class="member-name">Prénom très long &lt;Nom&gt;<\/strong><span class="member-email">adresse-tres-longue-sans-espace@example.invalid<\/span><div class="member-meta"><span class="member-role">Instructeur<\/span><span class="member-state state-active">Actif<\/span>/);
 assert.match(html,/id="f-role-long-member"/);
 assert.match(html,/for="f-role-long-member"/);
 assert.doesNotMatch(html,/data-action="approve:demo-user"/);
 assert.match(html,/data-action="approve:demo-2"/);
});

test('Accueil : la salutation personnalisée est conservée sans modifier les actions',async()=>{
 const h=harness();demoRole('admin');h.context.fixture=await demoApi('data');h.context.current=await demoApi('me');
 const html=h.run("user=current.user;data=fixture;home()");
 assert.match(html,/<h1 class="home-greeting">(Bonjour|Bonsoir) Camille<\/h1>/);
 assert.match(html,/class="eyebrow"/);
 assert.match(html,/https:\/\/openflyers.com\/apam\//);
 assert.match(html,/data-action="fuel"/);
 assert.match(html,/data-action="fleet"/);
});
