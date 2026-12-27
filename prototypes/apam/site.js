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

// Native scroll is the clock. No capture of wheel, keys or touch events.
(()=>{
 const root=document.documentElement, hero=document.querySelector('.takeoff'),
 runway=document.querySelector('.runway'),stage=runway.querySelector('.fleet-selector'),
 photo=hero.querySelector('.hero-photo img'), copy=hero.querySelector('.hero-copy'),
 foot=hero.querySelector('.hero-foot'),tabs=[...stage.querySelectorAll('[role=tab]')],
 frames=[...stage.querySelectorAll('.plane')].map(el=>({el,img:el.querySelector('img'),type:el.querySelector('.plane-number'),caption:el.querySelector('.plane-caption')}));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
 let raf=0,active=-1,film=false,track=false,stopped=false;
 function paint(){
  raf=0;
  const bounds=hero.getBoundingClientRect(),rect=runway.getBoundingClientRect();
  if(film){
   const p=clamp(-bounds.top/Math.max(1,bounds.height-hero.firstElementChild.offsetHeight));
   photo.style.transform='scale('+(1+ease(p)*.52)+')';
   copy.style.transform='translate3d(0,'+(-p*105)+'px,0)';
   copy.style.opacity=String(1-ease(clamp(p*1.35)));
   foot.style.opacity=String(1-clamp(p*3));
   if(hero.contains(document.activeElement)){copy.style.opacity='1';foot.style.opacity='1';}
  }
  if(!track)return;
  const p=clamp(-rect.top/Math.max(1,rect.height-stage.offsetHeight));
  const pos=clamp((p-.08)/.84)*2;
  const i=Math.round(pos);
  if(i!==active){
   active=i;
   frames.forEach(({el},n)=>{
    tabs[n].tabIndex=n===i?0:-1;
    tabs[n].setAttribute('aria-selected',String(n===i));
    el.inert=n!==i;el.setAttribute('aria-hidden',String(n!==i));
   });
  }
  if((rect.bottom<0||rect.top>innerHeight)&&stopped)return;
  stopped=rect.bottom<0||rect.top>innerHeight;
  stage.style.setProperty('--progress',String((pos+1)/3));
  frames.forEach(({el,img,type,caption},n)=>{
   const d=n-pos,t=ease(clamp((Math.abs(d)-.18)/.64)),sign=Math.sign(d);
   el.style.visibility=t===1?'hidden':'visible';
   if(t===1)return;
   img.style.transform='translate3d('+(-sign*t*73)+'%,'+(sign*t*13)+'%,0) scale('+(1.04-.18*t)+')';
   img.style.opacity=String(1-t);
   type.style.transform='translate3d(0,'+(sign*t*48)+'%,0)';
   type.style.opacity=String(1-t);
   caption.style.opacity=String(1-ease(clamp((Math.abs(d)-.2)/.3)));
   caption.style.transform='translateY('+(sign*t*24)+'px)';
  });
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(paint);}
 function setup(){
  const selected=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');
  film=!reduced.matches&&innerHeight>=670&&innerWidth>=350;
  root.classList.toggle('filming',film);
  if(film&&hero.querySelector('.hero-inner').scrollHeight>hero.firstElementChild.clientHeight+1){
   film=false;root.classList.remove('filming');
  }
  track=!reduced.matches&&innerHeight>=650&&innerWidth>=350&&tabs.length===3;
  root.classList.toggle('tracking',track);
  active=-1;stopped=false;
  if(!film)for(const e of [photo,copy,foot])e.removeAttribute('style');
  frames.forEach(({el,img,type,caption},n)=>{
   el.hidden=!track&&n!==Math.max(0,selected);
   el.inert=false;el.removeAttribute('aria-hidden');
   if(!track)for(const e of [el,img,type,caption])e.removeAttribute('style');
  });
  window.selectAircraft=track?index=>{
   const target=runway.getBoundingClientRect().top+scrollY+(runway.offsetHeight-stage.offsetHeight)*(.08+index*.42);
   window.scrollTo({top:target,behavior:'instant'});paint();
  }:null;
  paint();
 }
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',setup);
 reduced.addEventListener('change',setup);
 hero.addEventListener('focusin',schedule);hero.addEventListener('focusout',schedule);
 setup();document.fonts.ready.then(setup);
})();
