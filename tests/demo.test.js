import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoApi,demoRole} from '../assets/apam-v4/demo.js';
test('Démo : auteur reconnu et contenu des autres protégé après changement de rôle',async()=>{
 demoRole('admin');const initial=(await demoApi('data')).posts[0];
 const payload={id:'00000000-0000-4000-8000-000000000010',title:'Essai',body:'Texte',visibility:'members',event_at:null,event_place:''};
 await demoApi('post',payload);
 demoRole('member');const posts=(await demoApi('data')).posts;
 assert.equal(posts.find(p=>p.id===payload.id).is_author,1);assert.equal(posts.find(p=>p.id===initial.id).is_author,0);
 await assert.rejects(()=>demoApi('post/update',{...payload,id:initial.id}),/non autorisée/);
 await assert.rejects(()=>demoApi('post/hide',{id:initial.id}),/non autorisée/);
 await assert.rejects(()=>demoApi('post/update',{...payload,visibility:'public'}),/non autorisée/);
 await demoApi('post/update',{...payload,title:'Corrigé'});
 assert.equal((await demoApi('data')).posts.find(p=>p.id===payload.id).title,'Corrigé');
 await demoApi('post/hide',{id:payload.id});assert.equal((await demoApi('data')).posts.some(p=>p.id===payload.id),false);
 demoRole('admin');
});
test('Démo : modération responsable, likes et commentaires conservés',async()=>{
 demoRole('president');const p=(await demoApi('data')).posts[0];
 await demoApi('like',{post:p.id,liked:true});
 await demoApi('comment',{post:p.id,id:'00000000-0000-4000-8000-000000000011',body:'Merci'});
 await demoApi('post/update',{id:p.id,title:'Corrigé',body:p.body,visibility:p.visibility,event_at:p.event_at,event_place:p.event_place});
 const after=(await demoApi('data')).posts.find(x=>x.id===p.id);
 assert.equal(after.likes,p.likes+1);assert.equal(after.comments,p.comments+1);
 await demoApi('post/hide',{id:p.id});assert.equal((await demoApi('data')).posts.some(x=>x.id===p.id),false);
 demoRole('admin');
});
