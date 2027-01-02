import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import vm from 'node:vm';import {onRequest} from '../functions/api/v4/[[route]].js';
const sql=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');const db=new DatabaseSync(':memory:');db.exec(sql);
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(stmts){db.exec('BEGIN');try{const r=stmts.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
db.exec("INSERT INTO settings VALUES('environment','preview')");
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'};const origin='https://apam-v4-preview.pages.dev';const token={admin:'a'.repeat(64),member:'b'.repeat(64),admin2:'c'.repeat(64),instructor:'d'.repeat(64),pending:'e'.repeat(64),other:'f'.repeat(64)};for(const [u,t] of Object.entries(token)){const role=u==='pending'||u==='other'?'member':u;db.prepare('INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,?)').run(u,u+'@example.invalid',u,role,u==='pending'?'pending':'active');const h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h,u,Math.floor(Date.now()/1000)+3600)}
const call=async(path,user,b,opts={})=>{const headers={...(user?{Cookie:'__Host-apam_session='+token[user]}:{}),...(b!==undefined?{'Content-Type':'application/json',Origin:origin}:{}),...opts.headers};const r=await onRequest({waitUntil:opts.waitUntil,request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers,body:b===undefined?undefined:JSON.stringify(b)}),env});return {status:r.status,body:await r.json()}};const uuid=()=>crypto.randomUUID();const stock=()=>db.prepare('SELECT stock_ml FROM tank').get().stock_ml;

