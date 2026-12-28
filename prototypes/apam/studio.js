const gallery=document.querySelector('.gallery');
const links=Array.from(document.querySelectorAll('nav a'));
function current(){return Math.max(0,Math.min(links.length-1,Math.round(gallery.scrollLeft/gallery.clientWidth)))}
function select(i){gallery.scrollTo({left:gallery.clientWidth*i})}
function mark(){
 const active=current();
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
 if(viewer?.open||e.altKey||e.ctrlKey||e.metaKey)return;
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
