import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {onRequest} from '../functions/api/v4/[[route]].js';

const origin='https://apam-v4-production.pages.dev',uid='pilot-test-uid',email='pilot@example.invalid';
const payload={email,password:'not-a-real-password'};
function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec(fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8'));
 db.exec("INSERT INTO settings VALUES('environment','production')");
 const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(stmts){db.exec('BEGIN');try{const r=stmts.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
 const env={APAM_DB:adapter,APAM_ENV:'production',FIREBASE_PROJECT_ID:'apam-v4-production',FIREBASE_API_KEY:'test-only',APAM_PILOT_UID:uid,APAM_PILOT_EMAIL:email};
 const call=(path,b,cookie,host=origin)=>onRequest({env,request:new Request(host+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers:{...(b===undefined?{}:{Origin:host,'Content-Type':'application/json'}),...(cookie?{Cookie:cookie}:{})},body:b===undefined?undefined:JSON.stringify(b)})});
 return {db,env,call};
}
test('Recette production fermée sans paramètres, sur domaine officiel et URL de déploiement',async()=>{
 const {db,env,call}=setup();
 assert.deepEqual(await (await call('health')).json(),{ok:true,accounts:'closed'});
 for(const host of ['https://aeroclubapam.fr','https://alias.apam-v4-production.pages.dev'])assert.equal((await call('login',payload,null,host)).status,503);
 delete env.APAM_PILOT_UID;
 assert.equal((await call('login',payload)).status,503);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,0);
 db.close();
});
test('Recette production : identité exacte et e-mail vérifié, premier admin unique, puis accès général sous contrôle',async(t)=>{
 const {db,env,call}=setup();
 let project='555049301732',account={localId:uid,email,emailVerified:false};
 let sent=0;
 const mock=t.mock.method(globalThis,'fetch',async(url)=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:project});
  if(path.endsWith(':signInWithPassword'))return Response.json({localId:account.localId,idToken:'fake-token'});
  if(path.endsWith(':lookup'))return Response.json({users:[account]});
  if(path.endsWith(':sendOobCode')){sent++;return Response.json({});}
  throw Error('unexpected endpoint');
 });
 assert.equal((await call('login',{...payload,email:'other@example.invalid'})).status,403);
 assert.equal(mock.mock.callCount(),0);
 project='another-project';assert.equal((await call('login',payload)).status,503);
 project='555049301732';
 account.localId='wrong-user';assert.equal((await call('login',payload)).status,403);
 account.localId=uid;
 assert.equal((await call('login',payload)).status,403);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,0);
 assert.equal((await call('resend',payload)).status,200);assert.equal(sent,1);
 account.emailVerified=true;
 const r=await call('login',payload);assert.equal(r.status,200);
 assert.equal((await r.json()).user.role,'admin');
 const cookie=r.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('me',undefined,cookie)).status,200);
 assert.equal((await call('admin',undefined,cookie)).status,200);
 assert.equal((await call('data',undefined,cookie)).status,200);
 assert.deepEqual(await (await call('health')).json(),{ok:true,accounts:'open'});
 assert.equal((await call('public/posts')).status,200);
 assert.equal((await call('data')).status,401);
 assert.equal((await call('profile',{name:'Administrateur'},cookie)).status,200);
 assert.equal((await call('login',payload)).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
 assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='admin.bootstrap'").get().n,1);
 assert.equal(db.prepare('SELECT stock_ml FROM tank').get().stock_ml,null);
 db.exec("INSERT INTO settings VALUES('pilot_closed','1')");
 assert.equal((await call('me',undefined,cookie)).status,503);
 assert.deepEqual(await (await call('health')).json(),{ok:true,accounts:'closed'});
 assert.equal((await call('login',payload)).status,503);
 db.close();
});
test('Recette production : ne promeut jamais un compte existant',async(t)=>{
 const {db,call}=setup();
 db.prepare('INSERT INTO members(uid,email,name) VALUES(?,?,?)').run(uid,email,'Compte non validé');
 t.mock.method(globalThis,'fetch',async(url)=>{
 const path=new URL(url).pathname;
 if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
 if(path.endsWith(':signInWithPassword'))return Response.json({localId:uid,idToken:'fake-token'});
 return Response.json({users:[{localId:uid,email,emailVerified:true}]});
 });
 assert.equal((await call('login',payload)).status,403);
 assert.equal(db.prepare('SELECT role FROM members WHERE uid=?').get(uid).role,'member');
 db.close();
});


