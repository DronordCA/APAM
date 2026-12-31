import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import {onRequest} from '../functions/api/v4/[[route]].js';
const sql=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');const db=new DatabaseSync(':memory:');db.exec(sql);
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(stmts){db.exec('BEGIN');try{const r=stmts.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
db.exec("INSERT INTO settings VALUES('environment','preview')");
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'};const origin='https://apam-v4-preview.pages.dev';const token={admin:'a'.repeat(64),member:'b'.repeat(64),admin2:'c'.repeat(64),instructor:'d'.repeat(64),pending:'e'.repeat(64),other:'f'.repeat(64)};for(const [u,t] of Object.entries(token)){const role=u==='pending'||u==='other'?'member':u;db.prepare('INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,?)').run(u,u+'@example.invalid',u,role,u==='pending'?'pending':'active');const h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h,u,Math.floor(Date.now()/1000)+3600)}
const call=async(path,user,b,opts={})=>{const headers={...(user?{Cookie:'__Host-apam_session='+token[user]}:{}),...(b!==undefined?{'Content-Type':'application/json',Origin:origin}:{}),...opts.headers};const r=await onRequest({request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers,body:b===undefined?undefined:JSON.stringify(b)}),env});return {status:r.status,body:await r.json()}};const uuid=()=>crypto.randomUUID();const stock=()=>db.prepare('SELECT stock_ml FROM tank').get().stock_ml;
import {createInterface} from 'node:readline';
globalThis.fetch=async()=>{throw Error('Test hors réseau')};
await call('fuel','admin',{id:uuid(),kind:'adjustment',litres:1650,note:'Initialisation'});
await call('fuel','member',{id:uuid(),kind:'flight',reg:'F-GHKE',litres:38.125});
await call('fuel','member',{id:uuid(),kind:'flight',reg:'F-GSZA',litres:89});
await call('public/view',null,{page:'tarifs'});
for await(const line of createInterface({input:process.stdin})){
 const [path,b]=JSON.parse(line);
 console.log(JSON.stringify(await call(path,'admin',b??undefined)));
}
