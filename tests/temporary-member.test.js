import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';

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
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
// Replace only the opaque server selector, using an isolated test identity.
const candidate='fixture-only';
const fp=createHash('sha256').update('apam-v4-production/temporary-member/'+candidate).digest('hex');
const hooks=registerHooks({load(url,context,next){
 const m=next(url,context);
 if(url.endsWith('?temporary-test'))return {...m,source:m.source.toString().replace(/const temporaryFingerprint='[0-9a-f]{64}'/,"const temporaryFingerprint='"+fp+"'")};
 return m;
}});
const {onRequest}=await import('../functions/api/v4/[[route]].js?temporary-test');
hooks.deregister();
test('Exception individuelle limitée au membre déjà inscrit et à la durée autorisée',async t=>{
 const {call,db}=setup();
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,'admin','active')").run(uid,email,'Admin');
 db.prepare("INSERT INTO audit(actor,action,target,detail) VALUES(?,'admin.bootstrap',?,'verified-pilot')").run(uid,uid);
 const p={...payload,email:'fixture@example.invalid'};
 db.exec('CREATE TABLE registration_waiting(uid TEXT PRIMARY KEY,email TEXT,name TEXT,seen INTEGER)');
 db.prepare('INSERT INTO registration_waiting VALUES(?,?,?,?)').run(candidate,p.email,'Essai',1e10);
 let id=candidate,valid=false,clock=Date.parse('2026-12-30T17:00:00Z');
 t.mock.method(Date,'now',()=>clock);
 t.mock.method(globalThis,'fetch',async url=>{
  const path=new URL(url).pathname;
  if(path==='/v1/projects')return Response.json({projectId:'555049301732'});
  if(path.endsWith(':lookup'))return Response.json({users:[{localId:id,email:p.email,emailVerified:false}]});
  if(path.endsWith(':signInWithPassword'))return valid?Response.json({idToken:'fake',localId:id}):Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400});
  throw Error('unexpected');
 });
 assert.equal((await call('login',p)).status,400);
 valid=true;id='other';assert.equal((await call('login',p)).status,403);
 id=candidate;
 const r=await call('login',p);assert.equal(r.status,200);
 assert.equal((await r.json()).user.role,'member');
 const cookie=r.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('data',undefined,cookie)).status,200);
 assert.equal((await call('admin',undefined,cookie)).status,403);
 assert.equal((await call('login',p)).status,200);
 assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='member.temporary'").get().n,1);
 // A changed role alone never suffices, even on the designated account.
 db.prepare("UPDATE members SET role='president' WHERE uid=?").run(id);
 assert.equal((await call('login',p)).status,403);
 db.prepare("UPDATE members SET role='member' WHERE uid=?").run(id);
 const session=async(key,who)=>{
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(createHash('sha256').update(key).digest('hex'),who,clock/1000+3600);
  return '__Host-apam_session='+key;
 };
 const admin=await session('1'.repeat(64),uid);
 db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES('otheradmin','a@example.invalid','A','admin2','active')").run();
 const deputy=await session('2'.repeat(64),'otheradmin');
 const change={uid:id,role:'president',state:'active'};
 assert.equal((await call('member',change,admin)).status,403);
 change.confirmIdentity=true;
 assert.equal((await call('member',change,deputy)).status,403);
 assert.equal((await call('member',change,cookie)).status,403);
 assert.equal((await call('member',{...change,role:'admin'},admin)).status,403);
 assert.equal((await call('member',change,admin)).status,200);
 assert.equal((await call('me',undefined,cookie)).status,401);
 const promoted=await call('login',p);assert.equal(promoted.status,200);
 assert.equal((await promoted.json()).user.role,'president');
 const second=promoted.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('admin',undefined,second)).status,200);
 assert.equal((await call('member',{...change,role:'member'},admin)).status,200);
 assert.equal((await call('admin',undefined,second)).status,401);
 const downgraded=await call('login',p);
 assert.equal((await downgraded.json()).user.role,'member');
 assert.equal((await call('member',change,admin)).status,200);
 const latest=(await call('login',p)).headers.get('set-cookie').split(';')[0];
 db.prepare("UPDATE members SET state='suspended' WHERE uid=?").run(id);
 assert.equal((await call('login',p)).status,403);
 db.prepare("UPDATE members SET state='active' WHERE uid=?").run(id);
 clock=Date.parse('2027-01-06T17:00:01Z');
 assert.equal((await call('admin',undefined,latest)).status,401);
 assert.equal((await call('me',undefined,cookie)).status,401);
 assert.equal((await call('login',p)).status,403);
});
