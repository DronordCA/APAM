import {airframe,fleet} from './airframes.js';
import {camera,renderer} from './render.js';

const sky=document.querySelector('.sky'),stage=sky.querySelector('.flight-stage');
const canvas=stage.querySelector('canvas'),poster=stage.querySelector('.poster');
const label=sky.querySelector('.model-info a'),controls=sky.querySelector('.model-controls');
const orbit=sky.querySelector('.orbit'),motion=sky.querySelector('.motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const models=[];
let engine,project,active=0,visible=true,paused=reduce.matches,request=0;
let yaw=0,goal=0,bank=0,hover=0,hoverY=0,drag,last=0,time=0,turn=0;
let dirty=true;
function fallback(){
 engine=null;stage.classList.remove('ready');
 sky.querySelector('.orbit-controls').hidden=true;
 poster.src=active===0?'assets/flight/cessna.webp':'assets/images/'+fleet[active].photo;
 poster.alt='Illustration du '+fleet[active].name+' '+fleet[active].code;
}
function resize(){
 if(!engine)return;
 const width=Math.max(1,Math.round(Math.min(engine.software?820:1700,stage.clientWidth*Math.min(devicePixelRatio||1,2))));
 if(canvas.width!==width){canvas.width=width;canvas.height=Math.round(width*.72)}
 dirty=true;wake()
}
function wake(){
 if(engine&&visible&&!document.hidden&&!request)request=requestAnimationFrame(draw)
}
function draw(now){
 request=0;
 if(!engine||!visible||document.hidden)return;
 const moving=!paused&&!reduce.matches;
 const elapsed=last?Math.min(.075,(now-last)/1000):0;
 const fps=engine.software?23:48;
 if(!dirty&&last&&elapsed<1/fps-.001){wake();return}
 last=now;
 if(moving)time+=elapsed;
 const scroll=clamp(-sky.getBoundingClientRect().top/sky.offsetHeight,0,1);
 const s=moving?scroll:0;
 if(turn){
  const u=clamp((now-turn)/1850,0,1);
  goal=2*Math.PI*(.5-.5*Math.cos(u*Math.PI));
  if(u===1)turn=0
 }
 const smooth=reduce.matches?1:1-Math.exp(-elapsed*10);
 yaw+=(goal-yaw)*smooth;
 bank+=((moving?hoverY*.095:0)-bank)*smooth;
 const idle=moving&&!drag?.held;
 const roll=active===1?-.17:.295;
 const elevation=active===1?.17:.045;
 const heading=2.43+yaw+(idle?hover*.16+.074*Math.sin(time*.72):0)-s*.96;
 const tilt=roll+bank+(idle ? .04*Math.sin(time*1.15):0)-s*.58;
 const pitch=elevation+(idle ? .038*Math.sin(time*.94):0)+s*.32;
 sky.style.setProperty('--drift',s*sky.clientHeight*.10+'px');
 sky.style.setProperty('--zoom',String(1+s*.17));
 stage.style.setProperty('--lift',(s*sky.clientHeight*.27+(idle?Math.sin(time*1.26)*6:0))+'px');
 try{
  engine.draw(project(heading,tilt,pitch,.28+time*5.6,canvas.width/canvas.height));
  stage.classList.add('ready');
 }catch{fallback();return}
 dirty=false;
 if(moving||turn||Math.abs(goal-yaw)>.001||Math.abs(bank)>.001)wake();
}
function select(index){
 active=(index+fleet.length)%fleet.length;
 const item=fleet[active];
 label.href='tarifs.html#'+item.id;
 label.querySelector('strong').textContent=item.name;
 label.querySelector('span').textContent=item.code;
 yaw=goal=turn=0;hover=hoverY=0;
 if(!engine){fallback();return}
 try{
  project=models[active]??=camera(airframe(active));
  if(!reduce.matches&&!paused&&canvas.animate){
   canvas.getAnimations().forEach(a=>a.cancel());
   canvas.animate([{opacity:.6,transform:'translate(5%,-4%) scale(.88)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.19,.76,.19,1)'})
  }
  dirty=true;wake()
 }catch{fallback()}
}
function setPaused(value){
 paused=value;last=0;turn=0;goal=yaw;
 motion.toggleAttribute('data-stopped',value);
 motion.title=value?'Reprendre l’animation':'Mettre l’animation en pause';
 motion.setAttribute('aria-label',motion.title);
 motion.hidden=reduce.matches;
 dirty=true;wake()
}
function nudge(step){
 turn=0;goal+=step;dirty=true;wake()
}
motion.addEventListener('click',()=>setPaused(!paused));
orbit.addEventListener('click',()=>{
 if(reduce.matches||paused){nudge(Math.PI/4);return}
 yaw=goal=0;turn=performance.now();wake()
});
orbit.addEventListener('keydown',event=>{
 if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
 event.preventDefault();nudge(event.key==='Home'?-goal:event.key==='ArrowLeft'?-.3:.3)
});
for(const button of controls.querySelectorAll('button'))button.addEventListener('click',()=>select(active+Number(button.dataset.step)));
controls.hidden=false;
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||!engine)return;
 canvas.setPointerCapture(e.pointerId);turn=0;goal=yaw;
 drag={id:e.pointerId,start:e.clientX,angle:yaw,held:true};wake()
});
sky.addEventListener('pointermove',e=>{
 if(drag?.id===e.pointerId){
  goal=drag.angle+(e.clientX-drag.start)*Math.PI*2/stage.clientWidth;
  dirty=true;wake();
 }else if(e.pointerType==='mouse'){
  const rect=sky.getBoundingClientRect();
  hover=2*(e.clientX-rect.left)/rect.width-1;hoverY=2*(e.clientY-rect.top)/rect.height-1;
 }
});
sky.addEventListener('pointerleave',()=>{hover=hoverY=0});
canvas.addEventListener('lostpointercapture',()=>{drag=null;wake()});
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;last=0;if(visible)wake()
 }).observe(sky)
}
document.addEventListener('visibilitychange',()=>{last=0;wake()});
window.addEventListener('resize',resize,{passive:true});
if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
reduce.addEventListener?.('change',()=>setPaused(reduce.matches));
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()});
canvas.addEventListener('webglcontextrestored',start);
function start(){
 try{
  engine=renderer(canvas);
  project=models[active]??=camera(airframe(active));
  sky.querySelector('.orbit-controls').hidden=false;
  resize();setPaused(paused)
 }catch{fallback()}
}
start();
