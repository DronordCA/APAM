import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyProductionFirebase,PROD_ID,PROD_NUMBER} from '../scripts/verify-production-firebase.js';
const env={APAM_ENV:'production',FIREBASE_PROJECT_ID:PROD_ID,FIREBASE_API_KEY:'fictitious'};
test('La production vérifie le projet réel de sa clé Firebase',async()=>{
 for(const projectId of [PROD_ID,PROD_NUMBER])await verifyProductionFirebase(env,async(url,options)=>{
  assert.equal(url.href,'https://identitytoolkit.googleapis.com/v1/projects?key=fictitious');
  assert.equal(options.redirect,'manual');
  return Response.json({projectId});
 });
 for(const projectId of ['apam-v4-preproduction','21627040273','apam-81abb','555049301733',undefined,555049301732]){
  await assert.rejects(verifyProductionFirebase(env,async()=>Response.json({projectId})),/ne correspond pas/);
 }
});
test('Configuration absente, erreur réseau ou réponse invalide bloque le déploiement',async()=>{
 for(const change of [{APAM_ENV:'preview'},{FIREBASE_PROJECT_ID:'apam-v4-preproduction'},{FIREBASE_API_KEY:''}]){
  await assert.rejects(verifyProductionFirebase({...env,...change},()=>{assert.fail('appel inattendu')}));
 }
 for(const fetcher of [async()=>new Response('',{status:403}),async()=>new Response('bad json'),async()=>{throw Error('secret must not appear')}])
  await assert.rejects(verifyProductionFirebase(env,fetcher),{message:'Vérification du projet Firebase indisponible.'});
});