test('Ouverture production : inscription vérifiée, attente de validation et permissions serveur',async(t)=>{
 const {db,env,call}=setup();
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const member='ordinary-test-user',address='member@example.invalid',p={email:address,password:'not-a-real-password',name:'Membre Test',role:'admin',state:'active'};
 let verified=false,signup=false,sent=0,current=member;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':signUp')){const b=JSON.parse(opts.body);assert.equal(b.displayName,p.name);assert.equal(b.role,undefined);signup=true;return Response.json({localId:member,idToken:'fake'});}
  if(path.endsWith(':sendOobCode')){assert.equal(opts.headers['X-Firebase-Locale'],'fr');sent++;return Response.json({email:address});}
  if(path.endsWith(':signInWithPassword')){current=JSON.parse(opts.body).email===email?uid:member;return Response.json({localId:current,idToken:'fake'});}
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:current,email:current===uid?email:address,displayName:p.name,emailVerified:current===uid||verified}]});
  throw Error('unexpected');
 });
 assert.equal((await call('register',p)).status,200);assert.equal(signup,true);assert.equal(sent,1);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
 assert.equal((await call('login',p)).status,403);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
 verified=true;
 let response=await call('login',p);assert.equal(response.status,200);
 const pending=await response.json();assert.equal(pending.user.role,'member');assert.equal(pending.user.state,'pending');
 const cookie=response.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('data',undefined,cookie)).status,403);
 assert.equal((await call('admin',undefined,cookie)).status,403);
 const admin=await call('login',payload);assert.equal(admin.status,200);
 const adminCookie=admin.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('member',{uid:member,role:'member',state:'active'},adminCookie)).status,200);
 // The approval revokes the old session; a new login is needed.
 assert.equal((await call('data',undefined,cookie)).status,401);
 response=await call('login',p);assert.equal(response.status,200);
 const active=response.headers.get('set-cookie').split(';')[0];
 assert.ok(Date.parse((await (await call('me',undefined,active)).json()).user.approvedAt));
 assert.equal((await call('data',undefined,active)).status,200);
 assert.equal((await call('admin',undefined,active)).status,403);
 assert.equal((await call('member',{uid,role:'member',state:'suspended'},active)).status,403);
 assert.equal((await call('fuel',{id:crypto.randomUUID(),kind:'flight',reg:'F-GSZA',litres:1},active)).status,409);
 for(const h of ['https://aeroclubapam.fr','https://www.aeroclubapam.fr']){
  assert.deepEqual(await (await call('health',undefined,null,h)).json(),{ok:true,accounts:'open'});
  assert.equal((await call('data',undefined,active,h)).status,200);
  assert.equal((await call('data',undefined,null,h)).status,401);
  assert.equal((await onRequest({env,request:new Request(h+'/api/v4/profile',{method:'POST',headers:{Origin:origin,Cookie:active,'Content-Type':'application/json'},body:JSON.stringify({name:'Cross origin'})})})).status,403);
 }
 assert.equal((await call('data',undefined,active,'https://old.apam-v4-production.pages.dev')).status,503);
 db.exec("INSERT INTO settings VALUES('accounts_closed','1')");
 assert.equal((await call('data',undefined,active)).status,503);
 assert.equal((await call('register',p)).status,503);
 db.close();
});
test('Vérification en production, échec puis renvoi et adresse déjà validée',async t=>{
 const {db,call}=setup();let sent=0,verified=false,mode='refused';
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const p={...payload,email:'essai@example.invalid',name:'Test'};
 t.mock.method(globalThis,'fetch',async url=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:'test',email:p.email,emailVerified:verified}]});
  if(path.endsWith(':sendOobCode')){
   sent++;
   if(mode==='refused')return Response.json({error:{message:'QUOTA_EXCEEDED'}},{status:400});
   if(mode==='offline')throw Error();
   return Response.json(mode==='ok'?{email:p.email}:{});
  }
  return Response.json({idToken:'fake',localId:'test'});
 });
 const register=await (await call('register',p)).json();
 assert.equal(db.prepare('SELECT outcome FROM registration_mail').get().outcome,'limited');
 assert.equal(register.verificationSent,false);assert.match(register.message,/Compte créé.*limite/);
 await call('resend',p);assert.equal(sent,1);
 for(mode of ['offline','empty','ok']){
  db.exec("UPDATE rate_limits SET bucket=0 WHERE key LIKE 'verify:%'");
  assert.equal((await (await call('resend',p)).json()).verificationSent,mode==='ok');
  assert.equal(db.prepare('SELECT outcome FROM registration_mail').get().outcome,({offline:'unconfirmed',empty:'unexpected_response',ok:'accepted'})[mode]);
 }
 verified=true;assert.equal((await (await call('resend',p)).json()).alreadyVerified,true);assert.equal(sent,4);
});
test('Bureau : inscription visible immédiatement, reprise Firebase et validation sans accès prématuré',async t=>{
 const {db,call}=setup();
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const p={...payload,email:'nouveau@example.invalid',name:'Essai'};
 let current=uid,verified=false;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:current,email:current===uid?email:p.email,displayName:p.name,emailVerified:current===uid||verified}]});
  if(path.endsWith(':sendOobCode'))return Response.json({email:p.email});
  current=JSON.parse(opts.body).email===email?uid:'new-id';return Response.json({idToken:'fake',localId:current});
 });
 const admin=await call('login',payload),cookie=admin.headers.get('set-cookie').split(';')[0];
 const load=async()=>await(await call('admin',undefined,cookie)).json();
 assert.equal((await call('register',p)).status,200);
 const [item]= (await load()).waiting;
 assert.ok(item.attempted>0);
 assert.deepEqual(item,{name:p.name,email:p.email,outcome:'accepted',attempted:item.attempted});
 const blocked=await (await call('resend',p)).json();
 assert.equal(blocked.verificationSent,false);assert.ok(blocked.retryAfter>0);
 assert.deepEqual((await load()).waiting,[item]);
 assert.equal((await call('member',{uid:'new-id',state:'active',role:'member'},cookie)).status,404);
 db.exec('DELETE FROM registration_waiting');
 assert.equal((await call('login',p)).status,403);
 assert.equal((await load()).waiting.length,1);
 await call('resend',p);assert.equal((await load()).waiting.length,1);
 verified=true;const r=await call('resend',p);
 assert.equal(r.headers.get('set-cookie'),null);assert.equal((await r.json()).alreadyVerified,true);
 const result=await load();assert.equal(db.prepare("SELECT count(*) n FROM registration_mail").get().n,0);assert.deepEqual(result.waiting,[]);assert.equal(result.members.find(x=>x.uid==='new-id').state,'pending');
});

