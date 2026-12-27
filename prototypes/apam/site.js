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
