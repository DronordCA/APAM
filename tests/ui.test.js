import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {demoApi,demoRole} from '../assets/apam-v4/demo.js';

// Run the real UI functions without the startup network/service worker.
// Layout geometry remains covered separately by tests/browser.py.
const source=fs.readFileSync(new URL('../assets/apam-v4/app.js',import.meta.url),'utf8')
 .replace(/^import .*?;\n/,'')
 .replace(/const demo=\[.*?;\nconst demoModule=.*?;\n/s,'const demo=false;\nconst demoModule=null;\n')
 .split("\nconfigureNativeViewport(window,document,navigator);")[0];
function harness(){
 const attrs=new Map(),controlAttrs=new Map(),count={textContent:'12'};
 const button={dataset:{action:'like:test-post'},classList:{toggle:(name,value)=>{button[name]=value}},setAttribute:(k,v)=>controlAttrs.set(k,v),removeAttribute:k=>controlAttrs.delete(k),nextElementSibling:Object.assign(count,{setAttribute(){}}),querySelector:()=>count};
 const app={querySelector:()=>null,setAttribute:(k,v)=>attrs.set(k,v),querySelectorAll:()=>[button],addEventListener:()=>{}};
 const context=vm.createContext({document:{querySelector:s=>s==="#app"?app:null,documentElement:{dataset:{}},addEventListener:()=>{}},localStorage:{getItem:()=>null,setItem:()=>{}},window:{scrollY:0,scrollTo:()=>{}},location:{hostname:'apam-v4-preview.pages.dev'},I:()=>'<svg aria-hidden="true"></svg>',events:[],button,navigator:{onLine:true},setTimeout,clearTimeout,console,Intl,Date,URLSearchParams});
 vm.runInContext(source,context);
 vm.runInContext("const realRender=render;let p={id:'test-post',likes:12,liked:0};toast=(message,kind)=>events.push(['toast',message,kind]);render=()=>events.push(['render']);load=async()=>events.push(['load']);",context);
 return {run:s=>vm.runInContext(s,context),context,attrs,controlAttrs,count,button,app};
}
test('Un J’aime est instantané, une seule écriture, sans rechargement ni confirmation',async()=>{
 const h=harness();
 const pending=h.run("let finish;api=(path,body)=>{events.push([path,body]);return new Promise(resolve=>finish=resolve)};task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,13);
 assert.equal(h.button.liked,true);
 assert.equal(h.controlAttrs.get('aria-pressed'),'true');
 assert.equal(h.attrs.get('aria-busy'),'true');
 assert.equal(h.controlAttrs.get('aria-busy'),'true');
 h.run('finish({ok:true})');
 await pending;
 assert.equal(h.attrs.get('aria-busy'),'false');
 assert.equal(h.controlAttrs.has('aria-busy'),false);
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['like',{post:'test-post',liked:true}]]);
 await h.run("api=async(path,body)=>events.push([path,body]);task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,12);
 assert.equal(h.controlAttrs.get('aria-pressed'),'false');
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events[1])),['like',{post:'test-post',liked:false}]);
});
test('Un J’aime refusé restaure le compteur et affiche une erreur accessible',async()=>{
 const h=harness();
 await h.run("api=async()=>{throw Error('Réseau indisponible')};task(()=>toggleLike(p),button)");
 assert.equal(h.count.textContent,12);
 assert.equal(h.button.liked,false);
 assert.equal(h.controlAttrs.get('aria-pressed'),'false');
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['toast','Réseau indisponible','error']]);
 assert.equal(h.run('busy'),false);
});
test('Les commentaires restent silencieux; les opérations métier gardent un accusé spécifique',async()=>{
 const h=harness();
 await h.run("api=async()=>({ok:true});write('comment',{id:'c',post:'p',body:'Merci'})");
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['load'],['render']]);
 h.context.events.length=0;
 await h.run("write('fuel',{litres:25})");
 assert.deepEqual(JSON.parse(JSON.stringify(h.context.events)),[['load'],['render'],['toast','Mouvement enregistré.','success']]);
});
test('Identités membres sur des lignes distinctes, longues valeurs échappées, droits conservés',async()=>{
 const h=harness();demoRole('admin');
 h.context.fixture=await demoApi('data');h.context.adminFixture=await demoApi('admin');h.context.current=await demoApi('me');
 h.context.adminFixture.members.push({uid:'long-member',name:'Prénom très long <Nom>',email:'adresse-tres-longue-sans-espace@example.invalid',state:'active',role:'instructor'});
 const html=h.run("user=current.user;data=fixture;adminData=adminFixture;adminTab='members';admin()");
 assert.match(html,/class="member-name">Prénom très long &lt;Nom&gt;<\/strong><span class="member-email">adresse-tres-longue-sans-espace@example.invalid<\/span><div class="member-meta"><span class="member-role">Instructeur<\/span><span class="member-state state-active">Actif<\/span>/);
 const edit=h.run("memberForm(adminData.members.find(m=>m.uid==='long-member'))");
 assert.doesNotMatch(html,/data-form="member"/);
 assert.match(edit,/id="f-role-long-member"/);
 assert.match(edit,/for="f-role-long-member"/);
 assert.doesNotMatch(html,/data-action="approve:demo-user"/);
 assert.match(html,/data-action="approve:demo-2"/);
});

