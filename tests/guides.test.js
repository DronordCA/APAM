import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {guidesFor} from '../server/guides.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Guides : chaque rôle reçoit seulement le sien, l’administrateur les relit tous',()=>{
 for(const role of ['instructor','staff','president','admin2'])assert.deepEqual(Object.keys(guidesFor(role).guides),[role]);
 assert.deepEqual(Object.keys(guidesFor('admin').guides),['instructor','staff','president','admin2']);
 assert.deepEqual(guidesFor('admin').map.map(r=>r.key),['admin','admin2','president','staff','instructor','member']);
});
test('Guides : les mots cités existent tels quels dans l’application',()=>{
 const app=read('assets/apam-v4/app.js'),names=['Membre','Instructeur','Gestionnaire'];
 const text=JSON.stringify(guidesFor('admin')).replaceAll('\u00a0',' ').replaceAll('\u2011','-');
 for(const [,label] of text.matchAll(/« (.+?) »/g)){
  if(label==='Prendre le relais'){assert.ok(text.includes('"title":"Prendre le relais"'));continue}
  assert.ok(app.includes(label)||names.includes(label),'Libellé introuvable : '+label);
 }
 const actions=[...text.matchAll(/"action":"([^"]+)"/g)].map(x=>x[1]);
 for(const a of new Set(actions))assert.ok(app.includes("'"+a+"'")||app.includes('"'+a+'"')||/^admin:/.test(a)&&app.includes("adminTab==='"+a.slice(6)+"'"),'Action inconnue : '+a);
});
test('Guides : les boutons d’un guide mènent à des écrans permis au rôle, et le texte n’est pas dans le code public',()=>{
 const allowed={instructor:['compose','docs'],staff:['compose','admin:members','admin:fleet','admin:fuel','admin:docs']};
 allowed.president=[...allowed.staff,'admin:report','admin:settings'];allowed.admin2=[...allowed.president,'admin:diagnostic'];
 for(const [role,list] of Object.entries(allowed))for(const t of guidesFor(role).guides[role].topics)if(t.go)assert.ok(list.includes(t.go.action),role+' : '+t.go.action);
 const app=read('assets/apam-v4/app.js');
 for(const phrase of ['Prend le relais en son absence','Mesure la cuve avant toute régularisation'])assert.ok(!app.includes(phrase));
});
