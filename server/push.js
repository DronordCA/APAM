// Separate database per environment. Never log payloads. Only explicitly opted-in officers receive an applicant name.
import {buildPushPayload} from '@block65/webcrypto-web-push';
const q=(db,sql,...a)=>db.prepare(sql).bind(...a);
const seconds=()=>Math.floor(Date.now()/1000);
const encode=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const schema=[
 'CREATE TABLE IF NOT EXISTS push_keys(id INTEGER PRIMARY KEY CHECK(id=1), pub TEXT NOT NULL, priv TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS push_devices(endpoint TEXT PRIMARY KEY, session TEXT UNIQUE NOT NULL REFERENCES sessions(hash) ON DELETE CASCADE, keys TEXT NOT NULL, news INTEGER NOT NULL, fleet INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS push_jobs(id INTEGER PRIMARY KEY, event TEXT, kind TEXT, endpoint TEXT REFERENCES push_devices(endpoint) ON DELETE CASCADE, created INTEGER, due INTEGER, attempts INTEGER DEFAULT 0, UNIQUE(event,endpoint))',
 'CREATE TABLE IF NOT EXISTS push_registration(endpoint TEXT PRIMARY KEY REFERENCES push_devices(endpoint) ON DELETE CASCADE)',
 'CREATE INDEX IF NOT EXISTS push_due ON push_jobs(due)',
 'CREATE INDEX IF NOT EXISTS push_endpoint ON push_jobs(endpoint)',
 'CREATE TABLE IF NOT EXISTS push_budget(day INTEGER PRIMARY KEY, used INTEGER NOT NULL)'
];
async function setup(db){
 if(await q(db,"SELECT name FROM sqlite_master WHERE name='push_registration'").first())return;
 await db.batch(schema.map(s=>q(db,s)));
}
async function identity(db){
 // Never reuse preview credentials in production. Keep this table out of exports.
 const get=()=>q(db,'SELECT pub,priv FROM push_keys WHERE id=1').first();
 let pair=await get();
 if(!pair){
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const pub=encode(await crypto.subtle.exportKey('raw',keys.publicKey));
  const {d}=await crypto.subtle.exportKey('jwk',keys.privateKey);
  await q(db,'INSERT OR IGNORE INTO push_keys VALUES(1,?,?)',pub,d).run();
  pair=await get();
 }
 return {subject:'https://aeroclubapam.fr/contact',publicKey:pair.pub,privateKey:pair.priv};
}
function allowed(endpoint){
 try{
  if(typeof endpoint!=='string'||endpoint.length>2048)return false;
  const u=new URL(endpoint);
  if(u.href!==endpoint||u.protocol!=='https:'||u.username||u.password||u.port||u.hash||u.search)return false;
  const h=u.hostname,p=u.pathname;
  return (h==='web.push.apple.com'&&/^\/[A-Za-z0-9_-]{12,}$/.test(p))||
   (h==='fcm.googleapis.com'&&/^\/(fcm\/send|wp)\/[A-Za-z0-9_:-]{12,}$/.test(p))||
   (h==='updates.push.services.mozilla.com'&&/^\/wpush\/v[12]\/[A-Za-z0-9_-]{12,}$/.test(p));
 }catch{return false}
}
async function send(device,kind,keys,applicant){
 if(!allowed(device.endpoint))return 400;
 const sub={endpoint:device.endpoint,keys:JSON.parse(device.keys)};
 const init=await buildPushPayload({data:{kind,applicant},options:{ttl:86400,urgency:'high'}},sub,keys);
 const r=await fetch(sub.endpoint,{...init,redirect:'manual',signal:AbortSignal.timeout(6000)});
 await r.body?.cancel();
 return r.status;
}
async function budget(db,count){
 const day=Math.floor(seconds()/86400);
 return q(db,'INSERT INTO push_budget VALUES(?,?) ON CONFLICT(day) DO UPDATE SET used=used+excluded.used WHERE used+excluded.used<=2000 RETURNING used',day,count).first();
}
const eligible=' FROM push_devices d JOIN sessions s ON s.hash=d.session JOIN members m ON m.uid=s.uid WHERE s.expires>? AND m.state=\'active\'';
export async function enqueue(db,kind,event,reg,status){
 await setup(db);
 const now=seconds();
 const condition=kind==='fleet'?' AND EXISTS(SELECT 1 FROM aircraft WHERE reg=? AND status<>?)':'';
 return q(db,'INSERT OR IGNORE INTO push_jobs(event,kind,endpoint,created,due) SELECT ?,?,d.endpoint,?,?'+eligible+' AND d.'+kind+'=1'+condition+' ORDER BY random()',event,kind,now,now,now,...(condition?[reg,status]:[]));
}
const officers=" AND m.role IN ('admin','admin2','president') AND EXISTS(SELECT 1 FROM push_registration r WHERE r.endpoint=d.endpoint)";
export async function notifyRegistration(db,uid){
 await setup(db);
 const now=seconds();
 await q(db,`INSERT OR IGNORE INTO push_jobs(event,kind,endpoint,created,due)
  SELECT ?,'registration',d.endpoint,?,?`+eligible+officers,uid,now,now,now).run();
 // Pages keeps this work alive after returning the login response.
 for(let i=0;i<3;i++){
  const result=await drain(db,true);
  if(!result.more)break;
 }
}
async function drain(db,onlyRegistrations=false){
 const now=seconds();
 await q(db,'DELETE FROM push_jobs WHERE created<? OR (attempts>=3 AND due<=?)',now-86400,now).run();
 await q(db,'DELETE FROM push_devices WHERE session NOT IN (SELECT hash FROM sessions WHERE expires>?)',now).run();
 const jobs=(await q(db,`UPDATE push_jobs SET due=?,attempts=attempts+1 WHERE id IN
  (SELECT id FROM push_jobs WHERE due<=? ${onlyRegistrations?"AND kind='registration'":''} ORDER BY due,id LIMIT 4) RETURNING id,kind,endpoint,event,attempts`,now+45,now).all()).results;
 if(!jobs.length)return {more:false,retry:!!await q(db,'SELECT id FROM push_jobs WHERE due>? LIMIT 1',now).first()};
 if(!await budget(db,jobs.length))return {more:false,limited:true};
 const keys=await identity(db);
 let accepted=0;
 await Promise.all(jobs.map(async job=>{
  const registration=job.kind==='registration';
  const filter=registration?officers:job.kind==='news'?' AND d.news=1':' AND d.fleet=1';
  const d=await q(db,'SELECT d.*'+eligible+' AND d.endpoint=?'+filter,now,job.endpoint).first();
  const pending=registration&&d?await q(db,"SELECT CASE WHEN lower(name)<>lower(substr(email,1,instr(email,'@')-1)) THEN name END name FROM members WHERE uid=? AND state='pending' AND role='member'",job.event).first():null;
  const valid=d&&(!registration||pending)&&(job.kind!=='news'||await q(db,'SELECT id FROM posts WHERE id=? AND hidden=0',job.event).first());
  const applicant=pending?.name?.trim();
  const display=applicant&&/^[\p{L}\p{M} ’'.-]{1,70}$/u.test(applicant)?applicant:undefined;
  const status=valid?await send(d,job.kind,keys,display).catch(()=>503):204;
  if(valid&&status>=200&&status<300)accepted++;
  if([400,403,404,410].includes(status))await q(db,'DELETE FROM push_devices WHERE endpoint=?',job.endpoint).run();
  if((status>=500||status===429)&&job.attempts<3)return;
  await q(db,'DELETE FROM push_jobs WHERE id=? AND event=? AND endpoint=?',job.id,job.event,job.endpoint).run();
 }));
 return {accepted,more:jobs.length===4,retry:jobs.length<4&&!!await q(db,'SELECT id FROM push_jobs WHERE due>? LIMIT 1',now).first()};
}
// Limites gratuites de Cloudflare : un lot par requête, un second seulement si aucun
// téléphone du premier n'a accepté l'alerte. Les téléphones servis relaient la suite.
export async function deliver(db){
 await setup(db);
 const first=await drain(db);
 return first.more&&!first.accepted?drain(db):first;
}
export async function handlePush({db,action,session,b,fail,role}){
 await setup(db);
 if(action==='drain')return drain(db);
 const officer=['admin','admin2','president'].includes(role);
 const device=()=>q(db,'SELECT * FROM push_devices WHERE session=?',session).first();
 if(action==='state'){
  const d=await device();
  return {publicKey:(await identity(db)).publicKey,enabled:!!d,registration:!!(officer&&d&&await q(db,'SELECT 1 FROM push_registration WHERE endpoint=?',d.endpoint).first()),news:!!d?.news,fleet:!!d?.fleet,endpoint:d?.endpoint};
 }
 if(action==='off'){
  await q(db,'DELETE FROM push_devices WHERE session=?',session).run();
  return {ok:true};
 }
 if(action==='subscribe'){
  const {endpoint,keys}=b.subscription||{};
  if(b.registration===true&&!officer)fail(403,'Réservé au président et aux administrateurs.');
  if(!allowed(endpoint)||!/^B[A-Za-z0-9_-]{86}$/.test(keys?.p256dh||'')||!/^[-_A-Za-z0-9]{22}$/.test(keys?.auth||'')||!(b.news===true||b.fleet===true||b.registration===true))fail(400,'Abonnement invalide ou navigateur non pris en charge.');
  await db.batch([q(db,'DELETE FROM push_devices WHERE endpoint=? OR session=?',endpoint,session),
   q(db,'INSERT INTO push_devices VALUES(?,?,?,?,?)',endpoint,session,JSON.stringify({p256dh:keys.p256dh,auth:keys.auth}),Number(b.news===true),Number(b.fleet===true)),
   ...(b.registration===true?[q(db,'INSERT INTO push_registration(endpoint) VALUES(?)',endpoint)]:[])]);
  return {ok:true};
 }
 if(action==='test'){
  const d=await device();
  if(!d)fail(409,'Active les notifications sur cet appareil.');
  if(!await budget(db,1))fail(429,'Limite quotidienne atteinte.');
  const status=await send(d,'test',await identity(db)).catch(()=>503);
  if([400,403,404,410].includes(status))await q(db,'DELETE FROM push_devices WHERE session=?',session).run();
  if(status<200||status>=300)console.warn('APAM push test refused',status);
  if(status<200||status>=300)fail(503,'Test non envoyé. Vérifie les autorisations et réactive les notifications.');
  return {ok:true};
 }
 fail(404,'Action inconnue.');
}