test('Design Nacho : accueil personnalisé, quatre onglets et tuiles de réglages sans perte de fonction',async()=>{
 const h=harness();demoRole('admin');
 h.context.fixture=await demoApi('data');h.context.current=await demoApi('me');
 h.run("user=current.user;data=fixture;realRender()");
 assert.match(h.app.innerHTML,/<h1>(Bonjour|Bonsoir) Camille<\/h1>/);
 assert.match(h.app.innerHTML,/https:\/\/openflyers.com\/apam\//);
 assert.equal((h.app.innerHTML.match(/class="nav-icon"/g)||[]).length,4);
 assert.match(h.app.innerHTML,/data-action="home" class="active" aria-current="page"/);
 assert.match(h.app.innerHTML,/data-action="fuel"/);
 assert.match(h.app.innerHTML,/data-action="fleet"/);
 h.run("tab='account';realRender()");
 assert.match(h.app.innerHTML,/class="content account-page"/);
 assert.match(h.app.innerHTML,/symbol tone-purple/);
 assert.match(h.app.innerHTML,/symbol tone-red/);
 assert.match(h.app.innerHTML,/data-action="update"/);
 assert.match(h.app.innerHTML,/data-action="admin"/);
 h.run("tab='home';detail='fuel';realRender()");
 assert.match(h.app.innerHTML,/card hero-card/);
 assert.match(h.app.innerHTML,/data-form="fuel"/);
});
test('Design Nacho : tokens clair/sombre, échelle, capsules et palette bleue',()=>{
 const css=fs.readFileSync(new URL('../assets/apam-v4/app.css',import.meta.url),'utf8');
 for(const token of ['--bg:#F2F2F7','--bg:#000000','--card:#FFFFFF','--card:#1C1C1E','--text:#000000','--text:#FFFFFF','--card-radius:22px','--page-gutter:20px','.intro h1{font-size:2.125rem;font-weight:700','.section-head h2{font-size:1.375rem;font-weight:700','ui-rounded','calc(140px + var(--app-safe-bottom))','width:28px;height:28px;border-radius:7px','blur(20px) saturate(180%)','--accent:#0A6AD6','--accent:#4DA3FF']){
  assert.ok(css.includes(token),token);
 }
 assert.doesNotMatch(css,/#C79232|#E9BC4F|#8A6410|#F7EEDA/i);
 const manifest=JSON.parse(fs.readFileSync(new URL('../manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.background_color,'#F2F2F7');
 assert.equal(manifest.theme_color,'#F2F2F7');
});

test('PWA : le fond des halos se fond sous la zone système, sans bande de couleur fixe',()=>{
 const css=fs.readFileSync(new URL('../assets/apam-v4/app.css',import.meta.url),'utf8');
 assert.match(css,/html,body\{background-color:var\(--bg\)\}/);
 assert.match(css,/-webkit-mask-image:linear-gradient\(to bottom,transparent 0,transparent var\(--app-safe-top\),#000 calc\(var\(--app-safe-top\) \+ 88px\)/);
 assert.match(css,/mask-image:linear-gradient\(to bottom,transparent 0,transparent var\(--app-safe-top\)/);
});

test('Guide disponible à la connexion, en accueil et dans Compte uniquement sur le web',()=>{
 const h=harness();
 h.run("user={uid:'test',role:'member',name:'Camille'};data={posts:[],aircraft:[],tank:{stock_ml:null}}");
 for(const page of ['login()','account()','home()']){
  h.run("window.matchMedia=()=>({matches:false})");
  assert.match(h.run(page),/href="\/install\.html".*?Installer l’application/);
  h.run("window.matchMedia=()=>({matches:true})");
  assert.doesNotMatch(h.run(page),/web-install/);
 }
 h.run("window.matchMedia=()=>({matches:false});globalThis.navigator={standalone:true}");
 assert.doesNotMatch(h.run('login()'),/web-install/);
});

test('Parcours de réinscription et remplissage natif des identifiants',()=>{
 const h=harness();
 assert.match(h.run('login()'),/Créer mon nouvel accès/);
 assert.match(h.run('login()'),/autocomplete="username"/);
 assert.match(h.run('login()'),/autocomplete="current-password"/);
 h.run("loginMode='register'");
 assert.match(h.run('login()'),/autocomplete="new-password"/);
 h.run("loginMode='verify';loginEmail='membre@example.invalid'");
 assert.match(h.run('login()'),/membre@example.invalid/);
 assert.match(h.run('login()'),/spams/);
 assert.doesNotMatch(h.run('login()'),/type="password"/);
 h.run("pilot=true;loginMode='login'");
 assert.doesNotMatch(h.run('login()'),/Créer mon nouvel accès/);
});

test('PWA autonome : bloque le zoom de page, permet le scroll et préserve le zoom du navigateur',()=>{
 const scope={};vm.createContext(scope);
 const start=source.indexOf('function configureNativeViewport('),end=source.indexOf('const VERSION=',start);
 vm.runInContext(source.slice(start,end)+';this.configureNativeViewport=configureNativeViewport;',scope);
 const records=()=>{const listeners={},classes=[],meta=[];return {listeners,classes,meta,doc:{documentElement:{classList:{add:v=>classes.push(v)}},querySelector:()=>({setAttribute:(k,v)=>meta.push([k,v])}),addEventListener:(n,cb,opts)=>listeners[n]={cb,opts},removeEventListener:n=>delete listeners[n]}}};
 const browser=records();scope.configureNativeViewport({matchMedia:()=>({matches:false})},browser.doc,{standalone:false});assert.deepEqual(browser.classes,[]);assert.deepEqual(browser.listeners,{});
 for(const ios of [true,false]){
  const pwa=records();scope.configureNativeViewport({matchMedia:()=>({matches:!ios})},pwa.doc,{standalone:ios});assert.deepEqual(pwa.classes,['native-viewport']);assert.match(pwa.meta[0][1],/maximum-scale=1,user-scalable=no/);
  let stopped=0;const event=touches=>({touches,cancelable:true,preventDefault:()=>stopped++});
  assert.equal(pwa.listeners.touchmove,undefined);assert.equal(pwa.listeners.touchstart.opts.passive,true);
  pwa.listeners.touchstart.cb(event([1]));assert.equal(pwa.listeners.touchmove,undefined);
  pwa.listeners.touchstart.cb(event([1,2]));pwa.listeners.touchmove.cb(event([1]));assert.equal(stopped,0);
  pwa.listeners.touchmove.cb(event([1,2]));assert.equal(stopped,1);assert.equal(pwa.listeners.touchmove.opts.passive,false);
  pwa.listeners.touchend.cb(event([1]));assert.equal(pwa.listeners.touchmove,undefined);
  for(const type of ['gesturestart','gesturechange','gestureend'])pwa.listeners[type].cb(event([]));assert.equal(stopped,4);
 }
});

test('Atelier APAM : l’action principale et le tableau de bord restent identifiables',async()=>{
 const h=harness();demoRole('admin');
 h.context.fixture=await demoApi('data');h.context.current=await demoApi('me');
 h.run("user=current.user;data=fixture;realRender()");
 assert.match(h.app.innerHTML,/data-page="home"/);
 assert.match(h.app.innerHTML,/class="primary action-card reserve-cta" href="https:\/\/openflyers\.com\/apam\/"/);
 assert.equal((h.app.innerHTML.match(/aria-current="page"/g)||[]).length,1);
 h.run("detail='fuel';realRender()");
 assert.match(h.app.innerHTML,/data-page="fuel"/);
 assert.match(h.app.innerHTML,/data-form="fuel"/);
 const css=fs.readFileSync(new URL('../assets/apam-v4/app.css',import.meta.url),'utf8');
 assert.match(css,/prefers-reduced-motion:no-preference/);
 assert.match(css,/\.primary\.reserve-cta\s*\{\s*min-height:74px/);
 assert.match(css,/\.field :is\(input,textarea,select\):focus-visible/);
 assert.doesNotMatch(css,/https?:\/\//);
});

test('Revue design : contraste des textes secondaires et actions principales opaques',()=>{
 const css=fs.readFileSync(new URL('../assets/apam-v4/app.css',import.meta.url),'utf8');
 const lum=hex=>hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const roots=[...css.matchAll(/--bg:#([0-9a-fA-F]{6});--card:#([0-9a-fA-F]{6});--card2:#([0-9a-fA-F]{6});[^\n]*\n --text:#[0-9a-fA-F]{6};--text2:#([0-9a-fA-F]{6});--text3:#([0-9a-fA-F]{6});--text4:#([0-9a-fA-F]{6})/g)];
 assert.equal(roots.length,3);
 for(const [,bg,card,card2,...texts] of roots) for(const surface of [bg,card,card2]) for(const ink of texts) assert.ok(ratio(surface,ink)>=4.5,`${surface}/${ink}`);
 assert.match(css,/\.primary\{[^}]*background:var\(--accent-solid\);color:#fff/);
 assert.match(css,/body:has\(\.login,\.boot\) \.ambience \{ display:none; \}/);
 assert.match(css,/\.actions button\.liked svg \{ animation:apam-like-pop \.18s ease-out; \}/);
});

test('Compte 1.0.0 affiche Notifications en premier sur chaque origine stable',async()=>{
 const fixture=await demoApi('data'),current=await demoApi('me');
 for(const hostname of ['apam-v4-preview.pages.dev','apam-v4-production.pages.dev','www.aeroclubapam.fr','aeroclubapam.fr']){
  const ctx=vm.createContext({document:{querySelector:()=>({addEventListener(){},setAttribute(){}}),documentElement:{dataset:{}},addEventListener(){}},location:{hostname},window:{matchMedia:()=>({matches:false})},localStorage:{getItem:()=>null},I:()=>'',fixture,current,Intl,Date,URLSearchParams});
  vm.runInContext(source,ctx);
  const html=vm.runInContext("pilot=false;user=current.user;data=fixture;tab='account';account()",ctx);
  assert.match(html,/data-action="push".*Notifications.*data-action="appearance".*Version 1\.0\.0/s);
 }
});
test('Inscription et renvoi sans promesse de livraison',()=>{
 const h=harness();
 for(const mode of ['register','resend']){
  h.context.mode=mode;
  assert.equal(h.run("verificationMode(mode,{verificationSent:true})"),'verify');
  assert.equal(h.run("verificationMode(mode,{alreadyVerified:true})"),'login');
  const html=h.run("loginMode=verificationMode(mode,{verificationSent:false});login()");
  assert.match(html,/Renvoyer le lien/);assert.doesNotMatch(html,/lien envoyé|J’ai vérifié/);
 }
});
test('E-mail à confirmer reste distinct des inscriptions validables',async()=>{
 const h=harness();h.context.fixture=await demoApi('data');h.context.current=await demoApi('me');
 const html=h.run("user=current.user;data=fixture;adminData={members:[],waiting:[{name:'<Test>',email:'test@example.invalid'}]};adminTab='members';admin()");
 assert.match(html,/E-mail à confirmer/);assert.match(html,/&lt;Test&gt;/);assert.doesNotMatch(html,/data-action="approve:|data-form="member"/);
});

test('Mise à jour depuis une URL déjà versionnée avec un ancien écran en cache',async()=>{
 const h=harness(),calls=[];
 Object.assign(h.context,{fetch:async()=>({ok:true,json:async()=>({release:'future'})}),history:{replaceState:(_a,_b,url)=>calls.push(url)},location:{pathname:'/mon-compte.html',search:'?_v=future',hash:'#notifications',reload:()=>calls.push('reload'),replace:url=>calls.push(url)}});
 await h.run('updateApp()');
 assert.deepEqual(calls,['/mon-compte.html?_v=future#notifications','reload']);
 calls.length=0;h.context.location.search='?_v=old';h.context.location.hash='';
 await h.run('updateApp()');
 assert.deepEqual(calls,['/mon-compte.html?_v=future#account']);
});
test('Reprise après interruption sans confirmation fictive et délai lié à la bonne adresse',()=>{
 const h=harness();
 h.run("loginEmail='Test@example.invalid';loginMode='register';resumeAuth({status:503})");
 assert.equal(h.run('loginMode'),'login');
 assert.match(h.run('login()'),/Réponse non reçue/);
 h.run("resumeAuth({code:'verify_required',verificationSent:true,retryAfter:43,message:'Demande acceptée'})");
 assert.equal(h.run("resendEmail"),'test@example.invalid');
 assert.ok(h.run('resendUntil>Date.now()'));
 assert.equal(h.run('loginMode'),'verify');
 assert.match(h.run("login()"),/Demande acceptée/);
 h.run("resumeAuth({code:'verify_required',verificationSent:false,message:'Envoi non confirmé'})");
 assert.equal(h.run('loginMode'),'verifyFailed');
 assert.doesNotMatch(h.run('login()'),/Demande acceptée/);
});
test('Même version dans la PWA, la page, le diagnostic et le générateur de version',()=>{
 const version=source.match(/const VERSION='([0-9.]+)'/)[1];
 for(const [file,prefix] of [['mon-compte.html','APP_VERSION='],['functions/api/v4/[[route]].js','version:'],['scripts/release.js','version:']]){
  assert.ok(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8').includes(prefix+"'"+version+"'"),file);
 }
});
test('Publications : liens sûrs, texte hostile jamais interprété',()=>{
 const h=harness(),f=t=>h.run('linked('+JSON.stringify(t)+')');
 assert.match(f('Voir https://example.org/a?b=1&c=2.'),/href="https:\/\/example\.org\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">[^<]+<\/a>\./);
 assert.match(f('Tél 02 33 24 21 52'),/href="tel:0233242152"/);
 assert.match(f('a@b.fr'),/href="mailto:a@b\.fr"/);
 for(const t of ['<img src=x onerror=alert(1)>','https://x.fr/"onclick="alert(1)','javascript:alert(1)','https://x.fr/<script>'])
  assert.doesNotMatch(f(t),/<img|<script|" ?onclick="alert|href="javascript/);
 assert.equal(f('Réf 123402332421529'),'Réf 123402332421529');
});
test('Zéro litre sans signe moins et alerte de quantité inhabituelle',()=>{
 const h=harness();
 assert.equal(h.run('litres(-0)'),'0 L');
 assert.equal(h.run("unusual({kind:'flight',reg:'F-GHKE',litres:450})"),true);
 assert.equal(h.run("unusual({kind:'flight',reg:'F-GHKE',litres:95})"),false);
});
test('Abonnement : ancienne clé, adresse remplacée ou absence jamais considérés comme actifs',()=>{
 const h=harness();
 h.context.btoa=btoa;h.context.atob=atob;
 h.run("var pk=btoa(String.fromCharCode(...Array.from({length:65},(_,i)=>i))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');var good=new Uint8Array(65).map((_,i)=>i).buffer");
 const usable=code=>h.run('usable('+code+')');
 assert.equal(usable("{endpoint:'a',options:{applicationServerKey:good}},{publicKey:pk,endpoint:'a'}"),true);
 assert.equal(usable("{endpoint:'b',options:{applicationServerKey:good}},{publicKey:pk,endpoint:'a'}"),false);
 assert.equal(usable("{endpoint:'a',options:{applicationServerKey:new Uint8Array(65).buffer}},{publicKey:pk,endpoint:'a'}"),false);
 assert.equal(usable("null,{publicKey:pk}"),false);
});

test('Graphiques de la cuve : stock reconstruit, plein annulé exclu, jours de France',()=>{
 const h=harness();
 h.run(`{const ago=d=>new Date(Date.now()-d*86400000).toISOString();
 user={uid:'t',role:'member',name:'Camille'};span=30;
 data={posts:[],aircraft:[{reg:'F-GHKE',model:'Cessna 152'},{reg:'F-GSZA',model:'TB200'}],tank:{stock_ml:900000},fuel:[
  {id:'e',kind:'flight',reg:'F-GSZA',delta_ml:-60000,created_at:ago(1)},
  {id:'d',kind:'adjustment',reg:'F-GHKE',delta_ml:500000,created_at:ago(2)},
  {id:'c',kind:'flight',reg:'F-GHKE',delta_ml:-500000,cancelled:true,created_at:ago(2.1)},
  {id:'b',kind:'flight',reg:'F-GHKE',delta_ml:-40000,created_at:ago(5)},
  {id:'a',kind:'adjustment',reg:'',delta_ml:1000000,created_at:ago(10)}]}}`);
 const read=code=>JSON.parse(h.run('JSON.stringify('+code+')'));
 assert.deepEqual(read('tankHistory().map(p=>p.after)'),[1000000,960000,460000,960000,900000]);
 assert.equal(read('tankHistory()[0].before'),0);
 const u=read('usage(30)');
 assert.equal(u.total,100);assert.equal(u.pleins,2);assert.equal(u.previous,null);assert.ok(u.since);
 assert.deepEqual(u.planes.map(p=>[p.reg,p.l]),[['F-GSZA',60],['F-GHKE',40]]);
 assert.equal(u.bars.length,30);assert.equal(u.bars.reduce((a,b)=>a+b.l,0),100);
 assert.deepEqual(read('[niceScale(1716),niceScale(90)].map(s=>s.top)'),[2000,100]);
 h.run("data.fuel=[];data.tank.stock_ml=null");
 assert.equal(read('usageCards()'),'');assert.deepEqual(read('tankHistory()'),[]);assert.match(h.run('stockCard()'),/—/);
});

test('Saisie décimale : virgule, point et espaces compris, formats douteux refusés',()=>{
 const h=harness(),valid=/^\d+(\.\d{1,3})?$/;
 for(const [typed,value] of [['12,5','12.5'],['12.5','12.5'],['1 250','1250'],['1 250,25','1250.25'],['40','40']])assert.equal(h.run(`decimal(${JSON.stringify(typed)})`),value);
 for(const typed of ['1.250,5','1,2,3','-5','12,','abc','','1e5'])assert.doesNotMatch(h.run(`decimal(${JSON.stringify(typed)})`),valid,typed);
 h.run("data={aircraft:[{reg:'F-GHKE',model:'Cessna 152'}]}");
 assert.doesNotMatch(h.run("fuelForm('flight')"),/type="number"|name="sign"/);
 assert.match(h.run("fuelForm('adjustment')"),/name="sign".*Retirer de la cuve.*inputmode="decimal"/s);
});

test('Prénom : ancien et nouvel ordre, majuscules, prénoms composés',()=>{
 const h=harness(),first=n=>h.run(`nameParts(${JSON.stringify(n)})[0]`);
 for(const [name,expected] of [['Pierre DUPONT','Pierre'],['DUPONT Pierre','Pierre'],['Dupont Pierre','Pierre'],['Pierre Dupont','Pierre'],['dupont pierre','Pierre'],['DUPONT PIERRE','Pierre'],['Martin Camille','Camille'],['Camille Martin','Camille'],['Jean-Christophe Delacroix','Jean-Christophe'],['DE LA ROCHE Anne Marie','Anne Marie'],['Kylian PAUL','Kylian'],['Xyz Abc','Xyz'],['Frédéric R','Frédéric'],['Éloïse','Éloïse'],['','']])assert.equal(first(name),expected,name);
 assert.equal(h.run("fullName(' jean-pierre ','de la Roche')"),'Jean-Pierre DE LA ROCHE');
 assert.equal(first(h.run("fullName('Martin','Pierre')")),'Martin');
});
test('Aucun lien vers le site public du club dans l’application',()=>{
 const h=harness();h.run("user={uid:'t',name:'Camille MARTIN',email:'c@example.invalid',role:'admin',state:'active'};data={posts:[],aircraft:[],contacts:[],docs:[],fuel:[],tank:{stock_ml:null}};window.matchMedia=()=>({matches:true})");
 const pages=['home()','news()','club()','account()',...['contacts','help','links','privacy','about','profile','security','changes'].map(d=>`(detail='${d}',details())`),...['login','register','reset','resend','verify'].map(m=>`(loginMode='${m}',login())`)];
 for(const page of pages)for(const [,href] of h.run(page).matchAll(/href="([^"]*)"/g))assert.ok(/^(tel:|mailto:|#)|^https:\/\/(openflyers\.com|aviation\.meteo\.fr|www\.sia\.aviation-civile|sofia-briefing\.aviation-civile|www\.cloudflare\.com|firebase\.google\.com|www\.brevo\.com|www\.cnil\.fr)/.test(href),page+' '+href);
 assert.doesNotMatch(h.run("linked('Voir https://aeroclubapam.fr/tarifs ou www.aeroclubapam.fr.')"),/<a /);
 assert.match(h.run("linked('https://aeroclubapam.fr.exemple.org/x')"),/<a /);
});
test('Confidentialité : même texte dans l’application et sur le site',()=>{
 const words=t=>t.replace(/<[^>]+>/g,' ').replace(/[—\s]+/g,' ').replace(/ ([.,])/g,'$1').trim();
 const page=fs.readFileSync(new URL('../confidentialite.html',import.meta.url),'utf8').match(/<div class="legal-body">([\s\S]*?)<\/section>\s*<\/div>\s*<\/div>/)[1].replace(/ Voir la <a href="cookies.html">page Cookies<\/a>\./,'');
 assert.equal(words(harness().run('privacyText').replace(/^<p class="muted">[^<]*<\/p>/,'')),words(page));
});
test('Prévenir les membres : coché d’office, sans compter comme une modification',()=>{
 assert.match(source,/name="notify" value="yes" checked/);assert.match(source,/\['visibility','notify'\]\.includes\(k\)/);
});
