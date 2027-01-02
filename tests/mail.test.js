import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {sendNotice,inspect,history,enabled} from '../server/mail.js';
const env={APAM_ENV:'production',APAM_CLUB_MAIL:'enabled',APAM_BREVO_KEY:'fake-test-key'};
const host='aeroclubapam.fr';
function setup(){
 const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('db/001.sql','utf8'));
 sql.exec("INSERT INTO members(uid,name,email) VALUES('test-uid','Test Member','test@example.invalid')");
 const db={prepare(q){return {bind(...a){return {first:async()=>sql.prepare(q).get(...a),run:async()=>sql.prepare(q).run(...a),all:async()=>({results:sql.prepare(q).all(...a)})}}}}};
 return {db,sql};
}
test('Courrier désactivé par défaut et sur toute origine de test',async()=>{
 const {db}=setup();
 for(const x of [{}, {...env,APAM_CLUB_MAIL:''},{...env,APAM_ENV:'preview'},{...env,APAM_BREVO_KEY:''}])assert.equal(enabled(x,host),false);
 assert.equal(enabled(env,'apam-v4-preview.pages.dev'),false);
 let calls=0;
 await sendNotice(db,env,'apam-v4-preview.pages.dev','test-uid','pending',()=>calls++);
 await sendNotice(db,env,host,'test-uid','active',()=>calls++);
 assert.equal(calls,0);
});
test('Deux transitions, aucune répétition même en concurrence, événements associés au bon message',async()=>{
 const {db,sql}=setup(),calls=[];
 const send=async(url,opt)=>{calls.push(JSON.parse(opt.body));return Response.json({messageId:'<'+calls.length+'@test.invalid>'},{status:201})};
 const run=k=>sendNotice(db,env,host,'test-uid',k,send);
 await Promise.all([run('pending'),run('pending')]);
 sql.exec("UPDATE members SET state='active'");
 await run('active');await run('pending');await run('active');
 assert.equal(calls.length,2);
 assert.deepEqual(calls[0].to,[{email:'test@example.invalid'}]);assert.match(calls[1].textContent,/a validé/);
 assert.doesNotMatch(JSON.stringify(calls),/test-uid|Test Member|fake-test-key/);
 const list=await history(db,env,host);assert.equal(list.rows.length,2);
 assert.equal(list.rows[0].provider,undefined);
 const {ref}=list.rows.find(r=>r.stage==='active');
 const poll=e=>inspect(db,env,host,ref,async()=>Response.json({events:[{messageId:'wrong',event:'delivered'},{messageId:'<2@test.invalid>',event:e}]}));
 assert.equal(await poll('opened'),false);
 for(const [event,status] of [['deferred','delayed'],['hardBounce','rejected'],['delivered','delivered']]){
  assert.equal(await poll(event),true);
  assert.equal((await history(db,env,host)).rows.find(r=>r.ref===ref).status,status);
 }
});
test('Aucune reprise aveugle après une réponse perdue ou un quota',async()=>{
 for(const code of [0,429,400]){
  const {db}=setup();let calls=0;
  const send=async()=>{calls++;if(!code)throw Error();return new Response(null,{status:code})};
  for(let i=0;i<2;i++)await sendNotice(db,env,host,'test-uid','pending',send);
  assert.equal(calls,1);
  assert.equal((await history(db,env,host)).rows[0].status,code===429?'limited':code?'refused':'unknown');
 }
});
test('Les deux formats indiquent la prochaine étape et utilisent le compte du club',async()=>{
 const {message}=await import('../server/mail.js');
 for(const [stage,action] of [['pending','Suivre ma demande'],['active','Découvrir mon espace membre']]){
  const mail=message(stage,'test@example.invalid');
  assert.equal(mail.sender.email,'bienvenue@membres.aeroclubapam.fr');
  assert.equal(mail.replyTo.email,'apam61@orange.fr');
  for(const body of [mail.textContent,mail.htmlContent]){
   assert.ok(body.includes(action));
   assert.ok(body.includes('https://aeroclubapam.fr/mon-compte.html'));
   if(stage==='pending')assert.doesNotMatch(body,/accès est ouvert/);
  }
 }
});
