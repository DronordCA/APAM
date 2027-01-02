import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const pages=['index.html','activite.html','devenir-pilote.html','tarifs.html','contact.html','mentions-legales.html','confidentialite.html','cgu.html','cookies.html','install.html','404.html'];
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Site public : navigation et ressources locales valides, titres et structure cohérents',()=>{
 for(const name of pages){
  const html=read(name);
  assert.match(html,/<html lang="fr">/);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,name);
  assert.match(html,/<main id="main">/);
  assert.match(html,/assets\/public-v4\.css/);
  assert.match(html,/assets\/public-v4\.js/);
  assert.match(html,/href="\/?mon-compte\.html"/);
  assert.match(html,/https:\/\/openflyers\.com\/apam\//);
  assert.match(html,/href="\/?confidentialite\.html"/);
  assert.doesNotMatch(html,/loremflickr|access-config\.js|prelaunch-lock\.js|boutique\.html|cdn-cgi\/l\/email-protection/);
  const allIDs=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(allIDs).size,allIDs.length,name);
  for(const [,link] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
   if(/^(https?:|mailto:|tel:)/.test(link))continue;
   const [base,hash]=link.split('#'),file=base.split('?')[0].replace(/^\//,'')||(base==="/"?"index.html":name);
   assert.ok(fs.existsSync(new URL('../'+file,import.meta.url)),name+' → '+link);
   if(hash&&file.endsWith('.html'))assert.ok(read(file).includes('id="'+hash+'"'),name+' → '+link);
  }
 }
});
test('Site public : flux unique public, aucune requête à une API de membres',()=>{
 assert.match(read('index.html'),/data-posts-url="\/api\/v4\/public\/posts" data-limit="3"/);
 assert.match(read('activite.html'),/data-posts-url="\/api\/v4\/public\/posts" data-limit="50"/);
 const js=read('assets/public-v4.js');
 assert.doesNotMatch(js,/innerHTML|insertAdjacentHTML|\/api\/v4\/(?:admin|data|me|posts)/);
 assert.match(js,/fetch\("\/api\/v4\/public\/posts"/);
});
function harness(){
 class Element {
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.textContent=''}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,v){this[k]=v}
 }
 const feed=new Element('div'); feed.dataset.limit='3';
 const ctx=vm.createContext({document:{documentElement:{classList:{add(){}}},querySelector(){return null},querySelectorAll(){return []},addEventListener(){},createElement:t=>new Element(t)},Intl,Date,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:null,feed,console});
 vm.runInContext(read('assets/public-v4.js'),ctx);
 return {ctx,feed,run:code=>vm.runInContext(code,ctx)};
}
test('Flux public : contenu hostile traité comme du texte, photo limitée au chemin public',()=>{
 const h=harness();
 const post=h.run('renderPost({id:"x/y",title:"<script>alert(1)</script>",body:"<img src=x onerror=alert(1)>",has_photo:1,created_at:"2026-12-20T12:00:00Z"})');
 assert.equal(post.children[0].src,'/api/v4/public/photo/x%2Fy');
 assert.equal(post.children[1].children[1].textContent,'<script>alert(1)</script>');
 assert.equal(post.children[1].children[2].textContent,'<img src=x onerror=alert(1)>');
});
test('Flux public : pas de nouvelles, limitation du nombre et erreur récupérable',async()=>{
 const h=harness();
 h.ctx.fetch=async()=>({ok:true,json:async()=>({posts:[]})});
 await h.run('loadPosts(feed)');
 assert.match(h.feed.children[0].children[0].textContent,/Aucune nouvelle/);
 assert.equal(h.feed.attrs['aria-busy'],'false');
 h.ctx.fetch=async()=>({ok:true,json:async()=>({posts:Array.from({length:9},(_,i)=>({id:String(i),title:'Actualité '+i,body:'Texte'}))})});
 await h.run('loadPosts(feed)');
 assert.equal(h.feed.children.length,3);
 h.ctx.fetch=async()=>{throw Error('offline')};
 await h.run('loadPosts(feed)');
 assert.equal(h.feed.children[0].children[1].textContent,'Réessayer');
 assert.equal(h.feed.attrs['aria-busy'],'false');
});
test('Contact : validation des champs, alternative e-mail et confirmation explicite du service',()=>{
 const html=read('contact.html'),js=read('assets/public-v4.js');
 assert.match(html,/id="contact-form" action="https:\/\/formsubmit\.co\/apam61@orange\.fr" method="post"/);
 assert.match(html,/type="email" autocomplete="email" required/);
 assert.match(html,/name="message" required/);
 assert.match(html,/mailto:apam61@orange\.fr/);
 assert.match(js,/result\.success !== true && result\.success !== "true"/);
 assert.match(js,/contact\.reportValidity\(\)/);
 assert.doesNotMatch(js,/_captcha/);
});

