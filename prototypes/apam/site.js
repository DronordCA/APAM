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
 room=stage.querySelector('.horizon img'),doors=stage.querySelectorAll('.gates div');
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
 const frames=[...stage.querySelectorAll('.plane')].map(el=>{
  const img=el.querySelector('img'),profile=document.createElement('div'),mirror=img.cloneNode();
  mirror.alt='';mirror.className='reflection';profile.className='profile';
  img.replaceWith(profile);profile.append(mirror,img);
  return {el,profile,caption:el.querySelector('.plane-caption')};
 });
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const stop=i=>.24+i*.34;
 let raf=0,active=-1,film=false,track=false,last=-1;
 function paint(){
  raf=0;
  const bounds=hero.getBoundingClientRect(),rect=runway.getBoundingClientRect();
  if(film&&bounds.bottom>=0)photo.style.transform='scale('+(1+.24*ease(-bounds.top/innerHeight))+')';
  if(!track)return;
  const p=clamp(-rect.top/Math.max(1,rect.height-stage.offsetHeight));
  if(p===last)return;
  last=p;
  const open=ease(p/.19),pos=ease((p-.29)/.24)+ease((p-.63)/.24);
  const pull=Math.sin(Math.PI*pos)**2,scale=.78+.22*open-.32*pull;
  doors.forEach((door,n)=>door.style.transform='translate3d('+((n?1:-1)*101*open)+'%,0,0)');
  room.style.transform='translate3d('+((1-pos)*24.8)+'%,0,0) scale('+(1+.07*open-.06*pull)+')';
  stage.style.setProperty('--progress',String((pos+1)/3));
  const i=Math.round(pos);
  frames.forEach(({el,profile,caption},n)=>{
   const d=n-pos;
   if(active!==i){
    tabs[n].tabIndex=n===i?0:-1;
    tabs[n].setAttribute('aria-selected',String(n===i));
    el.inert=n!==i;el.setAttribute('aria-hidden',String(n!==i));
   }
   profile.style.transform='translate3d('+(-50+d*122*scale)+'%,'+(-pull*8)+'%,0) scale('+scale+')';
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
  track=!reduced.matches&&innerHeight>=650&&innerWidth>=350&&tabs.length===3;
  root.classList.toggle('tracking',track);
  active=last=-1;
  frames.forEach(({el,profile,caption},n)=>{
   el.hidden=!track&&n!==Math.max(0,selected);
   el.inert=false;el.removeAttribute('aria-hidden');
   if(!track)for(const e of [profile,caption])e.removeAttribute('style');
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
