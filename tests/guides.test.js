import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {guidesFor} from '../server/guides.js';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Guides et carte : chacun voit selon la hiérarchie du club',()=>{
 const expected={
  admin:[['admin','admin2','president','staff','instructor'],['admin','admin2','president','staff','instructor','member']],
  admin2:[['admin2','staff','instructor'],['admin2','president','staff','instructor','member']],
  president:[['president','staff','instructor'],['admin2','president','staff','instructor','member']],
  staff:[['staff','instructor'],['staff','instructor','member']],
  instructor:[['instructor'],['instructor','member']]};
 for(const [role,[guides,map]] of Object.entries(expected)){
  const g=guidesFor(role);
  assert.equal(g.own,role);assert.deepEqual(Object.keys(g.guides),guides,role);assert.deepEqual(g.map.map(r=>r.key),map,role);
 }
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
 const allowed={instructor:['compose','docs'],staff:['compose','admin:members','admin:requests','admin:fleet','admin:fuel','admin:docs']};
 allowed.president=[...allowed.staff,'admin:report','admin:settings'];allowed.admin2=[...allowed.president,'admin:diagnostic'];allowed.admin=allowed.admin2;
 for(const [role,list] of Object.entries(allowed))for(const t of guidesFor(role).guides[role].topics)if(t.go)assert.ok(list.includes(t.go.action),role+' : '+t.go.action);
 const app=read('assets/apam-v4/app.js');
 for(const phrase of ['Prend le relais en son absence','Mesure la cuve avant toute régularisation'])assert.ok(!app.includes(phrase));
});
test('Avions : un dessin par appareil, sans script ni ressource extérieure',()=>{
 for(const reg of ['F-GBQH','F-GHKE','F-GSZA']){
  const svg=read('assets/images/avion-'+reg+'.svg');
  assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="44 262 1424 492"/);
  assert.doesNotMatch(svg,/<script|<image|<text|href=|https?:(?!\/\/www\.w3\.org\/2000\/svg)/);
  assert.ok(svg.length<40000);
 }
});
