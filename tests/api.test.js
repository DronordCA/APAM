import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import {onRequest} from '../functions/api/v4/[[route]].js';
const sql=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');const db=new DatabaseSync(':memory:');db.exec(sql);
const adapter={prepare(s){return {bind(...a){return {s,a,async first(){return db.prepare(s).get(...a)||null},async all(){return {results:db.prepare(s).all(...a)}},async run(){return db.prepare(s).run(...a)}}}}},async batch(stmts){db.exec('BEGIN');try{const r=stmts.map(x=>db.prepare(x.s).run(...x.a));db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
db.exec("INSERT INTO settings VALUES('environment','preview')");
const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction',FIREBASE_API_KEY:'test-only'};const origin='https://apam-v4-preview.pages.dev';const token={admin:'a'.repeat(64),member:'b'.repeat(64),admin2:'c'.repeat(64),instructor:'d'.repeat(64),pending:'e'.repeat(64),other:'f'.repeat(64)};for(const [u,t] of Object.entries(token)){const role=u==='pending'||u==='other'?'member':u;db.prepare('INSERT INTO members(uid,email,name,role,state) VALUES(?,?,?,?,?)').run(u,u+'@example.invalid',u,role,u==='pending'?'pending':'active');const h=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))).toString('hex');db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(h,u,Math.floor(Date.now()/1000)+3600)}
const call=async(path,user,b,opts={})=>{const headers={...(user?{Cookie:'__Host-apam_session='+token[user]}:{}),...(b!==undefined?{'Content-Type':'application/json',Origin:origin}:{}),...opts.headers};const r=await onRequest({request:new Request(origin+'/api/v4/'+path,{method:b===undefined?'GET':'POST',headers,body:b===undefined?undefined:JSON.stringify(b)}),env});return {status:r.status,body:await r.json()}};const uuid=()=>crypto.randomUUID();const stock=()=>db.prepare('SELECT stock_ml FROM tank').get().stock_ml;
let post,privatePost,movement,doc;
test('API refuse accès anonyme et compte non validé',async()=>{assert.equal((await call('data')).status,401);assert.equal((await call('data','pending')).status,403);assert.equal((await call('me','pending')).body.user.state,'pending')});
test('CSRF et rôle : membre ne peut pas changer flotte ni publier',async()=>{assert.equal((await call('fleet','member',{reg:'F-GHKE',status:'clear'})).status,403);assert.equal((await call('post','member',{id:uuid()})).status,403);assert.equal((await call('profile','member',{name:'X'},{headers:{Origin:'https://other.example'}})).status,403)});
test('Stock non initialisé refuse avitaillement',async()=>{assert.equal((await call('fuel','member',{id:uuid(),kind:'flight',reg:'F-GHKE',litres:10})).status,409);assert.equal(stock(),null)});
test('Initialisation réservée au responsable',async()=>{const b={id:uuid(),kind:'adjustment',litres:1420,note:'Inventaire initial'};assert.equal((await call('fuel','member',b)).status,403);assert.equal((await call('fuel','admin',b)).status,200);assert.equal(stock(),1420000)});
test('Avitaillement décimal et répétition idempotente',async()=>{movement={id:uuid(),kind:'flight',reg:'F-GSZA',litres:35.5};assert.equal((await call('fuel','member',movement)).status,200);assert.equal(stock(),1384500);assert.equal((await call('fuel','member',movement)).body.replayed,true);assert.equal(stock(),1384500);assert.equal((await call('fuel','member',{...movement,litres:40})).status,409);assert.equal((await call('fuel','other',movement)).status,409)});
test('Refus stock négatif et avion inconnu, aucune mutation',async()=>{assert.equal((await call('fuel','member',{id:uuid(),kind:'flight',reg:'F-GSZA',litres:2000})).status,409);assert.notEqual((await call('fuel','member',{id:uuid(),kind:'flight',reg:'F-XXXX',litres:2})).status,200);assert.equal(stock(),1384500)});
test('Achat exceptionnel : accès, stock, règlement et confidentialité',async()=>{const b={id:uuid(),kind:'purchase',reg:'F-XXXX',litres:10,buyer:'Acheteur test',price_cents:2500};assert.equal((await call('fuel','member',b)).status,403);assert.equal((await call('fuel','admin2',b)).status,200);assert.equal(stock(),1374500);const r=(await call('data','member')).body.fuel.find(x=>x.id===b.id);assert.equal(r.actor,undefined);assert.equal(r.reg,null);assert.equal(r.buyer,undefined);assert.equal(r.price_cents,undefined);assert.equal((await call('fuel/settle','admin2',{id:b.id})).status,200);assert.equal((await call('fuel/settle','admin2',{id:b.id})).status,200);assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='fuel.settle' AND target=?").get(b.id).n,1);assert.equal(stock(),1374500);assert.equal(db.prepare('SELECT payment FROM fuel WHERE id=?').get(b.id).payment,'settled')});
test('Registre non effaçable et non modifiable',()=>{assert.throws(()=>db.prepare('DELETE FROM fuel WHERE id=?').run(movement.id),/ledger_immutable/);assert.throws(()=>db.prepare('UPDATE fuel SET delta_ml=0 WHERE id=?').run(movement.id));assert.equal(stock(),1374500)});
test('Cuve hors ligne, propriétaire, résolution au ml et réponse perdue',async()=>{
 const b={kind:'flight',id:uuid(),reg:'F-GHKE',owner:'member',litres:1.001,note:'Saisie appareil 2026-12-30'};
 const before=stock();
 assert.equal((await call('fuel','other',b)).status,403);
 assert.equal((await call('fuel','member',{...b,litres:1.0010000001})).status,400);
 assert.equal((await call('fuel','member',b)).body.id,b.id);
 assert.equal((await call('fuel','member',b)).body.replayed,true);
 assert.equal(stock(),before-1001);
});
test('Flotte inconnue par défaut, modification admin2 auditée',async()=>{assert.equal((await call('data','member')).body.aircraft[0].status,'unknown');assert.equal((await call('fleet','admin2',{reg:'F-GHKE',status:'unavailable',note:'Maintenance'})).status,200);assert.equal(db.prepare("SELECT status FROM aircraft WHERE reg='F-GHKE'").get().status,'unavailable')});
test('Publications privées non exposées au site public',async()=>{post=uuid();privatePost=uuid();for(const [id,visibility] of [[post,'public'],[privatePost,'members']])assert.equal((await call('post','admin',{id,title:'Titre',body:'Texte',visibility})).status,200);const p=(await call('public/posts')).body.posts;assert.equal(p.length,1);assert.equal(p[0].id,post);assert.equal(p[0].author,undefined)});
test('Les réactions ne révèlent que les noms aux membres actifs',async()=>{
 const path='likes?post='+post;
 assert.equal((await call(path)).status,401);
 assert.equal((await call(path,'pending')).status,403);
 await call('like','member',{post,liked:true});
 assert.deepEqual((await call(path,'other')).body,{names:['member']});
 await call('like','member',{post,liked:false});
 assert.deepEqual((await call(path,'other')).body,{names:[]});
 assert.equal((await call('likes?post='+uuid(),'member')).status,404);
});
test('Like unique et commentaire idempotent; modération',async()=>{await call('like','member',{post,liked:true});await call('like','member',{post,liked:true});assert.equal(db.prepare('SELECT count(*) n FROM likes').get().n,1);const b={id:uuid(),post,body:'Merci'};await call('comment','member',b);await call('comment','member',b);const replies=(await call('comments?post='+post,'member')).body.comments;assert.equal(replies.length,1);assert.equal(replies[0].uid,undefined);assert.equal(replies[0].is_author,1);assert.equal((await call('comments?post='+post,'other')).body.comments[0].is_author,0);assert.equal((await call('comment/hide','other',{id:b.id})).status,403);assert.equal((await call('comment/hide','admin2',{id:b.id})).status,200);assert.equal((await call('comments?post='+post,'member')).body.comments.length,0)});
test('Documents : refus membre, upload instructeur, téléchargement protégé',async()=>{doc=uuid();const b={id:doc,title:'Checklist',category:'Interne',content:Buffer.from('%PDF-1.4\nTest').toString('base64')};assert.equal((await call('document','member',b)).status,403);assert.equal((await call('document','instructor',b)).status,200);assert.equal((await call('data','member')).body.docs.length,0);assert.equal((await call('data','instructor')).body.docs.length,1);assert.equal((await call('document/'+doc,'member')).status,403);const r=await onRequest({request:new Request(origin+'/api/v4/document/'+doc,{headers:{Cookie:'__Host-apam_session='+token.instructor}}),env});assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'application/pdf');assert.match(r.headers.get('Cache-Control'),/no-store/)});
test('Admin2 ne peut pas s’élever ni modifier un admin; révocation session',async()=>{assert.equal((await call('member','admin2',{uid:'member',role:'admin',state:'active'})).status,403);assert.equal((await call('member','admin2',{uid:'admin',role:'member',state:'suspended'})).status,403);assert.equal((await call('member','admin2',{uid:'other',role:'member',state:'suspended'})).status,200);assert.equal((await call('data','other')).status,401);assert.throws(()=>db.prepare("UPDATE members SET state='suspended' WHERE uid='admin'").run(),/last_admin/)});
test('Aucun secret ni cache dans réponse API',async()=>{const r=await onRequest({request:new Request(origin+'/api/v4/data',{headers:{Cookie:'__Host-apam_session='+token.member}}),env});assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal((await r.text()).includes(token.member),false)});

test('Publication : répétition idempotente, contenu différent refusé et audit unique',async()=>{const b={id:uuid(),title:'Nouvelle',body:'Message',visibility:'members'};assert.equal((await call('post','admin2',b)).status,200);assert.equal((await call('post','admin2',b)).body.replayed,true);assert.equal((await call('post','admin2',{...b,body:'Autre'})).status,409);assert.equal((await call('post','admin',b)).status,409);assert.equal(db.prepare('SELECT count(*) n FROM audit WHERE target=? AND action=\'post.create\'').get(b.id).n,1)});

test('Publications : auteur démobilisé, refus des autres membres et modération par les responsables',async()=>{
 const key=uuid(),payload={id:key,title:'Réunion',body:'Ancien texte',visibility:'members',event_at:'2027-01-16T17:00:00.000Z',event_place:'Club',photo:Buffer.from([255,216,255,224,0,0]).toString('base64'),photo_mime:'image/jpeg'};
 assert.equal((await call('post','admin2',payload)).status,200);
 assert.equal((await call('data','admin2')).body.posts.find(p=>p.id===key).is_author,1);
 assert.equal((await call('data','member')).body.posts.find(p=>p.id===key).is_author,0);
 const update={id:key,title:'Réunion corrigée',body:'Nouveau texte',visibility:'members',event_at:null,event_place:''};
 assert.equal((await call('post/update','member',{...update,author:'member',is_author:1,role:'admin'})).status,403);
 assert.equal((await call('post/hide','member',{id:key})).status,403);
 assert.equal((await call('post/update','pending',update)).status,403);
 assert.equal((await call('post/update','admin',{...update,title:''})).status,400);
 assert.equal((await call('like','member',{post:key,liked:true})).status,200);
 assert.equal((await call('comment','member',{post:key,id:uuid(),body:'Merci !'})).status,200);
 db.prepare("UPDATE members SET role='member' WHERE uid='admin2'").run();
 try{
  assert.equal((await call('post','admin2',payload)).status,403);
  assert.equal((await call('post/update','admin2',{...update,visibility:'public'})).status,403);
  assert.equal((await call('post/update','admin2',update)).status,200);
  const p=(await call('data','member')).body.posts.find(p=>p.id===key);
  assert.equal(p.title,update.title);assert.equal(p.likes,1);assert.equal(p.comments,1);assert.equal(p.has_photo,1);assert.equal(p.event_at,null);
  assert.equal((await call('post/update','admin',{...update,remove_photo:true,photo:payload.photo,photo_mime:payload.photo_mime})).status,400);
  assert.equal((await call('post/update','admin',{...update,visibility:'public',remove_photo:true})).status,200);
  assert.equal((await call('public/posts')).body.posts.find(p=>p.id===key).has_photo,0);
  assert.equal((await call('public/posts')).body.posts.find(p=>p.id===key).is_author,undefined);
  assert.equal((await call('post/hide','admin2',{id:key})).status,200);
  assert.equal((await call('post/update','admin',update)).status,404);
  assert.equal((await call('public/posts')).body.posts.some(p=>p.id===key),false);
  assert.equal((await call('comments?post='+key,'member')).status,404);
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE target=? AND action='post.update'").get(key).n,2);
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE target=? AND action='post.hide'").get(key).n,1);
 }finally{db.prepare("UPDATE members SET role='admin2' WHERE uid='admin2'").run()}
});
test('Modération président et admin 2 sur les publications d’autrui',async()=>{
 const k=uuid(),b={id:k,title:'Original',body:'Contenu',visibility:'public'};
 assert.equal((await call('post','admin',b)).status,200);
 db.prepare("UPDATE members SET role='president' WHERE uid='instructor'").run();
 try{assert.equal((await call('post/update','instructor',{...b,title:'Corrigé'})).status,200);
 assert.equal((await call('post/hide','admin2',{id:k})).status,200);
 assert.equal((await call('public/posts')).body.posts.some(p=>p.id===k),false);
 assert.equal((await call('post/hide','admin',{id:uuid()})).status,404);
 }finally{db.prepare("UPDATE members SET role='instructor' WHERE uid='instructor'").run()}
});

test('Migration: seul un e-mail vérifié et approuvé active une fois le compte membre',async(t)=>{
 const oldKey=env.FIREBASE_API_KEY; env.FIREBASE_API_KEY='test-not-a-real-key';
 const email='legacy@example.invalid',uid='legacy-user';
 db.prepare('INSERT INTO legacy_roster(email,name) VALUES(?,?)').run(email,'Nom vérifié');
 db.prepare("INSERT INTO members(uid,email,name) VALUES(?,?,?)").run(uid,email,'Nom saisi');
 let account={localId:uid,email,emailVerified:false};
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
  const body=JSON.parse(options.body);const reply=String(url).includes('signInWithPassword')?{localId:uid,idToken:'test-id-token'}:{users:[account]};
  return new Response(JSON.stringify(reply),{status:200});
 });
 try{
  const payload={email,password:'not-a-real-password'};
  assert.equal((await call('login',null,payload)).status,403);
  assert.equal(db.prepare('SELECT claimed_uid FROM legacy_roster WHERE email=?').get(email).claimed_uid,null);
  account={...account,emailVerified:true,email:'wrong@example.invalid'};
  assert.equal((await call('login',null,payload)).status,401);
  account={...account,email};
  const login=await call('login',null,payload);
  assert.equal(login.status,200); assert.equal(login.body.user.state,'active'); assert.equal(login.body.user.role,'member');assert.equal(login.body.user.name,'Nom vérifié');
  assert.equal(db.prepare('SELECT claimed_uid FROM legacy_roster WHERE email=?').get(email).claimed_uid,uid);
  await call('login',null,payload);
  assert.equal(db.prepare("SELECT count(*) n FROM audit WHERE action='member.migration' AND target=?").get(uid).n,1);
  assert.equal((await call('member','admin',{uid,role:'member',state:'suspended'})).status,200);
  assert.equal((await call('login',null,payload)).status,403);
 }finally{mock.mock.restore();env.FIREBASE_API_KEY=oldKey}
});

test('Migration: décision du bureau prévaut, privilèges jamais attribués automatiquement',async(t)=>{
 const oldKey=env.FIREBASE_API_KEY;env.FIREBASE_API_KEY='test-not-a-real-key';
 let account;
 const mock=t.mock.method(globalThis,'fetch',async(url)=>new Response(JSON.stringify(String(url).includes('signInWithPassword')?{localId:account.localId,idToken:'test'}:{users:[account]}),{status:200}));
 try{
  for(const [uid,role,approved] of [['manual-pending','member',true],['privileged-pending','instructor',true],['stranger-pending','member',false]]){
   const email=uid+'@example.invalid';account={localId:uid,email,emailVerified:true};
   db.prepare('INSERT INTO members(uid,email,name,role) VALUES(?,?,?,?)').run(uid,email,uid,role);
   if(approved)db.prepare('INSERT INTO legacy_roster(email,name) VALUES(?,?)').run(email,uid);
   if(uid==='manual-pending')assert.equal((await call('member','admin',{uid,role:'member',state:'pending'})).status,200);
   const r=await call('login',null,{email,password:'not-a-real-password'});
   assert.equal(r.status,200);assert.equal(r.body.user.state,'pending');assert.equal(r.body.user.role,role);
  }
 }finally{mock.mock.restore();env.FIREBASE_API_KEY=oldKey}
});
test('Brouillons du bureau inaccessibles au public et aux membres',async()=>{
 const value={contact:'Brouillon interne',tarifs:'À vérifier'};
 db.prepare("UPDATE settings SET key='site',value=? WHERE key='site_draft'").run(JSON.stringify({contact:'Ancien texte'}));
 assert.equal((await call('admin','admin')).body.site.contact,'Ancien texte');
 assert.equal((await call('settings','admin',{key:'site',value})).status,200);
 assert.equal(db.prepare("SELECT value FROM settings WHERE key='site'").get(),undefined);
 for(const role of [undefined,'member','admin'])assert.equal((await call('public/site',role)).status,404);
 assert.equal((await call('admin','member')).status,403);
 assert.equal((await call('admin','admin')).body.site.contact,value.contact);
 assert.doesNotMatch(JSON.stringify((await call('data','member')).body),/Brouillon interne/);
});
test('Rectification du TB200 au premier login gestionnaire en préproduction uniquement',async t=>{
 const preview={...env,FIREBASE_API_KEY:'fake-test',APAM_ENV:'preview',FIREBASE_PROJECT_ID:'apam-v4-preproduction'};
 const base='https://apam-v4-preview.pages.dev';
 let uid;
 t.mock.method(globalThis,'fetch',async url=>Response.json(String(url).includes('signInWithPassword')?{localId:uid,idToken:'test'}:{users:[{localId:uid,email:uid+'@example.invalid',emailVerified:true}]}));
 async function login(user){
  uid=user;
  const request=new Request(base+'/api/v4/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email:user+'@example.invalid',password:'fake-password'})});
  assert.equal((await onRequest({request,env:preview})).status,200);
 }
 const ledger=()=>db.prepare('SELECT * FROM fuel ORDER BY id').all();
 const before=ledger();
 const previous=db.prepare("SELECT value FROM settings WHERE key='site_draft'").get().value;
 db.exec("UPDATE settings SET key='site' WHERE key='site_draft'");
 db.exec("UPDATE aircraft SET reg='F-GYJL',status='unavailable',note='Test' WHERE reg='F-GSZA'");
 await login('member');
 assert.ok(db.prepare("SELECT reg FROM aircraft WHERE reg='F-GYJL'").get());
 assert.equal(db.prepare("SELECT value FROM settings WHERE key='site'").get().value,previous);
 await login('admin');await login('admin');
 assert.equal(db.prepare("SELECT value FROM settings WHERE key='site'").get(),undefined);
 assert.equal(db.prepare("SELECT value FROM settings WHERE key='site_draft'").get().value,previous);
 const plane=db.prepare("SELECT * FROM aircraft WHERE reg='F-GSZA'").get();
 assert.equal(plane.status,'unavailable');assert.equal(plane.note,'Test');
 assert.equal(db.prepare("SELECT COUNT(*) n FROM audit WHERE action='fleet.correct'").get().n,1);
 assert.deepEqual(ledger(),before);
 assert.ok(!db.prepare("SELECT reg FROM aircraft WHERE reg='F-GYJL'").get());
});

test('APAM Test sans liste de reprise : connexion en attente, validation manuelle et reconnexion',async t=>{
 db.exec('ALTER TABLE legacy_roster RENAME TO paused_roster');
 const email='new-test@example.invalid',uid='fresh-test';
 const login=()=>call('login',null,{email,password:'fictitious-only'});
 const mock=t.mock.method(globalThis,'fetch',async url=>Response.json(String(url).includes('signInWithPassword')?{idToken:'test',localId:uid}:{users:[{email,localId:uid,emailVerified:true}]}));
 try{
  assert.equal((await call('health')).body.registration,'manual');
  const pending=await login();
  assert.equal(pending.status,200);assert.equal(pending.body.user.state,'pending');
  assert.equal((await call('member','admin2',{uid,role:'member',state:'active'})).status,200);
  assert.equal((await login()).body.user.state,'active');
  mock.mock.mockImplementation(async()=>Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400}));
  assert.match((await login()).body.error,/APAM Test/);
 }finally{mock.mock.restore();db.exec('ALTER TABLE paused_roster RENAME TO legacy_roster')}
});

test('Cloudflare : les redirections Firebase sont refusées sans transmettre les identifiants',async t=>{
 let sent=0,mode;
 const mock=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  sent++;mode=opts.redirect;
  return new Response(null,{status:307,headers:{Location:'https://example.invalid/'}});
 });
 try{
  const res=await call('login',null,{email:'redirect@example.invalid',password:'unit-test-only'});
  assert.equal(mode,'manual');assert.equal(sent,1);assert.equal(res.status,503);
  assert.match(res.body.error,/Redirection/);
 }finally{mock.mock.restore()}
});

