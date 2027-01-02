import {enabled as mailEnabled,sendNotice,history as mailHistory,inspect as inspectMail} from '../../../server/mail.js';
import {handlePush,enqueue,notifyRegistration,deliver} from '../../../server/push.js';
import {guidesFor} from '../../../server/guides.js';
import {verifyProductionFirebase,PROD_ID} from '../../../scripts/verify-production-firebase.js';
// Cloudflare Pages Functions + D1. No legacy PIN, anonymous Firebase or browser database access.
const roles=['member','instructor','staff','admin2','president','admin'];
// 'staff' désigne les gestionnaires (valeur d'origine de la base, conservée pour éviter une migration).
const technical=['admin2','admin'];
const directors=['president',...technical];
const managers=['staff',...directors];
const publishers=['instructor',...managers];
const docRoles=publishers;
// Rôles que chacun peut modifier et attribuer. Le président et les adjoints restent à l'administrateur.
const grants={staff:['member','instructor'],president:['member','instructor','staff'],admin2:['member','instructor','staff'],admin:roles};
const encoder=new TextEncoder();
const cookieName='__Host-apam_session';
const sessionTTL=30*24*3600;
class ApiError extends Error{constructor(status,message){super(message);this.status=status}}
const fail=(status,message)=>{throw new ApiError(status,message)};
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...extra}});
const hash=async(s)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const now=()=>Math.floor(Date.now()/1000);
const str=(v,max=100,required=true)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))fail(400,'Champ invalide.');return v.trim()};
const id=(v)=>{if(typeof v!=='string'||!/^[0-9a-f-]{36}$/i.test(v))fail(400,'Identifiant invalide.');return v};
const ml=(v)=>{if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>100000||Math.round(v*1000)/1000!==v||v===0)fail(400,'Quantité invalide (3 décimales maximum).');return Math.round(v*1000)};
const checkRole=(u,allowed)=>{if(!allowed.includes(u.role))fail(403,'Action non autorisée.')};
const isManager=u=>managers.includes(u.role);
// Les anciennes versions peuvent rester accessibles à leur URL de déploiement.
// Déplacer la ligne avec sa valeur d’origine au lieu de réutiliser leur clé publique.
const moveDraft=db=>stmt(db,"UPDATE settings SET key='site_draft' WHERE key='site' AND NOT EXISTS(SELECT 1 FROM settings WHERE key='site_draft')");
const cookie=(v,age=sessionTTL)=>`${cookieName}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
const getToken=req=>(req.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
const all=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
const first=async(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const run=async(db,sql,...args)=>db.prepare(sql).bind(...args).run();
const stmt=(db,sql,...args)=>db.prepare(sql).bind(...args);
const audit=(db,u,action,target,detail='')=>stmt(db,'INSERT INTO audit(actor,action,target,detail) VALUES(?,?,?,?)',u.uid,action,target,detail);
async function body(req){const size=Number(req.headers.get('Content-Length')||0);if(size>1500000)fail(413,'Fichier trop volumineux.');if(!req.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'JSON requis.');const t=await req.text();if(t.length>1500000)fail(413,'Fichier trop volumineux.');try{const b=JSON.parse(t);if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b}catch{fail(400,'Requête invalide.')}}
// Demandes envoyées depuis le formulaire du site public. Effacées après 12 mois.
const askSubjects=['Vol découverte','Formation','Tarifs','Adhésion','Autre demande'],askTTL=365*86400;
const askTable=db=>stmt(db,`CREATE TABLE IF NOT EXISTS club_requests(id TEXT PRIMARY KEY,subject TEXT NOT NULL,name TEXT NOT NULL,
 email TEXT NOT NULL,phone TEXT NOT NULL,message TEXT NOT NULL,created INTEGER NOT NULL,done INTEGER,done_by TEXT)`);
async function rate(db,key,max,seconds){const bucket=Math.floor(now()/seconds);const row=await db.prepare('INSERT INTO rate_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END,bucket=excluded.bucket RETURNING count').bind(key,bucket).first();if(row.count>max)fail(429,'Trop de tentatives. Réessaie plus tard.');}
// Existing, individually identified account only. Never create a new
// member or upgrade rights from a login, name or declared email address.
const knownAccountFingerprint='f25b2e6b5273c94174d019920a013d8e6fa5cef2e863a4a823d9ce36f3016ce0';
// Keep the historical audit key and the API flag 'temporary' so older apps still require confirmation.
const manualIdentity=`EXISTS (SELECT 1 FROM audit WHERE action='member.temporary' AND target=members.uid)
 AND NOT EXISTS (SELECT 1 FROM audit WHERE action='member.verified' AND target=members.uid)`;
const knownAccount=async uid=>await hash('apam-v4-production/temporary-member/'+uid)===knownAccountFingerprint;
async function knownMemberLogin(db,uid,email){
 const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
 const digest=await hash(token);
 await db.batch([
  stmt(db,'DELETE FROM sessions WHERE expires<=?',now()),
  stmt(db,`INSERT INTO sessions(hash,uid,expires) SELECT ?,uid,? FROM members
    WHERE uid=? AND email=? AND state='active' AND ${manualIdentity}
    AND (role='member' OR (role='president' AND
      (SELECT detail FROM audit WHERE target=members.uid AND action='member.update'
       ORDER BY id DESC LIMIT 1)='president:active:identity-confirmed'))`,digest,now()+sessionTTL,uid,email)
 ]);
 const member=await first(db,'SELECT m.* FROM members m JOIN sessions s ON m.uid=s.uid WHERE s.hash=? AND s.expires>?',digest,now());
 if(!member)fail(403,'Accès non autorisé. Contacte le bureau.');
 return json({user:memberView(member)},200,{'Set-Cookie':cookie(token)});
}
const registrationTable=db=>stmt(db,`CREATE TABLE IF NOT EXISTS registration_waiting(
 uid TEXT PRIMARY KEY,email TEXT NOT NULL,name TEXT NOT NULL,seen INTEGER NOT NULL)`);
async function trackRegistration(db,uid,email,name){
 if(!uid)return;
 try{
  await db.batch([registrationTable(db),
   stmt(db,'DELETE FROM registration_waiting WHERE seen<?',now()-30*86400),
   stmt(db,`INSERT INTO registration_waiting(uid,email,name,seen)
    SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM members WHERE uid=? OR email=? COLLATE NOCASE)
    ON CONFLICT(uid) DO UPDATE SET email=excluded.email,name=excluded.name,seen=excluded.seen`,
    uid,email,typeof name==='string'?name.trim().slice(0,100):'',now(),uid,email)]);
 }catch{console.warn('APAM registration tracking unavailable')}
}
// Only the last verification request for an outstanding registration. Never store tokens.
const mailTable=db=>stmt(db,`CREATE TABLE IF NOT EXISTS registration_mail(
 uid TEXT PRIMARY KEY REFERENCES registration_waiting(uid) ON DELETE CASCADE,
 outcome TEXT NOT NULL, attempted INTEGER NOT NULL)`);
async function waitingList(db){
 try{
  if(!await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='registration_waiting'"))return [];
  await run(db,'DELETE FROM registration_waiting WHERE seen<?',now()-30*86400);
  let tracking=false;
  try{tracking=!!await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='registration_mail'")}catch{}
  return await all(db,`SELECT w.name,w.email${tracking?',r.outcome,r.attempted':''} FROM registration_waiting w
   ${tracking?'LEFT JOIN registration_mail r ON r.uid=w.uid':''} WHERE NOT EXISTS
   (SELECT 1 FROM members m WHERE m.uid=w.uid OR m.email=w.email COLLATE NOCASE) ORDER BY w.seen DESC LIMIT 100`);
 }catch{return null}
}
// Only after password authentication and Firebase identity lookup.
// Reconstruct the previous attempt without keeping credentials or resending mail.
async function resumeVerification(db,email,uid){
 const key='verify:'+await hash(email);
 const last=await first(db,'SELECT bucket FROM rate_limits WHERE key=?',key);
 const retryAfter=Math.max(0,Math.min(60,(last?.bucket||0)+60-now()));
 let previous;
 try{
  if(await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='registration_mail'"))
   previous=await first(db,'SELECT outcome,attempted FROM registration_mail WHERE uid=?',uid);
 }catch{ /* Missing history cannot grant access or trigger a send. */ }
 const recent=previous?.outcome==='accepted'&&previous.attempted>=now()-300&&previous.attempted>=last?.bucket;
 const error=recent?'Ton e-mail de vérification est parti. Vérifie aussi tes spams. Aucun nouvel e-mail demandé.':
 'Adresse à vérifier. Si le lien est déjà arrivé, ouvre-le puis reconnecte-toi. Sinon, demande un renvoi.';
 return json({code:'verify_required',error,retryAfter,verificationSent:recent},403);
}
async function verification(db,env,idToken,email,created,uid){
 const record=async outcome=>{
  try{
   await db.batch([mailTable(db),stmt(db,`INSERT INTO registration_mail(uid,outcome,attempted)
    SELECT uid,?,? FROM registration_waiting WHERE uid=? AND email=?
    ON CONFLICT(uid) DO UPDATE SET outcome=excluded.outcome,attempted=excluded.attempted`,outcome,now(),uid,email)]);
  }catch{console.warn('APAM mail tracking unavailable')}
 };
 const prefix=created?'Compte créé. ':'';
 let reserved=false;
 const pending=async(reason,message)=>{
  await record(reason);
  console.warn('APAM verification',reason);
  return json({verificationSent:false,retryAfter:reserved?60:0,message:prefix+message});
 };
 try{
  if(!idToken)return pending('token','Envoi non confirmé. Utilise le renvoi avec tes identifiants.');
  const key='verify:'+await hash(email);
  const slot=await first(db,'INSERT INTO rate_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET bucket=excluded.bucket,count=1 WHERE rate_limits.bucket<=excluded.bucket-60 RETURNING bucket',key,now());
  if(!slot){
   const last=await first(db,'SELECT bucket FROM rate_limits WHERE key=?',key);
   const retryAfter=Math.max(1,(last?.bucket??now())+60-now());
   return json({verificationSent:false,retryAfter,message:prefix+'Demande récente. Aucun nouvel envoi. Réessaie dans '+retryAfter+' s.'});
  }
  reserved=true;
  const result=await firebase(env,'sendOobCode',{requestType:'VERIFY_EMAIL',idToken});
  if(result?.email?.toLowerCase()!==email)return pending('unexpected_response','Envoi non confirmé. Vérifie ta boîte mail avant de réessayer dans une minute.');
  await record('accepted');
  return json({verificationSent:true,retryAfter:60,message:prefix+'E-mail de vérification envoyé. Il peut mettre quelques minutes à arriver.'});
 }catch(e){
  if(e.status===429)return pending('limited','Le service limite les envois. Réessaie plus tard ou contacte le bureau.');
  return pending(e.status===400?'refused':'unconfirmed',e.status===400?'Le service a refusé l’envoi. Réessaie plus tard ou contacte le bureau.':'Envoi non confirmé. Vérifie ta boîte mail avant de réessayer dans une minute.');
 }
}
async function firebase(env,action,data){if(!env.FIREBASE_API_KEY)fail(503,'Authentification non configurée.');const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(env.FIREBASE_API_KEY),{method:'POST',redirect:'manual',signal:AbortSignal.timeout(7000),headers:{'Content-Type':'application/json','X-Firebase-Locale':'fr'},body:JSON.stringify(data)}).catch(()=>fail(503,'Le service de connexion ne répond pas. Réessaie dans un instant.'));if(r.status>=300&&r.status<400)fail(503,'Redirection du service de connexion refusée.');const j=await r.json().catch(()=>fail(503,'Réponse du service de connexion indisponible.'));if(!r.ok){if(r.status===429||/^(TOO_MANY_ATTEMPTS_TRY_LATER|QUOTA_EXCEEDED)/.test(j?.error?.message||''))fail(429,'Limite de demandes atteinte. Réessaie plus tard.');if(action==='signUp'&&r.status===400)fail(400,'Création impossible. Vérifie tes informations. Si tu as déjà créé ton accès, connecte-toi ou demande un renvoi du lien.');if(env.APAM_ENV==='preview'&&['INVALID_LOGIN_CREDENTIALS','INVALID_PASSWORD','EMAIL_NOT_FOUND'].includes(j.error?.message))fail(400,'Vérifie tes identifiants APAM Test. Les comptes du site officiel sont séparés.');if(r.status>=500)fail(503,'Authentification temporairement indisponible.');fail(400,'Impossible de terminer cette demande. Vérifie tes informations ou réessaie plus tard.')}return j}
async function auth(req,db,allowPending=false){const token=getToken(req);if(!/^[a-f0-9]{64}$/.test(token))fail(401,'Connecte-toi.');const u=await first(db,'SELECT m.uid,m.email,m.name,m.role,m.state FROM sessions s JOIN members m ON m.uid=s.uid WHERE s.hash=? AND s.expires>?',await hash(token),now());if(!u)fail(401,'Session expirée.');if(!allowPending&&u.state!=='active')fail(403,'Compte non actif.');return u}
const memberView=u=>({uid:u.uid,name:u.name,email:u.email,role:u.role,state:u.state});
// Tables are additive. A read-only member visit never needs to migrate the database.
const hasTable=(db,name)=>first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",name);
async function prepareClub(db){
 if(await hasTable(db,'club_signals'))return;
 await db.batch([
  'CREATE TABLE IF NOT EXISTS club_polls(post TEXT PRIMARY KEY REFERENCES posts(id),spec TEXT NOT NULL,closed INTEGER DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS club_answers(post TEXT REFERENCES posts(id),uid TEXT REFERENCES members(uid),kind TEXT,choice INTEGER,PRIMARY KEY(post,uid,kind))',
  'CREATE TABLE IF NOT EXISTS club_months(month TEXT PRIMARY KEY,active INTEGER,observed TEXT)',
  'CREATE TABLE IF NOT EXISTS club_signals(uid TEXT REFERENCES members(uid),ref TEXT,seen INTEGER,PRIMARY KEY(uid,ref))'
 ].map(sql=>stmt(db,sql)));
}
function pollInput(raw){
 if(raw==null)return null;
 if(!Array.isArray(raw.options)||raw.options.length<2||raw.options.length>5)fail(400,'Propose de deux à cinq réponses.');
 const options=raw.options.map(x=>str(x,80));
 if(new Set(options.map(x=>x.normalize().toLowerCase())).size!==options.length)fail(400,'Chaque réponse doit être différente.');
 return JSON.stringify({question:str(raw.question,180),options});
}
async function addParticipation(db,u,posts){
 if(!posts.length||!await hasTable(db,'club_answers'))return;
 const visible='SELECT id FROM posts WHERE hidden=0 ORDER BY created_at DESC LIMIT 100';
 const index=new Map(posts.map(p=>[p.id,p]));
 for(const r of await all(db,`SELECT * FROM club_polls WHERE post IN (${visible})`)){
  const p=index.get(r.post);
  if(!p)continue;
  const spec=JSON.parse(r.spec);
  p.poll={...spec,closed:!!r.closed,counts:spec.options.map(()=>0),mine:null};
 }
 const rows=await all(db,`SELECT a.post,a.kind,a.choice,count(*) n,max(a.uid=?) mine FROM club_answers a JOIN members m ON m.uid=a.uid WHERE m.state='active' AND a.post IN (${visible}) GROUP BY a.post,a.kind,a.choice`,u.uid);
 for(const r of rows){
  const p=index.get(r.post);
  if(!p)continue;
  if(r.kind==='event'){p.attending=!!r.mine;p.participants=r.n}
  if(r.kind==='poll'&&p.poll){p.poll.counts[r.choice]=r.n;if(r.mine)p.poll.mine=r.choice}
 }
}
async function answer(db,u,b){
 const key=id(b.post);
 await prepareClub(db);
 if(b.kind==='close'){
  checkRole(u,managers);
  if(!await first(db,'UPDATE club_polls SET closed=1 WHERE post=? AND EXISTS(SELECT 1 FROM posts WHERE id=? AND hidden=0) RETURNING post',key,key))fail(404,'Sondage introuvable.');
 }else if(b.kind==='poll'){
  if(!Number.isInteger(b.choice)||b.choice<0||b.choice>4)fail(400,'Réponse invalide.');
  const accepted=await first(db,`INSERT INTO club_answers(post,uid,kind,choice)
   SELECT p.id,?,'poll',? FROM posts p JOIN club_polls c ON c.post=p.id
   WHERE p.id=? AND p.hidden=0 AND c.closed=0 AND ?<json_array_length(c.spec,'$.options')
   ON CONFLICT(post,uid,kind) DO UPDATE SET choice=excluded.choice RETURNING post`,u.uid,b.choice,key,b.choice);
  if(!accepted)fail(409,'Vote indisponible. Actualise la publication.');
 }else if(b.kind==='event'&&typeof b.join==='boolean'){
  if(!b.join)await run(db,"DELETE FROM club_answers WHERE uid=? AND post=? AND kind='event'",u.uid,key);
  else if(!await first(db,`INSERT INTO club_answers(post,uid,kind,choice) SELECT id,?,'event',1 FROM posts
   WHERE id=? AND hidden=0 AND event_at=? AND event_at>?
   ON CONFLICT(post,uid,kind) DO UPDATE SET choice=1 RETURNING post`,u.uid,key,str(b.event_at,35),new Date().toISOString()))fail(409,'Événement passé ou modifié. Actualise la publication.');
 }else fail(400,'Action invalide.');
 return json({ok:true});
}
function monthStart(month,offset=0){
 const [y,m]=month.split('-').map(Number);
 const t=Date.UTC(y,m-1+offset,1);
 const hour=Number(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'}).formatToParts(t).find(p=>p.type==='hour').value);
 return new Date(t-hour*3600000).toISOString();
}
// Seule une annulation est une régularisation rattachée à un avion.
const cancelRow="kind='adjustment' AND reg<>''";
const netKind=`CASE WHEN ${cancelRow} THEN 'flight' ELSE kind END`,netCount=`CASE WHEN ${cancelRow} THEN -1 ELSE 1 END`;
async function clubReport(db,u,month,today){
 checkRole(u,directors);
 if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)||month>today.slice(0,7))fail(400,'Mois invalide.');
 await prepareClub(db);
 const from=monthStart(month),until=monthStart(month,1),current=today.slice(0,7);
 const members=await first(db,"SELECT count(*) FILTER(WHERE state='active') active,count(*) FILTER(WHERE state='pending') pending FROM members");
 await run(db,'INSERT OR REPLACE INTO club_months VALUES(?,?,?)',current,members.active,today);
 const history=await all(db,'SELECT * FROM club_months ORDER BY month DESC LIMIT 12');
 const totals=await all(db,`SELECT ${netKind} kind,sum(delta_ml) ml,sum(${netCount}) n FROM fuel WHERE created_at>=? AND created_at<? GROUP BY 1`,from,until);
 const planes=await all(db,`SELECT reg,-sum(delta_ml) ml,sum(${netCount}) n FROM fuel WHERE ${netKind}='flight' AND created_at>=? AND created_at<? GROUP BY reg ORDER BY ml DESC`,from,until);
 const tank=await first(db,`SELECT stock_ml,updated_at,(SELECT sum(delta_ml) FROM fuel) ledger,
  (SELECT sum(delta_ml) FROM fuel WHERE created_at<?) opening,
  (SELECT sum(delta_ml) FROM fuel WHERE created_at<?) closing,
  (SELECT -sum(delta_ml) FROM fuel WHERE ${netKind} IN ('flight','purchase') AND created_at>=? AND created_at<=?) used,
  (SELECT min(created_at) FROM fuel) since FROM tank WHERE id=1`,from,until,new Date(Date.now()-30*86400000).toISOString(),new Date().toISOString());
 const threshold=(await first(db,"SELECT value FROM settings WHERE key='stock_alert_ml'"))?.value;
 const guests=await all(db,`SELECT a.post,m.name FROM club_answers a JOIN members m ON m.uid=a.uid JOIN posts p ON p.id=a.post
  WHERE a.kind='event' AND p.hidden=0 AND m.state='active' AND p.event_at>? ORDER BY m.name`,new Date().toISOString());
 const views=await hasTable(db,'site_views')?await first(db,'SELECT sum(views) total FROM site_views WHERE substr(day,1,7)=?',month):null;
 return json({month,current,members,history,totals,planes,tank,guests,views:views?.total??null,threshold:threshold==null?null:Number(threshold)});
}
async function diagnostic(db,u,env,host){
 checkRole(u,technical);
 await prepareClub(db);
 const tank=await first(db,'SELECT stock_ml,(SELECT sum(delta_ml) FROM fuel) ledger,updated_at FROM tank WHERE id=1');
 const signals=await all(db,`SELECT m.name,s.ref,s.seen FROM club_signals s JOIN members m ON m.uid=s.uid
  WHERE s.seen>=? AND NOT EXISTS(SELECT 1 FROM fuel f WHERE f.id=s.ref AND f.actor=s.uid) ORDER BY seen LIMIT 100`,now()-90*86400);
 const push=await hasTable(db,'push_jobs')?await first(db,'SELECT count(*) queued,count(*) FILTER(WHERE attempts>0) retries FROM push_jobs WHERE created>=?',now()-86400):null;
 const posts=await first(db,"SELECT count(*) n,max(created_at) latest FROM posts WHERE visibility='public' AND hidden=0");
 const mail=await mailHistory(db,env,host).catch(()=>({unavailable:true}));
 return json({tank,signals,push,posts,mail,at:new Date().toISOString()});
}

const postQuery=`SELECT p.id,p.title,p.body,p.visibility,p.event_at,p.event_place,p.created_at,m.name author,CASE WHEN p.author=? THEN 1 ELSE 0 END is_author,CASE WHEN p.photo IS NULL THEN 0 ELSE 1 END has_photo,(SELECT count(*) FROM likes l WHERE l.post_id=p.id) likes,(SELECT count(*) FROM comments c WHERE c.post_id=p.id AND c.hidden=0) comments,(SELECT count(*) FROM likes l WHERE l.post_id=p.id AND l.uid=?) liked FROM posts p JOIN members m ON m.uid=p.author WHERE p.hidden=0`;
// Le registre reste immuable : annuler ajoute une écriture inverse rattachée au même avion.
const cancelWindow=24*3600000;
async function cancelFuel(db,u,key){
 const old=await first(db,"SELECT actor,reg,delta_ml,created_at FROM fuel WHERE id=? AND kind='flight'",key);
 if(!old)fail(404,'Avitaillement introuvable.');
 if(old.actor!==u.uid)fail(403,'Seule la personne ayant saisi ce plein peut l’annuler.');
 if(Date.parse(old.created_at)<Date.now()-cancelWindow)fail(409,'Annulation possible pendant 24 heures. Contacte le bureau.');
 const h=await hash('cancel:'+key),ref=[h.slice(0,8),h.slice(8,12),'4'+h.slice(13,16),'8'+h.slice(17,20),h.slice(20,32)].join('-');
 if(await first(db,'SELECT id FROM fuel WHERE id=?',ref))return json({ok:true,replayed:true});
 try{await db.batch([stmt(db,"INSERT INTO fuel(id,kind,reg,delta_ml,payment,note,actor) VALUES(?,'adjustment',?,?,'na',?,?)",ref,old.reg,-old.delta_ml,'Annulation '+key,u.uid),audit(db,u,'fuel.cancel',key)])}
 catch(e){if(await first(db,'SELECT id FROM fuel WHERE id=?',ref))return json({ok:true,replayed:true});throw e}
 return json({ok:true});
}
async function data(db,u){const tank=await first(db,'SELECT stock_ml,updated_at FROM tank WHERE id=1');const aircraft=await all(db,'SELECT reg,model,status,note,updated_at FROM aircraft ORDER BY reg');const posts=await all(db,postQuery+' ORDER BY p.created_at DESC LIMIT 100',u.uid,u.uid);const fuel=await all(db,(isManager(u)?
 'SELECT f.id,f.kind,f.reg,f.delta_ml,f.created_at,m.name actor,f.buyer,f.price_cents,f.payment,f.note':
 "SELECT f.id,f.kind,CASE WHEN f.kind IN ('flight','adjustment') THEN f.reg END reg,f.delta_ml,f.created_at")+',f.actor=? mine,CASE WHEN f.kind=\'adjustment\' AND f.reg<>\'\' THEN substr(f.note,12,36) END cancels FROM fuel f JOIN members m ON m.uid=f.actor ORDER BY f.created_at DESC LIMIT 100',u.uid);
 const cancelled=new Set(fuel.map(f=>f.cancels).filter(Boolean)),limit=new Date(Date.now()-cancelWindow).toISOString();
 for(const f of fuel){
  f.cancelled=cancelled.has(f.id);
  f.cancellable=Boolean(f.mine&&f.kind==='flight'&&!f.cancelled&&f.created_at>limit);
  delete f.mine;delete f.cancels;
 }const docs=docRoles.includes(u.role)?await all(db,'SELECT id,title,category,created_at FROM documents WHERE hidden=0 ORDER BY created_at DESC'):[];const contacts=JSON.parse((await first(db,"SELECT value FROM settings WHERE key='contacts'"))?.value||'[]');const outstanding=isManager(u)?await all(db,"SELECT id,buyer,reg,delta_ml,price_cents,created_at FROM fuel WHERE payment='pending' AND kind='purchase' ORDER BY created_at,id"):undefined;
 if(isManager(u)&&tank?.stock_ml!=null){
  const threshold=await first(db,"SELECT value FROM settings WHERE key='stock_alert_ml'");
  if(threshold)tank.low=tank.stock_ml<=Number(threshold.value);
 }
 await addParticipation(db,u,posts);
 const alerts=!!await first(db,'SELECT 1 FROM push_jobs WHERE due<=? LIMIT 1',now()).catch(()=>null);
 return {alerts,tank,aircraft,posts,fuel,outstanding,docs,contacts,asOf:new Date().toISOString()}}
function binary(base64,mime,name){const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));return new Response(bytes,{headers:{'Content-Type':mime,'Content-Disposition':name?'attachment; filename="'+name+'"':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}})}
function validBase64(v,max,mime){if(typeof v!=='string'||v.length>max||v.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))fail(400,'Fichier invalide ou trop volumineux.');let s;try{s=atob(v.slice(0,24))}catch{fail(400,'Fichier invalide.')}if(mime==='application/pdf'&&!s.startsWith('%PDF-'))fail(400,'PDF requis.');if(mime==='image/jpeg'&&!(s.charCodeAt(0)===255&&s.charCodeAt(1)===216))fail(400,'JPEG invalide.');if(mime==='image/png'&&!s.startsWith('\x89PNG\r\n\x1a\n'))fail(400,'PNG invalide.');if(mime==='image/webp'&&!(s.startsWith('RIFF')&&s.slice(8,12)==='WEBP'))fail(400,'WebP invalide.');return v}
export async function onRequest({request:req,env,waitUntil}){try{
 const db=env.APAM_DB;if(!db)fail(503,'Base de données non configurée.');const url=new URL(req.url);const path=url.pathname.replace(/^\/api\/v4\/?/,'').replace(/\/$/,'');const method=req.method;
 // Refuse all API access when the staging domain is bound to an unmarked DB.
 // A label is not a substitute for a dedicated database and a verified key.
 const host=url.hostname,previewHost=host==='apam-v4-preview.pages.dev'||host.endsWith('.apam-v4-preview.pages.dev');
 // Release gate: exact stable production host, pinned Firebase, proven first admin.
 // Deployment aliases remain denied; the official domains share the same production database.
 const notifyMember=(uid,stage)=>{
  if(!mailEnabled(env,host)||pilot)return;
  const run=sendNotice(db,env,host,uid,stage).catch(()=>console.warn('APAM club mail unavailable'));
  if(waitUntil)waitUntil(run);else return run;
 };
 let pilot=false;
 if(!previewHost){
  const production=['aeroclubapam.fr','www.aeroclubapam.fr','apam-v4-production.pages.dev'].includes(host);
  if(!production||env.APAM_ENV!=='production'||url.protocol!=='https:')fail(503,'Espace membres en maintenance.');
  const marker=await first(db,"SELECT value FROM settings WHERE key='environment'");
  if(marker?.value!=='production'||!await first(db,'SELECT id FROM tank WHERE id=1'))
   fail(503,'Base de production non validée.');
  const uid=env.APAM_PILOT_UID,email=env.APAM_PILOT_EMAIL;
  const configured=production&&typeof uid==='string'&&/^[A-Za-z0-9_-]{10,128}$/.test(uid)&&
    typeof email==='string'&&email===email.trim().toLowerCase()&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&
    env.FIREBASE_PROJECT_ID===PROD_ID&&Boolean(env.FIREBASE_API_KEY?.trim());
  const closed=Boolean(await first(db,"SELECT key FROM settings WHERE key IN ('pilot_closed','accounts_closed') AND value='1'"));
  const ready=configured&&!closed&&Boolean(await first(db,"SELECT m.uid FROM members m JOIN audit a ON a.actor=m.uid AND a.target=m.uid AND a.action='admin.bootstrap' WHERE m.uid=? AND m.email=? AND m.role='admin' AND m.state='active' LIMIT 1",uid,email));
  if(method==='GET'&&path==='health')return json({ok:true,accounts:ready?'open':'closed'});
  if(!configured||closed||(!ready&&host!=='apam-v4-production.pages.dev'))fail(503,'Espace membres en maintenance.');
  pilot=!ready;
  if(pilot){
   const allowed=method==='POST'?['login','resend','reset','logout'].includes(path):
     method==='GET'&&(['me','data','admin','comments','likes'].includes(path)||path.startsWith('photo/')||path.startsWith('document/'));
   if(!allowed)fail(503,'L’administrateur doit terminer la première connexion.');
  }
 }
 if(previewHost){
  if(!previewHost||env.APAM_ENV!=='preview'||env.FIREBASE_PROJECT_ID!=='apam-v4-preproduction'||!env.FIREBASE_API_KEY)fail(503,'Configuration de préproduction incorrecte.');
  const marker=await first(db,"SELECT value FROM settings WHERE key='environment'");
  if(marker?.value!=='preview')fail(503,'Base de préproduction non validée.');
 }

 if(!['GET','POST'].includes(method))fail(405,'Méthode non autorisée.');
 if(method==='POST'&&(req.headers.get('Origin')!==url.origin||req.headers.get('Sec-Fetch-Site')==='cross-site'))fail(403,'Origine non autorisée.');
 // Early APAM Test databases predate the optional roster. In that case
 // keep all new registrations pending until a manager explicitly approves.
 const rosterAvailable=async()=>!previewHost||!!await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='legacy_roster'");
 if(path==='health'&&method==='GET'){
  await first(db,'SELECT id FROM tank WHERE id=1');
  return json({ok:true,version:'1.0.0',registration:await rosterAvailable()?'standard':'manual'});
 }
 // One counter per public page and Paris calendar day. Keep the original slots, then assign a distinct slot per new calendar day.
 const reportingDays=()=>{
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const utc=Date.UTC(+parts.year,+parts.month-1,+parts.day);
  return Array.from({length:30},(_,i)=>new Date(utc-(29-i)*86400000).toISOString().slice(0,10));
 };
 if(path==='public/view'&&method==='POST'&&!pilot){
  const {page}=await body(req);
  if(!['index','activite','tarifs','contact','devenir-pilote','install','cookies','confidentialite','cgu','mentions-legales'].includes(page))fail(400,'Page inconnue.');
  const day=reportingDays().at(-1);
  // Plafond quotidien par page : un robot ne doit pas épuiser le quota d'écriture de la base.
  if(await hasTable(db,'site_views')&&(await first(db,'SELECT views FROM site_views WHERE page=? AND day=?',page,day))?.views>=2000)return json({ok:true});
  await run(db,'CREATE TABLE IF NOT EXISTS site_views(page TEXT,slot INTEGER,day TEXT,views INTEGER NOT NULL,PRIMARY KEY(page,slot))');
  await db.batch([stmt(db,'CREATE INDEX IF NOT EXISTS view_dates ON site_views(day,page)'),stmt(db,"DELETE FROM site_views WHERE day<date(?,'-5 years')",day),
   stmt(db,`INSERT INTO site_views(page,slot,day,views) VALUES(?,coalesce((SELECT slot FROM site_views WHERE page=? AND day=? LIMIT 1),?),?,1)
   ON CONFLICT(page,slot) DO UPDATE SET views=CASE WHEN day=excluded.day THEN views+1 ELSE 1 END,
   day=excluded.day WHERE day<=excluded.day`,page,page,day,Date.parse(day)/86400000,day)]);
  return json({ok:true});
 }
 if(path==='public/request'&&method==='POST'&&!pilot){
  const b=await body(req);
  if(b.honey)return json({ok:true}); // Robot : ne rien enregistrer, ne rien révéler.
  const key=id(b.id),subject=str(b.subject,40),name=str(b.name,150),email=str(b.email,200),phone=str(b.phone||'',40,false),message=str(b.message,4000);
  if(!askSubjects.includes(subject)||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))fail(400,'Champ invalide.');
  await rate(db,'ask-ip:'+await hash(req.headers.get('CF-Connecting-IP')||'unknown'),6,3600);
  await rate(db,'ask-all',150,86400);
  await db.batch([askTable(db),stmt(db,'DELETE FROM club_requests WHERE created<?',now()-askTTL),
   stmt(db,'INSERT OR IGNORE INTO club_requests(id,subject,name,email,phone,message,created) VALUES(?,?,?,?,?,?,?)',key,subject,name,email,phone,message,now())]);
  return json({ok:true});
 }
 if(path==='public/posts'&&method==='GET')return json({posts:await all(db,'SELECT id,title,body,event_at,event_place,created_at,CASE WHEN photo IS NULL THEN 0 ELSE 1 END has_photo FROM posts WHERE hidden=0 AND visibility=\'public\' ORDER BY created_at DESC LIMIT 50')});
 if(path.startsWith('public/photo/')&&method==='GET'){const p=await first(db,"SELECT photo,photo_mime FROM posts WHERE id=? AND hidden=0 AND visibility='public'",id(path.split('/').pop()));if(!p?.photo)fail(404,'Image introuvable.');return binary(p.photo,p.photo_mime)}
 if(path==='public/site')fail(404,'Page introuvable.');
 const pushAllowed=!pilot&&url.protocol==='https:'&&((host==='apam-v4-preview.pages.dev'&&env.APAM_ENV==='preview')||(['aeroclubapam.fr','www.aeroclubapam.fr','apam-v4-production.pages.dev'].includes(host)&&env.APAM_ENV==='production'));
 if(['login','register','reset','resend'].includes(path)&&method==='POST'){
  const b=await body(req),email=str(b.email,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'Adresse e-mail invalide.');
  const ip=req.headers.get('CF-Connecting-IP')||'unknown';await rate(db,'auth-ip:'+await hash(ip),240,3600);
  if(pilot&&email!==env.APAM_PILOT_EMAIL)fail(403,'Accès réservé.');
  await rate(db,'auth-email:'+await hash(email),10,900);
  if(!previewHost){try{await verifyProductionFirebase(env)}catch{fail(503,'Connexion momentanément indisponible. Réessaie plus tard.')}}
  if(path==='reset'){try{await firebase(env,'sendOobCode',{requestType:'PASSWORD_RESET',email})}catch(e){if(e.status===503||e.status===429)throw e}return json({message:'Si un compte existe, un e-mail de réinitialisation sera envoyé.'})}
  const password=b.password;if(typeof password!=='string'||!password.length||password.length>128)fail(400,'Mot de passe invalide.');if(path==='register'){
   const name=str(b.name,100);if(password.length<12)fail(400,'12 caractères minimum.');const j=await firebase(env,'signUp',{email,password,displayName:name,returnSecureToken:true});
   if(typeof j?.localId!=='string'||!j.localId.trim()||(j.email!==undefined&&j.email?.toLowerCase()!==email))fail(503,'Création non confirmée. Essaie de te connecter avant de recommencer.');
   await trackRegistration(db,j.localId,email,name);
   return await verification(db,env,j.idToken,email,true,j.localId);
  }
  const j=await firebase(env,'signInWithPassword',{email,password,returnSecureToken:true});const info=await firebase(env,'lookup',{idToken:j.idToken});const account=info.users?.[0];if(!account||account.localId!==j.localId||typeof account.email!=='string'||account.email.toLowerCase()!==email)fail(401,'Connexion invalide.');
  if(pilot&&account.localId!==env.APAM_PILOT_UID)fail(403,'Accès réservé.');
  if(account.emailVerified!==true){
   if(path==='login'&&!pilot&&!previewHost&&env.APAM_ENV==='production'&&
      await knownAccount(account.localId))
    return await knownMemberLogin(db,account.localId,email);
   if(!pilot)await trackRegistration(db,j.localId,email,account.displayName);
   if(path==='resend')return await verification(db,env,j.idToken,email,false,j.localId);
   return await resumeVerification(db,email,j.localId);
  }
  if(pilot&&path==='resend')return json({alreadyVerified:true,message:'Adresse déjà vérifiée. Tu peux te connecter.'});
  if(pilot){
   // Initialisation unique : aucune élévation d'un compte existant, aucune liste importée.
   await db.batch([
    stmt(db,"INSERT INTO members(uid,email,name,role,state) SELECT ?,?,?,'admin','active' WHERE NOT EXISTS(SELECT 1 FROM members)",j.localId,email,'Administrateur APAM'),
    stmt(db,"INSERT INTO audit(actor,action,target,detail) SELECT ?, 'admin.bootstrap', ?, 'verified-pilot' WHERE changes()>0",j.localId,j.localId)
   ]);
   const selected=await first(db,'SELECT uid,email,role,state FROM members WHERE uid=?',j.localId);
   if(!selected||selected.email!==email||selected.role!=='admin'||selected.state!=='active')fail(403,'Compte administrateur non autorisé.');
  }
  // Une session ouverte avant le dernier changement de mot de passe ne doit pas lui survivre.
  const passwordChanged=Math.floor(Number(account.passwordUpdatedAt||0)/1000)||0;
  let created=false;
  let u=await first(db,'SELECT * FROM members WHERE uid=?',j.localId);if(!u){created=!!await first(db,'INSERT INTO members(uid,email,name) VALUES(?,?,?) ON CONFLICT(uid) DO NOTHING RETURNING uid',j.localId,email,str((typeof account.displayName==='string'&&account.displayName.trim()?account.displayName.trim():email.split('@')[0]).slice(0,100),100));u=await first(db,'SELECT * FROM members WHERE uid=?',j.localId)}
  if(u.email.toLowerCase()!==email)fail(403,'Adresse du compte modifiée. Contacte le bureau.');
  if(u.state==='suspended')fail(403,'Compte suspendu. Contacte le bureau.');
  if(!previewHost&&!pilot&&await knownAccount(u.uid)){
   await run(db,`INSERT INTO audit(actor,action,target,detail) SELECT uid,'member.verified',uid,'Firebase'
    FROM members WHERE uid=? AND ${manualIdentity}`,u.uid);
  }
  // Only a verified identity may claim a one-time, explicitly approved ordinary-member entry.
  // Never restore elevated privileges or reactivate a suspended account.
  if(u.state==='pending'&&u.role==='member'&&await rosterAvailable()){
   await db.batch([
    stmt(db,"UPDATE members SET state='active',name=(SELECT name FROM legacy_roster WHERE email=? COLLATE NOCASE) WHERE uid=? AND email=? COLLATE NOCASE AND state='pending' AND role='member' AND EXISTS(SELECT 1 FROM legacy_roster WHERE email=? COLLATE NOCASE AND claimed_uid IS NULL)",email,u.uid,email,email),
    stmt(db,"INSERT INTO audit(actor,action,target,detail) SELECT ?, 'member.migration', ?, 'verified-email' WHERE changes()>0",u.uid,u.uid),
    stmt(db,"UPDATE legacy_roster SET claimed_uid=?,claimed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE email=? COLLATE NOCASE AND claimed_uid IS NULL AND EXISTS(SELECT 1 FROM members WHERE uid=? AND email=? COLLATE NOCASE AND role='member' AND state='active')",u.uid,email,u.uid,email)
   ]);
   u=await first(db,'SELECT * FROM members WHERE uid=?',u.uid);
  }
  if(u.state==='suspended')fail(403,'Compte suspendu. Contacte le bureau.');
  try{
   if(await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='registration_waiting'"))
    await run(db,'DELETE FROM registration_waiting WHERE uid=? OR email=? COLLATE NOCASE',u.uid,email);
  }catch{console.warn('APAM waiting list cleanup deferred')}
  if(created&&u.state==='pending'&&u.role==='member')await notifyMember(u.uid,'pending');
  if(created&&pushAllowed&&u.state==='pending'&&u.role==='member'){
   const notify=notifyRegistration(db,u.uid).catch(()=>console.warn('APAM registration notification unavailable'));
   if(waitUntil)waitUntil(notify);else await notify;
  }
  if(path==='resend')return json({alreadyVerified:true,message:u.state==='pending'?'Adresse vérifiée. Ton inscription est en attente de validation par le bureau.':'Adresse déjà vérifiée. Tu peux te connecter avec ton mot de passe.'});
  if(u.state==='active'&&isManager(u))await db.batch([moveDraft(db),stmt(db,'CREATE INDEX IF NOT EXISTS audit_target ON audit(target,action)')]);
  // Rectification unique de l’ancienne flotte de test, uniquement lors d’une connexion validée.
  // Les mouvements de carburant conservent leur immatriculation d’origine.
  if(previewHost&&u.state==='active'&&isManager(u)&&await first(db,"SELECT reg FROM aircraft WHERE reg='F-GYJL' AND model='Socata TB200'")){
   await db.batch([
    stmt(db,"UPDATE aircraft SET reg='F-GSZA' WHERE reg='F-GYJL' AND model='Socata TB200' AND NOT EXISTS (SELECT 1 FROM aircraft WHERE reg='F-GSZA')"),
    stmt(db,"INSERT INTO audit(actor,action,target,detail) SELECT ?, 'fleet.correct', 'F-GSZA', 'F-GYJL' WHERE changes()>0",u.uid)
   ]);
  }
  const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');await db.batch([stmt(db,'DELETE FROM sessions WHERE expires<=? OR (uid=? AND expires<?)',now(),u.uid,passwordChanged?passwordChanged+sessionTTL:0),stmt(db,'INSERT INTO sessions(hash,uid,expires) VALUES(?,?,?)',await hash(token),u.uid,now()+sessionTTL)]);return json({user:memberView(u)},200,{'Set-Cookie':cookie(token)});
 }
 if(path==='logout'&&method==='POST'){const t=getToken(req);if(t)await run(db,'DELETE FROM sessions WHERE hash=?',await hash(t));return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 const u=await auth(req,db,['me','start'].includes(path));
 if(pilot&&(u.uid!==env.APAM_PILOT_UID||u.email!==env.APAM_PILOT_EMAIL||u.role!=='admin'||u.state!=='active'))fail(403,'Accès réservé.');
 const expected=req.headers.get('X-APAM-Account');
 if(expected&&expected!==u.uid)fail(401,'Compte modifié. Reconnecte-toi.');
 if(path==='diagnostic'&&method==='GET')return await diagnostic(db,u,env,host);
 if(path==='report'&&method==='GET'){
  const today=reportingDays().at(-1);
  return await clubReport(db,u,url.searchParams.get('month')||today.slice(0,7),today);
 }
 if(path==='traffic'&&method==='GET'){
  checkRole(u,directors);
  const days=reportingDays();
  const ready=await first(db,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='site_views'");
  return json({days,months:ready?await all(db,"SELECT substr(day,1,7) month,sum(views) total FROM site_views WHERE day>=date(?,'-5 years') GROUP BY month ORDER BY month DESC",days[29]):[],rows:ready?await all(db,'SELECT day,page,views FROM site_views WHERE day BETWEEN ? AND ? ORDER BY day,page',days[0],days[29]):[]});
 }
 if(['me','start'].includes(path)&&method==='GET'){
  const profile=memberView(u);
  if(u.state==='active'){
   try{
    const last=await first(db,"SELECT action,created_at FROM audit WHERE target=? AND action IN ('member.approved','member.update') ORDER BY id DESC LIMIT 1",u.uid);
    if(last?.action==='member.approved')profile.approvedAt=last.created_at;
   }catch{console.warn('APAM approval date unavailable')}
  }
  return json(path==='me'?{user:profile}:{user:profile,data:u.state==='active'?await data(db,u):null});
 }
 if(path==='data'&&method==='GET')return json(await data(db,u));
 if(path==='likes'&&method==='GET'){
  const post=id(url.searchParams.get('post'));
  if(!await first(db,'SELECT id FROM posts WHERE id=? AND hidden=0',post))fail(404,'Publication introuvable.');
  const rows=await all(db,`SELECT m.name FROM likes l JOIN members m ON m.uid=l.uid
   JOIN posts p ON p.id=l.post_id WHERE p.id=? AND p.hidden=0 ORDER BY m.name COLLATE NOCASE`,post);
  return json({names:rows.map(r=>r.name)});
 }
 if(path==='comments'&&method==='GET'){const post=id(url.searchParams.get('post'));if(!await first(db,'SELECT id FROM posts WHERE id=? AND hidden=0',post))fail(404,'Publication introuvable.');return json({comments:await all(db,'SELECT c.id,c.body,c.created_at,(c.uid=?) is_author,m.name author FROM comments c JOIN members m ON m.uid=c.uid WHERE c.post_id=? AND c.hidden=0 ORDER BY c.created_at LIMIT 200',u.uid,post)})}
 if(path.startsWith('photo/')&&method==='GET'){const p=await first(db,'SELECT photo,photo_mime FROM posts WHERE id=? AND hidden=0',id(path.split('/').pop()));if(!p?.photo)fail(404,'Image introuvable.');return binary(p.photo,p.photo_mime)}
 if(path.startsWith('document/')&&method==='GET'){checkRole(u,docRoles);const d=await first(db,'SELECT content FROM documents WHERE id=? AND hidden=0',id(path.split('/').pop()));if(!d)fail(404,'Document introuvable.');return binary(d.content,'application/pdf','document-apam.pdf')}
 if(path==='guide'&&method==='GET'){checkRole(u,publishers);return json(guidesFor(u.role))}
 if(path==='requests'&&method==='GET'){
  checkRole(u,managers);
  if(!await hasTable(db,'club_requests'))return json({requests:[]});
  await run(db,'DELETE FROM club_requests WHERE created<?',now()-askTTL);
  return json({requests:await all(db,'SELECT r.id,r.subject,r.name,r.email,r.phone,r.message,r.created,r.done,m.name done_by FROM club_requests r LEFT JOIN members m ON m.uid=r.done_by ORDER BY r.done IS NOT NULL,r.created DESC LIMIT 200')});
 }
 if(path==='admin'&&method==='GET'){checkRole(u,managers);return json({asks:await hasTable(db,'club_requests')?(await first(db,'SELECT count(*) n FROM club_requests WHERE done IS NULL')).n:0,clubMail:mailEnabled(env,host)&&!pilot,waiting:await waitingList(db),members:await all(db,'SELECT uid,name,email,role,state,created_at,('+manualIdentity+') AS temporary,EXISTS(SELECT 1 FROM audit WHERE target=members.uid AND action=\'member.delete-request\') AS leaving FROM members ORDER BY state,name'),audit:!directors.includes(u.role)?[]:await all(db,'SELECT a.action,a.target,a.detail,a.created_at,m.name actor FROM audit a JOIN members m ON m.uid=a.actor ORDER BY a.id DESC LIMIT 100'),site:!directors.includes(u.role)?{}:JSON.parse((await first(db,"SELECT value FROM settings WHERE key IN ('site_draft','site') ORDER BY key='site_draft' DESC LIMIT 1"))?.value||'{}')})}
 if(method!=='POST')fail(404,'Action inconnue.');await rate(db,'write:'+u.uid,120,60);const b=await body(req);

 const sendAlerts=()=>{if(waitUntil)waitUntil(deliver(db).catch(()=>console.warn('APAM alerts deferred')))};
 if(path.startsWith('push/')){
  if(!pushAllowed)fail(404,'Action inconnue.');
  const action=path.slice(5);
  if(action==='test')await rate(db,'push-test:'+u.uid,4,60);
  return json(await handlePush({db,action,b,session:await hash(getToken(req)),role:u.role,fail}));
 }
 if(path==='mail/status'){
  checkRole(u,technical);
  if(pilot||!mailEnabled(env,host))fail(404,'Suivi indisponible.');
  await rate(db,'mail:check',4,60);
  return json({updated:await inspectMail(db,env,host,id(b.ref)).catch(()=>false)});
 }
 if(path==='answer')return await answer(db,u,b);
 if(path==='threshold'){
  checkRole(u,directors);
  const n=b.litres===null?0:ml(b.litres);
  if(n<0)fail(400,'Le seuil doit être positif.');
  await db.batch([n?stmt(db,"INSERT OR REPLACE INTO settings VALUES('stock_alert_ml',?)",String(n)):stmt(db,"DELETE FROM settings WHERE key='stock_alert_ml'"),audit(db,u,'stock.threshold','tank',String(n))]);
  return json({ok:true});
 }
 if(path==='fuel/pending'){
  if(!Array.isArray(b.refs)||!b.refs.length||b.refs.length>20)fail(400,'Références invalides.');
  const refs=b.refs.map(id);
  await prepareClub(db);
  await db.batch([stmt(db,'DELETE FROM club_signals WHERE seen<? OR EXISTS(SELECT 1 FROM fuel WHERE id=ref AND actor=uid)',now()-90*86400),
    ...refs.map(ref=>stmt(db,'INSERT OR REPLACE INTO club_signals SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM fuel WHERE id=? AND actor=?)',u.uid,ref,now(),ref,u.uid))]);
  return json({ok:true});
 }
 if(path==='profile'){
  const name=str(b.name,100).replace(/\s+/g,' ');
  if(name===u.name)return json({ok:true});
  const plain=s=>s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
  if((await all(db,'SELECT name FROM members WHERE uid<>?',u.uid)).some(m=>plain(m.name)===plain(name)))fail(409,'Ce nom est déjà utilisé par un autre compte. Contacte le bureau.');
  await db.batch([stmt(db,'UPDATE members SET name=? WHERE uid=?',name,u.uid),audit(db,u,'profile.name',u.uid,(u.name+' → '+name).slice(0,210))]);
  return json({ok:true});
 }
 if(path==='sessions/close'){
  await run(db,'DELETE FROM sessions WHERE uid=? AND hash<>?',u.uid,await hash(getToken(req)));
  return json({ok:true});
 }
 if(path==='account/delete-request'){
  if(!await first(db,"SELECT 1 FROM audit WHERE target=? AND action='member.delete-request'",u.uid))await audit(db,u,'member.delete-request',u.uid).run();
  return json({ok:true});
 }
 if(path==='fuel'){
  if(b.owner!==undefined&&b.owner!==u.uid)fail(403,'Reconnecte le compte ayant saisi ce mouvement.');
  const kind=str(b.kind,20);if(!['flight','purchase','delivery','adjustment'].includes(kind))fail(400,'Type invalide.');if(kind!=='flight')checkRole(u,managers);
  const movement=id(b.id),quantity=ml(b.litres);if(kind!=='adjustment'&&quantity<=0)fail(400,'Quantité positive requise.');const delta=['flight','purchase'].includes(kind)?-Math.abs(quantity):kind==='delivery'?Math.abs(quantity):quantity;
  const reg=['flight','purchase'].includes(kind)?str(b.reg,20).toUpperCase():'';const buyer=kind==='purchase'?str(b.buyer,100):'';const note=str(b.note||'',500,kind==='adjustment');const cents=kind==='purchase'?b.price_cents:null;if(kind==='purchase'&&(!Number.isSafeInteger(cents)||cents<0||cents>1000000))fail(400,'Prix total invalide.');
  const old=await first(db,'SELECT id,actor,kind,reg,delta_ml,buyer,price_cents,note FROM fuel WHERE id=?',movement);if(old){if(old.actor!==u.uid||old.kind!==kind||old.reg!==reg||old.delta_ml!==delta||old.buyer!==buyer||old.price_cents!==cents||old.note!==note)fail(409,'Identifiant déjà utilisé.');return json({ok:true,id:movement,replayed:true})}
  try{await db.batch([stmt(db,'INSERT INTO fuel(id,kind,reg,delta_ml,buyer,price_cents,payment,note,actor) VALUES(?,?,?,?,?,?,?,?,?)',movement,kind,reg,delta,buyer,cents,kind==='purchase'?'pending':'na',note,u.uid),audit(db,u,'fuel.add',movement,kind)])}catch(e){const again=await first(db,'SELECT actor,kind,reg,delta_ml,buyer,price_cents,note FROM fuel WHERE id=?',movement);if(again&&again.actor===u.uid&&again.kind===kind&&again.reg===reg&&again.delta_ml===delta&&again.buyer===buyer&&again.price_cents===cents&&again.note===note)return json({ok:true,id:movement,replayed:true});throw e}return json({ok:true,id:movement});
 }
 if(path==='fuel/cancel')return await cancelFuel(db,u,id(b.id));
 if(path==='fuel/settle'){checkRole(u,managers);const key=id(b.id);await db.batch([stmt(db,"UPDATE fuel SET payment='settled' WHERE id=? AND kind='purchase' AND payment='pending'",key),stmt(db,"INSERT INTO audit(actor,action,target,detail) SELECT ?,'fuel.settle',?,'' WHERE changes()=1",u.uid,key)]);return json({ok:true})}
 if(path==='fleet'){checkRole(u,managers);const reg=str(b.reg,20);if(!['unknown','clear','unavailable'].includes(b.status))fail(400,'Statut invalide.');if(!await first(db,'SELECT reg FROM aircraft WHERE reg=?',reg))fail(404,'Avion inconnu.');const note=str(b.note||'',500,b.status==='unavailable');const alerts=pushAllowed&&b.notify===true?[await enqueue(db,'fleet',crypto.randomUUID(),reg,b.status)]:[];await db.batch([...alerts,stmt(db,"UPDATE aircraft SET status=?,note=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),updated_by=? WHERE reg=?",b.status,note,u.uid,reg),audit(db,u,'fleet.update',reg,b.status)]);if(alerts.length)sendAlerts();return json({ok:true})}
 if(path==='like'||path==='comment'){const post=id(b.post);if(!await first(db,'SELECT id FROM posts WHERE id=? AND hidden=0',post))fail(404,'Publication introuvable.');if(path==='like'){if(typeof b.liked!=='boolean')fail(400,'Réaction invalide.');if(b.liked)await run(db,'INSERT OR IGNORE INTO likes(post_id,uid) VALUES(?,?)',post,u.uid);else await run(db,'DELETE FROM likes WHERE post_id=? AND uid=?',post,u.uid)}else{const key=id(b.id),content=str(b.body,2000);const old=await first(db,'SELECT uid,post_id,body FROM comments WHERE id=?',key);if(old&&(old.uid!==u.uid||old.post_id!==post||old.body!==content))fail(409,'Identifiant déjà utilisé.');await run(db,'INSERT OR IGNORE INTO comments(id,post_id,uid,body) VALUES(?,?,?,?)',key,post,u.uid,content)}return json({ok:true})}
 if(path==='comment/hide'){const key=id(b.id);const c=await first(db,'SELECT uid FROM comments WHERE id=?',key);if(!c)fail(404,'Commentaire introuvable.');if(c.uid!==u.uid&&!isManager(u))fail(403,'Action non autorisée.');await db.batch([stmt(db,'UPDATE comments SET hidden=1 WHERE id=?',key),audit(db,u,'comment.hide',key)]);return json({ok:true})}
 if(path==='post'){checkRole(u,publishers);const poll=pollInput(b.poll);if(poll)await prepareClub(db);const key=id(b.id),title=str(b.title,140),content=str(b.body,10000),visibility=b.visibility;if(!['members','public'].includes(visibility))fail(400,'Visibilité invalide.');if(visibility==='public'&&!isManager(u))fail(403,'Seul un responsable peut publier sur le site public.');let event=null;if(b.event_at){const d=new Date(b.event_at);if(!Number.isFinite(d.getTime()))fail(400,'Date invalide.');event=d.toISOString()}const place=str(b.event_place||'',120,false);let photo=null,mime=null;if(b.photo){mime=b.photo_mime;if(!['image/jpeg','image/png','image/webp'].includes(mime))fail(400,'Format image invalide.');photo=validBase64(b.photo,700000,mime)}const replay=async()=>{const old=await first(db,'SELECT title,body,visibility,event_at,event_place,photo,photo_mime,author,hidden FROM posts WHERE id=?',key);if(!old)return false;
 const saved=await hasTable(db,'club_polls')?await first(db,'SELECT spec FROM club_polls WHERE post=?',key):null;
 if((saved?.spec??null)!==poll)fail(409,'Le sondage enregistré est différent.');
 if(old.hidden||old.author!==u.uid||old.title!==title||old.body!==content||old.visibility!==visibility||old.event_at!==event||old.event_place!==place||old.photo!==photo||old.photo_mime!==mime)fail(409,'Cette publication existe déjà avec un contenu différent. Vérifie le fil avant de recommencer.');return true};if(await replay())return json({ok:true,replayed:true});try{await db.batch([stmt(db,'INSERT INTO posts(id,title,body,visibility,event_at,event_place,photo,photo_mime,author) VALUES(?,?,?,?,?,?,?,?,?)',key,title,content,visibility,event,place,photo,mime,u.uid),audit(db,u,'post.create',key,visibility),...(poll?[stmt(db,'INSERT INTO club_polls(post,spec) VALUES(?,?)',key,poll)]:[]),...(pushAllowed&&b.notify===true?[await enqueue(db,'news',key)]:[])])}catch(e){if(await replay())return json({ok:true,replayed:true});throw e}if(pushAllowed&&b.notify===true)sendAlerts();return json({ok:true})}
 if(path==='post/update'||path==='post/hide'){
  const key=id(b.id),old=await first(db,'SELECT author,visibility FROM posts WHERE id=? AND hidden=0',key);
  if(!old)fail(404,'Publication introuvable.');
  if(old.author!==u.uid&&!isManager(u))fail(403,'Action non autorisée.');
  let change,action,detail='';
  if(path==='post/hide'){
   change=stmt(db,'UPDATE posts SET hidden=1 WHERE id=? AND hidden=0',key);action='post.hide';
  }else{
   const title=str(b.title,140),content=str(b.body,10000),visibility=b.visibility;
   if(!['members','public'].includes(visibility))fail(400,'Visibilité invalide.');
   if(!isManager(u)&&visibility==='public'&&old.visibility!=='public')fail(403,'Seul un responsable peut rendre une actualité publique.');
   let event=null;if(b.event_at){const d=new Date(b.event_at);if(!Number.isFinite(d.getTime()))fail(400,'Date invalide.');event=d.toISOString()}
   const place=event?str(b.event_place||'',120,false):'';
   if(b.remove_photo!==undefined&&typeof b.remove_photo!=='boolean')fail(400,'Option photo invalide.');
   if(b.remove_photo&&b.photo)fail(400,'Choisis de supprimer ou remplacer la photo.');
   let photo=null,mime=null;if(b.photo!==undefined){mime=b.photo_mime;if(!['image/jpeg','image/png','image/webp'].includes(mime))fail(400,'Format image invalide.');photo=validBase64(b.photo,700000,mime)}
   const replace=Number(Boolean(b.remove_photo||b.photo));
   change=stmt(db,"UPDATE posts SET title=?,body=?,visibility=?,event_at=?,event_place=?,photo=CASE WHEN ?=1 THEN ? ELSE photo END,photo_mime=CASE WHEN ?=1 THEN ? ELSE photo_mime END WHERE id=? AND hidden=0 AND (?=1 OR visibility='public' OR ?='members')",title,content,visibility,event,place,replace,photo,replace,mime,key,Number(isManager(u)),visibility);
   action='post.update';detail=visibility;
  }
  const cleanup=action==='post.update'&&await hasTable(db,'club_answers')?[stmt(db,"DELETE FROM club_answers WHERE post=? AND kind='event' AND EXISTS(SELECT 1 FROM posts WHERE id=? AND event_at IS NULL)",key,key)]:[];
  const result=await db.batch([change,stmt(db,'INSERT INTO audit(actor,action,target,detail) SELECT ?,?,?,? WHERE changes()>0',u.uid,action,key,detail),...cleanup]);
  if(Number(result[0].meta?.changes??result[0].changes)===0)fail(409,'Publication modifiée ou supprimée entre-temps. Actualise le fil.');
  return json({ok:true});
 }
 if(path==='document'){checkRole(u,docRoles);const key=id(b.id),title=str(b.title,140),category=str(b.category,80),content=validBase64(b.content,1300000,'application/pdf');await db.batch([stmt(db,'INSERT INTO documents(id,title,category,content,author) VALUES(?,?,?,?,?)',key,title,category,content,u.uid),audit(db,u,'document.create',key)]);return json({ok:true})}
 if(path==='request/done'||path==='request/delete'){
  checkRole(u,managers);
  const key=id(b.id),done=b.done===true;
  if(path==='request/done'&&typeof b.done!=='boolean')fail(400,'Choix invalide.');
  if(!await hasTable(db,'club_requests')||!await first(db,'SELECT 1 FROM club_requests WHERE id=?',key))fail(404,'Demande introuvable.');
  await db.batch([path==='request/delete'?stmt(db,'DELETE FROM club_requests WHERE id=?',key):
    stmt(db,'UPDATE club_requests SET done=?,done_by=? WHERE id=?',done?now():null,done?u.uid:null,key),
   audit(db,u,path==='request/delete'?'request.delete':done?'request.done':'request.reopen',key)]);
  return json({ok:true});
 }
 if(path==='document/hide'){checkRole(u,managers);const key=id(b.id);await db.batch([stmt(db,'UPDATE documents SET hidden=1 WHERE id=?',key),audit(db,u,'document.hide',key)]);return json({ok:true})}
 if(path==='member'){checkRole(u,managers);const uid=str(b.uid,128);const target=await first(db,`SELECT role,state,(${manualIdentity}) AS temporary FROM members WHERE uid=?`,uid);if(!target)fail(404,'Membre introuvable.');if(uid===u.uid)fail(403,'Tu ne peux pas modifier tes propres droits.');if(!roles.includes(b.role)||!['pending','active','suspended'].includes(b.state))fail(400,'Droits invalides.');if(!grants[u.role].includes(target.role)||!grants[u.role].includes(b.role))fail(403,'Ton rôle ne permet pas de modifier ces droits.');
  const confirmPresident=target.temporary&&b.state==='active'&&b.role==='president';
  if(target.temporary&&b.state==='active'&&b.role!=='member'){
   if(!confirmPresident||previewHost||pilot||!await knownAccount(uid))
    fail(403,'Vérification de l’adresse requise pour ces droits.');
   if(u.role!=='admin'||b.confirmIdentity!==true)fail(403,'Confirme l’identité du président depuis la version 4.2.0 ou ultérieure.');
  }
  await db.batch([stmt(db,'UPDATE members SET role=?,state=? WHERE uid=?',b.role,b.state,uid),...(await rosterAvailable()?[stmt(db,"UPDATE legacy_roster SET claimed_uid=?,claimed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE email=(SELECT email FROM members WHERE uid=?) COLLATE NOCASE AND claimed_uid IS NULL",uid,uid)]:[]),stmt(db,'DELETE FROM sessions WHERE uid=?',uid),audit(db,u,'member.update',uid,b.role+':'+b.state+(confirmPresident?':identity-confirmed':'')),
   ...(target.state==='pending'&&b.state==='active'?[audit(db,u,'member.approved',uid)]:[])]);
  if(target.state==='pending'&&b.state==='active'&&!target.temporary)await notifyMember(uid,'active');
  return json({ok:true})}
 if(path==='settings'){checkRole(u,directors);const key=b.key;if(!['contacts','site'].includes(key))fail(400,'Paramètre inconnu.');let value;if(key==='contacts'){if(!Array.isArray(b.value)||b.value.length>20)fail(400,'Contacts invalides.');value=b.value.map(c=>({title:str(c.title,100),detail:str(c.detail,200)}))}else{value={contact:str(b.value?.contact||'',500,false),tarifs:str(b.value?.tarifs||'',3000,false)}}const statements=key==='site'?[moveDraft(db)]:[];
  statements.push(stmt(db,'INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key==='site'?'site_draft':key,JSON.stringify(value)),audit(db,u,'settings.update',key));
  await db.batch(statements);return json({ok:true})}
 fail(404,'Action inconnue.');
 }catch(e){if(e instanceof ApiError)return json({error:e.message},e.status);const m=String(e?.message||'');if(m.includes('aircraft_unknown'))return json({error:'Aéronef inconnu.'},400);if(m.includes('stock_insufficient'))return json({error:'Stock théorique insuffisant. Vérifie la cuve avec le responsable.'},409);if(m.includes('stock_uninitialized'))return json({error:'Le stock initial doit être renseigné par le responsable.'},409);if(m.includes('last_admin'))return json({error:'Le dernier administrateur ne peut pas être désactivé.'},409);if(m.includes('UNIQUE constraint'))return json({error:'Cet identifiant existe déjà. Actualise avant de réessayer.'},409);console.error('APAM API error',e?.name||'Error');return json({error:'Service temporairement indisponible. Aucun succès n’est confirmé.'},503)}}
