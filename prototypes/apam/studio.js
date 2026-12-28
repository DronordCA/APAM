const gallery=document.querySelector('.gallery');
const links=Array.from(document.querySelectorAll('nav a'));
function current(){return Math.max(0,Math.min(links.length-1,Math.round(gallery.scrollLeft/gallery.clientWidth)))}
function select(i){gallery.scrollTo({left:gallery.clientWidth*i})}
function mark(){
 const active=current();
 if(document.body.classList.contains('fleet')){
  const action=document.querySelector('.tour-link');
  action.firstChild.nodeValue=active===0?'Explorer le 152 ':'Voir les tarifs ';
  action.href=active===0?'./studio.html':'/tarifs.html';
  if(location.hash!==links[active].hash && (active||location.hash)){
   history.replaceState(null,'',links[active].hash);
  }
 }
 links.forEach((link,i)=>{
  if(i===active)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 });
}
links.forEach((a,i)=>a.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();select(i);
}));
gallery.addEventListener('scroll',mark,{passive:true});
window.addEventListener('keydown',e=>{
 if(viewer?.open||tour?.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();select(current()+(e.key==='ArrowLeft'?-1:1));
 }
});
window.addEventListener('pageshow',mark);

const viewer=document.querySelector('dialog');
if(viewer?.showModal){
 const detail=viewer.querySelector('.detail'),photo=detail.querySelector('img');
 const [prev,zoom,next,close]=viewer.querySelectorAll('button');
 const views=Array.from(gallery.querySelectorAll('a'));
 let index=0;
 function magnify(on,x=.5,y=.5){
  detail.classList.toggle('zoom',on);
  zoom.setAttribute('aria-pressed',String(on));
  zoom.textContent=on?'Réduire':'Agrandir';
  const width=photo.clientWidth;
  detail.scrollTo(width*x-detail.clientWidth/2,(y-.5)*width*.6+(photo.clientHeight-detail.clientHeight)/2);
 }
 function display(i){
  index=(i+views.length)%views.length;
  const source=views[index].querySelector('img');
  photo.src=source.currentSrc||source.src;
  const full=views[index].href;
  if(full!==photo.src){
   const sharp=new Image();
   sharp.onload=()=>{if(viewer.open&&views[index].href===full)photo.src=full};
   sharp.src=full;
  }
  photo.alt=source.alt;
  const instruments=viewer.querySelector('.instruments');
  if(instruments)instruments.hidden=views[index].id!=='cockpit';
  magnify(false);
 }
 views.forEach((a,i)=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  viewer.showModal();
  display(i);
 }));
 prev.onclick=()=>display(index-1);
 next.onclick=()=>display(index+1);
 close.onclick=()=>viewer.close();
 viewer.onclose=()=>select(index);
 viewer.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();
   display(index+(e.key==='ArrowLeft'?-1:1));
  }
 };
 zoom.onclick=()=>magnify(!detail.classList.contains('zoom'));
 photo.onclick=e=>{
  const scale=Math.min(photo.clientWidth/photo.naturalWidth,photo.clientHeight/photo.naturalHeight);
  const x=.5+(e.offsetX-photo.clientWidth/2)/(photo.naturalWidth*scale);
  const y=.5+(e.offsetY-photo.clientHeight/2)/(photo.naturalHeight*scale);
  magnify(!detail.classList.contains('zoom'),x,y);
 };
}

