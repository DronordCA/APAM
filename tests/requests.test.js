import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import vm from 'node:vm';import {onRequest} from '../functions/api/v4/[[route]].js';
const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8'));
db.exec("INSERT INTO settings VALUES('environment','preview')");
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(l){db.exec('BEGIN');try{const r=l.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'},origin='https://apam-v4-preview.pages.dev',token={};
for(const [i,role] of ['member','instructor','staff'].entries()){
 token[role]=String(i+1).repeat(64);db.prepare("INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,'active')").run(role,role+'@example.invalid','Nom '+role,role);
 db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token[role]))).toString('hex'),role,Math.floor(Date.now()/1000)+3600);
}
const call=async(path,user,b,ip='192.0.2.1',from=origin)=>{
 const r=await onRequest({request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers:{'CF-Connecting-IP':ip,...(user?{Cookie:'__Host-apam_session='+token[user]}:{}),...(b===undefined?{}:{'Content-Type':'application/json',Origin:from})},body:b===undefined?undefined:JSON.stringify(b)}),env});
 return {status:r.status,body:await r.json()};
};
const ask=(x={})=>({id:crypto.randomUUID(),subject:'Vol découverte',name:'Camille <b>Test</b>',email:'camille@example.invalid',phone:'06 00 00 00 00',message:'Bonjour,\nune question.',honey:'',...x});
const count=()=>{try{return db.prepare('SELECT count(*) n FROM club_requests').get().n}catch{return 0}};
test('Demandes du site : lisibles avant la première, puis enregistrées une seule fois',async()=>{
 assert.deepEqual((await call('requests','staff')).body,{requests:[]});
 assert.equal((await call('admin','staff')).body.asks,0);
 const a=ask();
 assert.equal((await call('public/request',null,a)).status,200);
 assert.equal((await call('public/request',null,a)).status,200);
 assert.equal(count(),1);
 const {requests}=(await call('requests','staff')).body;
 assert.equal(requests[0].message,'Bonjour,\nune question.');assert.equal(requests[0].done,null);
 assert.equal((await call('admin','staff')).body.asks,1);
});
test('Demandes du site : robots, champs invalides et autres sites refusés',async()=>{
 const before=count();
 assert.deepEqual((await call('public/request',null,ask({honey:'x'}),'192.0.2.2')).body,{ok:true});
 for(const bad of [{subject:'Autre chose'},{email:'pas-une-adresse'},{email:'a@b.c\nBcc: x@y.z'},{name:''},{message:' '},{message:'x'.repeat(4001)},{id:'1'}])
  assert.equal((await call('public/request',null,ask(bad),'192.0.2.3')).status,400,JSON.stringify(bad).slice(0,60));
 assert.equal((await call('public/request',null,ask(),'192.0.2.4','https://ailleurs.example')).status,403);
 assert.equal(count(),before);
});
test('Demandes du site : six par heure et par connexion, sans bloquer les autres',async()=>{
 const status=[];for(let i=0;i<8;i++)status.push((await call('public/request',null,ask(),'192.0.2.9')).status);
 assert.deepEqual(status,[200,200,200,200,200,200,429,429]);
 assert.equal((await call('public/request',null,ask(),'192.0.2.10')).status,200);
});
test('Demandes du site : réservées aux responsables, traitées, rouvertes, supprimées et inscrites dans l’historique',async()=>{
 const id=(await call('requests','staff')).body.requests[0].id;
 for(const user of ['member','instructor']){
  assert.equal((await call('requests',user)).status,403);
  assert.equal((await call('request/done',user,{id,done:true})).status,403);
  assert.equal((await call('request/delete',user,{id})).status,403);
 }
 assert.equal((await call('request/done','staff',{id,done:true})).status,200);
 const row=(await call('requests','staff')).body.requests.find(r=>r.id===id);
 assert.ok(row.done);assert.equal(row.done_by,'Nom staff');
 assert.equal((await call('request/done','staff',{id,done:false})).status,200);
 assert.equal((await call('request/done','staff',{id})).status,400);
 assert.equal((await call('request/delete','staff',{id})).status,200);
 assert.equal((await call('request/delete','staff',{id})).status,404);
 const log=db.prepare("SELECT action,target,detail FROM audit WHERE action LIKE 'request.%' ORDER BY id").all();
 assert.deepEqual(log.map(x=>x.action),['request.done','request.reopen','request.delete']);
 assert.ok(!JSON.stringify(log).includes('camille'));
});
test('Demandes du site : effacées après douze mois',async()=>{
 db.prepare('UPDATE club_requests SET created=?').run(Math.floor(Date.now()/1000)-366*86400);
 assert.deepEqual((await call('requests','staff')).body.requests,[]);assert.equal(count(),0);
});
test('Formulaire du site : e-mail et application, et un seul des deux suffit',async()=>{
 const source=fs.readFileSync(new URL('../assets/public-v4.js',import.meta.url),'utf8');
 const part=source.slice(source.indexOf('const contact = document'),source.indexOf('\n}\n',source.indexOf('const contact = document'))+3);
 for(const [mail,app,ok] of [[true,true,true],[true,false,true],[false,true,true],[false,false,false]]){
  const calls=[];let submit;const status={dataset:{},removeAttribute(){}},button={setAttribute(){},removeAttribute(){}};
  const values={subject:'Tarifs',name:'Camille',email:'c@example.invalid',phone:'',message:'Bonjour',_honey:''};
  const contact={dataset:{},reset(){calls.push('vidé')},reportValidity:()=>true,querySelector:s=>s==='#subject'?{options:[],value:'Tarifs'}:s==='.form-status'?status:button,addEventListener:(_,f)=>{submit=f}};
  const box={document:{querySelector:()=>contact,documentElement:{dataset:{}}},location:{search:''},URLSearchParams,AbortController,setTimeout,clearTimeout,crypto,Promise,Error,JSON,String,Array,
   FormData:class{constructor(){this.v={...values}}get(k){return this.v[k]}set(k,x){this.v[k]=x}},
   fetch:async(url,o)=>{const own=url.startsWith('/api');calls.push(own?'application':'e-mail');if(own)assert.equal(JSON.parse(o.body).name,'Camille');const good=own?app:mail;return {ok:good,json:async()=>own?{ok:true}:{success:'true'}}}};
  vm.runInNewContext(part,box);await submit({preventDefault(){}});
  assert.deepEqual(calls.slice(0,2).sort(),['application','e-mail']);
  assert.equal(calls.includes('vidé'),ok);assert.equal('error' in status.dataset,!ok);
  assert.match(status.textContent,ok?/bien été transmise/:/pas pu être confirmé/);
 }
});