test('Parcours complet de courrier simulé, uniquement sur les deux transitions autorisées',async t=>{
 const {db,env,call:request}=setup();
 const host='https://aeroclubapam.fr',call=(path,b,cookie)=>request(path,b,cookie,host);
 Object.assign(env,{APAM_CLUB_MAIL:'enabled',APAM_BREVO_KEY:'secret-fictif'});
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const p={...payload,email:'pilot2@example.invalid',name:'Membre'};
 let current=uid,verified=false;
 const messages=[];
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  const path=new URL(url).pathname;
  if(path==='/v3/smtp/email'){messages.push(JSON.parse(opts.body));return Response.json({messageId:'test-'+messages.length},{status:201})}
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:current,email:current===uid?email:p.email,displayName:p.name,emailVerified:current===uid||verified}]});
  if(path.endsWith(':sendOobCode'))return Response.json({email:p.email});
  current=JSON.parse(opts.body).email===email?uid:'new-id';return Response.json({idToken:'fake',localId:current});
 });
 const admin=await call('login',payload),cookie=admin.headers.get('set-cookie').split(';')[0];
 await call('register',p);await call('login',p);assert.equal(messages.length,0);
 verified=true;await call('login',p);await call('login',p);assert.equal(messages.length,1);
 for(let i=0;i<2;i++)assert.equal((await call('member',{uid:'new-id',state:'active',role:'member'},cookie)).status,200);
 assert.equal(messages.length,2);
 assert.deepEqual(messages.map(x=>x.to[0].email),[p.email,p.email]);
 assert.match(messages[0].subject,/demande/);assert.match(messages[1].subject,/accès/);
 const info=await (await call('diagnostic',undefined,cookie)).json();
 assert.equal(info.mail.rows.length,2);
 const session=(await call('login',p)).headers.get('set-cookie').split(';')[0];
 assert.equal((await call('mail/status',{ref:info.mail.rows[0].ref},session)).status,403);
});
test('Reprise de vérification : rejet, coupure, succès, limite et connexion sans renvoi',async t=>{
 const {db,call}=setup();
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const p={...payload,email:'retry@example.invalid',name:'Test'};
 let sent=0,valid=false,complete=false;
 t.mock.method(globalThis,'fetch',async url=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:'retry',email:p.email,emailVerified:false}]});
  if(path.endsWith(':sendOobCode')){
   sent++;
   if(!valid)throw Error('network');
   return Response.json({email:p.email});
  }
  return Response.json(complete?{localId:'retry',idToken:'test'}:{});
 });
 assert.equal((await call('register',p)).status,503);
 assert.equal(sent,0);
 complete=true;
 const initial=await (await call('register',p)).json();
 assert.equal(initial.verificationSent,false);assert.equal(initial.retryAfter,60);
 for(const success of [false,true]){
  const r=await call('login',p),j=await r.json();
  assert.equal(r.status,403);assert.equal(r.headers.get('set-cookie'),null);
  assert.equal(j.verificationSent,success);assert.ok(j.retryAfter>0&&j.retryAfter<=60);
  assert.equal((await (await call('resend',p)).json()).verificationSent,false);
  assert.equal(sent,success?2:1);
  if(!success){
   db.exec("UPDATE rate_limits SET bucket=0 WHERE key LIKE 'verify:%'");
   valid=true;await call('resend',p);
  }
 }
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
 db.close();
});