// No movie request until the visitor chooses the tour.
const tour=document.querySelector('#tour');
if(tour?.showModal){
 const film=tour.querySelector('video'),start=document.querySelector('.tour-link');
 const slider=tour.querySelector('input'),toggle=tour.querySelector('.toggle');
 const note=tour.querySelector('[role=status]');
 const update=()=>{
  slider.value=Math.round(1000*film.currentTime/(film.duration||1));
  slider.setAttribute('aria-valuetext',Math.round(slider.value/10)+' %');
  toggle.textContent=film.ended?'Revoir':film.paused?'Lire':'Pause';
 };
 function play(){
  film.play().catch(()=>{if(tour.open)update()});
 }
 function seek(value){
  if(!Number.isFinite(film.duration))return;
  film.pause();
  film.currentTime=film.duration*Math.max(0,Math.min(1000,value))/1000;
  update();
 }
 // Pages can deliver a full 200 response instead of byte ranges. A local
 // object URL lets the player seek in that single, user-requested download.
 let clip;
 async function localClip(){
  const response=await fetch(start.href,{credentials:'omit',mode:'same-origin',redirect:'error'});
  if(!response.ok)throw Error();
  return URL.createObjectURL(await response.blob());
 }
 start.onclick=async e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  note.hidden=true;
  tour.showModal();
  if(!film.src||film.error){
   toggle.disabled=slider.disabled=true;
   toggle.textContent='…';
   try{
    clip??=localClip();
    film.src=await clip;
   }catch{
    clip=null;
    film.src=start.href;
   }
   toggle.disabled=slider.disabled=false;
   if(!tour.open)return;
   film.load();
  }
  else film.currentTime=0;
  film.preload='auto';
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)play();
  update();
 };
 for(const name of ['timeupdate','pause','play','ended','loadedmetadata'])film.addEventListener(name,update);
 film.onerror=()=>{note.hidden=false};
 toggle.onclick=()=>film.paused?play():film.pause();
 slider.oninput=()=>seek(Number(slider.value));
 tour.onwheel=e=>{
  if(e.ctrlKey||!e.deltaY)return;
  e.preventDefault();
  seek(Number(slider.value)+e.deltaY*(e.deltaMode===1?15:.36));
 };
 tour.querySelector('.tour-head button').onclick=()=>tour.close();
 tour.onclose=()=>film.pause();
 tour.querySelector('.inside').onclick=()=>{
  tour.close();
  select(links.length-1);
  document.querySelector('#cockpit').click();
 };
}
// Scroll by dragging on desktop. Keep native touch scrolling and pinch zoom.
if(viewer?.showModal){
 const stage=viewer.querySelector('.detail');
 let drag;
 stage.querySelector('img').draggable=false;
 stage.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||!stage.classList.contains('zoom'))return;
  drag={x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};
 });
 stage.addEventListener('pointermove',e=>{
  if(!drag||!(e.buttons&1))return;
  const x=e.clientX-drag.x,y=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(x,y)<5)return;
  drag.moved=true;
  stage.setPointerCapture(e.pointerId);
  stage.scrollTo(drag.left-x,drag.top-y);
 });
 stage.addEventListener('click',e=>{
  if(drag?.moved)e.stopPropagation();
  drag=null;
 },true);
 stage.addEventListener('pointercancel',()=>{drag=null});
 viewer.addEventListener('close',()=>{drag=null});
}

const guide=document.querySelector('#guide');
if(guide?.showModal){
 const gauges=[
  [138,256,'Anémomètre','Il indique la vitesse de l’avion par rapport à l’air, en nœuds.'],
  [225,250,'Horizon artificiel','Il montre si le nez de l’avion pointe vers le haut ou le bas et si les ailes sont inclinées.'],
  [381,242,'Altimètre','Il utilise la pression de l’air pour indiquer une altitude en pieds, selon la référence choisie.'],
  [242,340,'Conservateur de cap','Sa rose graduée indique la direction vers laquelle pointe le nez de l’avion.'],
  [389,326,'Variomètre','Il indique à quelle vitesse l’avion monte ou descend, en pieds par minute.'],
  [716,222,'Compte-tours','Il indique le régime du moteur en tours par minute.']
 ];
 const [back,previous,next]=guide.querySelectorAll('button');
 const lens=guide.querySelector('img');
 let position=0;
 function showGauge(i){
  position=(i+gauges.length)%gauges.length;
  const [x,y,name,description]=gauges[position];
  lens.style.transform='translate('+(-100*x/960)+'%,'+(-100*y/576)+'%)';
  guide.querySelector('.lesson span').textContent=(position+1)+' / '+gauges.length;
  guide.querySelector('h2').textContent=name;
  guide.querySelector('p').textContent=description;
 }
 viewer.querySelector('.instruments').onclick=()=>{
  lens.src=document.querySelector('#cockpit').href;
  showGauge(0);
  guide.showModal();
 };
 back.onclick=()=>guide.close();
 previous.onclick=()=>showGauge(position-1);
 next.onclick=()=>showGauge(position+1);
 guide.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();
   showGauge(position+(e.key==='ArrowRight'?1:-1));
  }
 };
}
