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
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();select(current()+(e.key==='ArrowLeft'?-1:1));
 }
});
window.addEventListener('pageshow',mark);
