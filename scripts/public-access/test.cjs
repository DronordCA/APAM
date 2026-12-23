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
 let destination,onlineHandler;
 const storage={removeItem:k=>removed.push(k)},notice={};
 const ctx={window:{sessionStorage:storage,localStorage:storage,addEventListener:(name,cb)=>{if(name==='online')onlineHandler=cb}},document:{querySelector:k=>notice},navigator:{onLine:true},location:{replace:k=>destination=k,search:'?secret=never-forward',hash:'#admin'}};
 vm.runInNewContext(read('assets/pause-v4.js'),ctx);
 assert.equal(destination,'https://apam-v4-production.pages.dev/mon-compte.html');
 assert.ok(removed.includes('apam_pin')&&!removed.includes('apam_carburant'));
 destination=undefined;ctx.navigator.onLine=false;
 vm.runInNewContext(read('assets/pause-v4.js'),{...ctx});assert.equal(destination,undefined);assert.match(notice.textContent,/Internet/);
 ctx.navigator.onLine=true;onlineHandler();assert.equal(destination,'https://apam-v4-production.pages.dev/mon-compte.html');
 console.log('Redirection directe, hors ligne, conservation carburant, 10 refus API et reprise du raccourci OK');
})().catch(e=>{console.error(e);process.exitCode=1});
