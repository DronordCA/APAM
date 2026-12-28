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
    assert.deepEqual(readdirSync(join(out,'prototype-apam')).sort(),['detail-0.webp', 'detail-1.webp', 'detail-172.webp', 'detail-2.webp', 'detail-200.webp', 'detail-3.webp', 'detail-4.webp', 'frames', 'hangar.html', 'index.html', 'poster-038.webp', 'poster-092.webp', 'poster-146.webp', 'site.css', 'site.js', 'studio-0.webp', 'studio-1.webp', 'studio-172.webp', 'studio-2.webp', 'studio-200.webp', 'studio-3.webp', 'studio-4.webp', 'studio-credits.txt', 'studio.css', 'studio.html', 'studio.js', 'visite.mp4']);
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

test('Studio F-GHKE : cinq rendus autonomes, sans chargement sur l’accueil',()=>{
 const read=file=>readFileSync('prototypes/apam/'+file,'utf8');
 const home=read('index.html'),page=read('studio.html');
 assert.match(home,/href="\/prototype-apam\/studio\.html"/);
 assert.doesNotMatch(home,/studio-\d\.webp/);
 assert.doesNotMatch(page,/<iframe|<form|https?:\/\//);
 assert.match(read('studio.css'),/prefers-reduced-motion:no-preference/);
 const images=Array.from(page.matchAll(/<img src="\.\/(studio-\d\.webp)"/g),m=>m[1]);
 assert.deepEqual(images,['studio-0.webp','studio-1.webp','studio-2.webp','studio-3.webp','studio-4.webp']);
 let bytes=0;
 for(const file of images){
  const data=readFileSync('prototypes/apam/'+file);
  assert.equal(data.toString('ascii',8,16),'WEBPVP8 ');
  assert.equal(data.readUInt16LE(26),1440);
  assert.equal(data.readUInt16LE(28),864);
  bytes+=data.length;
 }
 assert.ok(bytes<2*1024*1024);
 const hd=Array.from(page.matchAll(/href="\.\/(detail-\d\.webp)"/g),m=>m[1]);
 assert.deepEqual(hd,Array.from(page.matchAll(/srcset="\.\/(detail-\d\.webp)"/g),m=>m[1]));
 for(const name of hd){
  const data=readFileSync("prototypes/apam/"+name);
  assert.equal(data.readUInt16LE(26),3840);
  assert.equal(data.readUInt16LE(28),2304);
  assert.ok(data.length<2500000);
 }
});

test('Studio : sélection directe, balayage et flèches du clavier',async()=>{
 const {runInNewContext}=await import('node:vm');
 function target(){
  return {addEventListener(type,fn){this[type]=fn},
   setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}};
 }
 const window=target(),links=Array.from({length:5},target);
 const gallery={...target(),scrollLeft:0,clientWidth:390,
  scrollTo({left}){this.scrollLeft=Math.min(1560,Math.max(0,left));this.scroll()}};
 const document={body:{classList:{contains:()=>false}},querySelector:()=>gallery,querySelectorAll:()=>links};
 runInNewContext(readFileSync('prototypes/apam/studio.js','utf8'),{window,document});
 const selected=()=>links.map(el=>el['aria-current']==='true');
 window.pageshow();
 assert.deepEqual(selected(),[true,false,false,false,false]);
 links[1].click({preventDefault(){}});
 assert.equal(gallery.scrollLeft,390);
 window.keydown({key:'ArrowRight',preventDefault(){}});
 assert.deepEqual(selected(),[false,false,true,false,false]);
 window.keydown({key:'ArrowRight',preventDefault(){}});
 assert.deepEqual(selected(),[false,false,false,true,false]);
 window.keydown({key:'ArrowRight',preventDefault(){}});
 assert.deepEqual(selected(),[false,false,false,false,true]);
 gallery.scrollLeft=150;gallery.scroll();
 assert.deepEqual(selected(),[true,false,false,false,false]);
 window.keydown({key:'ArrowLeft',preventDefault(){}});
 assert.equal(gallery.scrollLeft,0);
});

test('Visite du cockpit : vidéo locale chargée sur action uniquement',()=>{
 const file=readFileSync('prototypes/apam/visite.mp4');
 assert.equal(file.toString('ascii',4,8),'ftyp');
 assert.ok(file.length<5*1024*1024);
 const avc=file.indexOf('avc1',file.indexOf('stsd'));
 assert.ok(avc>0);
 assert.equal(file.readUInt16BE(avc+28),1440);
 assert.equal(file.readUInt16BE(avc+30),864);
 const page=readFileSync('prototypes/apam/studio.html','utf8');
 assert.match(page,/<video playsinline muted preload="none"/);
 assert.doesNotMatch(page,/<video[^>]*\b(?:autoplay|src=)|<video[^>]*>\s*<source/);
 assert.match(page,/href="\.\/visite\.mp4"/);
 assert.doesNotMatch(readFileSync('prototypes/apam/index.html','utf8'),/visite\.mp4|detail-\d.webp/);
});

test('Hangar : trois profils et trois vues haute définition, liens directs depuis la flotte',()=>{
 const content=file=>readFileSync('prototypes/apam/'+file,'utf8');
 const html=content('hangar.html');
 const home=content('index.html');
 assert.match(home,/href="\/prototype-apam\/hangar.html"/);
 assert.match(html,/href="\.\/studio.html"/);
 for(const [id,reg,n] of [['cessna152','F-GHKE',0],['tb200','F-GSZA',200],['cessna172','F-GBQH',172]]){
  assert.ok(html.includes('id="'+id+'" href="./detail-'+n+'.webp"'));
  assert.ok(html.includes('href="#'+id+'"'));
  assert.ok(html.includes(reg));
  if(n)assert.ok(home.includes('/prototype-apam/hangar.html#'+id));
  for(const [prefix,w,h] of [['studio',1440,864],['detail',3840,2304]]){
   const file=prefix+'-'+n+'.webp';
   assert.ok(html.includes('./'+file));
   const bytes=readFileSync('prototypes/apam/'+file);
   assert.equal(bytes.readUInt16LE(26),w);
   assert.equal(bytes.readUInt16LE(28),h);
  }
 }
});

test('Guide du cockpit : six cadrans sans image supplémentaire, navigation circulaire et retour',async()=>{
 const {runInNewContext}=await import('node:vm');
 const back={},previous={},next={},trigger={},lens={style:{}},name={};
 const guide={
  querySelectorAll:()=>[back,previous,next],
  querySelector:key=>key==='img'?lens:key==='h2'?name:{},
  showModal(){this.open=true},close(){this.open=false}
 };
 const elements={'#guide':guide,dialog:{querySelector:()=>trigger},'#cockpit':{href:'detail-4.webp'}};
 const document={querySelector:key=>elements[key]||{addEventListener(){}},querySelectorAll:()=>[]};
 runInNewContext(readFileSync('prototypes/apam/studio.js','utf8'),{window:{addEventListener(){}},document});
 trigger.onclick();
 assert.equal(guide.open,true);
 assert.equal(lens.src,'detail-4.webp');
 assert.equal(name.textContent,'Anémomètre');
 previous.onclick();
 assert.equal(name.textContent,'Compte-tours');
 const angles=new Set();
 for(let i=0;i<6;i++){
  next.onclick();
  angles.add(lens.style.transform);
 }
 assert.equal(angles.size,6);
 back.onclick();
 assert.equal(guide.open,false);
});
