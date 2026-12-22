const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync('dist-public/'+p,'utf8'), release=JSON.parse(read('release.json'));
const listeners={},purged=[],navigated=[],origin='https://aeroclubapam.fr',removed=[],files=[];
const env={
 self:{location:{origin},addEventListener:(n,f)=>listeners[n]=f,skipWaiting(){},clients:{claim(){},matchAll(){return ['/','/mon-compte.html?old=1','/admin.html#tool','/contact.html'].map(path=>({url:origin+path,navigate:p=>{navigated.push(p);return new Promise(()=>{})}}))}}},
 caches:{open:()=>({addAll:requests=>files.push(...requests.map(r=>r.url))}),keys:()=>['apam-cache-v10','other','apam-v4-'+release.release],delete:key=>purged.push(key),match:p=>p},
 URL,Response,Request:function(path,options){return new Request(origin+path,options)},fetch:async()=>{throw Error('Offline')}
};
const trigger=(name,args={})=>{let result;listeners[name]({...args,waitUntil:p=>result=p,respondWith:p=>result=p});return result};
(async()=>{
 vm.runInNewContext(read('sw.js'),env);
 await trigger('install');assert.equal(files.length,3);
 await Promise.race([trigger('activate'),new Promise((_,reject)=>setTimeout(()=>reject(Error('activation blocked')),800))]);assert.deepEqual(purged,['apam-cache-v10']);assert.deepEqual(navigated,Array(2).fill('/mon-compte.html?_v='+release.release));
 for(const path of ['/mon-compte.html','/admin.html','/presidence.html','/mon-compte','/connexion-membres-password.html']){
  assert.equal(await trigger('fetch',{request:{url:origin+path,method:'GET',mode:'navigate'}}),'/mon-compte.html')
 }
 for(const path of ['/api/v4/me','/api/v4/register','/api/v4/login','/api/v4/admin','/api/v4/data']){
  for(const method of ['GET','POST'])assert.equal((await trigger('fetch',{request:{url:origin+path,method}})).status,503)
 }
 assert.equal(trigger('fetch',{request:{url:'https://openflyers.com/apam/',method:'GET'}}),undefined);
 assert.equal(trigger('fetch',{request:{url:origin+'/release.json',method:'GET'}}),undefined);
 let click,destination;
 const button={hidden:true,addEventListener:(_,cb)=>click=cb},notice={},storage={removeItem:k=>removed.push(k)};
 const ctx={window:{sessionStorage:storage,localStorage:storage},document:{querySelector:k=>k==='#refresh'?button:notice},navigator:{},location:{replace:k=>destination=k},AbortController,setTimeout,clearTimeout,fetch:async()=>Response.json(release)};
 const el=(id='')=>({id,dataset:{},textContent:id,focus(){},querySelector(){return el()},addEventListener(k,f){this[k]=f},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},classList:{toggle(){}}});
 const screens=['home','news','club','account'].map(el);
 const tabs=screens.map(s=>({...el(s.id),dataset:{action:s.id}}));
 const bySelector={'#refresh':button,'#status':notice,'#home':screens[0]};
 ctx.document.querySelector=k=>bySelector[k]??=el();
 ctx.document.querySelectorAll=k=>k==='.screen'?screens:k==='.tabbar button'?tabs:[];
 ctx.document.addEventListener=()=>{};
 ctx.document.documentElement=el();
 ctx.window.addEventListener=(name,cb)=>ctx.window[name]=cb;
 ctx.window.scrollTo=()=>{};
 ctx.matchMedia=()=>({matches:false});
 ctx.location.hash='';
 ctx.localStorage={getItem:()=>null,setItem:(key,value)=>{ctx.saved=value}};
 vm.runInNewContext(read('assets/pause-v4.js'),ctx);
 assert.equal(screens[0].hidden,false);
 for(const tab of tabs){
  tab.click();ctx.window.hashchange();
  assert.deepEqual(screens.filter(s=>!s.hidden).map(s=>s.id),[tab.dataset.action]);
  assert.deepEqual(tabs.filter(t=>t['aria-current']),[tab]);
 }
 ctx.location.hash='#admin';ctx.window.hashchange();assert.equal(screens[0].hidden,false);
 bySelector['#theme'].value='dark';bySelector['#theme'].change();
 assert.equal(ctx.document.documentElement.dataset.theme,'dark');assert.equal(ctx.saved,'dark');
 assert.ok(!button.hidden&&removed.includes('apam_pin')&&!removed.includes('apam_carburant'));
 await click();assert.match(notice.textContent,/à jour/);
 ctx.fetch=async()=>Response.json({release:'nouvelle'});await click();assert.equal(destination,'/mon-compte.html?_v=nouvelle');
 ctx.fetch=async()=>{throw Error('offline')};await click();assert.match(notice.textContent,/impossible/);assert.equal(button.disabled,false);
 console.log('Navigation, thème, installation, reprise des anciens écrans, cache, 10 refus API simulés et mise à jour OK');
})().catch(e=>{console.error(e);process.exitCode=1});
