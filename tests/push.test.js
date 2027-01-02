import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import {onRequest} from '../functions/api/v4/[[route]].js';
const sql=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');const db=new DatabaseSync(':memory:');db.exec(sql);
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(stmts){db.exec('BEGIN');try{const r=stmts.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
db.exec("INSERT INTO settings VALUES('environment','preview')");
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'};const origin='https://apam-v4-preview.pages.dev';const token={admin:'a'.repeat(64),member:'b'.repeat(64),admin2:'c'.repeat(64),instructor:'d'.repeat(64),pending:'e'.repeat(64),other:'f'.repeat(64)};for(const [u,t] of Object.entries(token)){const role=u==='pending'||u==='other'?'member':u;db.prepare('INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,?)').run(u,u+'@example.invalid',u,role,u==='pending'?'pending':'active');const h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h,u,Math.floor(Date.now()/1000)+3600)}
const call=async(path,user,b,opts={})=>{const headers={...(user?{Cookie:'__Host-apam_session='+token[user]}:{}),...(b!==undefined?{'Content-Type':'application/json',Origin:origin}:{}),...opts.headers};const r=await onRequest({request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers,body:b===undefined?undefined:JSON.stringify(b)}),env});return {status:r.status,body:await r.json()}};const uuid=()=>crypto.randomUUID();const stock=()=>db.prepare('SELECT stock_ml FROM tank').get().stock_ml;
const raw=async()=>crypto.subtle.exportKey('raw',(await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])).publicKey);
const subscription={endpoint:'https://web.push.apple.com/abcdefgh123456789',keys:{p256dh:Buffer.from(await raw()).toString('base64url'),auth:Buffer.alloc(16,17).toString('base64url')}};
const opts={subscription,news:true,fleet:false};
const num=table=>db.prepare('SELECT count(*) n FROM push_'+table).get().n;
const drain=async()=>call('push/drain','admin2',{});
test('Accès, consentement, limitation des destinations et clés de test',async()=>{
 assert.equal((await call('push/state','pending',{})).status,403);
 assert.equal((await call('push/state',null,{})).status,401);
 assert.equal((await call('push/drain','pending',{})).status,403);
 assert.equal((await call('push/drain','member',{})).status,200);
 const state=(await call('push/state','member',{})).body;
 assert.equal(state.enabled,false);assert.equal(state.publicKey.length,87);
 assert.equal(state.privateKey,undefined);
 for(const endpoint of ['https://example.org/invalid','http://web.push.apple.com/abcdefghijklmnop','https://fcm.googleapis.com.invalid/fcm/send/abcdefghijklmnop']){
  assert.equal((await call('push/subscribe','member',{...opts,subscription:{...subscription,endpoint}})).status,400);
 }
 assert.equal((await call('push/subscribe','member',opts)).status,200);
 assert.equal((await call('push/state','member',{})).body.publicKey,state.publicKey);
});
test('Test individuel chiffré et diffusion sans doublon ni contenu privé',async t=>{
 const sends=[];
 t.mock.method(globalThis,'fetch',async (url,init)=>{sends.push({url,init});return new Response(null,{status:201})});
 assert.equal((await call('push/test','member',{})).status,200);
 assert.equal(sends.length,1);
 const {init}=sends[0];
 assert.equal(init.headers['content-encoding'],'aes128gcm');
 assert.equal(init.redirect,'manual');assert.equal(init.body.byteLength,4096);
 const post={id:uuid(),title:'Réunion',visibility:'members',body:'Contenu interne',notify:true};
 await call('post','admin',{...post,notify:false,id:uuid()});
 assert.equal(num('jobs'),0);
 for(let i=0;i<2;i++)assert.equal((await call('post','admin',post)).status,200);
 assert.equal(num('jobs'),1);
 await Promise.all([drain(),drain()]);
 assert.equal(sends.length,2);assert.equal(num('jobs'),0);
});
test('Préférences, changement réel et fin de session',async t=>{
 const fleet=status=>call('fleet','admin2',{reg:'F-GHKE',status,note:'Test',notify:true});
 await fleet('clear');assert.equal(num('jobs'),0);
 await call('push/subscribe','member',{...opts,fleet:true});
 await fleet('clear');assert.equal(num('jobs'),0);
 await fleet('unavailable');assert.equal(num('jobs'),1);
 await call('push/off','member',{});assert.equal(num('jobs'),0);
 await call('push/subscribe','member',{...opts,fleet:true});
 await fleet('clear');db.exec("UPDATE members SET state='suspended' WHERE uid='member'");
 let sends=0;t.mock.method(globalThis,'fetch',async()=>{sends++;return new Response(null,{status:410})});
 await drain();assert.equal(sends,0);
 db.exec("UPDATE members SET state='active' WHERE uid='member'");
 await fleet('unavailable');await drain();assert.equal(sends,1);assert.equal(num('devices'),0);
 await call('push/subscribe','member',opts);await call('logout','member',{});
 assert.equal(num('devices'),0);
});
test('100 appareils fictifs en lots, interruption temporaire et limite quotidienne',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async url=>{calls.push(url);return new Response(null,{status:calls.length===1?503:201})});
 for(let i=0;i<100;i++){
  const session='demo-'+i;
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(session,'other',Math.floor(Date.now()/1000)+3600);
  db.prepare('INSERT INTO push_devices VALUES(?,?,?,1,0)').run(subscription.endpoint+i,session,JSON.stringify(subscription.keys));
 }
 const announce=()=>call('post','admin',{id:uuid(),title:'Essai',visibility:'members',body:'Fictif',notify:true});
 await announce();assert.equal(num('jobs'),100);
 for(let i=0;i<25;i++)assert.equal((await drain()).status,200);
 assert.equal(new Set(calls).size,100);assert.equal(num('jobs'),1);
 db.exec('UPDATE push_jobs SET due=0');await drain();
 assert.equal(num('jobs'),0);assert.equal(calls.length,101);
 db.exec('UPDATE push_budget SET used=2000');await announce();
 assert.equal((await drain()).body.limited,true);assert.equal(calls.length,101);
});

