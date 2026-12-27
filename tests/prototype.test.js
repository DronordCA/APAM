import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,readFileSync,readdirSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assemblePrototype} from '../scripts/assemble-prototype.js';
test('Prototype : fichiers isolés, aucune diffusion via le build de production',()=>{
  const out=mkdtempSync(join(tmpdir(),'apam-prototype-'));
  try{
    writeFileSync(join(out,'_headers'),'');
    assemblePrototype(out);
    assert.deepEqual(readdirSync(join(out,'prototype-apam')).sort(),['frames','index.html','poster-038.webp','poster-092.webp','poster-146.webp','site.css','site.js']);
    assert.match(readFileSync(join(out,'_headers'),'utf8'),/noindex, nofollow/);
    for(const p of ['scripts/build-public.js','scripts/assemble-pages.js'])assert.doesNotMatch(readFileSync(p,'utf8'),/assemblePrototype|prototypes\/apam/);
    assert.match(readFileSync('scripts/build-preview.js','utf8'),/assemblePrototype\('dist-preview-ready'\)/);
  }finally{rmSync(out,{recursive:true,force:true});}
});
test('Prototype : liens locaux existants, ancres valides, aucun formulaire ni appel distant',()=>{
  const html=readFileSync('prototypes/apam/index.html','utf8');
  for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(url.startsWith('#')){assert.ok(html.includes('id="'+url.slice(1)+'"'),url);continue;}
    assert.ok(url.startsWith('/'),url);
    if(url==='/'||url.startsWith('/prototype-apam/'))continue;
    const [path,anchor]=url.slice(1).split('?')[0].split('#');
    assert.ok(existsSync(path),url);
    if(anchor)assert.ok(readFileSync(path,'utf8').includes('id="'+anchor+'"'),url);
  }
  assert.doesNotMatch(html,/<form|<iframe|https?:\/\//i);
  assert.doesNotMatch(readFileSync('prototypes/apam/site.js','utf8'),/fetch\(|XMLHttpRequest|serviceWorker|localStorage/);
  assert.match(readFileSync('prototypes/apam/site.css','utf8'),/prefers-reduced-motion/);
});
test('Flotte : 160 vues 3D et trois affiches de secours',()=>{
 const html=readFileSync('prototypes/apam/index.html','utf8');
 assert.doesNotMatch(html,/doors.webp|hangar.webp|sky.webp/);
 function dimensions(path,w,h){
  const file=readFileSync('prototypes/apam/'+path+'.webp');
  assert.equal(file.toString('ascii',8,16),'WEBPVP8 ');
  assert.equal(file.readUInt16LE(26),w);
  assert.equal(file.readUInt16LE(28),h);
  return file.length;
 }
 for(const id of ['038','092','146']){
  assert.ok(html.includes('poster-'+id+'.webp'));
  dimensions('poster-'+id,1440,900);
 }
 let bytes=0;
 for(let i=0;i<40;i++)bytes+=dimensions('frames/'+i,2880,1800);
 assert.ok(bytes<10*1024*1024);
});
