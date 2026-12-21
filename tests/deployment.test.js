import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validatePreviewEnvironment,verifyFirebaseProject} from '../scripts/build-preview.js';
const testEnv={CF_PAGES:'1',CF_PAGES_BRANCH:'v4-development',CF_PAGES_URL:'https://abc123.apam-v4-preview.pages.dev',FIREBASE_API_KEY:'fictitious-test-key',FIREBASE_PROJECT_ID:'apam-v4-preproduction',APAM_ENV:'preview'};
test('Déploiement test : branche, projet Pages et projet Firebase attendus',()=>{
 assert.doesNotThrow(()=>validatePreviewEnvironment(testEnv));
 assert.doesNotThrow(()=>validatePreviewEnvironment({...testEnv,CF_PAGES_URL:'https://apam-v4-preview.pages.dev'}));
 for(const change of [
  {CF_PAGES:'0'},{CF_PAGES_BRANCH:'main'},{CF_PAGES_BRANCH:undefined},
  {CF_PAGES_URL:'https://aeroclubapam.fr'},{CF_PAGES_URL:'https://apam.pages.dev'},
  {CF_PAGES_URL:'https://apam-v4-preview.pages.dev.example.invalid'},
  {CF_PAGES_URL:'http://apam-v4-preview.pages.dev'},{CF_PAGES_URL:'https://apam-v4-preview.pages.dev@evil.invalid'},
  {CF_PAGES_URL:''},{FIREBASE_PROJECT_ID:'apam-81abb'},{FIREBASE_API_KEY:''},{APAM_ENV:'production'}
 ])assert.throws(()=>validatePreviewEnvironment({...testEnv,...change}));
});

test('La clé Firebase doit être rattachée au projet de test avant compilation',async()=>{
 const fetcher=async(url,opts)=>{assert.equal(url.hostname,'identitytoolkit.googleapis.com');assert.equal(url.searchParams.get('key'),testEnv.FIREBASE_API_KEY);assert.equal(opts.redirect,'error');return Response.json({projectId:testEnv.FIREBASE_PROJECT_ID});};
 await assert.doesNotReject(verifyFirebaseProject(testEnv,fetcher));
 await assert.rejects(verifyFirebaseProject(testEnv,async()=>Response.json({projectId:'another-project'})),/autre projet/);
 await assert.rejects(verifyFirebaseProject(testEnv,async()=>{throw Error('connexion impossible');}),/indisponible/);
});

import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/v4/[[route]].js';
const schema=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');
const marker=fs.readFileSync(new URL('../db/003-preview-marker.sql',import.meta.url),'utf8');
test('Base de préproduction : refus des liaisons non validées et non vides',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(schema);
 const adapter={prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args);}}}}}};
 const env={APAM_DB:adapter,APAM_ENV:'preview',FIREBASE_API_KEY:'test-only',FIREBASE_PROJECT_ID:'apam-v4-preproduction'};
 async function health(overrides={},host='apam-v4-preview.pages.dev'){
  const r=await onRequest({request:new Request('https://'+host+'/api/v4/health'),env:{...env,...overrides}});return r.status;
 }
 assert.equal(await health(),503);
 db.prepare("INSERT INTO members(uid,email,name) VALUES('sample','sample@example.invalid','Fictif')").run();
 db.exec(marker);assert.equal(db.prepare("SELECT value FROM settings WHERE key='environment'").get(),undefined);
 db.prepare("DELETE FROM members WHERE uid='sample'").run();
 db.exec(marker);
 assert.equal(await health(),200);
 assert.equal(await health({FIREBASE_PROJECT_ID:'another-project'}),503);
 assert.equal(await health({APAM_ENV:undefined}),503);
 assert.equal(await health({},'aeroclubapam.fr'),503);
 assert.equal(await health({},'abc.apam-v4-preview.pages.dev'),200);
 db.close();
});