test('Inscription vérifiée en attente uniquement, une alerte par appareil du président et des administrateurs',async t=>{
 db.exec("DELETE FROM push_devices; DELETE FROM push_budget; UPDATE members SET role='president' WHERE uid='instructor'");
 const saves=(user)=>call('push/subscribe',user,{subscription:{...subscription,endpoint:subscription.endpoint+user},registration:true,news:false,fleet:false});
 for(const user of ['other'])assert.equal((await saves(user)).status,403);
 for(const user of ['admin','admin2','instructor']){
  assert.equal((await saves(user)).status,200);
  assert.equal((await call('push/state',user,{})).body.registration,true);
 }
 await call('push/subscribe','admin2',opts);
 const sent=[];let verified=false,who='applicant';
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  if(url.startsWith('https://web.push.apple.com/')){
   sent.push(url);assert.equal(init.headers['content-encoding'],'aes128gcm');return new Response(null,{status:201});
  }
  return Response.json(url.includes('signInWithPassword')?{idToken:'fixture',localId:who}:{users:[{email:who+'@example.invalid',emailVerified:verified,localId:who,displayName:'Alex Dupont'}]});
 });
 const login=()=>call('login',null,{email:who+'@example.invalid',password:'fake-password'});
 assert.equal((await login()).status,403);assert.equal(sent.length,0);
 verified=true;
 assert.equal((await login()).body.user.state,'pending');
 assert.deepEqual(sent.sort(),['admin','instructor'].map(u=>subscription.endpoint+u));
 await login();assert.equal(sent.length,2);
 who='auto';
 db.exec("INSERT INTO legacy_roster(email,name) VALUES('auto@example.invalid','Auto Test')");
 assert.equal((await login()).body.user.state,'active');assert.equal(sent.length,2);
 await call('push/off','admin',{});
 db.exec("UPDATE members SET role='member' WHERE uid='instructor'");
 who='second';assert.equal((await login()).body.user.state,'pending');assert.equal(sent.length,2);
});
test('Abonnement refusé par Apple ou Google : retiré au lieu d’échouer en silence',async t=>{
 db.exec("DELETE FROM push_devices; DELETE FROM push_budget; DELETE FROM rate_limits");
 for(const status of [400,403,404,410]){
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status}));
  await call('push/subscribe','admin2',opts);assert.equal((await call('push/state','admin2',{})).body.endpoint,subscription.endpoint);
  assert.equal((await call('push/test','admin2',{})).status,503);assert.equal(num('devices'),0);
  db.exec('DELETE FROM rate_limits');
 }
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));
 await call('push/subscribe','admin2',opts);await call('push/test','admin2',{});assert.equal(num('devices'),1);
});
