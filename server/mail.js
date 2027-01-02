// Transactional notices only. Firebase remains responsible for verification and recovery.
export function enabled(env,host){
 return env.APAM_ENV==='production'&&env.APAM_CLUB_MAIL==='enabled'&&
  ['aeroclubapam.fr','www.aeroclubapam.fr'].includes(host)&&!!env.APAM_BREVO_KEY?.trim();
}
const endpoint='https://api.brevo.com/v3/smtp/';
const options=env=>({headers:{'api-key':env.APAM_BREVO_KEY.trim(),'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(6000)});
const retention=30*86400;
const now=()=>Math.floor(Date.now()/1000);
const sql=(db,s,...args)=>db.prepare(s).bind(...args);
export function message(stage,email){
 const accepted=stage==='active';
 const title=accepted?'Bienvenue à bord ! Ton accès est ouvert':'Le bureau a reçu ta demande';
 const copy=accepted?'Le bureau a validé ton inscription. Connecte-toi avec les identifiants que tu as choisis pour découvrir les dernières nouvelles du club, consulter la flotte et retrouver les prochains rendez-vous.':'Merci pour ton inscription ! Ton adresse est confirmée. Le bureau va maintenant examiner ta demande. Tu peux suivre son avancée dans ton espace membre, sans refaire ton inscription.';
 const action=accepted?'Découvrir mon espace membre':'Suivre ma demande';
 const help='Une question ? Réponds à cet e-mail. Ne communique jamais ton mot de passe ou un lien de vérification.';
 const link='https://aeroclubapam.fr/mon-compte.html';
 return {sender:{name:'Aéro-Club APAM',email:'bienvenue@membres.aeroclubapam.fr'},to:[{email}],replyTo:{email:'apam61@orange.fr'},
  subject:'APAM · '+title,textContent:[title,'Bonjour,',copy,action+' · '+link,'À bientôt au club,\nLe bureau de l’APAM',help].join('\n\n'),
  htmlContent:`<!doctype html><html lang="fr"><body style="background:#f3f6fa;color:#15263d;font:16px/1.6 Arial,sans-serif;margin:0;padding:24px 12px"><div style="max-width:520px;background:white;margin:auto;padding:24px;border-radius:18px"><strong style="color:#185db4">APAM · Espace membres</strong><h1 style="font-size:24px;line-height:1.25">${title}</h1><p>Bonjour,</p><p>${copy}</p><p><a href="${link}" style="display:inline-block;background:#165cb2;color:white;padding:12px 18px;border-radius:12px;text-decoration:none">${action}</a></p><p>À bientôt au club,<br>Le bureau de l’APAM</p><p style="font-size:14px;color:#465668">${help}</p></div></body></html>`};
}
async function prepare(db){
 await sql(db,`CREATE TABLE IF NOT EXISTS club_mail(
  ref TEXT PRIMARY KEY,uid TEXT REFERENCES members(uid) ON DELETE CASCADE,stage TEXT,created INTEGER,
  status TEXT,provider TEXT,UNIQUE(uid,stage))`).run();
 await sql(db,'DELETE FROM club_mail WHERE created<?',now()-retention).run();
}
export async function sendNotice(db,env,host,uid,stage,send=fetch){
 if(!enabled(env,host)||!['pending','active'].includes(stage))return;
 await prepare(db);
 const ref=crypto.randomUUID();
 // Reserve before sending. Never automatically replay a timeout or a lost response.
 const entry=await sql(db,`INSERT OR IGNORE INTO club_mail(ref,uid,stage,created,status)
  SELECT ?,uid,?,?,'sending' FROM members WHERE uid=? AND state=?
  AND NOT EXISTS(SELECT 1 FROM audit WHERE target=members.uid AND action='member.temporary')
  RETURNING ref`,ref,stage,now(),uid,stage).first();
 if(!entry)return;
 const member=await sql(db,'SELECT email FROM members WHERE uid=? AND state=?',uid,stage).first();
 let status='skipped',provider=null;
 if(member&&/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(member.email)){
  try{
   const res=await send(endpoint+'email',{...options(env),method:'POST',body:JSON.stringify(message(stage,member.email))});
   if(res.ok){
    const id=(await res.json()).messageId;
    if(typeof id==='string'&&id.length&&id.length<512)provider=id;
    status=provider?'accepted':'unknown';
   }else status=res.status===429?'limited':res.status>=500?'unknown':'refused';
  }catch{status='unknown'}
 }
 await sql(db,'UPDATE club_mail SET status=?,provider=? WHERE ref=?',status,provider,ref).run();
}
export async function history(db,env,host){
 if(!enabled(env,host))return {enabled:false,rows:[]};
 await prepare(db);
 const rows=(await sql(db,`SELECT ref,name,stage,created,status FROM club_mail c JOIN members m ON m.uid=c.uid
 ORDER BY created DESC LIMIT 20`).all()).results;
 return {enabled:true,rows:rows.map(r=>r.status==='sending'&&r.created<now()-60?{...r,status:'unknown'}:r)};
}
export async function inspect(db,env,host,ref,send=fetch){
 if(!enabled(env,host))return false;
 const row=await sql(db,'SELECT provider FROM club_mail WHERE ref=? AND created>=?',ref,now()-retention).first();
 if(!row?.provider)return false;
 const res=await send(endpoint+'statistics/events?days=30&limit=100&sort=desc&messageId='+encodeURIComponent(row.provider),options(env));
 if(!res.ok)return false;
 const kinds={delivered:'delivered',hardbounce:'rejected',blocked:'rejected',invalidemail:'rejected',error:'rejected',softbounce:'delayed',deferred:'delayed'};
 const event=(await res.json()).events?.filter(e=>e.messageId===row.provider).map(e=>kinds[String(e.event).toLowerCase().replace(/[^a-z]/g,'')]).find(Boolean);
 if(!event)return false;
 await sql(db,'UPDATE club_mail SET status=? WHERE ref=?',event,ref).run();
 return true;
}