const last=()=>db.prepare('SELECT * FROM fuel ORDER BY rowid DESC').get();
const worker=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
test('Annulation d’un plein : auteur seul, une fois, registre immuable, rapport net',async()=>{
 await call('fuel','admin',{id:uuid(),kind:'adjustment',litres:1000,note:'Initialisation'});
 const a={id:uuid(),kind:'flight',reg:'F-GHKE',litres:450},b={id:uuid(),kind:'flight',reg:'F-GHKE',litres:40};
 await call('fuel','member',a);await call('fuel','member',b);
 const mine=(await call('data','member')).body.fuel.find(f=>f.id===a.id);
 assert.equal(mine.cancellable,true);assert.equal(mine.mine,undefined);assert.equal(mine.actor,undefined);
 assert.equal((await call('data','other')).body.fuel.find(f=>f.id===a.id).cancellable,false);
 for(const who of ['other','admin'])assert.equal((await call('fuel/cancel',who,{id:a.id})).status,403);
 for(let i=0;i<2;i++)assert.equal((await call('fuel/cancel','member',{id:a.id})).status,200);
 assert.equal(stock(),960000);assert.equal(last().note,'Annulation '+a.id);
 const after=(await call('data','member')).body.fuel.find(f=>f.id===a.id);
 assert.equal(after.cancelled,true);assert.equal(after.cancellable,false);
 assert.equal((await call('fuel/cancel','member',{id:last().id})).status,404);
 const {body}=await call('report','admin');
 assert.deepEqual(body.planes,[{reg:'F-GHKE',ml:40000,n:1}]);assert.equal(body.totals.find(t=>t.kind==='flight').ml,-40000);assert.equal(body.totals.find(t=>t.kind==='adjustment').ml,1000000);
 assert.equal(body.tank.used,40000);assert.equal(body.tank.closing,960000);
 db.prepare("INSERT INTO fuel(id,kind,reg,delta_ml,actor,created_at) VALUES(?,'flight','F-GHKE',-1000,'member','2026-01-01T00:00:00.000Z')").run(b.id.replace(/^./,c=>c==='0'?'1':'0'));
 assert.equal((await call('fuel/cancel','member',{id:b.id.replace(/^./,c=>c==='0'?'1':'0')})).status,409);
});
test('Démarrage en un appel, sans donnée pour un compte en attente ou déconnecté',async()=>{
 const ok=(await call('start','member')).body;
 assert.equal(ok.user.uid,'member');assert.equal(ok.data.aircraft.length,3);
 assert.deepEqual(Object.keys((await call('start','pending')).body.user).includes('uid'),true);
 assert.equal((await call('start','pending')).body.data,null);
 assert.equal((await call('start')).status,401);
});
test('Nom : pas d’usurpation, changement tracé',async()=>{
 assert.equal((await call('profile','member',{name:' ADMIN '})).status,409);
 assert.equal((await call('profile','member',{name:'Àdmin'})).status,409);
 assert.equal((await call('profile','member',{name:'Jean  Pilote'})).status,200);
 assert.equal((await call('admin','admin')).body.audit.find(a=>a.action==='profile.name').detail,'member → Jean Pilote');
});
test('Suppression de compte demandée, visible du bureau, une seule fois',async()=>{
 for(let i=0;i<2;i++)assert.equal((await call('account/delete-request','other',{})).status,200);
 const {members,audit}=(await call('admin','admin2')).body;
 assert.equal(members.find(m=>m.uid==='other').leaving,1);assert.equal(members.find(m=>m.uid==='member').leaving,0);
 assert.equal(audit.filter(a=>a.action==='member.delete-request').length,1);
});
test('Sessions : autres appareils fermés à la demande et après changement de mot de passe',async t=>{
 const now=Math.floor(Date.now()/1000),n=()=>db.prepare("SELECT count(*) n FROM sessions WHERE uid='instructor'").get().n;
 const old=()=>db.prepare("INSERT INTO sessions VALUES(?,'instructor',?)").run(uuid(),now+29*86400);
 old();assert.equal(n(),2);
 assert.equal((await call('sessions/close','instructor',{})).status,200);assert.equal(n(),1);
 old();let changed=now-10*86400;
 t.mock.method(globalThis,'fetch',async url=>Response.json(String(url).includes('signInWithPassword')?{idToken:'x',localId:'instructor'}:{users:[{localId:'instructor',email:'instructor@example.invalid',emailVerified:true,passwordUpdatedAt:changed*1000}]}));
 const login=()=>call('login',null,{email:'instructor@example.invalid',password:'fictif'});
 db.prepare("UPDATE sessions SET expires=? WHERE uid='instructor'").run(now+29*86400);
 assert.equal((await login()).status,200);assert.equal(n(),3);
 changed=now-60;assert.equal((await login()).status,200);assert.equal(n(),3-2+1);
});
test('Lancement au club : 60 inscrits derrière la même connexion Internet',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400}));
 const at=(i,ip)=>call('login',null,{email:'p'+i+'@example.invalid',password:'x'},{headers:{'CF-Connecting-IP':ip}});
 for(let i=0;i<180;i++)assert.equal((await at(i,'1.1.1.1')).status,400);
 for(let i=0;i<10;i++)await at('seul','2.2.2.'+i);
 assert.equal((await at('seul','3.3.3.3')).status,429);
});
test('Compteur public plafonné : aucune écriture au-delà',async()=>{
 await call('public/view',null,{page:'index'});
 db.exec("UPDATE site_views SET views=2000 WHERE page='index'");
 assert.equal((await call('public/view',null,{page:'index'})).status,200);
 assert.equal(db.prepare("SELECT views FROM site_views WHERE page='index'").get().views,2000);
});
test('Alertes : premier lot envoyé par le serveur, signalé aux membres ensuite',async t=>{
 const keys={p256dh:Buffer.from(await crypto.subtle.exportKey('raw',(await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])).publicKey)).toString('base64url'),auth:Buffer.alloc(16,1).toString('base64url')};
 await call('push/state','admin',{});
 for(let i=0;i<6;i++){db.prepare('INSERT INTO sessions VALUES(?,?,?)').run('s'+i,'member',9e9);db.prepare('INSERT INTO push_devices VALUES(?,?,?,1,1)').run('https://web.push.apple.com/abcdefgh12345'+i,'s'+i,JSON.stringify(keys))}
 const ttl=[];t.mock.method(globalThis,'fetch',async(u,init)=>{ttl.push(init.headers.ttl??init.headers.TTL);return new Response(null,{status:201})});
 const work=[];
 await call('post','admin',{id:uuid(),title:'A',body:'B',visibility:'members',notify:true},{waitUntil:p=>work.push(p)});
 await Promise.all(work);assert.equal(ttl.length,4);assert.ok(ttl.every(x=>Number(x)===86400),String(ttl[0]));
 assert.equal((await call('data','member')).body.alerts,true);
 await call('push/drain','member',{});assert.equal(ttl.length,6);
 assert.equal((await call('data','member')).body.alerts,false);
});
// Simule les téléphones : chaque alerte acceptée exécute le vrai service worker avec la session du destinataire.
async function phones(t,count,{off=()=>false,dead=()=>false}={}){
 db.exec("DELETE FROM push_devices; DELETE FROM push_jobs; DELETE FROM push_budget");
 const pub=Buffer.from(await crypto.subtle.exportKey('raw',(await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])).publicKey)).toString('base64url');
 const keys=JSON.stringify({p256dh:pub,auth:Buffer.alloc(16,1).toString('base64url')}),tokens=new Map();
 for(let i=0;i<count;i++){
  const tk=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tel'+i+count))).toString('hex'),h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tk))).toString('hex');
  const uid='tel'+i;db.prepare("INSERT OR IGNORE INTO members(uid,email,name,role,state) VALUES(?,?,?,'member','active')").run(uid,uid+'@example.invalid',uid);
  db.prepare('INSERT OR REPLACE INTO sessions VALUES(?,?,?)').run(h,uid,9e9);
  const endpoint='https://web.push.apple.com/abcdefgh12345'+i;tokens.set(endpoint,[tk,i]);
  db.prepare('INSERT INTO push_devices VALUES(?,?,?,1,1)').run(endpoint,h,keys);
 }
 const shown=new Map(),work=[];let opens=0;
 const wake=endpoint=>{
  const [tk,i]=tokens.get(endpoint),handlers={};
  if(off(i))return;
  const api=async(path,init)=>onRequest({waitUntil:p=>work.push(p),env,request:new Request(origin+path,{method:init.method,body:init.body,headers:{...init.headers,Origin:origin,Cookie:'__Host-apam_session='+tk}})});
  const self={location:{origin},addEventListener:(n,f)=>handlers[n]=f,registration:{showNotification:async()=>{shown.set(i,(shown.get(i)||0)+1)}},clients:{}};
  vm.runInNewContext(worker,{self,caches:{},fetch:api,URL,Response,Request,setTimeout});
  handlers.push({data:{json:()=>({kind:'news'})},waitUntil:p=>work.push(p)});
 };
 t.mock.method(globalThis,'fetch',async url=>{
  const i=tokens.get(url)[1];if(dead(i))return new Response(null,{status:410});
  wake(url);return new Response(null,{status:201});
 });
 const r=await call('post','admin',{id:uuid(),title:'A',body:'B',visibility:'members',notify:true},{waitUntil:p=>work.push(p)});
 assert.equal(r.status,200);
 for(let i=0;i<work.length;i++)await work[i];
 return {shown,left:db.prepare('SELECT count(*) n FROM push_jobs').get().n,wake};
}
test('Personne n’ouvre l’application : 60 téléphones alertés une seule fois',async t=>{
 const {shown,left}=await phones(t,60);
 assert.equal(shown.size,60);assert.ok([...shown.values()].every(n=>n===1));assert.equal(left,0);
});
test('Téléphones éteints : les autres sont tous alertés',async t=>{
 const {shown,left}=await phones(t,40,{off:i=>i<3});
 assert.equal(shown.size,37);assert.equal(left,0);
});
test('Premier lot sans aucun téléphone valide : le serveur envoie le suivant',async t=>{
 const {shown,left}=await phones(t,5,{dead:i=>i<4});
 assert.equal(shown.size,1);assert.equal(left,0);
});
test('Quatre premiers téléphones éteints : la suite repart dès que l’un se rallume',async t=>{
 let on=false;const sleeping=[];
 const {shown,left,wake}=await phones(t,12,{off:i=>{if(on)return false;sleeping.push(i);return true}});
 assert.equal(shown.size,0);assert.equal(left,8);
 on=true;wake('https://web.push.apple.com/abcdefgh12345'+sleeping[0]);
 await new Promise(r=>setTimeout(r,400));
 assert.equal(db.prepare('SELECT count(*) n FROM push_jobs').get().n,0);assert.equal(shown.size,9);
});
test('Historique : recherche par membre indexée',()=>{
 const plan=db.prepare("EXPLAIN QUERY PLAN SELECT action,created_at FROM audit WHERE target=? AND action IN ('member.approved','member.update') ORDER BY id DESC LIMIT 1").all('x').map(r=>r.detail).join();
 assert.match(plan,/audit_target/);
});