test('Les vues sont agrégées par page publique et réservées à la gestion',async()=>{
 assert.equal((await call('traffic')).status,401);
 assert.equal((await call('traffic','member')).status,403);
 assert.deepEqual((await call('traffic','admin')).body.rows,[]);
 const view=page=>call('public/view',null,{page});
 for(const page of ['mon-compte','contact?nom=test','admin','index.html'])assert.equal((await view(page)).status,400);
 assert.equal((await call('public/view',null,{page:'index'},{headers:{Origin:'https://example.invalid'}})).status,403);
 for(const page of ['index','contact','index'])assert.equal((await view(page)).status,200);
 const {days,rows}= (await call('traffic','admin')).body;
 assert.equal(days.length,30);
 assert.deepEqual(rows,[{day:days.at(-1),page:'contact',views:1},{day:days.at(-1),page:'index',views:2}]);
 db.exec("UPDATE site_views SET day='2020-01-01'");
 assert.deepEqual((await call('traffic','admin')).body.rows,[]);
 await view('index');
 assert.equal((await call('traffic','admin')).body.rows[0].views,1);
});
test('Changement de compte dans un autre onglet avant une écriture',async()=>{
 const before=stock();
 const r=await call('fuel','admin',{id:uuid(),kind:'delivery',litres:1},{headers:{'X-APAM-Account':'other'}});
 assert.equal(r.status,401);assert.equal(stock(),before);
});
test('Réinitialisation limitée et reprise d’inscription sans divulguer le compte',async t=>{
 const email='reprise@example.invalid',b={email,name:'Alex',password:'mot-de-passe-fictif'};
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'QUOTA_EXCEEDED'}},{status:429}));
 assert.equal((await call('reset',null,b)).status,429);
 mock.mock.mockImplementation(async()=>Response.json({error:{message:'EMAIL_EXISTS'}},{status:400}));
 const r=await call('register',null,b);
 assert.equal(r.status,400);assert.match(r.body.error,/renvoi/);assert.doesNotMatch(r.body.error,/EMAIL_EXISTS|adresse déjà/);
});
test('Un achat ancien reste à régler après 100 mouvements, seul le bureau le voit',async()=>{
 const id=uuid();
 assert.equal((await call('fuel','admin',{kind:'purchase',id,litres:1,buyer:'Pilote fictif',reg:'F-TEST',price_cents:215})).status,200);
 const insert=db.prepare("INSERT INTO fuel(id,kind,delta_ml,actor,created_at) VALUES(?,'delivery',1,'admin','2099-01-01')");
 for(let i=0;i<101;i++)insert.run(uuid());
 const data=(await call('data','admin')).body;
 assert.equal(data.fuel.length,100);
 assert.ok(!data.fuel.some(f=>f.id===id));
 assert.ok(data.outstanding.some(f=>f.id===id));
 assert.equal((await call('data','member')).body.outstanding,undefined);
 assert.equal((await call('fuel/settle','admin',{id})).status,200);
 assert.ok(!(await call('data','admin')).body.outstanding.some(f=>f.id===id));
});

