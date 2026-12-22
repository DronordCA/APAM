import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {airframe,fleet} from '../assets/flight/airframes.js';
import {camera,raster,renderer} from '../assets/flight/render.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Accueil 3D : maillages finis et indices sur 16 bits, rotation entière des trois appareils',()=>{
 for(const [i,aircraft] of fleet.entries()){
  const m=airframe(i),project=camera(m);
  const count=m.positions.length/3;
  assert.ok(count>1000&&count<65536);
  assert.equal(m.normals.length,count*3);assert.equal(m.colors.length,count*4);
  assert.ok(m.indices.every(n=>n<count));
  for(let a=0;a<36;a++){
   const {buffer}=project(a*Math.PI/18,.32*Math.cos(a),.16,a,25/18);
   assert.ok(buffer.every(Number.isFinite),aircraft.name);
   let xmin=1,xmax=-1;
   for(let j=0;j<m.propStart*6;j+=6){
    xmin=Math.min(xmin,buffer[j]);xmax=Math.max(xmax,buffer[j]);
    assert.ok(Math.abs(buffer[j])<.999&&Math.abs(buffer[j+1])<.999);
   }
   assert.ok(xmax-xmin>.9)
  }
 }
});
test('Sans WebGL : rendu en profondeur, changement de vue et transparence',()=>{
 let image;
 const canvas={width:300,height:216,getContext:t=>t==='webgl'?null:{
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:i=>{image=i.data.slice()}
 }};
 const painter=renderer(canvas),project=camera(airframe(0));
 assert.equal(painter.software,true);
 painter.draw(project(2.43,.295,.045,.28,25/18));const first=image;
 const visible=first.filter((v,i)=>i%4===3&&v>0).length;
 assert.ok(visible>4000&&visible<30000);
 painter.draw(project(3,-.3,0,.28,25/18));
 assert.ok(first.some((v,i)=>v!==image[i]));
 const render=raster(4,4);
 const coords=z=>[-1,-1,z,255,0,0,1,-1,z,255,0,0,1,1,z,255,0,0];
 const far=coords(.9).map((v,i)=>i%6===3?0:v);
 const sample=render({buffer:[...coords(-.6),...far],indices:[0,1,2,3,4,5]});
 assert.equal(sample[(4*3+2)*4],255)
});
test('Accueil 3D : affichage initial local, accès à la flotte et aux actions indépendants du moteur',()=>{
 const page=read('index.html');
 for(const a of fleet){
  assert.ok(page.includes('tarifs.html#'+a.id));assert.ok(page.includes(a.code));
  assert.ok(fs.existsSync('assets/images/'+a.photo));
 }
 for(const asset of ['ciel.webp','cessna.webp','airframes.js','flight.js','render.js'])assert.ok(fs.statSync('assets/flight/'+asset).size>500);
 assert.match(page,/class="poster"/);
 assert.match(page,/href="devenir-pilote.html"/);assert.match(page,/href="contact.html\?objet=Vol/);
 const source=read('assets/flight/flight.js');
 assert.match(source,/prefers-reduced-motion/);assert.match(source,/document.hidden/);
 assert.match(source,/webglcontextlost/);assert.doesNotMatch(source,/https?:|fetch\(/)
});
