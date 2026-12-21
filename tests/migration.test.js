import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {prepareRoster} from '../scripts/prepare-roster.js';
import fs from 'node:fs';
const schema=fs.readFileSync(new URL('../db/001.sql',import.meta.url),'utf8');
test('Liste transitoire : minimisation, normalisation, SQL échappé et réimport non destructif',()=>{
 const db=new DatabaseSync(':memory:');db.exec(schema);
 const clean=prepareRoster([{email:' Test@Example.invalid ',name:" Jean d'Essai "}]);
 assert.equal(clean.count,1);db.exec(clean.sql);
 assert.equal(db.prepare('SELECT name FROM legacy_roster').get().name,"Jean d'Essai");
 db.exec(prepareRoster([{email:'test@example.invalid',name:'Autre'}]).sql);
 assert.equal(db.prepare('SELECT count(*) n FROM legacy_roster').get().n,1);
 assert.equal(db.prepare('SELECT name FROM legacy_roster').get().name,"Jean d'Essai");
});
test('Migration : refuse toutes colonnes de droits et secrets, doublons et formats invalides',()=>{
 for(const rows of [[{email:'x@example.invalid',name:'X',role:'admin'}],[{email:'x@example.invalid',name:'X',password_hash:'secret fictif'}],[{email:'x@example.invalid',name:'X'},{email:'X@example.invalid',name:'Y'}],[{email:'x',name:'X'}],[{email:'x@example.invalid',name:'X\nY'}]])assert.throws(()=>prepareRoster(rows));
});