test('Participation et vote modifiables, uniques et réservés aux membres actifs',async()=>{
 const post=uuid(),event_at='2099-06-05T14:00:00.000Z';
 const b={id:post,title:'Journée club',body:'Quelle date ?',event_at,visibility:'public',poll:{question:'Quand ?',options:['Samedi','Dimanche']}};
 assert.equal((await call('post','admin',{...b,poll:{question:'?',options:['A','a']}})).status,400);
 assert.equal((await call('post','admin',b)).status,200);
 assert.equal((await call('post','admin',b)).body.replayed,true);
 assert.equal((await call('post','admin',{...b,poll:null})).status,409);
 const answer=(kind,rest,user='member')=>call('answer',user,{post,kind,...rest});
 const join={join:true,event_at};
 assert.equal((await answer('event',join,'pending')).status,403);
 assert.equal((await answer('event',join)).status,200);
 await answer('event',join);
 assert.equal((await answer('poll',{choice:5})).status,400);
 assert.equal((await answer('poll',{choice:0})).status,200);
 await answer('poll',{choice:1});
 const read=async()=> (await call('data','member')).body.posts.find(p=>p.id===post);
 const p=await read();assert.deepEqual(p.poll.counts,[0,1]);assert.equal(p.poll.mine,1);
 assert.equal(p.participants,1);assert.equal(p.attending,true);
 const pub=(await call('public/posts')).body.posts.find(p=>p.id===post);
 assert.ok(pub&&!pub.poll&&!pub.participants);
 assert.equal((await answer('close',{})).status,403);
 assert.equal((await answer('close',{},'admin')).status,200);
 assert.equal((await answer('poll',{choice:0})).status,409);
 assert.equal((await answer('event',{join:false})).status,200);
 assert.ok(!(await read()).attending);
 await call('post/hide','admin',{id:post});
 assert.equal((await call('likes?post='+post,'member')).status,404);
 assert.equal((await answer('event',join)).status,409);
});
test('Diagnostic sans écriture de stock, références en attente et droits du bureau',async()=>{
 const ref=uuid(),before=stock();
 assert.equal((await call('diagnostic','member')).status,403);
 assert.equal((await call('fuel/pending','member',{refs:[ref]})).status,200);
 const result=await call('diagnostic','admin2');
 assert.equal(result.status,200);assert.equal(result.body.signals[0].ref,ref);
 assert.equal(result.body.tank.ledger,before);assert.equal(stock(),before);
 await call('fuel','member',{kind:'flight',reg:'F-GHKE',id:ref,litres:1});
 assert.equal((await call('diagnostic','admin')).body.signals.length,0);
 assert.equal((await call('report','admin2')).status,403);
 assert.equal((await call('threshold','member',{litres:1})).status,403);
 db.exec("UPDATE members SET role='president' WHERE uid='instructor'");
 for(const user of ['instructor','admin']){
  assert.equal((await call('threshold',user,{litres:100.001})).status,200);
  const report=await call('report',user);
  assert.equal(report.status,200);assert.equal(report.body.threshold,100001);
  assert.equal(report.body.tank.stock_ml,before-1000);
  assert.ok(report.body.planes.some(p=>p.reg==='F-GHKE'));
 }
 assert.equal((await call('report?month=2026-13','admin')).status,400);
});
test('Le compteur conserve deux jours espacés de 30 jours et limite les données anciennes',async()=>{
 const day=(await call('traffic','admin')).body.days[29];
 db.prepare("INSERT OR REPLACE INTO site_views VALUES('tarifs',1,date(?,'-30 days'),9)").run(day);
 await call('public/view',null,{page:'tarifs'});
 assert.equal(db.prepare("SELECT sum(views) n FROM site_views WHERE page='tarifs'").get().n,10);
 assert.ok((await call('traffic','admin')).body.months.reduce((n,x)=>n+x.total,0)>=10);
});
