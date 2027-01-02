import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import {onRequest} from '../functions/api/v4/[[route]].js';
// Matrice des droits : chaque rôle essaie chaque action, directement auprès du serveur.
const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8'));
db.exec("INSERT INTO settings VALUES('environment','preview')");
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(l){db.exec('BEGIN');try{const r=l.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'},origin='https://apam-v4-preview.pages.dev';
const all=['member','instructor','staff','president','admin2','admin'],token={};
const add=(uid,role,state='active')=>db.prepare('INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,?)').run(uid,uid+'@example.invalid',uid,role,state);
for(const [i,role] of all.entries()){
 token[role]=String(i+1).repeat(64);add(role,role);
 const h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token[role]))).toString('hex');
 db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h,role,Math.floor(Date.now()/1000)+3600);
}
add('admin-bis','admin');
const call=async(path,user,b)=>{
 db.exec('DELETE FROM rate_limits');
 const r=await onRequest({request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers:{Cookie:'__Host-apam_session='+token[user],...(b===undefined?{}:{'Content-Type':'application/json',Origin:origin})},body:b===undefined?undefined:JSON.stringify(b)}),env});
 return {status:r.status,body:await r.json()};
};
const id=()=>crypto.randomUUID(),pdf=Buffer.from('%PDF-1.4\nTest').toString('base64');
const managers=['staff','president','admin2','admin'],directors=managers.slice(1),technical=['admin2','admin'],publishers=['instructor',...managers];
assert.equal((await call('fuel','admin',{id:id(),kind:'adjustment',litres:1000,note:'Inventaire'})).status,200);
const post=(visibility='members')=>({id:id(),title:'Titre',body:'Texte',visibility});
const actions={
 'lire l’application':[all,()=>['data']],
 'noter un vol':[all,()=>['fuel',{id:id(),kind:'flight',reg:'F-GHKE',litres:1}]],
 'publier aux membres':[publishers,()=>['post',post()]],
 'publier sur le site':[managers,()=>['post',post('public')]],
 'lire un guide':[publishers,()=>['guide']],
 'ajouter un document':[publishers,()=>['document',{id:id(),title:'Fiche',category:'Interne',content:pdf}]],
 'masquer un document':[managers,()=>['document/hide',{id:id()}]],
 'changer un avion':[managers,()=>['fleet',{reg:'F-GHKE',status:'clear',note:''}]],
 'livraison de la cuve':[managers,()=>['fuel',{id:id(),kind:'delivery',litres:1,note:'Livraison'}]],
 'corriger la cuve':[managers,()=>['fuel',{id:id(),kind:'adjustment',litres:1,note:'Correction'}]],
 'lire les demandes du site':[managers,()=>['requests']],
 'voir les membres':[managers,()=>['admin']],
 'seuil d’alerte':[directors,()=>['threshold',{litres:100}]],
 'coordonnées du bureau':[directors,()=>['settings',{key:'contacts',value:[{title:'Bureau',detail:'Test'}]}]],
 'textes du site':[directors,()=>['settings',{key:'site',value:{contact:'',tarifs:''}}]],
 'tableau de bord':[directors,()=>['report']],
 'statistiques du site':[directors,()=>['traffic']],
 'diagnostic':[technical,()=>['diagnostic']],
};
test('Droits : chaque action est ouverte aux rôles prévus et refusée aux autres',async()=>{
 for(const [name,[allowed,make]] of Object.entries(actions))for(const role of all){
  const {status}=await call(role&&make()[0],role,make()[1]);
  assert.equal(status,allowed.includes(role)?200:403,`${name} / ${role}`);
 }
});
test('Droits : chacun ne modifie et n’attribue que les rôles situés sous le sien',async()=>{
 const grants={member:[],instructor:[],staff:['member','instructor'],president:['member','instructor','staff'],admin2:['member','instructor','staff'],admin:all};
 add('cible','member');
 for(const actor of all)for(const from of all)for(const to of all){
  db.prepare("UPDATE members SET role=?,state='active' WHERE uid='cible'").run(from);
  const {status}=await call('member',actor,{uid:'cible',role:to,state:'active'});
  const ok=grants[actor].includes(from)&&grants[actor].includes(to);
  assert.equal(status,ok?200:403,`${actor} : ${from} vers ${to}`);
  assert.equal(db.prepare("SELECT role FROM members WHERE uid='cible'").get().role,ok?to:from);
 }
 for(const actor of all)assert.equal((await call('member',actor,{uid:actor,role:'admin',state:'active'})).status,403,`${actor} sur lui-même`);
 for(const actor of all.filter(r=>r!=='admin')){
  assert.equal((await call('member',actor,{uid:'admin-bis',role:'admin',state:'suspended'})).status,403);
 }
});
test('Droits : publications des autres et données réservées',async()=>{
 const own=post(),other=post();
 await call('post','instructor',own);await call('post','president',other);
 assert.equal((await call('post/update','instructor',{...own,title:'Corrigé'})).status,200);
 assert.equal((await call('post/update','instructor',{...own,visibility:'public'})).status,403);
 assert.equal((await call('post/hide','instructor',{id:other.id})).status,403);
 assert.equal((await call('post/hide','staff',{id:other.id})).status,200);
 assert.equal((await call('post/hide','instructor',{id:own.id})).status,200);
 const limited=(await call('admin','staff')).body,full=(await call('admin','president')).body;
 assert.ok(limited.members.length&&!limited.audit.length&&!Object.keys(limited.site).length);
 assert.ok(full.audit.length);
});
test('Droits : l’application suit la même règle que le serveur',()=>{
 const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
 const rule=s=>s.match(/const grants=\{(staff:.*?\]),admin:/)[1];
 assert.equal(rule(read('assets/apam-v4/app.js')),rule(read('functions/api/v4/[[route]].js')));
});
