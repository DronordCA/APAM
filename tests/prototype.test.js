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
    assert.deepEqual(readdirSync(join(out,'prototype-apam')).sort(),['152.webp','172.webp','200.webp','doors.webp','hangar.webp','index.html','site.css','site.js']);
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
test('Flotte : trois profils WebP de cadrage identique et hangar local',()=>{
 const html=readFileSync('prototypes/apam/index.html','utf8');
 for(const id of ['152','200','172','doors','hangar']){
   const src='/prototype-apam/'+id+'.webp';
   assert.ok(html.includes('src="'+src+'"'));
   const file=readFileSync('prototypes/apam/'+id+'.webp');
   assert.equal(file.toString('ascii',8,12),'WEBP');
   if(id!=='doors'&&id!=='hangar'){
     assert.equal(file.toString('ascii',12,16),'VP8X');
     assert.equal(file.readUIntLE(24,3)+1,1774);
     assert.equal(file.readUIntLE(27,3)+1,887);
   }
 }
});
