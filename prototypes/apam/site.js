'use strict';
// The complete document is usable before enhancement, including every aircraft.
const fleet = document.querySelector('[data-fleet]');
if (fleet) {
  const list = fleet.querySelector('.fleet-switch');
  const tabs = Array.from(list.querySelectorAll('[data-plane]'));
  const panels = tabs.map(tab => document.getElementById(tab.dataset.plane));
  if (panels.every(Boolean)) {
    list.setAttribute('role','tablist');
    tabs.forEach((tab,i) => {
      tab.id = 'tab-' + tab.dataset.plane;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',panels[i].id);
      panels[i].setAttribute('role','tabpanel');
      panels[i].setAttribute('aria-labelledby',tab.id);
    });
    function choose(index, focus = false) {
      if (window.selectAircraft) {window.selectAircraft(index);if(focus)tabs[index].focus({preventScroll:true});return;}
      tabs.forEach((tab,i) => {
        tab.setAttribute('aria-selected',String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
      if(focus) tabs[index].focus();
    }
    tabs.forEach((tab,i) => {
      tab.addEventListener('click',event => {event.preventDefault();choose(i);});
      tab.addEventListener('keydown',event => {
        const next = ({ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1})[event.key];
        if(next !== undefined){event.preventDefault();choose(next,true);}
      });
    });
    const initial = panels.findIndex(panel => '#' + panel.id === location.hash);
    choose(Math.max(0,initial));
  }
}
const menu = document.querySelector('.mobile-menu');
if(menu){
  menu.addEventListener('click',event=>{if(event.target.closest('a'))menu.open=false;});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
  document.addEventListener('click',event=>{if(menu.open&&!menu.contains(event.target))menu.open=false;});
}
if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}});
  },{threshold:.1});
  document.querySelectorAll('.reveal').forEach(element=>observer.observe(element));
}

// Le défilement reste natif. Un seul calcul par image, même en marche arrière.
(()=>{
 const root=document.documentElement, hero=document.querySelector('.takeoff'),
 runway=document.querySelector('.runway'),stage=runway.querySelector('.fleet-selector'),
 photo=hero.querySelector('.hero-photo img'),tabs=[...stage.querySelectorAll('[role=tab]')],
 canvas=stage.querySelector('.film'),ctx=canvas.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const loader=document.querySelector('.loader');
 const skip=()=>loader.remove();
 if(location.hash||reduced.matches||scrollY)skip();
 else{
  addEventListener('pointerdown',skip,{once:true});
  addEventListener('keydown',skip,{once:true});
  addEventListener('scroll',skip,{once:true});
  Promise.allSettled([photo.decode(),document.fonts.ready,new Promise(r=>setTimeout(r,970))])
    .then(()=>loader.classList.add('ready'));
  setTimeout(skip,2600);
 }
 const frames=[...stage.querySelectorAll('.plane')].map(el=>({el,caption:el.querySelector('.plane-caption')}));
 // Each sheet is a 2×2 grid. Retain only neighbours, prioritising the direction of travel.
 const sheets=new Map(),failed=new Set();
 let desired=-1,displayed=-1;
 function draw(){
  if(!track||desired===displayed)return;
  const image=sheets.get(desired>>2);
  if(!image?.complete||!image.naturalWidth){
   if(Math.abs(desired-displayed)>5||failed.has(desired>>2)){
    ctx.clearRect(0,0,1440,900);displayed=-1;
   }
   return;
  }
  const w=image.naturalWidth/2,h=image.naturalHeight/2;
  ctx.drawImage(image,(desired%2)*w,((desired>>1)%2)*h,w,h,0,0,1440,900);
  displayed=desired;
 }
 function seek(f){
  if(f===desired)return;
  const dir=f>desired?1:-1;desired=f;
  const group=f>>2;
  for(const k of sheets.keys())if((k-group)*dir < -1 || (k-group)*dir > 2)sheets.delete(k);
  for(const step of [0,1,-1,2]){
   const k=group+step*dir;
   if(k<0||k>=40||sheets.has(k)||failed.has(k))continue;
   const img=new Image();
   sheets.set(k,img);img.decoding='async';
   img.onload=()=>{if((desired>>2)===k)requestAnimationFrame(draw)};
   img.onerror=()=>{failed.add(k);draw()};
   img.src='/prototype-apam/frames/'+k+'.webp?v=hd1';
  }
  draw();
 }
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const stop=i=>.24+i*.34;
 let raf=0,active=-1,film=false,track=false,last=-1;
 function paint(){
  raf=0;
  const bounds=hero.getBoundingClientRect(),rect=runway.getBoundingClientRect();
  if(film&&bounds.bottom>=0)photo.style.transform='scale('+(1+.24*ease(-bounds.top/innerHeight))+')';
  if(!track||rect.top>innerHeight*2.5||rect.bottom< -innerHeight)return;
  const p=clamp(-rect.top/Math.max(1,rect.height-stage.offsetHeight));
  if(p===last)return;
  last=p;
  seek(Math.round(p*159));
  const pos=ease((p-.29)/.24)+ease((p-.63)/.24);
  stage.style.setProperty('--progress',String((pos+1)/3));
  const i=Math.round(pos);
  frames.forEach(({el,caption},n)=>{
   const d=n-pos;
   if(active!==i){
    tabs[n].tabIndex=n===i?0:-1;
    tabs[n].setAttribute('aria-selected',String(n===i));
    el.inert=n!==i;el.setAttribute('aria-hidden',String(n!==i));
   }
   caption.style.opacity=String(1-ease((Math.abs(d)-.21)/.29));
   caption.style.transform='translateY('+(Math.min(.5,Math.abs(d))*36)+'px)';
  });
  active=i;
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(paint);}
 function setup(){
  const selected=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');
  film=!reduced.matches&&innerHeight>=670&&innerWidth>=350;
  root.classList.toggle('filming',film);
  if(film&&hero.querySelector('.hero-inner').scrollHeight>hero.firstElementChild.clientHeight+1){
   film=false;root.classList.remove('filming');
  }
  if(!film)photo.style.transform='';
  track=!!ctx&&!navigator.connection?.saveData&&!reduced.matches&&innerHeight>=650&&innerWidth>=350&&tabs.length===3;
  root.classList.toggle('tracking',track);
  active=last=-1;
  if(!track){sheets.clear();desired=displayed=-1;ctx?.clearRect(0,0,1440,900);}
  frames.forEach(({el,caption},n)=>{
   el.hidden=!track&&n!==Math.max(0,selected);
   el.inert=false;el.removeAttribute('aria-hidden');
   if(!track)for(const e of [caption])e.removeAttribute('style');
  });
  window.selectAircraft=track?index=>{
   const target=runway.getBoundingClientRect().top+scrollY+(runway.offsetHeight-stage.offsetHeight)*stop(index);
   window.scrollTo({top:target,behavior:'instant'});paint();
  }:null;
  paint();
 }
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',setup);
 reduced.addEventListener('change',setup);
 setup();document.fonts.ready.then(()=>{
  setup();
  const index=frames.findIndex(({el})=>'#'+el.id===location.hash);
  if(index>=0)window.selectAircraft?.(index);
 });
})();
