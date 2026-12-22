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
test('Recette production : identité exacte et e-mail vérifié, premier admin unique, lecture seule',async(t)=>{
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
 for(const path of ['register','fuel','fleet','post','member','profile','settings'])assert.equal((await call(path,{},cookie)).status,503);
 assert.equal((await call('public/posts')).status,503);
 assert.equal((await call('login',payload)).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM members').get().n,1);
 assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='admin.bootstrap'").get().n,1);
 assert.equal(db.prepare('SELECT stock_ml FROM tank').get().stock_ml,null);
 db.exec("INSERT INTO settings VALUES('pilot_closed','1')");
 assert.equal((await call('me',undefined,cookie)).status,503);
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
