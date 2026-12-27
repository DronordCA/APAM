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
 const sky=stage.querySelector('.horizon img'),iris=hero.querySelector('.iris');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
 let raf=0,active=-1,film=false,track=false,stopped=false;
 function paint(){
  raf=0;
  const bounds=hero.getBoundingClientRect(),rect=runway.getBoundingClientRect();
  if(film){
   const p=clamp(-bounds.top/Math.max(1,bounds.height-hero.firstElementChild.offsetHeight));
   const close=ease(clamp((p-.35)/.61));
   photo.style.transform='scale('+(1+ease(p)*.68)+')';
   hero.style.setProperty('--veil',String(1-ease(clamp(p*2))));
   iris.style.opacity=String(ease(clamp((p-.34)/.28)));
   iris.style.transform='scale('+Math.pow(6,1-close)+')';
   copy.style.transform='translate3d(0,'+(-p*105)+'px,0)';
   copy.style.opacity=String(1-ease(clamp(p*2.5)));
   foot.style.opacity=String(1-clamp(p*4));
   foot.style.pointerEvents=p>.24?'none':'';
   copy.style.pointerEvents=p>.38?'none':'';
   if(hero.contains(document.activeElement)){copy.style.opacity='1';foot.style.opacity='1';}
  }
  if(!track)return;
  const p=clamp(-rect.top/Math.max(1,rect.height-stage.offsetHeight));
  const pos=clamp((p-.10)/.80)*2;
  const approach=ease(clamp(rect.top/innerHeight)),depart=ease(clamp((stage.offsetHeight-rect.bottom)/innerHeight));
  const travel=(p-.5)*2;
  sky.style.transform='translate3d('+(-travel*12)+'%,'+((approach-depart)*6)+'%,0) scale('+(1+.1*Math.sin(p*Math.PI))+')';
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
   const d=n-pos, arriving=d>0;
   const t=ease(clamp((Math.abs(d)-.16)/.68));
   el.style.visibility=t===1?'hidden':'visible';
   if(t===1)return;
   // Le profil sort à droite en passant près de la caméra, le suivant arrive de loin.
   const x=(arriving?-84:125)*t-approach*65+depart*100;
   const y=(arriving?18:-23)*t+approach*16-depart*22;
   const scale=(1+(arriving?-.59:1.08)*t)*(1-.55*approach+.65*depart);
   img.style.transform='translate3d('+x+'%,'+y+'%,0) scale('+scale+')';
   img.style.opacity=String(1-ease(clamp((t-.58)/.42)));
   type.style.transform='translate3d(0,'+((arriving?1:-1)*t*82+approach*30-depart*30)+'%,0) scale('+(1+t*.32)+')';
   type.style.opacity=String(1-ease(clamp(t*2)));
   caption.style.opacity=String(1-ease(clamp((Math.abs(d)-.26)/.24)));
   caption.style.transform='translateY('+((arriving?1:-1)*t*45)+'px)';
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
  if(track)frames.forEach(({img})=>{img.loading='eager';});
  if(!film)for(const e of [photo,copy,foot,hero,iris])e.removeAttribute('style');
  frames.forEach(({el,img,type,caption},n)=>{
   el.hidden=!track&&n!==Math.max(0,selected);
   el.inert=false;el.removeAttribute('aria-hidden');
   if(!track)for(const e of [el,img,type,caption])e.removeAttribute('style');
  });
  window.selectAircraft=track?index=>{
   const target=runway.getBoundingClientRect().top+scrollY+(runway.offsetHeight-stage.offsetHeight)*(.10+index*.40);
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