test('Accueil photographique, ancre flotte et défilement natif',()=>{
 const html=read('index.html'),css=read('assets/public-v4.css'),js=read('assets/public-v4.js');
 assert.match(html,/<img class="hero-photo" src="assets\/images\/image1.png"/);
 assert.match(html,/href="#flotte"/);
 assert.doesNotMatch(html+css+js,/<canvas|assets\/flight\/|requestAnimationFrame|addEventListener\(["'](?:scroll|wheel|touchmove)/);
 assert.match(css,/prefers-reduced-motion:no-preference\)\s*\{\s*:root\s*\{\s*scroll-behavior:smooth/);
});

test('Animations limitées aux blocs hors écran et désactivées sur demande',()=>{
 for(const enabled of [false,true]){
  const observed=new Set(), active=new Set();
  let notify;
  const blocks=[10,950].map(top=>({
   getBoundingClientRect:()=>({top}),classList:active,addEventListener(){}
  }));
  const window={innerHeight:800,matchMedia:()=>({matches:enabled}),
   IntersectionObserver:class {
    constructor(callback){notify=callback}
    observe(el){observed.add(el)}
    unobserve(el){observed.delete(el)}
   }};
  const document={documentElement:{classList:new Set()},querySelector:()=>null,
    querySelectorAll:s=>s.startsWith('.section-heading')?blocks:[],addEventListener(){}};
  vm.runInNewContext(read('assets/public-v4.js'),{window,document});
  assert.deepEqual([...observed],enabled?[blocks[1]]:[]);
  if(!enabled)continue;
  notify([{target:blocks[1],isIntersecting:false}]);
  assert.equal(active.size,0);
  notify([{target:blocks[1],isIntersecting:true}]);
  assert.equal(observed.size,0);
  assert.ok(active.has('in-view'));
 }
});

test('Toutes les pages livrées ont une destination ou une navigation commune',()=>{
 const redirects={'admin.html':'/mon-compte.html#admin','presidence.html':'/mon-compte.html#admin','connexion-membres-password.html':'/mon-compte.html'};
 for(const [url,dest] of Object.entries(redirects))assert.ok(read(url).includes('content="0;url='+dest+'"'));
 const manifest=JSON.parse(read('manifest.json'));
 assert.equal(manifest.start_url,'/mon-compte.html');
 for(const file of [...pages,manifest.start_url.slice(1),...Object.keys(redirects)])assert.ok(read('scripts/build-public.js').includes("'"+file+"'"),file);
 for(const file of pages){
  const html=read(file);
  assert.match(html,/class="site-header"/);
  assert.match(html,/class="site-footer"/);
  assert.match(html,/href="\/?install.html"/);
  assert.doesNotMatch(html,/fonts.googleapis.com|<style>|<script>/);
  if(file!=='404.html')assert.equal((html.match(/aria-current="page"/g)||[]).length,1,file);
  for(const [,subject] of html.matchAll(/contact\.html\?objet=([^"]+)"/g))assert.ok(read('contact.html').includes('<option>'+decodeURIComponent(subject)+'</option>'),subject);
 }
});

function installHarness(hostname,agent='Android',standalone=false) {
 const {ctx,run}=harness();
 const nodes={},listeners={},items=['ios','android','desktop'].map(id=>({id}));
 ctx.document.querySelector=key=>nodes[key]??={
  hidden:true,classList:{replace(){}},addEventListener(name,cb){this[name]=cb},
  querySelector:child=>ctx.document.querySelector(child)
 };
 ctx.guide={querySelectorAll:()=>items};
 ctx.browser={navigator:{userAgent:agent,standalone},location:{hostname,replace(url){this.dest=url}},addEventListener:(k,v)=>listeners[k]=v};
 run('setupInstall(guide,browser)');
 return {nodes,listeners,items,location:ctx.browser.location};
}
test('Installation sans invite, sélection de l’appareil, QR propre à chaque environnement',()=>{
 const preview=installHarness('test.apam-v4-preview.pages.dev');
 assert.equal(preview.nodes.img.src,'/assets/images/qr-preview.svg');
 assert.ok(preview.items[1].open);
 assert.ok(preview.nodes['#install-action'].hidden);
 const prod=installHarness('aeroclubapam.fr','iPhone');
 assert.equal(prod.nodes.img.src,'/qr-install-simple.png');
 assert.ok(prod.items[0].open);
 const local=installHarness('localhost','Windows');
 assert.ok(local.items[2].open);
 assert.ok(local.nodes['.phone-qr'].hidden);
 assert.equal(installHarness('localhost','iPhone',true).location.dest,'/mon-compte.html');
});
test('Invitation native à usage unique, annulation, refus et installation confirmée',async()=>{
 const {nodes,listeners}=installHarness('localhost');
 const button=nodes['#install-action'],status=nodes['#install-status'];
 for(const outcome of ['dismissed','error','accepted']){
  let calls=0;
  listeners.beforeinstallprompt({preventDefault(){},async prompt(){calls++;if(outcome==='error')throw Error()},userChoice:Promise.resolve({outcome})});
  assert.equal(button.hidden,false);
  await Promise.all([button.click(),button.click()]);
  assert.equal(calls,1);
  assert.ok(button.hidden);
  assert.equal(nodes['#guide-link'].hidden,false);
  assert.doesNotMatch(status.textContent,/APAM est installée/);
 }
 listeners.appinstalled();
 assert.match(status.textContent,/APAM est installée/);
});

test('La suite couvre toute nouvelle page publique ajoutée à la compilation',()=>{
 const build=read('scripts/build-public.js');
 const routes=Array.from(build.matchAll(/'([\w-]+\.html)'/g),m=>m[1]);
 const members=['admin.html','presidence.html','connexion-membres-password.html','mon-compte.html'];
 assert.deepEqual([...new Set(routes)].sort(),[...pages,...members].sort());
 const css=read('assets/public-v4.css');
 assert.doesNotMatch(css+read('index.html'),/air-trail/);
 assert.match(css,/rotateX\(-86deg\)/);
 for(const page of pages){
  const html=read(page);
  assert.match(html,/<details class="member-menu">[\s\S]*?href="\/?mon-compte.html"[\s\S]*?Connexion[\s\S]*?href="\/?install.html"[\s\S]*?Installer l’application<\/a>/);
  assert.equal(html.includes('class="home-page"'),page==='index.html');
  assert.equal(html.includes('class="field-radio"'),page==='index.html');
 }
 const radio=read('index.html').match(/<div class="field-radio".*?<\/div>/s)[0];
 assert.match(radio,/48°45′32″N .*000°39′28″E/);
 assert.doesNotMatch(radio,/auto-info|NOTAM|VAC|LFOL|href=/i);
 assert.match(radio,/126\.855 MHz/);
 assert.match(radio.replace(/<[^>]+>/g,''),/126\.855 MHz/);
});

test('Pages légales : informations obligatoires présentes, aucun texte provisoire',()=>{
 for(const name of ['mentions-legales.html','confidentialite.html','cgu.html','cookies.html'])
  assert.doesNotMatch(read(name),/Document de travail|préproduction|version de test|avant la mise en ligne|reste à valider|doit encore/i,name);
 const mentions=read('mentions-legales.html'),privacy=read('confidentialite.html');
 assert.match(mentions,/Directeur de la publication : <strong>/);
 assert.match(mentions,/Cloudflare, Inc\.[\s\S]*101 Townsend St[\s\S]*Tél : \+1 650 319 8930/);
 assert.equal((privacy.match(/<strong>Durée :<\/strong>/g)||[]).length,6);
 assert.equal((privacy.match(/<strong>Pourquoi :<\/strong>/g)||[]).length,6);
});
test('Site public : HTTPS imposé et scripts tiers bloqués sur chaque page',()=>{
 const headers=read('_headers');
 assert.match(headers,/Strict-Transport-Security: max-age=31536000/);
 for(const path of ['','activite','devenir-pilote','tarifs','contact','install','mentions-legales','confidentialite','cgu','cookies'])
  assert.ok(headers.includes('\n/'+path+"\n  Content-Security-Policy: default-src 'self'; script-src 'self';"),path);
});
