import {I} from './icons.js?v=a284b44bd763d79e';
// Uniquement dans la PWA installée : comportement tactile natif sans grossissement accidentel.
function configureNativeViewport(win,doc,nav){
 const installed=nav.standalone===true||win.matchMedia?.('(display-mode: standalone)').matches;
 if(!installed)return;
 doc.documentElement.classList.add('native-viewport');
 doc.querySelector('meta[name="viewport"]')?.setAttribute('content','width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
 // WebKit peut ignorer la restriction meta : empêcher seulement les gestes à plusieurs doigts.
 const stop=event=>{if(event.cancelable)event.preventDefault()};
 for(const type of ['gesturestart','gesturechange','gestureend'])doc.addEventListener(type,stop,{passive:false});
 // Un écouteur touchmove bloquant ralentit tout défilement : il n'existe que pendant un geste à deux doigts.
 const pinch=event=>{if(event.touches.length>1)stop(event)};
 doc.addEventListener('touchstart',event=>{if(event.touches.length>1)doc.addEventListener('touchmove',pinch,{passive:false})},{passive:true});
 for(const type of ['touchend','touchcancel'])doc.addEventListener(type,event=>{if(event.touches.length<2)doc.removeEventListener('touchmove',pinch)},{passive:true});
}
const VERSION='1.0.0',RELEASE='a284b44bd763d79e';
const productionHost=['apam-v4-production.pages.dev','aeroclubapam.fr','www.aeroclubapam.fr'].includes(location.hostname);
let pilot=productionHost;
const demo=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('demo')==='1';
const demoModule=demo?await import('./demo.js?v=a284b44bd763d79e'):null;
const app=document.querySelector('#app');const clubLogo=()=>`<span class="club-brand">${demo?'<span class="club-wordmark">APAM</span>':'<img class="club-logo" src="/icon-180x180.png" alt="APAM">'} </span>`;const nav={home:['Accueil','home'],news:['Actualités','news'],club:['Club','plane'],account:['Compte','user']};const technicalRoles=['admin2','admin'],directorRoles=['president',...technicalRoles],managerRoles=['staff',...directorRoles],documentRoles=['instructor',...managerRoles];const roles={member:'Membre',instructor:'Instructeur',staff:'Gestionnaire',president:'Président',admin2:'Administrateur adjoint',admin:'Administrateur'};
// Même règle que le serveur, qui décide : rôles que chacun peut modifier et attribuer.
const grants={staff:['member','instructor'],president:['member','instructor','staff'],admin2:['member','instructor','staff'],admin:Object.keys(roles)};
// Version ordinateur : menu latéral, colonnes et tableaux dès 1000 px. En dessous, l'application mobile.
const desk=window.matchMedia?.('(min-width:1000px)');
const wide=()=>Boolean(desk?.matches);
let user=null,data=null,adminData=null,tab='home',detail='',adminTab='overview',loginMode='login',fuelKind='flight',busy=false,expanded='',comments=[],error='',offline=false,updateAvailable=false,swReg=null,refreshTimer=null,requestId=null,noticeTimer=null,editingPost=null,loginEmail='',authNotice='';
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const fmt=n=>(Number(n)+0).toLocaleString('fr-FR',{maximumFractionDigits:3});const date=(v,opts={day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})=>v?new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',...opts}).format(new Date(v)):'Non renseigné';const day=v=>date(v,{day:'numeric'});const month=v=>date(v,{month:'short'});const initials=n=>String(n||'').split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase();const manager=()=>managerRoles.includes(user?.role);const docsAllowed=()=>documentRoles.includes(user?.role);const newId=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(b,i)=>((i===6?(b&15)|64:i===8?(b&63)|128:b).toString(16).padStart(2,"0"))+(i===3||i===5||i===7||i===9?"-":"")).join("");const url='/api/v4/';
let writes=0;
async function api(path,b,wait){if(demo)return demoModule.demoApi(path,b);if(b!==undefined&&!path.startsWith('push/'))writes++;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),['login','register','resend','reset'].includes(path)?30000:wait||(path==='start'?8000:12000));try{const r=await fetch(url+path,{method:b===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:ctrl.signal,headers:{...(user?.uid&&!['me','start'].includes(path)?{'X-APAM-Account':user.uid}:{}),...(b===undefined?{}:{'Content-Type':'application/json'})},body:b===undefined?undefined:JSON.stringify(b)});let j;try{j=await r.json()}catch{throw Error('Service indisponible. Réessaie plus tard.')}if(!r.ok){const e=Error(j.error||'Erreur du service.');e.status=r.status;e.code=j.code;e.retryAfter=j.retryAfter;e.verificationSent=j.verificationSent===true;throw e}return j}finally{clearTimeout(timer)}}
const tones={appearance:'purple',security:'green',update:'blue',admin:'slate',compose:'blue',contacts:'orange',help:'orange',privacy:'green',about:'slate',profile:'blue',push:'red',changes:'teal',guide:'green','admin:requests':'purple',fuel:'blue',fleet:'teal',resetself:'green','close-sessions':'orange','login:register':'blue',links:'slate',docs:'orange',adminfuel:'slate','admin:fleet':'teal','admin:fuel':'blue','admin:members':'orange','admin:report':'purple','admin:diagnostic':'green','admin:traffic':'teal'};
const iconTones={calendar:'purple',globe:'blue',folder:'orange',news:'blue'};
const row=(icon,title,sub,action,extra='')=>`<button class="row" data-action="${E(action)}"><span class="symbol tone-${tones[action]||iconTones[icon]||'slate'}">${I(icon)}</span><span class="fill"><strong>${E(title)}</strong>${sub?`<small>${E(sub)}</small>`:''}</span>${extra||I('chev','chev')}</button>`;
const ext=(icon,title,sub,href)=>`<a class="row" href="${E(href)}" target="_blank" rel="noopener noreferrer"><span class="symbol tone-${iconTones[icon]||'slate'}">${I(icon)}</span><span class="fill"><strong>${E(title)}</strong>${sub?`<small>${E(sub)}</small>`:''}</span>${I('arrow','chev')}</a>`;
// En-tête de carte : icône et titre dans la couleur du sujet.
const cardHead=(icon,title,tint,extra='')=>`<span class="card-head tint-${tint}">${I(icon)}<span class="fill">${E(title)}</span>${extra}</span>`;
const group=html=>`<div class="group">${html}</div>`;const section=(title,html,action='',label='Tout voir')=>`<section class="section"><div class="section-head"><h2>${E(title)}</h2>${action?`<button class="link-btn" data-action="${E(action)}">${E(label)}</button>`:''}</div>${html}</section>`;const intro=(title,sub='',eyebrow='')=>`<div class="intro">${eyebrow?`<span class="eyebrow">${E(eyebrow)}</span>`:''}<h1>${E(title)}</h1>${sub?`<p class="muted">${E(sub)}</p>`:''}</div>`;const empty=s=>`<div class="empty">${I('info')}<span>${E(s)}</span></div>`;const btn=(label,icon='check')=>`<button type="submit" class="primary">${I(icon)}<span class="fill">${E(label)}</span></button>`;const field=(label,name,type='text',value='',attrs='')=>`<div class="field"><label for="f-${name}">${E(label)}</label><input id="f-${name}" name="${name}" type="${type}" value="${E(value)}" ${attrs}></div>`;const select=(label,name,options,value)=>`<div class="field"><label for="f-${name}">${E(label)}</label><select id="f-${name}" name="${name}" ${name==='reg'?'required':''}>${options.map(([v,l])=>`<option value="${E(v)}" ${v===value?'selected':''}>${E(l)}</option>`).join('')}</select></div>`;const textarea=(label,name,value='',attrs='')=>`<div class="field"><label for="f-${name}">${E(label)}</label><textarea id="f-${name}" name="${name}" ${attrs}>${E(value)}</textarea></div>`;const form=(id,html)=>`<form method="post" class="form" data-form="${id}">${html}</form>`;const backControl=(action,label,showLabel=false)=>`<button type="button" class="back${showLabel?' back-labeled':' back-icon'}" data-action="${E(action)}" aria-label="${E(label)}" title="${E(label)}">${I('back')}${showLabel?`<span>${E(label)}</span>`:''}</button>`;const back=()=>wide()&&sideKey()&&!detail.startsWith('post:')?'':backControl('back','Retour · '+nav[tab][0]);const reserve=()=>`<a class="primary action-card reserve-cta" href="https://openflyers.com/apam/" target="_blank" rel="noopener noreferrer">${I('calendar')}<span class="fill"><strong>Réserver un avion</strong><small>OpenFlyers</small></span>${I('arrow')}</a>`;const datebox=v=>`<span class="datebox"><span>${E(month(v))}</span><b>${E(day(v))}</b></span>`;const eventrow=p=>`<button class="row" data-action="post:${E(p.id)}">${datebox(p.event_at)}<span class="fill"><strong>${E(p.title)}</strong><small>${E(date(p.event_at,{weekday:'long',hour:'2-digit',minute:'2-digit'}))}${p.event_place?' · '+E(p.event_place):''}</small></span>${I('chev','chev')}</button>`;
function fleetStatus(a){return a.status==='unavailable'?['Indisponible','bad']:a.status==='clear'?['Aucune indisponibilité signalée','ok']:['Statut non renseigné','warn']}
function installLink(){
 if(pilot||demo||globalThis.navigator?.standalone||window.matchMedia?.('(display-mode: standalone)').matches)return '';
 return `<a class="web-install" href="/install.html">${I('download')}Installer l’application</a>`;
}
function withInstall(content){
 const link=installLink();
 return link?`<div class="web-intro">${content}${link}</div>`:content;
}
let tankObserver;
function fitTank(){
 tankObserver?.disconnect();
 const el=app.querySelector('.tank-reading');
 if(!el)return;
 const fit=()=>{
  el.style.fontSize='';
  const max=parseFloat(getComputedStyle(el).fontSize);
  if(!el.clientWidth||el.scrollWidth<=el.clientWidth)return;
  let lo=1,hi=max;
  for(let i=0;i<9;i++){
   const mid=(lo+hi)/2;
   el.style.fontSize=mid+'px';
   if(el.scrollWidth>el.clientWidth)hi=mid;else lo=mid;
  }
  el.style.fontSize=lo+'px';
 };
 fit();
 if(typeof ResizeObserver!=='undefined'){
  let width=el.clientWidth;
  tankObserver=new ResizeObserver(()=>{
   if(width===el.clientWidth)return;
   width=el.clientWidth;
   requestAnimationFrame(()=>{if(el.isConnected)fit()});
  });
  tankObserver.observe(el);
 }
 document.fonts?.ready.then(()=>{if(el.isConnected)fit()});
}
// Les comptes créés avant la séparation des champs ont souvent saisi « NOM Prénom » dans un seul champ.
// Nouvelle forme enregistrée : « Prénom NOM ». Sinon, on reconnaît les prénoms courants.
const givenNames=new Set('adam adrien agathe alain albert alex alexandra alexandre alexis alice aline amandine ambre amelie anais andre andrea angelique anne annie anthony antoine antonin arnaud arthur aude audrey aurelie aurelien axel baptiste bastien beatrice benjamin benoit bernadette bernard bertrand brigitte bruno camille carole caroline catherine cecile cedric celine chantal charles charlotte chloe christelle christian christiane christine christophe claire clara claude clement colette corentin corinne cyril damien daniel daniele david delphine denis denise didier dominique edouard eleonore elisabeth elise elodie emilie emma emmanuel emmanuelle enzo eric erwan estelle esteban etienne eva evelyne fabien fabienne fabrice fanny felix florence florent florian france francine francis franck francois francoise frederic frederique gabriel gaelle gael gaetan gauthier genevieve geoffrey georges gerald gerard ghislaine gilbert gilles gregoire gregory guillaume guy helene henri herve hubert hugo hugues ines isabelle ivan jacky jacqueline jacques jean jeanne jeremie jeremy jerome jessica joel joelle jonathan jordan joris joseph josette josiane jules julia julie julien juliette justine karim karine kevin kylian laetitia laura laure laurence laurent lea leo leon liliane lina lionel loic lola louis louise luc lucas lucie lucien ludovic lydie madeleine maeva magali manon marc marcel marguerite marie marina marine marion marius marjorie martin martine mathieu mathilde mathis matthieu maud maurice max maxence maxime melanie melissa michael michel michele mickael mireille monique morgan morgane muriel myriam nadege nadia nadine nathalie nathan nicolas nicole nina noemie nolan odette odile olivia olivier oscar pascal pascale patrice patricia patrick paul paulette pauline philippe pierre quentin rachel raphael raymond regine regis remi remy renaud rene renee richard robert robin roger roland romain romane ronan sabine sabrina samuel sandra sandrine sarah sebastien serge severine simon simone solene sonia sophie stephane stephanie steven suzanne sylvain sylvie tanguy thibault thierry thomas tiphaine tom tristan valentin valerie vanessa veronique victor victoire vincent virginie viviane william xavier yann yannick yohan yolande yves yvette yvon zoe'.split(' '));
const surnamesToo=new Set('albert alexandre andre arnaud bernard bertrand charles christophe clement colette daniel david denis etienne felix francois gabriel gauthier georges gerard gilbert gilles guillaume henri herve hubert jacques joseph laurent leon louis lucas luc marc marcel marie martin mathieu maurice michel nicolas olivier pascal paul philippe pierre raymond remy renaud rene richard robert robin roger roland simon thomas valentin victor vincent'.split(' '));
const bare=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split('-')[0];
const capital=w=>w.toLocaleLowerCase('fr').replace(/(^|[-'’\s])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase('fr'));
function nameParts(name){
 const words=String(name||'').trim().split(/\s+/).filter(Boolean),caps=w=>/\p{L}/u.test(w)&&w===w.toLocaleUpperCase('fr');
 if(words.length<2)return [words.map(w=>caps(w)?capital(w):w).join(''),''];
 const loud=words.filter(caps);
 if(loud.length&&loud.length<words.length)return [words.filter(w=>!caps(w)).join(' '),loud.join(' ')];
 const known=words.map(bare).map(w=>givenNames.has(w));
 let at=known[0]?0:known.indexOf(true);
 // « Martin Camille » : Martin est surtout un nom de famille quand l'autre mot est clairement un prénom.
 if(at===0&&surnamesToo.has(bare(words[0]))){const other=words.findIndex((w,i)=>i&&known[i]&&!surnamesToo.has(bare(w)));if(other>0)at=other}
 if(at<0)at=0;
 const first=words[at];
 return [caps(first)||first===first.toLowerCase()?capital(first):first,words.filter((w,i)=>i!==at).join(' ')];
}
const fullName=(first,last)=>{const a=String(first||'').trim().replace(/\s+/g,' '),b=String(last||'').trim().replace(/\s+/g,' ');return ((a===a.toLocaleUpperCase('fr')||a===a.toLocaleLowerCase('fr')?capital(a):a)+' '+b.toLocaleUpperCase('fr')).trim()};
const nameFields=(name,auto)=>{const [first,last]=nameParts(name);return field('Prénom','first','text',first,'required maxlength="50"'+(auto?' autocomplete="given-name"':''))+field('Nom','last','text',last,'required maxlength="49"'+(auto?' autocomplete="family-name"':''))};
// ——— Version ordinateur ———
const accountPages={profile:['user','Mes informations','blue'],push:['bell','Notifications','red'],appearance:['settings','Apparence','purple'],security:['shield','Sécurité du compte','green'],help:['info','Aide et assistance','orange'],privacy:['lock','Confidentialité','green'],changes:['news','Nouveautés','teal'],about:['info','À propos','slate']};
function sideKey(){
 if(detail==='admin')return 'admin:'+adminTab;
 if(['fuel','fleet','contacts','links','docs'].includes(detail))return detail;
 if(detail.startsWith('guide'))return 'guide';
 if(detail==='compose'||detail.startsWith('post:'))return 'news';
 if(detail)return 'account';
 return tab;
}
const waitingMembers=()=>adminData?.members?.filter(m=>m.state==='pending').length||0;
function side(){
 const on=sideKey(),item=(key,icon,label,extra='')=>`<button type="button" data-action="side:${key}" class="${key===on?'active':''}"${key===on?' aria-current="page"':''}>${I(icon)}<span class="fill">${label}</span>${extra}</button>`;
 const n=waitingMembers(),badge=`<b class="count" data-waiting${n?'':' hidden'}>${n}</b>`,k=openAsks(),askBadge=`<b class="count" data-asks${k?'':' hidden'}>${k}</b>`;
 const manage=[['overview','home','Vue d’ensemble'],['members','users','Membres',badge],['requests','mail','Demandes',askBadge],['posts','news','Publications'],['fuel','fuel','Mouvements de cuve'],['fleet','plane','Statuts des avions'],['docs','folder','Documents'],['report','chart','Tableau de bord'],['traffic','globe','Statistiques du site'],['settings','phone','Contacts du bureau'],['audit','clock','Historique'],['diagnostic','shield','Diagnostic']];
 return `<aside class="side"><div class="side-brand">${clubLogo()}<div><strong>APAM</strong><small>Espace membres</small></div></div>
  <nav aria-label="Menu principal">${item('home','home','Accueil')}${item('news','news','Actualités')}<a href="https://openflyers.com/apam/" target="_blank" rel="noopener noreferrer">${I('calendar')}<span class="fill">Réserver un avion</span>${I('arrow')}</a>
  <h2>Club</h2>${item('fuel','fuel','Carburant')}${item('fleet','plane','Flotte')}${item('contacts','users','Contacts utiles')}${item('links','link','Liens aéronautiques')}${publisher()&&!manager()?item('docs','folder','Documents internes'):''}
  ${manager()?'<h2>Gestion</h2>'+manage.filter(([k])=>adminAllowed(k)).map(([k,i,l,x])=>item('admin:'+k,i,l,x)).join(''):''}</nav>
  <div class="side-foot">${demo||!publisher()?'':item('guide','book','Ton guide',guideUnread()?'<b class="count">À lire</b>':'')}<button type="button" data-action="side:account" class="side-user${on==='account'?' active':''}"${on==='account'?' aria-current="page"':''}><span class="avatar">${E(initials(user.name))}</span><span class="fill"><strong>${E(user.name)}</strong><small>${E(roles[user.role])}</small></span></button></div></aside>`;
}
function openSide(to){
 if(detail==='compose'){
  const f=app.querySelector('[data-form=post]');
  if(f?.dataset.dirty==='yes'&&saveDraft(f))toast('Brouillon conservé. Rouvre la rédaction pour le reprendre.','success');
  editingPost=null;detail='';
 }
 leaveAdminHash();
 if(to in nav)return navigate(to);
 if(to==='guide'){tab='account';return void openGuide()}
 if(to.startsWith('admin:')){tab='account';return void openAdmin(to.slice(6))}
 tab='home';detail=to;expanded='';requestId=null;render(true);freshen();
}
const columns=(main,aside)=>`<div class="desk-grid"><div class="desk-main">${main}</div><aside class="desk-side">${aside}</aside></div>`;
const planeArt=a=>['F-GBQH','F-GHKE','F-GSZA'].includes(a.reg)?`<img class="plane-art" src="/assets/images/avion-${a.reg}.svg" width="1424" height="492" alt="">`:'';
const comingEvents=()=>data.posts.filter(p=>p.event_at&&new Date(p.event_at)>new Date()).sort((a,b)=>a.event_at.localeCompare(b.event_at));
const comingCard=n=>{const list=comingEvents().slice(0,n);return section('À venir',group(list.length?list.map(eventrow).join(''):empty('Aucun événement annoncé.')))};
const headline=(head,actions)=>`<div class="desk-head">${head}<div class="desk-actions">${actions}</div></div>`;
const composeLink=()=>publisher()?`<button class="primary" data-action="compose">${I('plus')}<span>Publier une actualité</span></button>`:'';
function homeDesk(greeting,now){
 const n=waitingMembers(),latest=data.posts.slice(0,5);
 const line=p=>`<button class="row news-row" data-action="post:${E(p.id)}"><span class="avatar">${E(initials(p.author))}</span><span class="fill"><strong>${E(p.title)}</strong><span class="excerpt">${E(p.body.slice(0,220))}</span><small>${E(p.author)} · ${E(date(p.created_at,{day:'numeric',month:'long'}))} · ${p.likes} J’aime · ${p.comments} commentaire${p.comments<2?'':'s'}</small></span>${I('chev','chev')}</button>`;
 const plane=a=>{const [label,cls]=fleetStatus(a);return `<button class="row plane-row" data-action="side:fleet">${planeArt(a)}<span class="fill"><strong>${E(a.reg)}</strong><small>${E(a.model)}</small><span class="status ${cls}">${E(cls==='ok'?'Sans indisponibilité':label)}</span></span></button>`};
 return headline(intro(greeting,'',now),composeLink()+`<a class="secondary" href="https://openflyers.com/apam/" target="_blank" rel="noopener noreferrer">${I('calendar')}<span>Réserver un avion</span></a>`)+
  '<div class="todos">'+(manager()&&openAsks()?`<button class="card todo" data-action="side:admin:requests">${I('mail')}<span class="fill"><strong>${openAsks()} demande${openAsks()>1?'s':''} du site à traiter</strong></span><span class="link-btn">Ouvrir les demandes</span></button>`:'')+
  (manager()&&n?`<button class="card todo" data-action="side:admin:members">${I('users')}<span class="fill"><strong>${n} inscription${n>1?'s':''} à valider</strong></span><span class="link-btn">Ouvrir les membres</span></button>`:'')+'</div>'+
  columns(`<section class="section"><div class="section-head"><h2>Cuve</h2><button class="link-btn" data-action="side:fuel">Noter un avitaillement</button></div>${stockCard()}</section>`+section('Dernières actualités',group(latest.length?latest.map(line).join(''):empty('Aucune publication pour le moment.')),'news'),
   section('Flotte',group(data.aircraft.map(plane).join(''))+'<p class="muted foot">Indicatif. À vérifier avant le vol.</p>')+comingCard(3));
}
function newsDesk(){
 return headline(intro('Actualités'),composeLink())+columns(data.posts.length?data.posts.map(post).join(''):group(empty('Aucune publication pour le moment.')),comingCard(6));
}
function fuelTable(list){
 if(!list.length)return group(empty('Aucun mouvement enregistré.'));
 return `<div class="card table-card"><table><thead><tr><th scope="col">Date</th><th scope="col">Mouvement</th><th scope="col">Membre</th><th scope="col" class="num">Litres</th></tr></thead><tbody>${list.map(f=>`<tr><td>${E(date(f.created_at))}</td><td><strong>${E(f.reg||fuelLabels[f.kind])}</strong><small>${E(f.reg?(f.kind==='adjustment'?'Annulation':fuelLabels[f.kind]):'')}${f.cancelled?' annulé':''}${manager()&&f.buyer?' · '+E(f.buyer)+' · '+fmt(f.price_cents/100)+' €':''}${manager()&&f.payment==='pending'?' · À régler':''}</small>${manager()&&f.note?`<small>${E(f.note)}</small>`:''}</td><td>${E(f.actor||'—')}${f.cancellable?`<button class="link-btn" data-action="cancelfuel:${E(f.id)}">Annuler ce plein</button>`:''}</td><td class="num${f.delta_ml>0?' gain':''}">${f.delta_ml>0?'+':'−'}${fmt(Math.abs(f.delta_ml)/1000)}</td></tr>`).join('')}</tbody></table></div>`;
}
function fuelDesk(){
 return intro('Carburant','Registre de la cuve')+columns(stockCard()+usageCards()+section('Derniers mouvements',fuelTable(data.fuel.slice(0,40))),
  queueView()+section('Nouvel avitaillement',`<div class="card">${data.tank.stock_ml==null?empty('Le responsable doit initialiser le stock.'):fuelForm('flight')}</div>`)+(manager()?section('Gestion',group(row('settings','Mouvements exceptionnels','Achat, livraison et régularisation','side:admin:fuel'))):''));
}
// Compte : liste des réglages à gauche, contenu à droite.
function accountDesk(){
 const shown=detail||'profile',entry=([k,[icon,label,tone]])=>`<button class="row${k===shown?' on':''}" data-action="${k}"${k===shown?' aria-current="page"':''}><span class="symbol tone-${tone}">${I(icon)}</span><span class="fill">${label}</span></button>`;
 const list=keys=>group(Object.entries(accountPages).filter(([k])=>keys.includes(k)&&(k!=='push'||pushEnabled&&!pilot)).map(entry).join(''));
 const was=detail;detail=shown;
 let body;try{body=details()}finally{detail=was}
 return `<div class="panes"><nav class="pane-list" aria-label="Réglages">${list(['profile','push','appearance','security'])}${list(['help','privacy','changes','about'])}${group(`<button class="row" data-action="update"><span class="symbol tone-blue">${I('refresh')}</span><span class="fill">${updateAvailable?'Installer la mise à jour':'Vérifier les mises à jour'}</span></button><button class="row danger" data-action="logout"><span class="symbol tone-red">${I('logout')}</span><span class="fill">Se déconnecter</span></button>`)}${installLink()}</nav><div class="pane" data-page="${E(shown)}">${body}</div></div>`;
}
const inAccount=()=>tab==='account'&&(!detail||detail in accountPages);
// Connexion : photo du club à gauche, formulaire à droite.
const frontDoor=html=>wide()?`<div class="front"><aside class="front-photo"><img src="/assets/images/vol.webp" alt=""><div><strong>L’espace des membres</strong><p>La cuve, la flotte, les actualités et les événements de ton aéroclub, au même endroit.</p></div></aside>${html}</div>`:html;
desk?.addEventListener?.('change',()=>{
 if(window.matchMedia('print').matches||editing()||[...(app.querySelectorAll('input')||[])].some(x=>x.value&&x.type!=='hidden'&&x.type!=='radio'&&x.type!=='checkbox'))return;
 if(app.querySelector('main'))render();
});
function adminFuelDesk(){
 return intro('Mouvements de cuve','Registre et mouvements exceptionnels')+columns(stockCard()+section('Derniers mouvements',fuelTable(data.fuel))+`<button class="secondary section" data-action="exportfuel">${I('download')} Exporter les mouvements affichés (CSV)</button>`,section('Nouveau mouvement',`<div class="card"><div class="seg">${['purchase','delivery','adjustment'].map(k=>`<button class="${fuelKind===k?'active':''}" data-action="kind:${k}">${E(fuelLabels[k])}</button>`).join('')}</div>${fuelForm(fuelKind==='flight'?'purchase':fuelKind)}</div>`)+section('Achats à régler',group((data.outstanding??data.fuel.filter(f=>f.payment==='pending')).map(f=>`<div class="row row-action"><div class="fill"><strong>${E(f.buyer)} · ${E(f.reg)}</strong><small>${fmt(-f.delta_ml/1000)} L · ${fmt(f.price_cents/100)} €</small></div><button class="secondary" data-action="settle:${E(f.id)}">Marquer réglé</button></div>`).join('')||empty('Aucun achat en attente.'))));
}
function home(){const events=data.posts.filter(p=>p.event_at&&new Date(p.event_at)>new Date()).sort((a,b)=>a.event_at.localeCompare(b.event_at));const latest=data.posts.filter(p=>!events.slice(0,1).some(e=>e.id===p.id)).slice(0,2);const clear=data.aircraft.filter(a=>a.status==='clear').length;const unknown=data.aircraft.filter(a=>a.status==='unknown').length;const now=new Date();const hour=Number(new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'}).format(now));const greeting=(hour>=18?'Bonsoir ':'Bonjour ')+nameParts(user.name)[0];if(wide())return homeDesk(greeting,date(now,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase()));return withInstall(intro(greeting,'',date(now,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase())))+reserve()+`<div class="stats"><button class="stat" data-action="fuel">${cardHead('fuel','Cuve','blue',I('chev','chev'))}<span class="number tank-reading">${data.tank.stock_ml==null?'—':fmt(data.tank.stock_ml/1000)} <span>L</span></span><small>Stock théorique${data.tank.stock_ml==null?' non renseigné':''}</small><span class="spark" data-chart="spark"></span></button><button class="stat" data-action="fleet">${cardHead('plane','Flotte','teal',I('chev','chev'))}<span class="number">${clear} <span>/ ${data.aircraft.length}</span></span><small>${unknown?unknown+' statut'+(unknown>1?'s':'')+' à renseigner':clear===data.aircraft.length?'Sans indisponibilité signalée':'avions sans indisponibilité signalée'}</small><span class="fleet-bar" aria-hidden="true">${data.aircraft.map(a=>`<i class="${fleetStatus(a)[1]}"></i>`).join('')}</span></button></div><p class="muted preflight">Indicatif. À vérifier avant le vol.</p>`+section('À venir',group(events.length?events.slice(0,1).map(eventrow).join(''):empty('Aucun événement annoncé.')),'news')+section('Dernières informations',group(latest.length?latest.map(p=>row('news',p.title,date(p.created_at,{day:'numeric',month:'long'}),'post:'+p.id)).join(''):empty('Aucune autre publication.')),'news')}
// Découper le texte brut avant échappement : aucun HTML saisi n'est interprété.
function linked(text){
 const found=/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?<![\d.])0[1-9](?:[ .]?\d{2}){4}(?!\d))/g;
 return String(text??'').split(found).map((part,i)=>{
  if(i%2===0)return E(part);
  const tail=part.match(/[).,;:!?…]+$/)?.[0]||'',label=part.slice(0,part.length-tail.length);
  const href=/^0/.test(label)?'tel:'+label.replace(/\D/g,''):/^(https?:|www\.)/.test(label)?(label.startsWith('www.')?'https://':'')+label:'mailto:'+label;
  // L'application ne renvoie jamais vers le site public du club.
  if(/^https?:\/\/([\w-]+\.)*aeroclubapam\.fr(?![\w.-]*\w)/i.test(href))return E(part);
  return `<a href="${E(href)}"${/^http/.test(href)?' target="_blank" rel="noopener noreferrer"':''}>${E(label)}</a>${E(tail)}`;
 }).join('');
}
const canManagePost=p=>Boolean(p&&(manager()||p.is_author===1||p.is_author===true));
function postMenu(p){return canManagePost(p)?`<details class="post-menu"><summary class="icon-btn" aria-label="Options de la publication">${I('more')}</summary><div class="post-menu-panel"><button type="button" data-action="editpost:${E(p.id)}">${I('edit')} Modifier la publication</button><button type="button" class="danger" data-action="hidepost:${E(p.id)}">${I('trash')} Supprimer la publication</button></div></details>`:''}
const talkLabel=p=>I('message')+' '+p.comments+' commentaire'+(p.comments<2?'':'s');
function talkRows(){return comments?comments.map(c=>`<div class="comment"><span class="avatar">${E(initials(c.author))}</span><div class="fill"><h3>${E(c.author)}</h3><p>${E(c.body)}</p><small>${E(date(c.created_at))}</small></div>${c.is_author===1||c.uid===user.uid||manager()?`<button class="icon-btn danger" data-action="hidecomment:${E(c.id)}" aria-label="Masquer le commentaire">${I('trash')}</button>`:''}</div>`).join(''):'<p class="muted talk-wait" role="status">Chargement des commentaires…</p>'}
function post(p){return `<article class="post"><div class="post-head"><span class="avatar">${E(initials(p.author))}</span><div class="fill"><h3>${E(p.author)}</h3><small>${E(date(p.created_at,{day:'numeric',month:'long'}))}${p.visibility==='public'?' · Public':''}</small></div>${postMenu(p)}</div>${p.event_at?`<div class="event">${datebox(p.event_at)}<div class="fill"><h3>${E(p.title)}</h3><small>${E(date(p.event_at,{weekday:'long',hour:'2-digit',minute:'2-digit'}))}${p.event_place?' · '+E(p.event_place):''}</small></div>${I('calendar')}</div>`:`<h2>${E(p.title)}</h2>`}<p>${linked(p.body)}</p>${p.has_photo?`<img loading="lazy" src="${demo&&p.demo_photo?E(p.demo_photo):url+'photo/'+E(p.id)}" alt="Photographie de la publication">`:''}${engagement(p)}<div class="actions"><div class="reaction"><button data-action="like:${E(p.id)}" class="${p.liked?'liked':''}" aria-pressed="${Boolean(p.liked)}" aria-label="J’aime" title="J’aime · visible des membres">${I('heart')}</button><button class="like-count" data-action="likers:${E(p.id)}" aria-haspopup="dialog" aria-label="Voir qui a aimé cette publication (${p.likes})">${p.likes}</button></div><button data-action="comments:${E(p.id)}">${talkLabel(p)}</button></div>${expanded===p.id?`<div><div data-talk>${talkRows()}</div><form class="comment-form" data-form="comment"><input type="hidden" name="post" value="${E(p.id)}"><input name="body" aria-label="Commentaire" placeholder="Ajouter un commentaire…" maxlength="2000" required><button type="submit" aria-label="Envoyer">${I('send')}</button></form></div>`:''}</article>`}
function news(){if(wide())return newsDesk();return intro('Actualités')+(publisher()?`<button class="primary action-card compose-button" data-action="compose">${I('plus')}<span class="fill"><strong>Publier une actualité</strong><small>Message, photo ou événement</small></span>${I('chev')}</button>`:'')+(data.posts.length?data.posts.map(post).join(''):group(empty('Aucune publication pour le moment.')))}
function club(){return intro('Club')+section('Services',group(ext('calendar','OpenFlyers','Réservations et compte pilote','https://openflyers.com/apam/')+row('fuel','Carburant','Cuve et avitaillements','fuel')+row('plane','Flotte','Informations communiquées par le club','fleet')))+section('Ressources',group(row('users','Contacts utiles','Bureau et responsables','contacts')+row('link','Liens aéronautiques','Météo, SIA, SOFIA','links')+(docsAllowed()?row('folder','Documents internes','Accès réservé','docs'):'')))}
// Only stable APAM origins can enrol. System permission always requires a tap.
const pushEnabled=(productionHost||location.hostname==='apam-v4-preview.pages.dev')&&!demo;
let alerts=null,pumping=false,pushTimer;
const notifyOption=label=>pushEnabled?'<label class="check push-choice"><input type="checkbox" name="notify" value="yes" checked>'+label+'</label>':'';
const isOfficer=()=>directorRoles.includes(user?.role),isTechnical=()=>technicalRoles.includes(user?.role),publisher=()=>documentRoles.includes(user?.role);
// Écrans de gestion ouverts à chaque rôle.
const adminAllowed=t=>manager()&&(t==='diagnostic'?isTechnical():['report','traffic','settings','audit'].includes(t)?isOfficer():true);
// Guide du rôle : proposé une seule fois par appareil et par rôle, puis signalé « À lire » dans Compte.
// Les mises à jour ne le reproposent pas. Pour le remontrer volontairement à tous, augmenter guideEdition.
const guideEdition=2;
const guideKey=()=>'apam:guide:v'+guideEdition+':'+user.uid+':'+user.role;
const guideUnread=()=>!demo&&publisher()&&stored(guideKey())!=='read';
const markGuide=value=>{try{localStorage.setItem(guideKey(),value)}catch{}};
let guideBook=null,guideRole='',guideFail='',guideAsked='';
const guideRow=()=>demo||!publisher()?'':row('book','Ton guide','Mode d’emploi et qui fait quoi','guide',guideUnread()?'<b class="count">À lire</b>':'');
function offerGuide(){
 if(!guideUnread()||pilot||offline||!data||user.state!=='active'||detail||document.hidden||editing()||guideAsked===guideKey()||stored(guideKey()))return false;
 guideAsked=guideKey();
 const d=document.createElement('dialog');
 d.className='dialog welcome';d.setAttribute('aria-labelledby','welcome-title');
 d.innerHTML=`<span class="login-mark">${I('book')}</span><h2 id="welcome-title">Bienvenue, ${E(roles[user.role].toLowerCase())}</h2>
  <p class="detail-text">Ton rôle te donne de nouveaux droits. Lis ton guide avant de commencer : il t’explique tout en quelques minutes.</p>
  <div class="form"><button class="primary" type="button"><span class="fill">Ouvrir mon guide</span></button><button class="secondary" type="button">Plus tard</button></div>
  <p class="muted">Tu le retrouveras dans Compte.</p>`;
 const close=value=>{markGuide(value);d.close();d.remove()};
 const later=()=>{close('later');setTimeout(()=>void offerPush(),400)};
 d.addEventListener('cancel',e=>{e.preventDefault();later()});
 d.querySelector('.secondary').onclick=later;
 d.querySelector('.primary').onclick=()=>{close('later');tab='account';void openGuide()};
 document.body.append(d);d.showModal();
 return true;
}
async function openGuide(page='guide'){
 if(!publisher())return;
 detail=page;guideFail='';if(page==='guide')guideRole='';render(true);
 const uid=user.uid;
 if(!guideBook)try{
  const next=await api('guide');
  if(user?.uid!==uid)return;
  if(!next?.guides)throw Error('Guide indisponible. Réessaie plus tard.');
  guideBook=next;
 }catch(e){
  if(user?.uid!==uid)return;
  if([401,403].includes(e.status))return void task(()=>load());
  guideFail=e.status?e.message:'Connexion indisponible. Réessaie avec du réseau.';
 }
 if(guideBook)markGuide('read');
 if(['guide','guide-map'].includes(detail))render();
}
const guideWait=()=>guideFail?`<p class="notice error" role="alert">${E(guideFail)}</p><button class="primary" data-action="guide">${I('refresh')} Réessayer</button>`:skeleton(3);
function guidePage(){
 if(!guideBook)return back()+intro('Ton guide')+guideWait();
 const {guides,own}=guideBook,key=guides[guideRole]?guideRole:own,g=guides[key],mine=key===own,others=Object.keys(guides).filter(k=>k!==own);
 const topic=t=>`<details class="card guide-topic"><summary>${cardHead(t.icon,t.title,t.tone,I('chev','chev'))}</summary><ol>${t.steps.map(s=>`<li>${E(s)}</li>`).join('')}</ol>${t.tip?`<p class="guide-tip">${I('info')}<span>${E(t.tip)}</span></p>`:''}${t.go?`<button class="secondary" data-action="${E(t.go.action)}">${E(t.go.label)}</button>`:''}</details>`;
 const team=mine&&others.length?section('Guides de ton équipe',group(others.map(k=>row('book',guides[k].role,'Ce que lit cette personne','guide-role:'+k)).join(''))):'';
 return (mine?back():backControl('guide-role:'+own,'Retour · Ton guide'))+intro(mine?'Ton guide':'Guide',g.role)+
  `<p class="guide-intro">${E(g.intro)}</p>`+
  (mine?`<button class="card who" data-action="guide-map"><span class="symbol">${I('users')}</span><span class="fill"><strong>Qui fait quoi</strong><small>Les rôles du club en un coup d’œil</small></span>${I('chev','chev')}</button>`:'')+
  section('Pour bien démarrer','<div class="card guide-start">'+steps(g.start.map(([title,note])=>['',title,note]))+'</div>')+
  section('Pas à pas','<div class="guide-topics">'+g.topics.map(topic).join('')+'</div>')+
  section(mine?'Ce que ton rôle ne permet pas':'Ce que ce rôle ne permet pas',`<div class="card"><ul class="guide-limits">${g.limits.map(x=>`<li>${I('lock')}<span>${E(x)}</span></li>`).join('')}</ul></div>`)+team;
}
function guideMap(){
 const head='<div class="detail-nav">'+backControl('guide','Retour · Guide')+'</div>'+intro('Qui fait quoi','Chaque rôle a les droits de celui du dessous, plus les siens');
 if(!guideBook)return head+guideWait();
 return head+'<ol class="role-map">'+guideBook.map.map(r=>`<li class="tint-${r.tone}"><div class="card"><strong class="role-name">${E(r.role)}${r.key===user.role?'<span class="role-you">Ton rôle</span>':''}</strong><span class="role-line">${E(r.line)}</span><ul>${r.can.map(c=>`<li>${E(c)}</li>`).join('')}</ul>${r.not?`<p class="role-not">${E(r.not)}</p>`:''}</div></li>`).join('')+'</ol><p class="muted foot">Personne ne change ses propres droits. Chaque changement de rôle reste inscrit dans l’historique.</p>';
}
const offerKey=()=> 'apam:push:offer:v1:'+user.uid+':'+(isOfficer()?'office':'club');
const rememberOffer=value=>{try{localStorage.setItem(offerKey(),value)}catch{}};
let offered='';
async function offerPush(){
 if(!pushEnabled||pilot||offline||!data||user?.state!=='active'||detail||document.hidden||
    !('PushManager'in window)||!('Notification'in window)||!('serviceWorker'in navigator)||Notification.permission==='denied')return;
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(ios&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)return;
 const key=offerKey();
 if(offered===key)return;
 try{const saved=localStorage.getItem(key);if(saved==='dismissed'||Number(saved)>Date.now())return}catch{}
 offered=key;
 try{
  const reg=await navigator.serviceWorker.ready;
  if(reg.waiting||!reg.active||!user||key!==offerKey())return;
  const [state,sub]=await Promise.all([api('push/state',{}),reg.pushManager.getSubscription()]);
  const enabled=state.enabled&&usable(sub,state);
  if(!user||key!==offerKey()||user.state!=='active'||detail||document.hidden||editing()||Notification.permission==='denied'){offered='';return}
  if(enabled&&(!isOfficer()||state.registration))return;
  const dialog=document.createElement('dialog');
  dialog.className='dialog';dialog.setAttribute('aria-labelledby','offer-title');
  const registration=isOfficer();
  const title=enabled?'Recevoir les demandes d’inscription ?':'Autoriser les notifications d’APAM ?';
  dialog.innerHTML=`<h2 id="offer-title">${title}</h2>
   <p class="detail-text">${enabled?'Tes autres choix restent inchangés.':'Reçois les actualités du club et les changements de statut des avions.'}
   ${registration?'Les nouvelles demandes à valider afficheront aussi le nom déclaré sur ton écran verrouillé.':''}</p>
   <p class="muted">Modifiable dans Compte → Notifications.</p>
   <div class="form"><button class="primary" type="button">Autoriser</button><button class="secondary" type="button">Plus tard</button></div>`;
  const dismiss=()=>{rememberOffer(String(Date.now()+7*86400000));dialog.close();dialog.remove()};
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  dialog.querySelector('.secondary').onclick=dismiss;
  dialog.querySelector('.primary').onclick=()=>{
   if(busy)return;
   dialog.close();dialog.remove();
   if(!user||offerKey()!==key)return;
   task(async()=>{
    // The system permission must originate directly from this tap.
    const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(!user||offerKey()!==key)return;
    if(permission!=='granted'){rememberOffer('dismissed');toast('Notifications non activées. Retrouve les options dans Compte.');return}
    const choices={news:enabled?state.news:true,fleet:enabled?state.fleet:true,registration};
    await subscribeDevice({...state,reg,sub},choices);
    toast('Notifications activées sur cet appareil.','success');
   });
  };
  document.body.append(dialog);dialog.showModal();
 }catch{offered=''} // A missing push service must never block sign-in.
}
const pushKey=()=>'apam:push:key:v1',pushChoices=()=>'apam:push:choices:v1:'+user.uid;
const stored=key=>{try{return localStorage.getItem(key)}catch{return null}};
function forgetPush(){try{localStorage.removeItem(pushChoices())}catch{}}
const keyBytes=text=>Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
// Un abonnement peut exister dans le téléphone sans être utilisable : créé par l'ancienne
// application (autre clé), ou remplacé par le système (autre adresse).
function usable(sub,state){
 if(!sub)return false;
 if(state.endpoint&&state.endpoint!==sub.endpoint)return false;
 const own=sub.options?.applicationServerKey;
 if(!own)return stored(pushKey())===state.publicKey;
 const a=new Uint8Array(own),b=keyBytes(state.publicKey);
 return a.length===b.length&&a.every((x,i)=>x===b[i]);
}
async function subscribeDevice(config,choices){
 const key=keyBytes(config.publicKey);
 let current=config.sub;
 if(current&&(config.renew||!usable(current,{publicKey:config.publicKey}))){await current.unsubscribe().catch(()=>{});current=null}
 const subscription=current||await config.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
  .catch(()=>{throw Error('Activation impossible. Vérifie les autorisations de notifications de ton appareil.')});
 await api('push/subscribe',{subscription:subscription.toJSON(),...choices});
 rememberOffer('enabled');
 try{localStorage.setItem(pushKey(),config.publicKey);localStorage.setItem(pushChoices(),JSON.stringify(choices))}catch{}
 return subscription;
}
// À l'ouverture : réparer sans rien demander un abonnement déjà accepté mais devenu inutilisable.
let healed='';
async function healPush(){
 if(!pushEnabled||pilot||offline||user?.state!=='active'||healed===user.uid||!('serviceWorker'in navigator)||!('PushManager'in window)||window.Notification?.permission!=='granted')return;
 const uid=user.uid;healed=uid;
 try{
  const reg=await navigator.serviceWorker.ready;
  const [state,sub]=await Promise.all([api('push/state',{}),reg.pushManager.getSubscription()]);
  let wanted=state.enabled?{news:state.news,fleet:state.fleet,registration:state.registration}:JSON.parse(stored(pushChoices())||'null');
  if(user?.uid!==uid||!wanted)return;
  if(state.enabled&&usable(sub,state)){try{localStorage.setItem(pushChoices(),JSON.stringify(wanted))}catch{}return}
  wanted={...wanted,registration:Boolean(wanted.registration&&isOfficer())};
  if(!wanted.news&&!wanted.fleet&&!wanted.registration)return;
  await subscribeDevice({...state,reg,sub,renew:true},wanted);
 }catch{/* Le système peut exiger un appui : la proposition d'activation prend le relais. */}
}
function alertPage(){
 const header=back()+intro('Notifications','Sur cet appareil uniquement');
 if(!alerts)return header+'<p class="sr-only" role="status">Vérification en cours…</p>'+skeleton(1);
 if(alerts.hint)return header+'<div class="card hint"><span class="symbol tone-red">'+I('bell')+'</span><p class="detail-text">'+E(alerts.hint)+'</p></div>';
 const option=(name,title,sub)=>'<label><input type="checkbox" name="'+name+'" '+(alerts[name]?'checked':'')+'><span><strong>'+title+'</strong><small>'+sub+'</small></span></label>';
 return header+'<div class="card push-prefs"><fieldset class="audience"><legend>Alertes du club</legend>'+
  option('news','Actualités','Annonces signalées par le bureau')+option('fleet','Flotte','Changements de statut signalés')+
  (isOfficer()?option('registration','Demandes d’inscription','Le nom déclaré peut apparaître sur l’écran verrouillé.'):'')+
  '</fieldset><p class="muted">L’abonnement prend fin à la déconnexion ou à l’expiration de la session.</p>'+
  '<button class="primary" data-action="push-save">'+(alerts.enabled?'Enregistrer mes choix':'Activer les notifications')+'</button>'+
  (alerts.enabled?'<button class="secondary" data-action="push-test">Recevoir un test</button><button class="link-btn" data-action="push-off">Désactiver sur cet appareil</button>':'')+'</div>';
}
async function openPush(){
 if(detail!=='push'){alerts=null;detail='push';render(true)}
 try{await readPush()}catch(e){if(detail==='push'){detail='';render(true)}throw e}
 if(detail==='push')render();
}
async function readPush(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 if(ios&&!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches){
  alerts={hint:'Dans Safari, touche Partager puis Sur l’écran d’accueil. Ouvre APAM depuis son icône et reviens dans Compte.'};
 }else if(!('PushManager'in window)||!('Notification'in window)||!('serviceWorker'in navigator)){
  alerts={hint:'Ce navigateur ne propose pas les notifications web. Essaie un navigateur à jour.'};
 }else if(Notification.permission==='denied'){
  await api('push/off',{});alerts={hint:'Notifications bloquées. Autorise APAM dans les réglages de notifications de ton appareil ou navigateur, puis reviens ici.'};
 }else{
  const reg=await navigator.serviceWorker.getRegistration();
  if(!reg?.active||reg.waiting)throw Error('Ouvre Compte puis Mise à jour avant d’activer les notifications.');
  const state=await api('push/state',{});
  const sub=await reg.pushManager.getSubscription();
  const enabled=state.enabled&&usable(sub,state);
  alerts={...state,reg,sub,enabled,news:enabled?state.news:true,fleet:enabled?state.fleet:true};
 }
}
async function changePush(action){
 if(action==='push-test'){
  try{await api('push/test',{})}catch(e){
   if(![409,503].includes(e.status))throw e;
   // Abonnement refusé par Apple ou Google : en créer un neuf, puis réessayer une fois.
   const choices={news:alerts.news,fleet:alerts.fleet,registration:isOfficer()&&!!alerts.registration};
   alerts={...alerts,sub:await subscribeDevice({...alerts,renew:true},choices)};
   await api('push/test',{});
   toast('Notifications réparées. Un test vient de partir.','success');return;
  }
  toast('Test envoyé. Il arrive dans quelques secondes.','success');return;
 }
 if(action==='push-off'){
  await api('push/off',{});
  await alerts.sub?.unsubscribe().catch(()=>{});
  rememberOffer('dismissed');forgetPush();await openPush();toast('Notifications désactivées.','success');return;
 }
 const news=app.querySelector('[name=news]').checked,fleet=app.querySelector('[name=fleet]').checked;
 const registration=isOfficer()&&!!app.querySelector('[name=registration]')?.checked;
 if(!news&&!fleet&&!registration)throw Error('Choisis une rubrique ou désactive les notifications.');
 const subscription=await subscribeDevice(alerts,{news,fleet,registration});
 rememberOffer(registration||!isOfficer()?'enabled':'dismissed');
 alerts={...alerts,enabled:true,sub:subscription,news,fleet,registration};render();toast('Notifications activées.','success');
}
async function pumpAlerts(){
 if(!pushEnabled||user?.state!=='active'||(!manager()&&!data?.alerts)||pumping||offline)return;
 pumping=true;
 try{
  for(let i=0;i<50;i++){
   const {more,limited,retry}=await api('push/drain',{});
   if(retry){clearTimeout(pushTimer);pushTimer=setTimeout(pumpAlerts,50000)}
   if(limited&&manager())toast('Plafond des notifications atteint.');
   if(!more)break;
  }
 }catch{if(manager())toast('Envoi des alertes interrompu. Il reprendra à la prochaine ouverture par un membre.')}
 finally{pumping=false}
}

function manageTiles(){
 const members=adminData?.members,pending=members?.filter(m=>m.state==='pending').length||0,active=members?.filter(m=>m.state==='active').length;
 const clear=data.aircraft.filter(a=>a.status==='clear').length,stock=data.tank.stock_ml;
 const tile=(action,icon,title,tint,value,unit,note,badge=0)=>`<button class="stat" data-action="${action}">${cardHead(icon,title,tint,badge?`<b class="count">${badge}</b>`:I('chev','chev'))}<span class="number">${value}${unit?' <span>'+unit+'</span>':''}</span><small>${note}</small></button>`;
 return '<div class="stats manage">'+tile('admin:members','users','Membres','orange',pending||(active??'—'),'',pending?'inscription'+(pending>1?'s':'')+' à valider':'comptes actifs',pending)+
  tile('admin:fleet','plane','Flotte','teal',clear,'/ '+data.aircraft.length,'Modifier les statuts')+
  tile('admin:fuel','fuel','Cuve','blue',stock==null?'—':fmt(Math.round(stock/1000)),'L','Gérer les mouvements')+
  tile('admin:requests','mail','Demandes','purple',adminData?openAsks():'—','',openAsks()?'du site, à traiter':'du site, aucune à traiter',openAsks())+'</div>';
}
function account(){return withInstall(intro('Compte'))+`<div class="card profile"><span class="avatar">${E(initials(user.name))}</span><div class="fill profile-info"><h2>${E(user.name)}</h2><p class="muted">${E(roles[user.role])}</p><small>${user.approvedAt?'Inscription validée par le bureau le '+E(date(user.approvedAt,{day:'numeric',month:'long',year:'numeric'})):'Accès actif'}</small></div><button class="profile-link" data-action="profile" aria-label="Mes informations">${I('chev','chev')}</button></div>`+(publisher()&&!manager()?section('Instructeur',group(row('news','Publier une actualité','Message, événement ou sondage','compose')+row('folder','Documents internes','Consulter et ajouter un PDF','docs')+guideRow())):'')+(manager()?section('Gestion du club',manageTiles()+group(row('shield','Toute la gestion',isOfficer()?'Publications, documents, statistiques, historique':'Publications, documents et membres','admin')+(isOfficer()?row('home','Tableau de bord','Rapport mensuel, cuve et participations','admin:report'):'')+guideRow())):'')+section('Préférences',group((pushEnabled&&!pilot?row('bell','Notifications','Actualités et flotte','push'):'')+row('settings','Apparence','Système, clair ou sombre','appearance')+row('shield','Sécurité du compte','Mot de passe et connexion','security')+row('refresh','Mise à jour',updateAvailable?'Nouvelle version disponible':'Version '+VERSION,'update')+row('news','Nouveautés','Ce que contient cette version','changes')))+section('Assistance',group(row('info','Aide et assistance','Coordonnées du bureau','help')+row('lock','Confidentialité','Tes données et tes droits','privacy')+row('info','À propos','APAM · Version '+VERSION,'about')))+`<div class="section">${group(`<button class="row danger" data-action="logout"><span class="symbol tone-red">${I('logout')}</span><strong>Se déconnecter</strong></button>`)}</div><p class="footer">APAM · ${VERSION}</p>`+(demo?section('Démonstration',group(row('user','Changer de rôle','Tester les permissions visuelles','demorole'))):'')}
const fuelLabels={flight:'Avitaillement',purchase:'Achat exceptionnel',delivery:'Livraison',adjustment:'Régularisation'};
// Capacités maximales constructeur, réservoirs longue distance compris. Simple alerte, jamais un blocage.
const tankMax={'F-GHKE':150,'F-GSZA':215,'F-GBQH':210};
const unusual=p=>p.kind==='flight'&&p.litres>(tankMax[p.reg]||250);
// Graphiques de la cuve. Tout est calculé à partir des mouvements déjà reçus : aucune requête en plus.
let span=0;
const DAY=86400000;
const parisDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
const shortDay=t=>date(t,{day:'numeric',month:'short'});
// Le stock d'hier se déduit du stock actuel en remontant le registre.
function tankHistory(){
 let level=data.tank.stock_ml;
 if(level==null)return [];
 return [...data.fuel].sort((a,b)=>b.created_at.localeCompare(a.created_at)).map(f=>{
  const point={t:Date.parse(f.created_at),after:level,before:level-f.delta_ml};
  level=point.before;return point;
 }).reverse();
}
const spanDays=()=>{
 if(span)return span;
 const first=Math.min(...data.fuel.map(f=>Date.parse(f.created_at)));
 return Date.now()-first<7*DAY?7:30;
};
const spanName=n=>n===90?'3 mois':n+' jours';
const levelAt=(points,t)=>points.findLast(p=>p.t<=t)?.after??points[0]?.before??null;
const stockNote=()=>data.tank.updated_at?'Mis à jour le '+date(data.tank.updated_at):'Stock initial à renseigner';
function stockCard(){
 const n=spanDays();
 return `<div class="seg span-picker" role="group" aria-label="Période des graphiques">${[[7,'7 j'],[30,'30 j'],[90,'3 mois']].map(([v,l])=>`<button type="button" data-span="${v}" class="${v===n?'active':''}" aria-pressed="${v===n}">${l}</button>`).join('')}</div>
 <div class="card hero-card">${cardHead('fuel','Stock théorique','blue')}<div class="number tank-reading">${data.tank.stock_ml==null?'—':fmt(data.tank.stock_ml/1000)} <span>L</span></div><small data-stock-note>${E(stockNote())}</small>${data.fuel.length?'<div class="chart" data-chart="stock"></div>':''}<small class="chart-foot">Indicatif. À vérifier avant le vol.</small></div>`;
}
const planeTones=['blue','teal','purple','orange'];
function usage(n){
 const now=Date.now(),flights=data.fuel.filter(f=>f.kind==='flight'&&!f.cancelled).map(f=>({t:Date.parse(f.created_at),l:-f.delta_ml/1000,reg:f.reg}));
 const oldest=data.fuel.length?Math.min(...data.fuel.map(f=>Date.parse(f.created_at))):now;
 const size=n===90?7:1,count=n===90?13:n;
 // Découper en jours de France : un plein tardif reste sur le bon jour malgré le changement d'heure.
 const noon=Date.parse(parisDay(now)+'T12:00:00Z'),index=t=>Math.floor(Math.round((noon-Date.parse(parisDay(t)+'T12:00:00Z'))/DAY)/size);
 const bars=Array.from({length:count},(_,i)=>{const back=count-1-i;return {from:noon-(back*size+size-1)*DAY,to:noon-back*size*DAY,l:0,n:0}});
 const current=[],before=[];
 for(const f of flights){const k=index(f.t);if(k<count){bars[count-1-k].l+=f.l;bars[count-1-k].n++;current.push(f)}else if(k<2*count)before.push(f)}
 const sum=list=>list.reduce((a,f)=>a+f.l,0);
 const start=bars[0].from-DAY/2;
 return {bars,size,total:sum(current),pleins:current.length,previous:oldest<=start-count*size*DAY?sum(before):null,
  since:oldest>start?oldest:null,
  planes:data.aircraft.map((a,i)=>({reg:a.reg,tone:planeTones[i%4],l:sum(current.filter(f=>f.reg===a.reg))})).filter(p=>p.l>0).sort((a,b)=>b.l-a.l)};
}
const round1=n=>fmt(Math.round(n*10)/10);
const usageNote=u=>u.since?'Depuis le '+shortDay(u.since):'Sur '+spanName(spanDays());
function usageCards(){
 if(!data.fuel.some(f=>f.kind==='flight'))return '';
 const u=usage(spanDays()),gap=u.previous?Math.round((u.total-u.previous)/u.previous*100):0;
 const arrow=gap?`<span class="trend">${gap>0?'↑':'↓'} ${Math.abs(gap)} %</span>`:'';
 return `<div class="usage">`+section('Analyses',`<div class="card">${cardHead('fuel','Avitaillé','orange')}<div class="reading"><div class="number" data-use-value>${round1(u.total)} <span>L</span></div>${arrow}</div><small data-use-note>${E(usageNote(u))}${arrow?' · comparé aux '+E(spanName(spanDays()))+' précédents':''}</small><div class="chart" data-chart="use"></div></div>
 <div class="stats tiles"><div class="stat"><span class="tile-name">Pleins</span><span class="number">${u.pleins}</span><small>${E(usageNote(u))}</small></div><div class="stat"><span class="tile-name">Moyenne</span><span class="number">${u.pleins?round1(u.total/u.pleins):'—'} <span>L</span></span><small>Par plein</small></div></div>
 ${u.planes.length?`<div class="card">${cardHead('plane','Par avion','text')}<div class="bands" data-chart="bands"></div><ul class="legend">${u.planes.map(p=>`<li><i class="dot fill-${p.tone}"></i><span class="fill">${E(p.reg)}</span><small>${Math.round(p.l/u.total*100)} %</small><strong>${round1(p.l)} L</strong></li>`).join('')}</ul></div>`:''}`)+'</div>';
}
function niceScale(max){
 const raw=Math.max(max,1)/3,ten=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].find(k=>k*ten>=raw)*ten;
 const top=Math.ceil(max/step)*step||step;
 return {top,ticks:Array.from({length:Math.round(top/step)+1},(_,i)=>i*step)};
}
const svg=(w,h,label,html)=>`<svg class="plot" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${E(label)}">${html}</svg>`;
const fix=n=>Math.round(n*10)/10;
const grid=(scale,y,w,right)=>scale.ticks.map(v=>`<line class="grid${v?'':' base'}" x1="0" x2="${w-right}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${w}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('');
function stepPath(points,from,now,x,y){
 const first=Math.max(from,points[0].t),inside=points.filter(p=>p.t>first);
 let d=`M${fix(x(first))} ${fix(y(levelAt(points,first)/1000))}`;
 for(const p of inside)d+=`H${fix(x(p.t))}V${fix(y(p.after/1000))}`;
 return {line:d+`H${fix(x(now))}`,start:fix(x(first))};
}
const dayTicks=(from,now,n,x)=>{
 const every=n===7?2:n===30?7:21,out=[];
 for(let t=now-every*DAY/2;t>from+every*DAY/4;t-=every*DAY)out.push(`<text class="axis" x="${fix(x(t))}" y="148" text-anchor="middle">${E(shortDay(t))}</text>`);
 return out.join('');
};
function paintStock(el){
 const points=tankHistory(),w=el.clientWidth,n=spanDays(),now=Date.now(),from=now-n*DAY,right=44;
 if(!points.length||w<80)return;
 const shown=[levelAt(points,Math.max(from,points[0].t)),...points.filter(p=>p.t>from).flatMap(p=>[p.before,p.after])].map(v=>v/1000);
 const scale=niceScale(Math.max(...shown)*1.04),x=t=>4+(t-from)/(now-from)*(w-right-10),y=v=>126-Math.max(0,v)/scale.top*116;
 const {line,start}=stepPath(points,from,now,x,y),current=y(data.tank.stock_ml/1000);
 el.innerHTML=svg(w,152,`Évolution du stock sur ${spanName(n)}, de ${fmt(shown[0])} à ${fmt(data.tank.stock_ml/1000)} litres`,
  `<defs><linearGradient id="stock-fill" x1="0" y1="0" x2="0" y2="1"><stop class="stop-top" offset="0"/><stop class="stop-end" offset="1"/></linearGradient></defs>${grid(scale,y,w,right)}${dayTicks(from,now,n,x)}<path class="area" fill="url(#stock-fill)" d="${line}V126H${start}Z"/><path class="line" pathLength="1" d="${line}"/><circle class="halo" cx="${fix(x(now))}" cy="${fix(current)}" r="8"/><circle class="now" cx="${fix(x(now))}" cy="${fix(current)}" r="4"/><g class="cursor" visibility="hidden"><line y1="6" y2="126"/><circle r="5"/></g>`);
 const reading=app.querySelector('.tank-reading'),note=app.querySelector('[data-stock-note]'),cursor=el.querySelector('.cursor');
 const write=(ml,text,past)=>{reading.firstChild.nodeValue=fmt(Math.round(ml/100)/10)+' ';note.textContent=text;reading.classList.toggle('past',past)};
 // Le niveau passé disparaît dès que le doigt se lève : il ne doit jamais être pris pour le stock actuel.
 scrub(el,px=>{
  const t=Math.min(now,Math.max(Math.max(from,points[0].t),from+(px-4)/(w-right-10)*(now-from))),ml=levelAt(points,t);
  cursor.setAttribute('visibility','visible');
  const bar=cursor.querySelector('line'),dot=cursor.querySelector('circle');
  for(const k of ['x1','x2'])bar.setAttribute(k,x(t));
  dot.setAttribute('cx',x(t));dot.setAttribute('cy',y(ml/1000));
  write(ml,'Niveau du '+date(t),true);
 },()=>{cursor.setAttribute('visibility','hidden');reading.firstChild.nodeValue=fmt(data.tank.stock_ml/1000)+' ';note.textContent=stockNote();reading.classList.remove('past')});
}
function paintBars(el,{bars,every,offset,label,tone,value,note,total,unit=''}){
 const w=el.clientWidth,right=44;
 if(w<80)return;
 const scale=niceScale(Math.max(...bars.map(b=>b.v))),slot=(w-right)/bars.length,y=v=>126-v/scale.top*116;
 el.innerHTML=svg(w,152,label,grid(scale,y,w,right)+bars.map((b,i)=>{
  const h=126-y(b.v),bw=slot*.68;
  return (b.v?`<rect class="bar ${tone}" data-i="${i}" x="${fix(slot*i+(slot-bw)/2)}" y="${fix(126-h)}" width="${fix(bw)}" height="${fix(h)}" rx="${fix(Math.min(4,bw/3))}"/>`:'')+((bars.length-1-i)%every===offset?`<text class="axis" x="${fix(slot*i+slot/2)}" y="148" text-anchor="middle">${E(b.tick)}</text>`:'');
 }).join(''));
 const trend=value.parentElement.querySelector('.trend'),rest=note.textContent;
 scrub(el,px=>{
  const i=Math.max(0,Math.min(bars.length-1,Math.floor(px/slot)));
  for(const bar of el.querySelectorAll('.bar'))bar.classList.toggle('dim',bar.dataset.i!==String(i));
  value.firstChild.nodeValue=round1(bars[i].v)+unit;note.textContent=bars[i].name;if(trend)trend.hidden=true;
 },()=>{for(const bar of el.querySelectorAll('.dim'))bar.classList.remove('dim');value.firstChild.nodeValue=round1(total)+unit;note.textContent=rest;if(trend)trend.hidden=false});
}
const longDay=t=>date(t,{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase());
function paintUse(el){
 const n=spanDays(),u=usage(n);
 paintBars(el,{every:n===7?1:n===30?7:3,offset:n===7?0:n===30?3:1,total:u.total,unit:' ',tone:'',label:`Avitaillements sur ${spanName(n)} : ${round1(u.total)} litres`,
  value:app.querySelector('[data-use-value]'),note:app.querySelector('[data-use-note]'),
  bars:u.bars.map(b=>({v:b.l,tick:n===7?date(b.from,{weekday:'narrow'}):shortDay(b.from),name:(u.size>1?'Du '+shortDay(b.from)+' au '+shortDay(b.to):longDay(b.from))+' · '+b.n+' plein'+(b.n>1?'s':'')}))});
}
function viewDays(){
 const totals=new Map((traffic?.days||[]).map(d=>[d,0]));
 for(const {day,views} of traffic?.rows||[])if(totals.has(day))totals.set(day,totals.get(day)+views);
 return [...totals].map(([d,v])=>({v,t:d+'T12:00:00Z'}));
}
function paintViews(el){
 const bars=viewDays().map(b=>({v:b.v,tick:shortDay(b.t),name:longDay(b.t)})),total=bars.reduce((a,b)=>a+b.v,0);
 paintBars(el,{bars,every:7,offset:3,total,tone:'tone-views',label:'Pages vues sur 30 jours : '+fmt(total),value:app.querySelector('[data-views]'),note:app.querySelector('[data-views-note]')});
}
function paintBands(el){
 const u=usage(spanDays()),w=el.clientWidth;
 if(w<80||!u.total)return;
 const room=w-2*(u.planes.length-1);let at=0;
 el.innerHTML=svg(w,16,u.planes.map(p=>p.reg+' '+round1(p.l)+' litres').join(', '),u.planes.map(p=>{const part=Math.max(3,p.l/u.total*room),x=at;at+=part+2;return `<rect class="fill-${p.tone}" x="${fix(x)}" y="0" width="${fix(Math.min(part,w-x))}" height="16"/>`}).join(''));
}
function paintSpark(el){
 const points=tankHistory(),w=el.clientWidth,now=Date.now(),from=now-30*DAY;
 if(!points.length||w<40)return;
 const start=Math.max(from,points[0].t),values=[levelAt(points,start),...points.filter(p=>p.t>start).map(p=>p.after)].map(v=>v/1000);
 const top=Math.max(...values,1)*1.08,x=t=>2+(t-start)/Math.max(1,now-start)*(w-10),y=v=>36-Math.max(0,v)/top*32;
 const {line}=stepPath(points,start,now,x,y);
 el.innerHTML=`<svg class="plot" width="${w}" height="40" viewBox="0 0 ${w} 40" aria-hidden="true"><defs><linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1"><stop class="stop-top" offset="0"/><stop class="stop-end" offset="1"/></linearGradient></defs><path class="area" fill="url(#spark-fill)" d="${line}V40H2Z"/><path class="line" pathLength="1" d="${line}"/><circle class="now" cx="${fix(x(now))}" cy="${fix(y(data.tank.stock_ml/1000))}" r="3.5"/></svg>`;
}
// Glisser le doigt pour lire une valeur ; le défilement vertical de la page reste libre.
function scrub(el,show,hide){
 const plot=el.firstElementChild;let on=false;
 const at=e=>show(e.clientX-plot.getBoundingClientRect().left);
 plot.addEventListener('pointerdown',e=>{on=true;try{plot.setPointerCapture(e.pointerId)}catch{}at(e)});
 plot.addEventListener('pointermove',e=>{if(on||e.pointerType==='mouse')at(e)});
 for(const type of ['pointerup','pointercancel','pointerleave'])plot.addEventListener(type,()=>{on=false;hide()});
}
let chartObserver;
function paintCharts(){
 chartObserver?.disconnect();
 const all=app.querySelectorAll?.('[data-chart]');
 if(!all?.length||!data)return;
 const paint=el=>({stock:paintStock,use:paintUse,views:paintViews,bands:paintBands,spark:paintSpark})[el.dataset.chart]?.(el);
 for(const el of all){try{paint(el)}catch(e){console.warn('APAM graphique indisponible',e);el.hidden=true}}
 if(typeof ResizeObserver==='undefined')return;
 const widths=new Map([...all].map(el=>[el,el.clientWidth]));
 chartObserver=new ResizeObserver(()=>{for(const el of all)if(el.isConnected&&el.clientWidth!==widths.get(el)){widths.set(el,el.clientWidth);paint(el)}});
 for(const el of all)chartObserver.observe(el);
}
// Changer de période ne touche ni au formulaire en cours ni à la position dans la page.
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-span]');
 if(!b||!data)return;
 span=Number(b.dataset.span);
 for(const x of app.querySelectorAll('[data-span]')){const on=x===b;x.classList.toggle('active',on);x.setAttribute('aria-pressed',String(on))}
 const old=app.querySelector('.usage');
 if(old)old.outerHTML=usageCards();
 app.querySelector('main')?.classList.add('arrive');
 paintCharts();
});
// Grand titre iOS : il se range dans une barre translucide quand la page défile.
let titleObserver;
function watchTitle(){
 titleObserver?.disconnect();
 const bar=app.querySelector('.topbar'),title=app.querySelector('main h1');
 if(!bar||!title||typeof IntersectionObserver==='undefined')return;
 bar.querySelector('span').textContent=title.textContent;
 titleObserver=new IntersectionObserver(([x])=>bar.classList.toggle('on',!x.isIntersecting&&x.boundingClientRect.top<80),{rootMargin:'-18px 0px 0px'});
 titleObserver.observe(title);
}
function fuelRows(list){return group(list.length?list.map(f=>`<div class="row"><span class="symbol tone-${f.delta_ml>0?'green':'orange'}">${I('fuel')}</span><div class="fill"><strong>${E(f.reg||fuelLabels[f.kind])}</strong><small>${f.reg?E(f.kind==='adjustment'?'Annulation':fuelLabels[f.kind])+(f.cancelled?' annulé':'')+' · ':''}${E(date(f.created_at))}${manager()&&f.payment==='pending'?' · À régler':''}</small>${f.actor?`<small>${E(f.actor)}</small>`:''}${manager()&&f.note?'<small>'+E(f.note)+' · '+E(f.id.slice(0,8))+'</small>':''}${manager()&&f.buyer?`<small>${E(f.buyer)} · ${fmt(f.price_cents/100)} €</small>`:''}</div><strong class="fuel-amount${f.delta_ml>0?' gain':''}">${f.delta_ml>0?'+':'−'}${fmt(Math.abs(f.delta_ml)/1000)} L</strong></div>${f.cancellable?`<div class="row-undo"><button class="link-btn" data-action="cancelfuel:${E(f.id)}">Annuler ce plein</button></div>`:''}`).join(''):empty('Aucun mouvement enregistré.'))}
// Champ texte avec clavier décimal : un champ « number » ignore la virgule selon la langue de l'appareil
// (12,5 devenait 125) et le clavier décimal d'iOS n'a pas de signe moins, d'où le choix du sens.
const decimalField='required inputmode="decimal" autocomplete="off" maxlength="12"';
const decimal=v=>String(v??'').replace(/[\s\u00a0\u202f]/g,'').replace(',','.');
function fuelForm(kind){const aircraft=data?.aircraft||localProfile.regs.map(reg=>({reg,model:'Hors ligne'}));let isFlight=kind==='flight',purchase=kind==='purchase';return form('fuel',`<input type="hidden" name="kind" value="${kind}">${isFlight?select('Aéronef','reg',[['','Choisir un avion'],...aircraft.map(a=>[a.reg,a.reg+' · '+a.model])],''):purchase?field('Immatriculation','reg','text','','required maxlength="20"')+field('Acheteur','buyer','text','','required maxlength="100"'):''}${kind==='adjustment'?select('Sens','sign',[['+','Ajouter à la cuve'],['-','Retirer de la cuve']],'+'):''}${field('Quantité (L)','litres','text','',decimalField)}${purchase?field('Montant total (€)','price','text','',decimalField):''}${kind==='adjustment'||purchase?textarea(kind==='adjustment'?'Motif obligatoire':'Note (facultatif)','note','',kind==='adjustment'?'required maxlength="500"':'maxlength="500"'):''}${btn('Vérifier le mouvement')}`)}
function fuel(){if(wide())return fuelDesk();return back()+intro('Carburant','Registre de la cuve')+queueView()+stockCard()+section('Nouvel avitaillement',`<div class="card">${data.tank.stock_ml==null?empty('Le responsable doit initialiser le stock.'):fuelForm('flight')}</div>`)+(manager()?section('Gestion',group(row('settings','Mouvements exceptionnels','Achat, livraison et régularisation','adminfuel'))):'')+usageCards()+section('Derniers mouvements',fuelRows(data.fuel.slice(0,30)))}
function fleet(){return back()+intro('Flotte','Informations déclarées par le club')+(manager()&&!wide()?`<button class="primary action-card compose-button" data-action="admin:fleet">${I('settings')}<span class="fill">Modifier les statuts des avions</span>${I('chev')}</button>`:'')+(wide()?'<div class="planes">':'')+data.aircraft.map(a=>{const [label,cls]=fleetStatus(a);return `<div class="card plane-card">${wide()?planeArt(a):''}${cardHead('plane',a.model,'teal')}<h2 class="plane-reg">${E(a.reg)}</h2><p class="status ${cls}">${E(label)}</p>${a.note?`<p class="detail-text">${E(a.note)}</p>`:''}<small>${E(a.updated_at?'Mis à jour le '+date(a.updated_at):'Aucune mise à jour')}</small></div>`}).join('')+(wide()?'</div>':'')+`<p class="notice">Ces statuts ne constituent ni une confirmation de navigabilité, ni une réservation. Vérifie OpenFlyers et les documents réglementaires avant vol.</p>`+(wide()?'':reserve())}
function documents(){return back()+intro('Documents internes','Réservé aux personnes habilitées')+group(data.docs.length?data.docs.map(d=>demo?row('folder',d.title,d.category,'demodoc'):ext('folder',d.title,d.category+' · '+date(d.created_at,{day:'numeric',month:'short'}),url+'document/'+d.id)).join(''):empty('Aucun document disponible.'))+section('Ajouter un PDF',`<div class="card">${form('document',field('Titre','title','text','','required maxlength="140"')+field('Catégorie','category','text','','required maxlength="80"')+field('PDF (950 Ko maximum)','file','file','','required accept="application/pdf"')+btn('Publier le document'))}</div>`)}
function eventInput(value){if(!value)return '';const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).map(x=>[x.type,x.value]));return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`}
function composer(){const p=editingPost;const visibility=p?.visibility||'members';return `<div class="compose-head">${backControl('cancel-compose','Annuler',true)}</div>`+intro(p?'Modifier la publication':'Nouvelle actualité',p?'Modifie ton actualité.':'Rédige ton message puis publie-le.')+`<div class="card">${form('post','<p class="muted" data-draft role="status">Brouillon automatique sur cet appareil · 7 jours, hors photo.</p>'+field('Titre','title','text',p?.title||'','required maxlength="140" placeholder="Ex. Assemblée générale"')+textarea('Ton message','body',p?.body||'','required maxlength="10000" placeholder="Que souhaites-tu annoncer ?"')+`<fieldset class="audience"><legend>Qui peut voir cette publication ?</legend><label><input type="radio" name="visibility" value="members" ${visibility==='members'?'checked':''}><span><strong>Membres du club</strong><small>Uniquement dans l’application</small></span></label>${manager()||visibility==='public'?`<label><input type="radio" name="visibility" value="public" ${visibility==='public'?'checked':''}><span><strong>Tout le monde</strong><small>Application et site public</small></span></label>`:''}</fieldset><details class="compose-option" ${p?.event_at?'open':''}><summary>${I('calendar')}<span class="fill">${p?.event_at?'Modifier l’événement':'Ajouter un événement'}</span><span class="muted">Facultatif</span></summary><div class="option-fields">${field('Date et heure (heure de France)','event_at','datetime-local',eventInput(p?.event_at))}${field('Lieu','event_place','text',p?.event_place||'','maxlength="120" placeholder="Ex. Club-house"')}</div></details>${pollEditor(p)}<details class="compose-option" ${p?.has_photo?'open':''}><summary>${I('photo')}<span class="fill">${p?.has_photo?'Gérer la photo':'Ajouter une photo'}</span><span class="muted">Facultatif</span></summary><div class="option-fields">${p?.has_photo?`<p class="muted">La photo actuelle est conservée sans changement.</p><label class="remove-photo"><input type="checkbox" name="remove_photo"> Supprimer la photo actuelle</label>`:''}${field(p?.has_photo?'Remplacer la photo':'Photo (JPEG, PNG ou WebP)','file','file','','accept="image/jpeg,image/png,image/webp"')}</div></details>`+(p?'':notifyOption('Alerter les membres abonnés'))+btn(p?'Enregistrer les modifications':'Publier l’actualité',p?'check':'send')+'<button type="button" data-action="save-draft" class="secondary">Garder le brouillon et quitter</button>')}</div><p class="muted compose-help">${p?'Les réactions et commentaires sont conservés.':'Les membres pourront aimer et commenter ta publication.'}</p>`}

// Même texte que confidentialite.html, vérifié par un test : modifier les deux ensemble.
const privacyText=`<p class="muted">Mise à jour : 2 janvier 2027.</p><h2>Responsable du traitement</h2><p>L’<strong>Amicale des pilotes de L’Aigle Saint-Michel (APAM)</strong>, association loi 1901, représentée par son président, est responsable des données décrites ici. Adresse : Aérodrome de L’Aigle-Saint-Michel, route de Paris, 61300 Saint-Sulpice-sur-Risle. Contact : <a href="mailto:apam61@orange.fr">apam61@orange.fr</a> ou 02 33 24 21 52.</p><p>Cette politique s’inscrit dans le cadre du <strong>RGPD (UE 2016/679)</strong> et de la loi « Informatique et Libertés ». Le club ne vend pas vos données et ne prend aucune décision automatisée à votre sujet.</p><h2>Données, raisons et durées</h2><h3>Formulaire de contact</h3><ul><li><strong>Données :</strong> sujet, nom, e-mail, message et téléphone facultatif. Sans les champs marqués d’un astérisque, le club ne peut pas vous répondre.</li><li><strong>Pourquoi :</strong> répondre à votre demande (intérêt légitime du club, ou préparation de votre adhésion ou de votre vol).</li><li><strong>Durée :</strong> 12 mois après le dernier échange. La copie enregistrée dans l’application est effacée 12 mois après l’envoi, lors du nettoyage suivant.</li></ul><p>N’envoyez ni document d’identité, ni information médicale, ni code personnel par ce formulaire.</p><h3>Compte membre</h3><ul><li><strong>Données :</strong> nom, e-mail, rôle, état du compte, date de validation et identifiants de connexion. Le club n’a pas accès à votre mot de passe.</li><li><strong>Pourquoi :</strong> ouvrir et gérer votre accès (exécution de votre adhésion).</li><li><strong>Durée :</strong> pendant l’adhésion, puis suppression ou anonymisation au plus tard 12 mois après son terme. Une inscription non finalisée est effacée après 30 jours d’inactivité, lors du nettoyage suivant.</li></ul><h3>Vie du club</h3><ul><li><strong>Données :</strong> publications, photos, commentaires, réactions, votes et participations aux événements.</li><li><strong>Pourquoi :</strong> animer la vie associative (intérêt légitime du club). La diffusion publique d’une photo où une personne est reconnaissable suppose son accord.</li><li><strong>Durée :</strong> pendant l’adhésion de l’auteur, puis au plus 12 mois. Une publication supprimée dans l’application n’est plus affichée, mais reste enregistrée : écrivez au bureau pour obtenir son effacement définitif.</li></ul><h3>Carburant</h3><ul><li><strong>Données :</strong> auteur, avion, volume, date et, pour un achat, acheteur, prix et état du paiement.</li><li><strong>Pourquoi :</strong> suivre la cuve et justifier les opérations du club (intérêt légitime et obligations comptables).</li><li><strong>Durée :</strong> 10 ans pour les pièces utiles à la comptabilité.</li></ul><h3>Notifications</h3><ul><li><strong>Données :</strong> abonnement technique de votre navigateur et choix de notifications.</li><li><strong>Pourquoi :</strong> vous prévenir, uniquement avec votre consentement. Vous pouvez le retirer à tout moment dans Compte.</li><li><strong>Durée :</strong> jusqu’à la désactivation ou la fin de votre session.</li></ul><h3>Sécurité et fréquentation</h3><ul><li><strong>Données :</strong> sessions, journal des actions sensibles et empreinte technique de l’adresse IP pour limiter les tentatives de connexion.</li><li><strong>Pourquoi :</strong> protéger les comptes et le service (intérêt légitime).</li><li><strong>Durée :</strong> 30 jours au maximum pour une session ; le temps nécessaire à la protection du service pour les autres éléments.</li></ul><p>Les visites du site public sont comptées de façon agrégée, sans identifiant.</p><h2>Qui voit vos données</h2><p><strong>Le public</strong> voit uniquement les publications que le bureau choisit de rendre publiques : titre, texte, photo et informations de l’événement.</p><p><strong>Les membres connectés</strong> voient les actualités internes, le nom des auteurs, les commentaires et les personnes qui ont aimé une publication. Pour un sondage, ils voient les totaux et leur propre choix.</p><p><strong>Le bureau et les gestionnaires désignés</strong> gèrent les comptes, la flotte et le carburant selon le rôle de chacun. Ils lisent les demandes envoyées par le formulaire de contact du site, reçues par e-mail et enregistrées dans l’application. Pour une inscription non confirmée, ils peuvent consulter la date et le résultat du dernier envoi. Le président et les administrateurs voient aussi les participants aux événements à venir et l’historique des opérations. Les administrateurs voient le suivi des e-mails d’inscription. Si le président ou un administrateur est abonné aux notifications, le nom d’une personne qui demande un accès peut apparaître sur son écran verrouillé.</p><h2>Sur votre appareil</h2><p>L’application conserve un identifiant de compte et les immatriculations pour la saisie hors ligne. Les avitaillements en attente restent sur l’appareil jusqu’à leur confirmation. En cas de synchronisation incomplète, le bureau peut voir votre nom et une référence abrégée du mouvement pendant 90 jours au maximum.</p><p>Les brouillons de publication, hors photo, expirent après sept jours et sont retirés à la prochaine ouverture de session ou à la déconnexion. Utilisez un appareil personnel et vérifiez la synchronisation avant d’effacer les données.</p><h2>Prestataires et transferts</h2><p>Le club fait appel à ces services pour faire fonctionner le site :</p><ul><li><strong>Cloudflare</strong> (États-Unis) : hébergement, base de données et sécurité, dont le traitement des adresses IP. <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Sa politique</a>.</li><li><strong>Firebase Authentication, de Google</strong> (États-Unis) : connexion, vérification de l’e-mail et récupération du mot de passe. <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Sa politique</a>.</li><li><strong>Brevo</strong> (France) : e-mails de confirmation d’inscription. L’application efface son suivi après 30 jours, lors de l’envoi ou de la consultation suivante. <a href="https://www.brevo.com/fr/legal/privacypolicy/" target="_blank" rel="noopener noreferrer">Sa politique</a>.</li><li><strong>FormSubmit</strong> : transmission du formulaire de contact au club, uniquement lorsque vous l’envoyez. Ce service peut traiter vos données hors de l’Union européenne. Pour l’éviter, écrivez-nous directement par e-mail ou appelez-nous.</li><li><strong>Le service de notification de votre navigateur</strong>, si vous activez les notifications, relaie des alertes chiffrées.</li></ul><p>Pour les transferts vers les États-Unis, Cloudflare et Google déclarent adhérer au cadre de protection des données UE–États-Unis (Data Privacy Framework).</p><p>Les réservations se font séparément sur <strong>OpenFlyers</strong>, qui applique sa propre politique.</p><h2>Vos droits</h2><p>Conformément au RGPD, vous disposez des droits suivants :</p><ul><li><strong>Accès</strong> — obtenir la copie de vos données</li><li><strong>Rectification</strong> — corriger des données inexactes</li><li><strong>Effacement</strong> — supprimer vos données (sous réserve d'obligations légales)</li><li><strong>Limitation</strong> — restreindre certains traitements</li><li><strong>Opposition</strong> — refuser certains traitements</li><li><strong>Portabilité</strong> — récupérer vos données dans un format lisible</li><li><strong>Retrait du consentement</strong> — à tout moment, notamment pour les notifications et les photos</li></ul><h3>Comment exercer vos droits</h3><p>Envoyez votre demande à <a href="mailto:apam61@orange.fr">apam61@orange.fr</a>. Ne joignez pas de pièce d’identité à votre premier message. Le bureau vous indiquera si une vérification est nécessaire et vous répondra dans un délai d’un mois. Pour un élève mineur, un représentant légal peut faire la demande.</p><h2>Sécurité</h2><p>Les échanges utilisent HTTPS. Le serveur contrôle les accès à l’espace membres et aux outils de gestion selon le rôle du compte.</p><h2>Réclamation</h2><p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez introduire une réclamation auprès de la <strong>CNIL</strong> — 3 Place de Fontenoy, 75007 Paris — <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">cnil.fr</a>.</p>`;
function showPrivacy(){
 const d=document.createElement('dialog');
 d.className='dialog privacy';d.setAttribute('aria-labelledby','privacy-title');
 d.innerHTML=`<form method="dialog"><h2 id="privacy-title">Confidentialité</h2><button class="secondary" autofocus>Fermer</button></form><div class="legal">${privacyText}</div>`;
 d.addEventListener('close',()=>d.remove(),{once:true});
 document.body.append(d);d.showModal();d.scrollTop=0;
}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-privacy]'))showPrivacy()});
const office=()=>group(`<a class="row" href="tel:0233242152"><span class="symbol tone-green">${I('phone')}</span><span class="fill"><small>Téléphone</small><strong>02 33 24 21 52</strong></span>${I('chev','chev')}</a><a class="row" href="mailto:apam61@orange.fr?subject=Application%20APAM"><span class="symbol tone-blue">${I('mail')}</span><span class="fill"><small>E-mail</small><strong>apam61@orange.fr</strong></span>${I('chev','chev')}</a><div class="row"><span class="symbol tone-orange">${I('pin')}</span><span class="fill"><small>Adresse</small><strong>Aérodrome de L’Aigle Saint-Michel, route de Paris, 61300 Saint-Sulpice-sur-Risle</strong></span></div>`);
const clubContacts=()=>data.contacts.map(c=>`<div class="row contact"><span class="symbol tone-green">${I('user')}</span><div class="fill"><strong>${E(c.title)}</strong><p class="detail-text">${linked(c.detail)}</p></div></div>`).join('');
function details(){if(detail==='guide'&&publisher())return guidePage();if(detail==='guide-map'&&publisher())return guideMap();if(detail==='changes')return changes();if(detail==='push'&&pushEnabled)return alertPage();if(detail==='compose'&&(editingPost?canManagePost(editingPost):publisher()))return composer();if(detail==='fuel')return fuel();if(detail==='fleet')return fleet();if(detail==='docs'&&docsAllowed())return documents();if(detail==='contacts')return back()+intro('Contacts utiles','Bureau et responsables')+office()+(data.contacts.length?section('Responsables',group(clubContacts())):'');if(detail==='help')return back()+intro('Aide et assistance','Le bureau du club')+office()+(data.contacts.length?section('Responsables',group(clubContacts())):'')+'<p class="muted foot">Pour un souci avec l’application, précise ton téléphone et ce que tu faisais.</p>';if(detail==='privacy')return back()+intro('Confidentialité','Tes données et tes droits')+`<div class="card legal">${privacyText}</div>`;if(detail==='links')return back()+intro('Liens aéronautiques','Services externes')+group(ext('globe','Météo-France Aviation','METAR, TAF et cartes','https://aviation.meteo.fr/')+ext('globe','SIA','Cartes VAC et AIP','https://www.sia.aviation-civile.gouv.fr/')+ext('globe','SOFIA Briefing','NOTAM et plans de vol','https://sofia-briefing.aviation-civile.gouv.fr/'));if(detail.startsWith('post:')){const p=data.posts.find(x=>x.id===detail.slice(5));return back()+intro('Publication')+(p?post(p):empty('Publication introuvable.'))}if(detail==='profile')return back()+intro('Mes informations')+`<div class="card">${form('profile',nameFields(user.name)+btn('Enregistrer'))}</div><div class="section">${group(`<div class="row"><span class="fill"><small>Adresse e-mail</small><strong>${E(user.email)}</strong></span></div><div class="row"><span class="fill"><small>Rôle au club</small><strong>${E(roles[user.role])}</strong></span></div>`)}</div><div class="section">${group('<button class="row danger center" data-action="leave-club"><strong>Demander la suppression de mon compte</strong></button>')}</div>`;if(detail==='appearance')return back()+intro('Apparence')+'<div class="card themes" role="group" aria-label="Apparence">'+[['light','Clair'],['dark','Sombre'],['system','Automatique']].map(([t,l])=>`<button type="button" data-action="theme:${t}" aria-pressed="${theme()===t}"><span class="mini mini-${t}" aria-hidden="true"><i></i><i></i><i></i></span><strong>${l}</strong><span class="pick">${theme()===t?I('check'):''}</span></button>`).join('')+'</div><p class="muted foot">Automatique suit le réglage de ton téléphone.</p>';if(detail==='security')return back()+intro('Sécurité du compte','Connexion par e-mail et mot de passe')+group(row('lock','Réinitialiser mon mot de passe','Un lien arrive par e-mail','resetself')+row('logout','Déconnecter mes autres appareils','Tu restes connecté ici','close-sessions'));if(detail==='notifications')return back()+intro('Informations récentes','Les dernières communications du club')+group(data.posts.map(p=>row('news',p.title,date(p.created_at),'post:'+p.id)).join('')||empty('Aucune information.'));if(detail==='about')return back()+`<div class="about">${clubLogo()}${intro('APAM','Version '+VERSION)}</div><div class="card"><p class="detail-text">Amicale des pilotes de L’Aigle Saint-Michel. Les réservations et les comptes pilotes restent gérés dans OpenFlyers.</p></div><p class="muted foot">Application web installable · Publication ${E(RELEASE)}</p>`;if(detail==='demorole'&&demo)return back()+intro('Rôle de démonstration')+group(Object.entries(roles).map(([r,l])=>row('user',l,'','role:'+r)).join(''));return back()+empty('Page non disponible.')}
let report=null,diagnosis=null,inbox=null;
// Demandes reçues par le formulaire du site public.
const openAsks=()=>inbox?inbox.requests.filter(r=>!r.done).length:adminData?.asks||0;
function askCard(r){
 const reply='mailto:'+encodeURIComponent(r.email).replace('%40','@')+'?subject='+encodeURIComponent('Votre demande à l’APAM : '+r.subject);
 return `<article class="card ask"><div class="ask-head"><div class="fill"><h3>${E(r.name)}</h3><small>${E(date(r.created*1000,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</small></div><span class="ask-subject">${E(r.subject)}</span></div><p class="ask-text">${E(r.message)}</p>
 <p class="ask-who"><span>${E(r.email)}</span>${r.phone?`<span>${E(r.phone)}</span>`:''}</p>
 <div class="ask-actions"><a class="secondary" href="${E(reply)}">${I('mail')}Répondre</a>${/\d{6}/.test(r.phone.replace(/\D/g,''))?`<a class="secondary" href="tel:${E(r.phone.replace(/[^\d+]/g,''))}">${I('phone')}Appeler</a>`:''}${r.done?`<button class="secondary" data-action="askopen:${E(r.id)}">${I('refresh')}À traiter</button><button class="secondary danger" data-action="askdelete:${E(r.id)}">${I('trash')}Supprimer</button>`:`<button class="primary" data-action="askdone:${E(r.id)}">${I('check')}Marquer traitée</button>`}</div>${r.done?`<small>Traitée le ${E(date(r.done*1000,{day:'numeric',month:'long'}))}${r.done_by?' par '+E(r.done_by):''}</small>`:''}</article>`;
}
function asksView(){
 const list=inbox?.requests||[],todo=list.filter(r=>!r.done),done=list.filter(r=>r.done);
 return intro('Demandes','Reçues par le formulaire du site. Une copie arrive aussi par e-mail.')+
  (todo.length?`<div class="asks">${todo.map(askCard).join('')}</div>`:`<div class="card all-clear">${I('check')}<span class="fill">Aucune demande à traiter</span></div>`)+
  (done.length?section('Traitées · '+done.length,`<div class="asks">${done.map(askCard).join('')}</div>`):'')+
  `<button class="link-btn" data-action="admin:requests">${I('refresh')} Actualiser les demandes</button><p class="muted foot">Une demande est effacée après 12 mois. Réponds depuis l’adresse du club si possible.</p>`;
}
const labelMonth=m=>date(m+'-15T12:00:00Z',{month:'long',year:'numeric'});
const litres=n=>n==null?'—':fmt(n/1000)+' L';
function item(label,value,note=''){
 return `<div class="row"><span class="fill"><strong>${E(label)}</strong>${note?'<small>'+E(note)+'</small>':''}</span><strong>${E(value)}</strong></div>`;
}
function bars42(rows){
 const max=Math.max(1,...rows.map(x=>x[1]));
 return '<div class="card">'+rows.map(([title,n,label])=>`<div class="view-line"><span>${E(title)}</span><progress aria-label="${E(title)}" value="${n}" max="${max}"></progress><strong>${E(label)}</strong></div>`).join('')+'</div>';
}
function archive(){
 const months=traffic?.months||[];
 if(!months.length)return '';
 return section('Historique mensuel',bars42(months.slice(0,6).reverse().map(x=>[labelMonth(x.month),x.total,fmt(x.total)]))+
 (months.length>6?'<details class="compose-option"><summary>Mois précédents</summary>'+group(months.slice(6).map(x=>item(labelMonth(x.month),fmt(x.total))).join(''))+'</details>':'')+
 '<p class="muted">Mois avec des vues enregistrées depuis le début du comptage. Le mois en cours est partiel.</p>');
}
function changes(){
 return back()+intro('Nouveautés','APAM · '+VERSION)+'<div class="changes">'+group([
  ['1.0.0','Première version','Actualités, événements et sondages, cuve et avitaillements, flotte, réservation, contacts et notifications.']
 ].map(([v,title,copy])=>item(title,v,copy)).join(''))+'</div>';
}
function mailPanel(mail){
 if(!mail)return '';
 const labels={sending:'En cours',accepted:'Envoyé',delivered:'Remis à la messagerie',limited:'Quota atteint',unknown:'Résultat inconnu',delayed:'En attente de livraison',skipped:'Envoi annulé',refused:'Demande refusée',rejected:'Rejeté'};
 if(!mail.enabled)return section('E-mails du bureau',group(item('Confirmations',mail.unavailable?'Indisponibles':'Désactivées','Le lien de vérification est envoyé séparément.')));
 return section('E-mails du bureau',group(mail.rows.length?mail.rows.map(r=>`<div class="row"><div class="fill"><strong>${E(r.name)} · ${r.stage==='pending'?'Demande':'Activation'}</strong><small>${E(date(r.created*1000))} · ${E(labels[r.status]||'À vérifier')}</small></div>${['accepted','delayed'].includes(r.status)?`<button class="link-btn" data-action="mail:${E(r.ref)}">Vérifier</button>`:''}</div>`).join(''):empty('Aucune confirmation récente.'))+'<p class="muted">Le message peut arriver dans les indésirables.</p>');
}
function healthView(){
 const title=intro('Diagnostic','Vérifications en lecture seule')+'<button class="link-btn" data-action="admin:diagnostic">'+I('refresh')+' Vérifier à nouveau</button>';
 if(!diagnosis)return title+empty('Diagnostic disponible sur le service connecté.');
 const {tank,signals,push,posts,at}=diagnosis;
 const mismatch=tank.stock_ml!==tank.ledger;
 return title+section('Sur cet appareil',group(
  item('Application',VERSION,updateAvailable?'Une mise à jour est disponible.':'Version chargée')+
  item('Stockage local',storageIssue?'Indisponible':'Accessible')+
  item('Avitaillements en attente',storageIssue?'Inconnu':fmt(buffer.length),'Pour ton compte uniquement')+
  item('Notifications',window.Notification?({granted:'Autorisées',default:'Non demandées ou ignorées',denied:'Bloquées'})[Notification.permission]:'Indisponibles','Autorisation du navigateur uniquement')
 ))+mailPanel(diagnosis.mail)+section('Service du club',group(
  item('Base de données','Lecture réussie',date(at))+
  item('Actualités publiques',posts.n,posts.latest?'Dernière publication le '+date(posts.latest):'Aucune publication publique')+
  item('Alertes en file',push?push.queued:'—',push?push.retries+' en nouvelle tentative. Réception non vérifiable.':'Service non initialisé')+
  item('Stock théorique',litres(tank.stock_ml),'Somme du registre · '+litres(tank.ledger))
 ))+(mismatch?'<p role="alert" class="notice error">Écart de stock. Comparer le registre, les saisies en attente et le carnet avant toute correction.</p>':'')+
 section('Synchronisations à vérifier',group(signals.map(s=>item(s.name,s.ref.slice(0,8),'Dernier signal le '+date(s.seen*1000))).join('')||empty('Aucun blocage signalé au serveur.'))+
 '<p class="muted">Un téléphone hors ligne ne peut pas transmettre ses références. Avant toute ressaisie, demander au pilote de rouvrir la cuve et de synchroniser avec le même compte.</p>');
}
function reportView(){
 const title=intro('Tableau de bord','Activité du club · Heure de Paris');
 if(!report)return title+empty('Données disponibles avec le service connecté.');
 const {month,current,members,history,totals,planes,tank,threshold,guests,views}=report;
 const total=k=>totals.find(t=>t.kind===k)?.ml||0;
 const low=threshold!=null&&tank.stock_ml!=null&&tank.stock_ml<=threshold;
 const days=tank.stock_ml!=null&&tank.used>0&&tank.since&&Date.parse(tank.since)<=Date.now()-30*86400000?Math.floor(30*tank.stock_ml/tank.used):null;
 const upcoming=data.posts.filter(p=>p.event_at&&Date.parse(p.event_at)>Date.now()).sort((a,b)=>a.event_at.localeCompare(b.event_at));
 return title+`<div class="report-tools"><label>Mois du registre<input type="month" name="month" min="2000-01" max="${E(current)}" value="${E(month)}"></label><button class="secondary" data-action="print-report">${I('download')} Imprimer / PDF</button></div>`+
 section(labelMonth(month)+(month===current?' · en cours':''),`<div class="card view-totals"><div><small>Avitaillé</small><strong>${litres(-total('flight'))}</strong></div><div><small>Pleins</small><strong>${fmt(planes.reduce((s,p)=>s+p.n,0))}</strong></div><div><small>Pages vues</small><strong>${views==null?'—':fmt(views)}</strong></div></div>`)+
 '<div class="report-grid">'+section('Avitaillements par avion',planes.length?bars42(planes.map(p=>[p.reg,p.ml,litres(p.ml)])):group(empty('Aucun avitaillement enregistré.')))+
 section('Registre du mois',group(item('Stock initial',litres(tank.opening))+['flight','purchase','delivery','adjustment'].map(k=>item(fuelLabels[k],litres(total(k)))).join('')+item('Solde',litres(tank.closing))))+'</div>'+
 '<p class="muted">Les mouvements sont comptés à leur confirmation par le serveur. Un tiret indique une donnée indisponible.</p>'+
 section('Cuve aujourd’hui',(low?'<p role="alert" class="notice error">Seuil de stock atteint. Vérifier le niveau réel de la cuve.</p>':'')+group(
 item('Stock théorique',litres(tank.stock_ml),'Seuil indicatif · '+(threshold==null?'Non défini':litres(threshold)))+
 item('Couverture indicative',days==null?'—':days+' j','Moyenne des sorties des 30 derniers jours. Nécessite 30 jours de registre. Vérifier le stock physique.'))+
 `<details class="compose-option no-print"><summary><span class="fill">Modifier le seuil</span></summary>${form('threshold',field('Alerte dans le tableau de bord (L)','litres','text',threshold==null?'':fmt(threshold/1000).replace(/\s/g,''),'inputmode="decimal" autocomplete="off" maxlength="12" placeholder="Vide pour désactiver"')+btn('Enregistrer le seuil'))}</details>`)+
 section('Membres aujourd’hui',group(item('Comptes actifs',members.active)+item('À valider',members.pending))+
 bars42(history.slice().reverse().map(h=>[labelMonth(h.month),h.active,fmt(h.active)]))+'<p class="muted">Dernier relevé effectué à l’ouverture du tableau chaque mois. Les mois sans relevé sont absents.</p>')+
 section('Événements à venir',group(upcoming.map(p=>item(p.title,guests.filter(g=>g.post===p.id).length,date(p.event_at)+' · '+(guests.filter(g=>g.post===p.id).map(g=>g.name).join(', ')||'Aucune participation'))).join('')||empty('Aucun événement annoncé.')));
}
function engagement(p){
 let html='';
 if(p.event_at){
  const n=p.participants||0;
  html+=`<div class="attend"><span>${n} participant${n<2?'':'s'}</span>${Date.parse(p.event_at)>Date.now()?`<button type="button" class="secondary" data-action="attend:${E(p.id)}" aria-pressed="${!!p.attending}">${p.attending?'Annuler ma participation':'Je participe'}</button>`:'<small>Événement passé</small>'}</div>`;
 }
 const q=p.poll;
 if(q){
  const total=q.counts.reduce((a,b)=>a+b,0);
  html+=`<section class="ballot"><h3>${E(q.question)}</h3>${q.options.map((label,i)=>`<button type="button" data-action="vote:${E(p.id)}:${i}" aria-pressed="${q.mine===i}" ${q.closed?'disabled':''}><span>${q.mine===i?I('check'):''}${E(label)}</span><strong>${q.counts[i]}</strong><progress value="${q.counts[i]}" max="${total||1}" aria-label="${E(label)}"></progress></button>`).join('')}
  <small>${total} vote${total<2?'':'s'} · ${q.closed?'Sondage clos':'Un choix, modifiable'}</small>
  ${manager()&&!q.closed?`<button class="link-btn" data-action="closepoll:${E(p.id)}">Clore le sondage</button>`:''}</section>`;
 }
 return html;
}
function pollEditor(p){
 if(p)return p.poll?'<p class="muted">Le sondage et ses réponses sont conservés.</p>':'';
 return `<details class="compose-option"><summary>${I('chart')}<span class="fill">Ajouter un sondage</span><span class="muted">Facultatif</span></summary><div class="option-fields">
 ${field('Question','question','text','','maxlength="180"')}${[1,2,3,4,5].map(i=>field('Choix '+i,'choice'+i,'text','','maxlength="80"')).join('')}
 <small>Deux à cinq choix. Les réponses restent dans l’espace membres. La question et les choix sont définitifs après publication.</small></div></details>`;
}
const draftKey=()=> 'apam:compose:v1:'+user.uid+':'+(editingPost?.id||'new');
function pruneDrafts(logout=false){
 try{
  for(let i=localStorage.length-1;i>=0;i--){
   const key=localStorage.key(i);
   if(!key?.startsWith('apam:compose:v1:'))continue;
   if((logout&&key.startsWith('apam:compose:v1:'+user.uid+':'))||Date.now()-JSON.parse(localStorage.getItem(key)).at>7*86400000)localStorage.removeItem(key);
  }
 }catch{}
}
function discardDraft(){try{localStorage.removeItem(draftKey())}catch{}}
function saveDraft(f){
 if(!user||!f||f.dataset.form!=='post')return;
 const note=f.querySelector('[data-draft]');
 try{
  const fields={};
  for(const [key,value] of new FormData(f))if(typeof value==='string'&&!['notify','remove_photo'].includes(key))fields[key]=value;
  const id=f.dataset.postId||(f.dataset.postId=editingPost?.id||newId());
  localStorage.setItem(draftKey(),JSON.stringify({fields,id,at:Date.now(),photo:!!f.elements.file?.files?.length}));
  note.textContent='Brouillon enregistré sur cet appareil.'+(f.elements.file?.files?.length?' Photo à joindre de nouveau après fermeture.':'');
  return true;
 }catch{note.textContent='Stockage indisponible. Copie le texte avant de quitter.';return false}
}
function restoreDraft(){
 const f=app.querySelector('form[data-form=post]');
 if(!f||!user)return;
 try{
  const draft=JSON.parse(localStorage.getItem(draftKey()));
  if(!draft?.fields)return;
  if(Date.now()-draft.at>7*86400000){discardDraft();return}
  for(const [k,value] of Object.entries(draft.fields)){
   const input=f.elements.namedItem(k);
   if(!input||typeof value!=='string'||k==='file')continue;
   input.value=value;
   if(value&&input.closest?.('details'))input.closest('details').open=true;
  }
  f.dataset.postId=draft.id;f.dataset.dirty='yes';
  f.querySelector('[data-draft]').textContent='Brouillon restauré. Vérifie le contenu et sa visibilité.'+(draft.photo?' Joins de nouveau la photo.':'');
 }catch{}
}
async function respond(a){
 const [kind,id,choice]=a.split(':');
 const p=data.posts.find(p=>p.id===id);
 if(!p)return;
 const body=kind==='attend'?{post:id,kind:'event',join:!p.attending,event_at:p.event_at}:kind==='vote'?{post:id,kind:'poll',choice:Number(choice)}:{post:id,kind:'close'};
 if(demo)throw Error('Disponible dans APAM Test.');
 const comment=app.querySelector('[name=body]')?.value;
 await api('answer',body);
 await load();
 if(comment&&app.querySelector('[name=body]'))app.querySelector('[name=body]').value=comment;
 toast(offline?'Réponse reçue. Actualise le fil.':kind==='attend'?(body.join?'Participation confirmée.':'Participation annulée.'):kind==='vote'?'Vote enregistré.':'Sondage clos.','success');
}

let traffic=null;
function dashboard(){
 const title=intro('Statistiques du site','Pages vues · Heure de Paris')+'<button class="link-btn" data-action="admin:traffic">'+I('refresh')+' Actualiser</button>';
 const {days=[],rows=[]}=traffic||{};
 if(!rows.length)return title+archive()+empty('Aucune page vue enregistrée ces 30 derniers jours.');
 const labels={index:'Accueil',activite:'Le club',tarifs:'Tarifs',contact:'Contact','devenir-pilote':'Devenir pilote',install:'Installation',cookies:'Cookies',confidentialite:'Confidentialité',cgu:'Conditions générales','mentions-legales':'Mentions légales'};
 const byPage=new Map(),byDay=new Map(days.map(day=>[day,0]));
 for(const {day,page,views} of rows){
  if(!byDay.has(day))continue;
  byDay.set(day,byDay.get(day)+views);byPage.set(page,(byPage.get(page)||0)+views);
 }
 const counts=[...byDay.values()],sum=n=>counts.slice(-n).reduce((a,b)=>a+b,0);
 return title+`<div class="card">${cardHead('globe','Pages vues','purple')}<div class="reading"><div class="number" data-views>${fmt(sum(30))}</div></div><small data-views-note>30 derniers jours</small><div class="chart" data-chart="views"></div></div><div class="stats tiles">${[[1,'Aujourd’hui'],[7,'7 jours']].map(([n,label])=>`<div class="stat"><span class="tile-name">${label}</span><span class="number">${fmt(sum(n))}</span><small>pages vues</small></div>`).join('')}</div>`+
 section('Pages les plus vues · 30 jours',group([...byPage].sort((a,b)=>b[1]-a[1]).map(([page,n])=>`<div class="row"><span class="fill">${E(labels[page]||page)}</span><strong>${fmt(n)}</strong></div>`).join('')))+
 archive()+'<p class="muted">Chaque chargement du site public peut compter une vue, y compris une actualisation. Les vues ne correspondent pas à des visiteurs uniques. L’espace membres est exclu.</p>';
}

const auditLabels={'fuel.add':'Mouvement de carburant','fuel.cancel':'Plein annulé','fuel.settle':'Achat réglé','fleet.update':'Statut d’un avion','fleet.correct':'Correction de la flotte','comment.hide':'Commentaire masqué','post.create':'Publication créée','post.update':'Publication modifiée','post.hide':'Publication supprimée','document.create':'Document ajouté','document.hide':'Document masqué','member.update':'Droits modifiés','member.approved':'Inscription validée','member.migration':'Ancien membre reconnu','member.verified':'E-mail vérifié','member.temporary':'Identité confirmée par le bureau','member.delete-request':'Suppression de compte demandée','profile.name':'Nom modifié','settings.update':'Paramètres modifiés','stock.threshold':'Seuil de la cuve','request.done':'Demande du site traitée','request.reopen':'Demande du site rouverte','request.delete':'Demande du site supprimée','admin.bootstrap':'Premier administrateur'};
const adminSections={overview:['Vue d’ensemble','home'],members:['Membres','users'],requests:['Demandes','mail'],posts:['Publications','news'],fuel:['Carburant','fuel'],fleet:['Flotte','plane'],docs:['Documents','folder'],settings:['Paramètres','settings'],report:['Tableau de bord','home'],diagnostic:['Diagnostic','shield'],traffic:['Statistiques','globe'],audit:['Historique','clock']};
const skeleton=n=>'<div class="skeleton" role="status" aria-label="Chargement">'+'<i></i>'.repeat(n)+'</div>';
const stateLabels={pending:'En attente de validation',active:'Actif',suspended:'Suspendu'};
const canEditMember=m=>m.uid!==user.uid&&(grants[user.role]||[]).includes(m.role);
function memberForm(m){
 return form('member',`<input type="hidden" name="uid" value="${E(m.uid)}">`+select('Rôle','role',Object.entries(roles).filter(([r])=>(grants[user.role]||[]).includes(r)),m.role)+select('Accès','state',[['pending','En attente'],['active','Actif'],['suspended','Suspendu']],m.state)+btn('Enregistrer les modifications')).replaceAll('f-role','f-role-'+E(m.uid)).replaceAll('f-state','f-state-'+E(m.uid));
}
function memberCard(m){
 const edit=canEditMember(m),head=`<span class="avatar">${E(initials(m.name))}</span><div class="member-info"><strong class="member-name">${E(m.name)}</strong><span class="member-email">${E(m.email)}</span><div class="member-meta"><span class="member-role">${E(roles[m.role])}</span><span class="member-state state-${E(m.state)}">${E(stateLabels[m.state])}</span>${m.leaving?'<span class="member-state state-pending">Suppression demandée</span>':''}</div></div>`;
 // Le formulaire n'est créé qu'à l'ouverture : la liste reste légère avec beaucoup de membres.
 return `<div class="member-card">${edit?`<details data-member="${E(m.uid)}"><summary class="member-head">${head}${I('chev','chev')}</summary></details>`:`<div class="member-head">${head}</div>`}${edit&&m.state==='pending'?`<button class="primary" data-action="approve:${E(m.uid)}">${I('check')}<span class="fill">Valider l’inscription</span></button>`:''}</div>`;
}
app.addEventListener('toggle',e=>{
 const box=e.target,m=box.dataset?.member&&box.open&&!box.querySelector('form')&&adminData?.members.find(x=>x.uid===box.dataset.member);
 if(m)box.insertAdjacentHTML('beforeend',memberForm(m));
},true);
const plain=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
app.addEventListener('input',e=>{
 if(!e.target.matches?.('[data-search]'))return;
 const words=plain(e.target.value).split(/\s+/).filter(Boolean);let found=0;
 for(const card of app.querySelectorAll('.member-card')){
  const text=plain((card.querySelector('.member-name')?.textContent||'')+' '+(card.querySelector('.member-email')?.textContent||''));
  card.hidden=!words.every(w=>text.includes(w));found+=!card.hidden;
 }
 for(const box of app.querySelectorAll('.admin-main .section'))box.hidden=words.length>0&&!box.querySelector('.member-card:not([hidden])');
 app.querySelector('.no-match').hidden=found>0;
});
function admin(){let content='';const members=adminData?.members||[],waiting=adminData?.waiting||[];
if(adminTab==='overview'){const pending=members.filter(m=>m.state==='pending').length;const leaving=members.filter(m=>m.leaving).length;const purchases=(data.outstanding??data.fuel.filter(f=>f.payment==='pending')).length;const asks=openAsks();const todo=(asks?row('mail','Demandes du site','Lire et répondre','admin:requests',`<b class="count">${asks}</b>`):'')+(pending?row('users','Inscriptions à valider','Ouvrir la liste des membres','admin:members',`<b class="count">${pending}</b>`):'')+(waiting.length?row('send','E-mails à confirmer','Le membre doit ouvrir son lien','admin:members',`<b class="count quiet">${waiting.length}</b>`):'')+(leaving?row('user','Suppressions de compte','Demandées par les membres','admin:members',`<b class="count">${leaving}</b>`):'')+(purchases?row('fuel','Achats à régler','Carburant acheté hors club','admin:fuel',`<b class="count">${purchases}</b>`):'');
 content=intro('Gestion du club')+(!adminData&&adminWait?skeleton(1):todo?section('À traiter',group(todo)):adminData?`<div class="card all-clear">${I('check')}<span class="fill">Rien à traiter${adminData.waiting===null?'. Suivi des e-mails indisponible.':''}</span></div>`:'')+section('Actions',manageTiles())+section('Contenus',group(row('plus','Publier une actualité','Message, événement ou sondage','compose')+row('news','Publications','Consulter et modérer','admin:posts')+row('folder','Documents internes','Ajouter ou masquer un PDF','admin:docs')+(isOfficer()?row('settings','Coordonnées et paramètres','Contacts du bureau et données du site','admin:settings'):'')))+(isOfficer()?section('Suivi',group(row('home','Tableau de bord','Rapport mensuel, cuve et participations','admin:report')+row('globe','Statistiques du site','Pages vues et tendances','admin:traffic')+row('clock','Historique','100 dernières opérations','admin:audit')+(isTechnical()?row('shield','Diagnostic','Service et synchronisation','admin:diagnostic'):''))):'')}
else if(adminNeeds[adminTab]&&!adminNeeds[adminTab]()&&(adminWait===adminTab||adminFail))content=intro(adminSections[adminTab][0])+(adminFail?`<p class="notice error" role="alert">${E(adminFail)}</p><button class="primary" data-action="admin:${adminTab}">${I('refresh')} Réessayer</button>`:skeleton(3));
else if(adminTab==='report'&&isOfficer())content=reportView();
else if(adminTab==='diagnostic')content=healthView();
else if(adminTab==='traffic')content=dashboard();
else if(adminTab==='requests')content=asksView();
else if(adminTab==='members'){const pending=members.filter(m=>m.state==='pending'),others=members.filter(m=>m.state!=='pending');const unverified=adminData?.waiting===null?'<p role="alert">Suivi des e-mails indisponible. Actualise la liste.</p>':waiting.length?section('E-mail à confirmer',group(waiting.map(m=>`<div class="member-card"><div class="member-info"><strong class="member-name">${E(m.name||'Nom non renseigné')}</strong><span class="member-email">${E(m.email)}</span><small>${mailOutcome(m)}</small></div></div>`).join(''))+'<p class="muted">Coordonnées déclarées, sans accès. Après vérification du lien, demande au membre de se connecter puis actualise la liste.</p>'):'';
 content=intro('Membres','Inscriptions et droits d’accès')+(members.length>8?`<label class="search">${I('search')}<input type="search" data-search aria-label="Rechercher un membre" placeholder="Rechercher" autocomplete="off" enterkeyhint="search"></label><p class="muted no-match" role="status" hidden>Aucun membre trouvé.</p>`:'')+unverified+section('Inscriptions à valider',group(pending.map(memberCard).join('')||empty('Aucune inscription en attente.')))+section('Membres du club · '+others.length,group(others.map(memberCard).join('')||empty('Aucun membre.')))+`<button class="link-btn" data-action="admin:members">${I('refresh')} Actualiser la liste</button>`}
else if(adminTab==='posts'){content=intro('Publications','Modération du fil d’actualités')+`<button class="primary action-card compose-button" data-action="compose">${I('plus')}<span class="fill">Publier une actualité</span>${I('chev')}</button>`+section('Publications existantes',group(data.posts.map(p=>row('news',p.title,p.visibility==='public'?'Public':'Membres','post:'+p.id,`<span class="row-meta status">${p.likes} J’aime</span>`)).join('')||empty('Aucune publication.')))}
else if(adminTab==='fuel'&&wide())content=adminFuelDesk();
else if(adminTab==='fuel'){content=intro('Carburant','Registre et mouvements exceptionnels')+stockCard()+section('Nouveau mouvement',`<div class="card"><div class="seg">${['purchase','delivery','adjustment'].map(k=>`<button class="${fuelKind===k?'active':''}" data-action="kind:${k}">${E(fuelLabels[k])}</button>`).join('')}</div>${fuelForm(fuelKind==='flight'?'purchase':fuelKind)}</div>`)+section('Achats à régler',group((data.outstanding??data.fuel.filter(f=>f.payment==='pending')).map(f=>`<div class="row row-action"><div class="fill"><strong>${E(f.buyer)} · ${E(f.reg)}</strong><small>${fmt(-f.delta_ml/1000)} L · ${fmt(f.price_cents/100)} €</small></div><button class="secondary" data-action="settle:${E(f.id)}">Marquer réglé</button></div>`).join('')||empty('Aucun achat en attente.')))+section('Derniers mouvements',fuelRows(data.fuel))+`<button class="secondary section" data-action="exportfuel">${I('download')} Exporter les mouvements affichés (CSV)</button>`}
else if(adminTab==='fleet'){content=intro('Flotte','Mise à jour des indisponibilités déclarées')+(wide()?'<div class="planes">':'')+data.aircraft.map(a=>`<details class="card plane-card plane-edit"><summary>${wide()?planeArt(a):''}${cardHead('plane',a.model,'teal','<span class="edit-hint">Modifier</span>')}<strong class="plane-reg">${E(a.reg)}</strong><span class="status ${fleetStatus(a)[1]}">${E(fleetStatus(a)[0])}</span>${a.note?`<small>${E(a.note)}</small>`:''}</summary><div class="section">${form('fleet',`<input type="hidden" name="reg" value="${E(a.reg)}">`+select('Statut','status',[['unknown','Non renseigné'],['clear','Aucune indisponibilité signalée'],['unavailable','Indisponible']],a.status)+textarea('Motif / note','note',a.note,'maxlength="500"')+notifyOption('Alerter les abonnés si le statut change')+btn('Mettre à jour')).replaceAll('f-status','f-status-'+a.reg).replaceAll('f-note','f-note-'+a.reg)}</div></details>`).join('')+(wide()?'</div>':'')}
else if(adminTab==='docs'){content=intro('Documents','Espace interne restreint')+group(data.docs.map(d=>`<div class="row row-action"><span class="symbol">${I('folder')}</span><div class="fill"><strong>${E(d.title)}</strong><small>${E(d.category)}</small></div><button class="secondary danger" data-action="hidedoc:${E(d.id)}">Masquer</button></div>`).join('')||empty('Aucun document.'))+section('Ajouter',`<div class="card">${form('document',field('Titre','title','text','','required maxlength="140"')+field('Catégorie','category','text','','required maxlength="80"')+field('PDF (950 Ko maximum)','file','file','','required accept="application/pdf"')+btn('Publier'))}</div>`)}
else if(adminTab==='settings'){content=intro('Paramètres','Coordonnées et informations du site')+section('Contacts utiles',`<div class="card">${form('contacts',textarea('Une ligne par contact : intitulé | coordonnées','contacts',data.contacts.map(c=>c.title+' | '+c.detail).join('\n'),'rows="6"')+btn('Enregistrer les contacts'))}</div>`)+section('Brouillons du bureau',`<div class="card"><p class="notice">Ces textes sont réservés au président et aux administrateurs. Ils ne modifient pas le site public.</p>${form('site',textarea('Contact','contact',adminData?.site?.contact||'','maxlength="500"')+textarea('Tarifs','tarifs',adminData?.site?.tarifs||'','maxlength="3000"')+btn('Enregistrer'))}</div>`)}
else{content=intro('Historique','100 dernières opérations administratives')+group((adminData?.audit||[]).map(a=>`<div class="row"><span class="symbol">${I('clock')}</span><div class="fill"><strong>${E(auditLabels[a.action]||a.action)}</strong><small>${E(a.actor)} · ${E(date(a.created_at))}</small><small>${E(a.target)} ${E(a.detail||'')}</small></div></div>`).join('')||empty('Aucune opération.'))}
return `<div class="admin-shell"><aside class="admin-menu" aria-label="Administration"><div class="admin-brand">${clubLogo()}<span>Administration</span></div><button data-action="exit-admin">${I('back')} Espace membres</button>${Object.entries(adminSections).filter(([k])=>adminAllowed(k)).map(([k,[l,i]])=>`<button data-action="admin:${k}" class="${k===adminTab?'active':''}" ${k===adminTab?'aria-current="page"':''}>${I(i)} ${E(l)}</button>`).join('')}</aside><main class="admin-main" id="main" data-tab="${E(adminTab)}"><div class="admin-mobile-nav">${backControl(adminTab==='overview'?'exit-admin':'admin:overview',adminTab==='overview'?'Retour · Compte':'Retour · Gestion du club')}</div>${content}</main></div>`}
function theme(){try{const t=localStorage.getItem('apam-v4-theme');return ['system','light','dark'].includes(t)?t:'light'}catch{return 'light'}}
const systemDark=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
function updateThemeColor(t){const dark=t==='dark'||(t==='system'&&systemDark?.matches);document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#000000':'#F2F2F7')}
function applyTheme(t){document.documentElement.dataset.theme=t;updateThemeColor(t);try{localStorage.setItem('apam-v4-theme',t)}catch{}}
applyTheme(theme());systemDark?.addEventListener?.('change',()=>updateThemeColor(theme()));
// Short touch feedback when supported by the browser; no dependency on a
// native haptics API (iOS standalone web apps don't expose one).
app.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!busy&&e.target.closest('button,a.row,a.primary,summary')){try{navigator.vibrate?.(8)}catch{}}});
function verificationMode(mode,result){
 if(!['register','resend'].includes(mode)||result.alreadyVerified)return 'login';
 return result.verificationSent===true?'verify':'verifyFailed';
}
let draftName='',resendUntil=0,resendEmail='',resendTimer;
function rememberDelay(result){
 if(!Number.isInteger(result.retryAfter)||result.retryAfter<=0)return;
 resendUntil=Date.now()+result.retryAfter*1000;
 resendEmail=loginEmail.toLowerCase();
}
function resumeAuth(e){
 if(e.code==='verify_required'){
  rememberDelay(e);
  loginMode=e.verificationSent?'verify':'verifyFailed';
  authNotice=e.verificationSent?e.message:'';
  error=e.verificationSent?'':e.message;
  return true;
 }
 if((!e.status||e.status===503)&&['register','resend'].includes(loginMode)){
  loginMode='login';
  error='Réponse non reçue. Vérifie tes e-mails puis essaie de te connecter avec les mêmes identifiants avant de refaire une demande.';
  return true;
 }
 return false;
}
function updateResend(){
 clearTimeout(resendTimer);
 const button=app.querySelector('[data-action="login:resend"][data-wait]');
 if(!button)return;
 const left=resendEmail===loginEmail.toLowerCase()?Math.ceil((resendUntil-Date.now())/1000):0;
 button.disabled=left>0;
 button.textContent=left>0?'Renvoi possible dans '+left+' s':'Renvoyer le lien';
 if(left>0)resendTimer=setTimeout(updateResend,1000);
}
function mailOutcome(m){
 const label={accepted:'E-mail envoyé · réception non confirmée',limited:'Trop d’envois, à réessayer plus tard',refused:'Envoi refusé',unconfirmed:'Envoi non confirmé',unexpected_response:'Réponse non confirmée',token:'Envoi non lancé'}[m.outcome]||'Aucun résultat disponible';
 return E(label+(m.attempted?' · '+date(m.attempted*1000):''));
}
const steps=list=>'<ol class="steps">'+list.map(([state,title,note],i)=>`<li class="${state}"><i aria-hidden="true">${state==='done'?I('check'):i+1}</i><span><strong>${E(title)}</strong><small>${E(note)}</small></span></li>`).join('')+'</ol>';
const joinSteps=at=>steps([['Crée ton compte','Avec ton e-mail personnel'],['Ouvre le lien reçu par e-mail','Regarde aussi dans les spams'],['Reconnecte-toi','Ta demande part alors au bureau'],['Le bureau valide ton accès','Tu peux ensuite utiliser l’application']].map((x,i)=>[i<at?'done':i===at?'now':'',...x]));
function login(){
 const isRegister=loginMode==='register',isReset=loginMode==='reset',isResend=loginMode==='resend',isFailed=loginMode==='verifyFailed',isVerify=loginMode==='verify',isLogin=loginMode==='login';
 const title=isRegister?'Créer mon compte':isReset?'Mot de passe oublié':isResend?'Renvoyer le lien':isFailed?'Vérification en attente':isVerify?'Vérifie tes e-mails':'Bienvenue à bord';
 const subtitle=pilot?'Accès administrateur · Vérification':isRegister?'Ton nouvel accès à l’APAM':isVerify||isFailed?'Après le lien, reviens te connecter pour transmettre ta demande au bureau.':'Espace membres · APAM';
 const notice=error?`<p class="notice error" role="alert">${E(error)}</p>`:authNotice?`<p class="notice" role="status">${E(authNotice)}</p>`:'';
 const transition=!pilot&&isLogin?`<section class="login-transition"><h2>Première visite ?</h2><div class="group">${row('user','Créer mon nouvel accès','Même si tu es déjà membre du club','login:register')}</div><p class="muted">Si ton compte existe déjà, connecte-toi pour connaître son état.</p></section>`:'';
 const help='<a class="link-btn" href="mailto:apam61@orange.fr?subject=Inscription%20APAM">Besoin d’aide ? Contacter le bureau</a>';
 const secret=field('Mot de passe','password','password','','required maxlength="128" '+(isRegister?'minlength="12" autocomplete="new-password" aria-describedby="password-rule"':'autocomplete="current-password"')).replace(/<\/div>$/,`<button type="button" class="reveal" data-reveal aria-label="Afficher le mot de passe" aria-pressed="false">${I('eye')}</button></div>`);
 const credentials=isFailed?`<div class="verification-card"><p class="mail-to"><span>Adresse à vérifier</span><strong>${E(loginEmail)}</strong></p><p class="muted">Vérifie aussi tes spams. Si tu as déjà confirmé ton adresse, reconnecte-toi sans recréer de compte.</p><button class="primary" data-wait data-action="login:resend">Renvoyer le lien</button></div>`:isVerify?`<div class="verification-card"><p class="mail-to"><span>Cherche « APAM » dans la boîte</span><strong>${E(loginEmail)}</strong></p>${joinSteps(1)}<button class="primary" data-action="login:login">Me connecter après vérification</button><button class="link-btn" data-wait data-action="login:resend">Renvoyer le lien</button><p class="muted">Rien après 5 minutes, même dans les spams ? Demande un seul renvoi. Si le problème persiste, contacte le bureau sans recréer de compte.</p></div>`:form('auth',`<div class="cells">${isRegister?nameFields(draftName,true):''}${field('Adresse e-mail','email','email',loginEmail,'required autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="254"')}${isReset?'':secret}</div>${isRegister?`<p class="muted password-rule" id="password-rule">${I('check')}<span>12 caractères minimum</span></p>`:''}<button type="submit" class="primary"><span class="fill">${isRegister?'Créer mon compte':isReset?'Envoyer le lien':isResend?'Demander un nouveau lien':'Se connecter'}</span></button>`);
 return `<main class="login" data-mode="${loginMode}">${isLogin?'':`<div class="login-back">${backControl('login:login','Retour à la connexion')}</div>`}<div class="login-head">${isVerify||isFailed?`<span class="login-mark">${I('mail')}</span>`:clubLogo()}${intro(title,subtitle)}</div>${notice}${isResend?'<p class="muted login-note">Saisis ton mot de passe APAM actuel pour demander le lien. Si ton adresse est déjà vérifiée, nous vérifierons ton inscription.</p>':isReset?'<p class="muted login-note">Nous t’envoyons un lien pour choisir un nouveau mot de passe.</p>':''}${credentials}${isLogin?'<div class="login-help"><button class="link-btn" data-action="login:reset">Mot de passe oublié ?</button><button class="link-btn" data-action="login:resend">Renvoyer la vérification e-mail</button></div>':''}${isRegister?'<section class="login-transition"><h2>Comment ça marche</h2><div class="card">'+joinSteps(0)+'</div></section>':''}${transition}${isVerify||isFailed||isResend?help:''}${isRegister?'<p class="muted login-privacy">En créant ton compte, tu communiques tes coordonnées au club pour gérer ton accès. <button type="button" class="inline-link" data-privacy>Confidentialité</button></p>':''}<div class="login-footer">${isLogin?installLink():''}<button class="link-btn" data-action="update">Vérifier les mises à jour · ${VERSION}</button></div></main>`
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-reveal]');
 if(!b)return;
 const input=b.parentElement.querySelector('input'),show=input.type==='password';
 input.type=show?'text':'password';
 b.innerHTML=I(show?'eyeoff':'eye');b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Masquer le mot de passe':'Afficher le mot de passe');
});
// Repasser en champ masqué avant l'envoi, pour les gestionnaires de mots de passe.
app.addEventListener('submit',e=>{const b=e.target.querySelector?.('[data-reveal][aria-pressed=true]');if(b)b.click()},true);
app.addEventListener('input',e=>{if(e.target.name==='password')app.querySelector('.password-rule')?.classList.toggle('ok',e.target.value.length>=12)});
let readingPositions=Object.create(null);
function leaveAdminHash(){if(['#admin','#members'].includes(location.hash)){history.replaceState(history.state,'',location.pathname+location.search);knownHash=''}}
function navigate(next){
 const here=tab,leftGuide=detail.startsWith('guide');
 if(!detail)readingPositions[here]=window.scrollY;
 leaveAdminHash();
 if(next===here&&!detail){
  app.querySelector('.queued-tab')?.classList.remove('queued-tab');
  void refresh();
  window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  return;
 }
 // Un guide pas encore proposé (application ouverte depuis une alerte, par exemple) l'est au retour sur un onglet.
 setTimeout(()=>{if(!offerGuide()&&leftGuide)void offerPush()},900);
 const direction=detail&&next===here?'return':Object.keys(nav).indexOf(next)>Object.keys(nav).indexOf(here)?'forward':'return';
 tab=next;detail='';expanded='';requestId=null;
 render(true);
 app.querySelector('main')?.classList.add(direction);
 window.scrollTo(0,readingPositions[next]||0);
 if(next==='news'||next==='home')freshen();
 if(next==='account')void previewAdmin();
}
function render(scroll=false){
 const held=!scroll&&document.activeElement?.closest?.('#app [data-action]')?.dataset.action;
 draw(scroll);
 const heading=app.querySelector('h1');
 document.title=(user&&heading?.textContent&&(tab!=='home'||detail)?heading.textContent+' · ':'')+(demo?'APAM démonstration':'APAM');
 if(scroll&&user&&heading){heading.tabIndex=-1;heading.focus?.({preventScroll:true})}
 else if(held)[...app.querySelectorAll('[data-action]')].find(el=>el.dataset.action===held)?.focus?.({preventScroll:true});
 syncHistory();
}
// Bouton Retour d'Android et balayage iOS : une entrée d'historique par niveau d'écran.
const depth=()=>!user||user.state!=='active'||!data?0:Number(tab!=='home')+Number(Boolean(detail))+Number(detail==='admin'&&adminTab!=='overview');
let moving=false,knownHash='';
function syncHistory(){
 const h=window.history;
 if(!h?.pushState||demo||moving)return;
 const now=h.state?.apam||0,want=depth();
 if(want<now){moving=true;h.go(want-now)}
 else for(let i=now+1;i<=want;i++)h.pushState({apam:i},'');
}
function goBack(){
 const to=window.history.state?.apam||0,open=document.querySelector('dialog[open]');
 if(open)open.dispatchEvent(new Event('cancel',{cancelable:true}))&&open.close('no');
 else if(!busy&&to<depth()){
  const control=detail?app.querySelector('.back[data-action]')||app.querySelector(`.tabbar [data-action=${tab}]`):app.querySelector('.tabbar [data-action=home]');
  moving=true;control?.click();moving=false;
 }
 // Écran conservé (saisie à confirmer, chargement) : revenir sur son entrée.
 if(depth()>to){moving=true;window.history.go(depth()-to)}
}
// iOS peut perdre le message envoyé à une application endormie : la destination est aussi
// déposée dans un cache local, lue au réveil puis effacée.
async function takeTarget(hash=''){
 try{
  const box=await caches.open('apam-target'),saved=await box.match('/target');
  if(saved){await box.delete('/target');const [to,at]=(await saved.text()).split('|');if(!hash&&Date.now()-Number(at)<120000)hash=to}
 }catch{}
 if(hash)openTarget(hash);
}
function openTarget(hash){
 if(busy){target=hash;return}
 if(!user||user.state!=='active'||!data)return;
 if(editing()){void refresh();return toast('Du nouveau dans l’application. Termine ta saisie pour le voir.')}
 if(hash==='#members'&&manager()){tab='account';return void openAdmin('members')}
 if(hash==='#notifications'&&pushEnabled){tab='account';return void task(openPush)}
 if(!['#news','#fleet'].includes(hash))return;
 detail=hash==='#fleet'?'fleet':'';tab=hash==='#fleet'?'club':'news';expanded='';render(true);void refresh();
}
// La pastille de verre glisse depuis l'onglet précédent, l'écran étant redessiné à chaque changement.
let lensAt=-1;
function moveLens(){
 const lens=app.querySelector('.tab-lens'),to=Object.keys(nav).indexOf(tab);
 if(!lens?.style)return;
 const from=lensAt<0?to:lensAt;lensAt=to;
 lens.style.setProperty('--i',from);
 if(from===to)return;
 void lens.offsetWidth;
 lens.classList.add('moving');lens.style.setProperty('--i',to);
}
// Les photos ne sont jamais mises en cache par le navigateur (données du club). Les éléments déjà
// chargés sont réutilisés d'un écran à l'autre : ni nouveau téléchargement, ni saut de page.
const photos=new Map();let photosAt=Date.now();let shownMode='login';
const postImages=()=>[...(app.querySelectorAll?.('.post img')||[])].filter(x=>x.tagName==='IMG');
function keepPhotos(){
 if(Date.now()-photosAt>1800000){photos.clear();photosAt=Date.now()}
 for(const img of postImages())if(img.complete&&img.naturalWidth)photos.set(img.getAttribute('src'),img);
}
function reusePhotos(){
 for(const img of postImages()){const kept=photos.get(img.getAttribute('src'));if(kept&&kept!==img){kept.classList.add('ready');img.replaceWith(kept)}}
}
app.addEventListener('load',e=>{if(e.target.matches?.('.post img'))e.target.classList.add('ready')},true);
const tabbar=admin=>`<nav class="tabbar${detail==='compose'?' hidden':''}${admin?' admin-dock':''}" aria-label="Navigation principale"><div class="desktop-brand">${clubLogo()}<div>APAM<small>Espace membres</small></div></div><div class="tabbar-glass" data-selected="${tab}"><i class="tab-lens" aria-hidden="true"></i>${Object.entries(nav).map(([k,[l,i]])=>`<button type="button" data-action="${k}" class="${k===tab?'active':''}" ${k===tab?'aria-current="page"':''}><span class="nav-icon">${I(i)}</span><span>${l}</span></button>`).join('')}</div></nav>`;
function draw(scroll){undrawn=false;const y=window.scrollY,sideAt=app.querySelector('.side nav')?.scrollTop||0;keepPhotos();if(!user){app.innerHTML=frontDoor(offline&&localProfile?localFlight():login());updateResend();if(shownMode!==loginMode){shownMode=loginMode;window.scrollTo(0,0)}return}if(user.state!=='active'){app.innerHTML=frontDoor(`<main class="login"><div class="login-head"><span class="login-mark wait">${I('clock')}</span>${intro('Compte en attente','Le bureau doit activer ton accès.')}</div><div class="card">${joinSteps(3)}</div><p class="muted login-note">Adresse vérifiée. Ta demande est enregistrée et visible du bureau. Après validation, reconnecte-toi pour ouvrir ton espace. Inutile de demander un autre lien.</p><button class="primary" data-action="reload">${I('refresh')} Vérifier mon accès</button><button class="secondary" data-action="logout">Se déconnecter</button><div class="login-footer">${installLink()}</div></main>`);return}if(!data){app.innerHTML=`<main class="login">${intro('Connexion au club','Les données ne sont pas disponibles.')}<p class="notice error">${E(error||'Vérifie ta connexion.')}</p><button class="primary" data-action="reload">${I('refresh')} Réessayer</button><button class="secondary" data-action="logout">Se déconnecter</button></main>`;return}const inAdmin=detail==='admin'&&manager();app.innerHTML=`<a class="skip" href="#main">Aller au contenu</a>${demo?'<div class="demo-tag">Démonstration locale · Aucune donnée réelle</div>':''}<div class="shell${inAdmin?' admin-mode':''}${wide()?' desk':''}">${wide()?side():''}${pilot?'<div class="offline" role="status">Vérification administrateur · Lecture seule</div>':''}${offline?'<div class="offline" role="status">Hors ligne · Stock non actualisé. Seuls les avitaillements sont enregistrés sur cet appareil.</div>':''}<div class="topbar" aria-hidden="true"><span></span></div>${inAdmin?admin():`<main id="main" class="content${tab==='account'?' account-page':''}" data-page="${E(wide()&&inAccount()?'panes':detail||tab)}">${wide()&&inAccount()?accountDesk():detail?details():({home,news,club,account}[tab])()}</main>`}${tabbar(inAdmin)}</div>`;reusePhotos();if(scroll)app.querySelector('main')?.classList?.add('arrive');
 const menu=app.querySelector('.side nav');
 if(menu){menu.scrollTop=sideAt;const on=menu.querySelector('.active');if(on?.scrollIntoView&&(on.offsetTop<menu.scrollTop+menu.offsetTop||on.offsetTop+on.offsetHeight>menu.scrollTop+menu.offsetTop+menu.clientHeight))on.scrollIntoView({block:'nearest'})}
 fitTank();paintCharts();watchTitle();
 if(detail==='compose')restoreDraft();
 moveLens();showUpdates();showUnread();updateFuelNotice();if(inAdmin)app.querySelector('.shell').classList.add('wide');if(scroll)window.scrollTo(0,0);else window.scrollTo(0,y)}
function toast(s,kind='info'){document.querySelector('.toast')?.remove();const el=document.createElement('div');el.className='toast toast-'+kind;el.setAttribute('role',kind==='error'?'alert':'status');el.innerHTML=I(kind==='success'?'check':kind==='error'?'info':'info')+'<span>'+E(s)+'</span>';document.body.append(el);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.remove(),kind==='error'?7000:2600)}
function clearSessionView(){
 readingPositions=Object.create(null);photos.clear();adminAt=0;adminScroll={};
 forgetDevice();lastSignal=0;offered='';healed='';alerts=null;user=null;data=null;adminData=null;guideBook=null;guideRole='';guideAsked='';comments=[];expanded='';editingPost=null;detail='';tab='home';adminTab='overview';traffic=null;report=null;diagnosis=null;inbox=null;
}
async function session(){
 if(!demo)try{const s=await api('start');pilot=false;return s}catch(e){
  if(e.status===401||e.status===403)pilot=false;
  if(e.status!==503&&e.status!==404)throw e;
  if(productionHost)await syncAccess();
 }
 const u=(await api('me')).user;
 return {user:u,data:u.state==='active'?await api('data'):null};
}
// Actualisation discrète au retour dans l'application : aucun appui n'est bloqué,
// rien n'est redessiné si rien n'a changé, et une action en cours reste prioritaire.
let refreshing=false,again=false,target='',undrawn=false,freshAt=0;
// Ouvrir Actualités, Accueil ou une publication relit les réactions, au plus une fois toutes les 5 s.
const freshen=()=>{if(Date.now()-freshAt>5000)void refresh()};
const pause=ms=>new Promise(done=>setTimeout(done,ms));
// Au réveil, la première requête d'un iPhone échoue souvent : réessayer avant d'annoncer une coupure.
async function latest(){
 for(const [wait,limit] of [[0,3500],[700,6000],[2000,8000]]){
  if(wait)await pause(wait);
  try{return await api('start',undefined,limit)}catch(e){if(e.status||navigator.onLine===false||limit===8000)throw e}
 }
}
const snapshot=d=>JSON.stringify({...d,asOf:0,alerts:0});
async function refresh(){
 if(busy||refreshing){again=true;return}
 if(demo||pilot||user?.state!=='active'||!data||['report','diagnostic','traffic','requests'].includes(detail==='admin'?adminTab:''))return editing()?undefined:task(()=>load());
 refreshing=true;
 const uid=user.uid,role=user.role,mark=writes,wasOffline=offline,view=detail+':'+adminTab+':'+expanded;
 const stale=()=>!user||user.uid!==uid||busy||writes!==mark;
 try{
  const next=await latest();
  if(stale()){again=true;return}
  if(next.user.uid!==uid||next.user.role!==role||!next.data)return void setTimeout(()=>task(()=>load()),0);
  const admin=detail==='admin'&&manager()?await api('admin'):null,talk=expanded?(await api('comments?post='+encodeURIComponent(expanded))).comments:null;
  if(stale()){again=true;return}
  const same=view===detail+':'+adminTab+':'+expanded;
  const changed=undrawn||wasOffline||offline||snapshot(next.data)!==snapshot(data)||(same&&admin&&JSON.stringify(admin)!==JSON.stringify(adminData))||(same&&talk&&JSON.stringify(talk)!==JSON.stringify(comments));
  user=next.user;data=next.data;offline=false;error='';freshAt=Date.now();
  if(same&&admin)adminData=admin;if(same&&talk)comments=talk;
  rememberDevice();await queued();
  if(changed){if(editing()){undrawn=true;showUnread()}else render()}
  if(buffer.length&&!syncing)void syncFuel();
  if(pushEnabled)pumpAlerts();
 }catch(e){
  if(stale())return;
  if([401,403].includes(e.status))setTimeout(()=>task(()=>load()),0);
  else if(!e.status&&!offline){offline=true;if(!editing())render()}
 }finally{refreshing=false;if(again&&!busy){again=false;setTimeout(()=>void refresh(),0)}}
}
async function load({renderPage=true}={}){if(!navigator.onLine&&!user&&!demo){offline=true;await offlineStart();if(renderPage)render();return}try{if(user?.state==='active'&&!data&&renderPage&&!demo)app.innerHTML='<main class="boot" role="status"><img class="club-logo" src="/icon-180x180.png" alt=""><h1>APAM</h1><p>Ouverture de ton espace…</p><span class="spinner" aria-hidden="true"></span></main>';const {user:next,data:fresh}=await session();freshAt=Date.now();if(user&&(user.uid!==next.uid||user.role!==next.role||user.state!==next.state)){clearSessionView()}user=next;if(user.state==='active'){
 if(!data)pruneDrafts();
 data=fresh;rememberDevice();if(!demo)await queued();if(detail==='admin'&&manager()){
  if(!demo&&adminTab==='report'&&isOfficer())report=await api('report'+(report?.month?'?month='+report.month:''));
  else if(!demo&&adminTab==='diagnostic')diagnosis=await api('diagnostic');
  else if(!demo&&adminTab==='traffic')traffic=await api('traffic');
  else if(!demo&&adminTab==='requests')inbox=await api('requests');
  else adminData=await api('admin');
 }if(expanded){if(data.posts.some(p=>p.id===expanded))comments=(await api('comments?post='+encodeURIComponent(expanded))).comments;else{expanded='';comments=[]}}}else data=null;offline=false;error='';if(detail==='admin'&&!manager())detail='';if(detail==='docs'&&!docsAllowed()||detail.startsWith('guide')&&!publisher())detail=''}catch(e){if(e.status===401||e.status===403||(pilot&&e.status===503)){if(user?.state==='pending'&&e.status===401){loginEmail=user.email;loginMode='login';authNotice='Reconnecte-toi pour vérifier la décision du bureau. Ta demande reste enregistrée.'}
 clearSessionView();error=e.status===401?'':e.message}else{offline=true;error=e.message;if(!user)error='Service indisponible. '+e.message}}if(!demo&&offline&&!user)await offlineStart();if(renderPage){render();if(!offline&&user?.state==='active')setTimeout(async()=>{await healPush();if(wide())void previewAdmin();if(!offerGuide())void offerPush()},0)}if(!offline&&buffer.length&&!syncing)void syncFuel()}
const savedMessages={fuel:'Mouvement enregistré.','fuel/cancel':'Plein annulé. Le stock est corrigé.','account/delete-request':'Demande transmise au bureau.','sessions/close':'Tes autres appareils sont déconnectés.',member:'Accès du membre mis à jour.',fleet:'Statut de l’avion mis à jour.',document:'Document publié.','request/done':'Demande mise à jour.','request/delete':'Demande supprimée.','document/hide':'Document masqué.','comment/hide':'Commentaire masqué.','fuel/settle':'Règlement enregistré.',profile:'Profil mis à jour.',settings:'Paramètres enregistrés.'};
async function write(path,b){if(navigator.onLine===false&&!demo)throw Error('Connexion indisponible. Réessaie lorsque le réseau est rétabli.');if(path==='fleet')b.notify=pushEnabled&&b.notify==='yes';await api(path,b);if(b.notify)pumpAlerts();await load({renderPage:false});render();if(offline){toast('Opération enregistrée ; actualisation indisponible.');return}if(savedMessages[path])toast(path==='member'&&b.state==='active'?'Accès actif. Le membre doit se reconnecter.':savedMessages[path],'success')}
// A reaction is a single idempotent write. Preserve the DOM, scroll and comment draft.
// The local state changes immediately; if the request fails, restore the last
// known state and let the member know that the server could not confirm it.
async function showLikers(id){
 const d=document.createElement('dialog');
 d.className='dialog reactions';
 d.setAttribute('aria-labelledby','likes-title');
 d.innerHTML=`<form method="dialog"><h2 id="likes-title">Qui a aimé ?</h2><button class="secondary" autofocus>Fermer</button></form><div role="status">Chargement…</div>`;
 d.addEventListener('close',()=>d.remove(),{once:true});
 document.body.append(d);d.showModal();
 const body=d.querySelector('[role=status]');
 try{
  const {names}=await api('likes?post='+encodeURIComponent(id));
  if(!d.open)return;
  const p=data.posts.find(x=>x.id===id);
  if(p){p.likes=names.length;paintLike(p)}
  body.innerHTML=names.length?'<ul>'+names.map(name=>`<li><span aria-hidden="true" class="avatar">${E(initials(name))}</span>${E(name)}</li>`).join('')+'</ul>':'Personne n’a encore aimé cette publication.';
 }catch{body.textContent='Liste indisponible. Vérifie ta connexion et réessaie.'}
}
function paintLike(p){for(const el of app.querySelectorAll('[data-action^="like:"]')){if(el.dataset.action!=='like:'+p.id)continue;el.classList.toggle('liked',Boolean(p.liked));el.setAttribute('aria-pressed',String(Boolean(p.liked)));const count=el.nextElementSibling;count.textContent=p.likes;count.setAttribute('aria-label','Voir qui a aimé cette publication ('+p.likes+')')}}
async function toggleLike(p){if(navigator.onLine===false&&!demo)throw Error('Connexion indisponible.');const previous={liked:p.liked,likes:p.likes};const liked=!Boolean(p.liked);p.liked=Number(liked);p.likes=Math.max(0,Number(p.likes)+(liked?1:-1));paintLike(p);try{await api('like',{post:p.id,liked})}catch(e){Object.assign(p,previous);paintLike(p);throw e}}
async function openTalk(id){
 expanded=id;comments=null;render();
 try{
  const list=(await api('comments?post='+encodeURIComponent(id))).comments;
  if(expanded!==id)return;
  comments=list;
  const box=app.querySelector('[data-talk]'),p=data.posts.find(x=>x.id===id),button=box?.closest('.post')?.querySelector('[data-action^="comments:"]');
  if(box)box.innerHTML=talkRows();
  if(p&&list.length<200){p.comments=list.length;if(button)button.innerHTML=talkLabel(p)}
 }catch(e){
  if(e.status===401)return void task(()=>load());
  if(expanded===id&&!app.querySelector('.comment-form input[name=body]')?.value){expanded='';comments=[];render()}
  toast(e.status?e.message:'Commentaires indisponibles. Réessaie avec du réseau.','error');
 }
}
// La gestion s'affiche tout de suite ; les données arrivent ensuite, sans bloquer les appuis.
let adminAt=0,adminWait='',adminFail='',adminTurn=0,adminScroll={};
const adminNeeds={requests:()=>inbox,members:()=>adminData,settings:()=>adminData,audit:()=>adminData,report:()=>report,diagnostic:()=>diagnosis,traffic:()=>traffic};
const fetchAdmin=async()=>{const next=await api('admin');adminAt=Date.now();return next};
async function openAdmin(t='overview'){
 if(!adminAllowed(t))return;
 const again=detail==='admin'&&adminTab===t,up=detail==='admin'&&t==='overview';
 if(t==='fuel'&&fuelKind==='flight')fuelKind='purchase';
 if(detail==='admin')adminScroll[adminTab]=window.scrollY;
 detail='admin';adminTab=t;adminFail='';
 const local=['posts','fuel','fleet','docs'].includes(t),special=['report','diagnostic','traffic','requests'].includes(t);
 const load=!local&&(again||special||!adminData||Date.now()-adminAt>20000);
 adminWait=load?t:'';
 render(!again);
 app.querySelector('main')?.classList?.add(up?'return':'forward');
 if(up)window.scrollTo(0,adminScroll.overview||0);
 if(local)freshen();
 if(load)await loadAdmin(t,again);
}
async function loadAdmin(t,asked=false){
 const turn=++adminTurn,uid=user.uid;
 const here=()=>turn===adminTurn&&user?.uid===uid&&detail==='admin'&&adminTab===t;
 try{
  const next=demo&&['report','diagnostic'].includes(t)?null:demo&&t==='traffic'?{days:[],rows:[]}:demo&&t==='requests'?{requests:[]}:['report','diagnostic','traffic','requests'].includes(t)?await api(t):await fetchAdmin();
  if(user?.uid!==uid)return;
  const before=JSON.stringify(t==='requests'?inbox:t==='report'?report:t==='diagnostic'?diagnosis:t==='traffic'?traffic:adminData);
  if(t==='requests')inbox=next;else if(t==='report')report=next;else if(t==='diagnostic')diagnosis=next;else if(t==='traffic')traffic=next;else adminData=next;
  if(!here())return;
  adminWait='';
  if(editing()&&!busy)undrawn=true;else if(before!==JSON.stringify(next)||app.querySelector('.skeleton')||asked)render();
  if(asked)toast('À jour.','success');
 }catch(e){
  if(!here())return;
  adminWait='';
  if([401,403].includes(e.status))return void setTimeout(()=>task(()=>load()),0);
  adminFail=e.status?e.message:'Connexion indisponible. Réessaie avec du réseau.';
  if(adminNeeds[t]?.()||!adminNeeds[t])toast(adminFail,'error');
  if(!editing()||busy)render();
 }
}
// Préparer les compteurs de la gestion dès l'ouverture de Compte, au plus une fois par minute.
async function previewAdmin(){
 if(!manager()||demo&&adminData||Date.now()-adminAt<60000||navigator.onLine===false)return;
 const uid=user.uid;adminAt=Date.now();
 try{
  const next=await api('admin');
  if(user?.uid!==uid)return;
  adminData=next;
  if(tab==='account'&&!detail&&!editing())for(const old of app.querySelectorAll('.manage'))old.outerHTML=manageTiles();
  for(const [key,n] of [['waiting',waitingMembers()],['asks',openAsks()]]){const mark=app.querySelector(`[data-${key}]`);if(mark){mark.textContent=n;mark.hidden=!n}}
  if(wide()&&tab==='home'&&!detail&&!busy)render();
 }catch{adminAt=0}
}
function setBusy(v,control){busy=v;app.setAttribute('aria-busy',String(v));if(control){if(v){control.setAttribute('aria-busy','true');control.setAttribute('aria-disabled','true')}else{control.removeAttribute('aria-busy');control.removeAttribute('aria-disabled')}}}
function busyLabel(control){
 const action=control?.dataset?.action||'';
 const form=control?.closest?.('form')?.dataset.form;
 if(form==='auth')return ({login:'Connexion…',register:'Création du compte…',resend:'Demande de renvoi…',reset:'Demande de réinitialisation…'})[loginMode];
 if(form==='post'||detail==='compose')return 'Enregistrement de la publication…';
 if(form==='fuel'||detail==='fuel'||action==='fuel-sync')return 'Synchronisation de la cuve…';
 if(action.startsWith('mail:'))return 'Vérification de l’envoi…';
 if(action.startsWith('admin'))return 'Chargement des données du club…';
 if(action.startsWith('comments:'))return 'Chargement des commentaires…';
 if(action.startsWith('like:'))return 'Enregistrement de la réaction…';
 if(action.startsWith('vote:'))return 'Enregistrement du vote…';
 if(action.startsWith('attend:'))return 'Mise à jour de la participation…';
 if(action==='update')return 'Vérification de la version…';
 if(action.startsWith('push'))return 'Vérification des notifications…';
 return form?'Enregistrement…':'Mise à jour de l’espace membres…';
}
let pendingTab='',allowTabRequest=false;
async function task(fn,control){if(busy)return;setBusy(true,control);
 allowTabRequest=/^(admin$|admin:|comments:|like:|push$)/.test(control?.dataset?.action||'')&&!app.querySelector('[data-form=fuel],[data-dirty=yes]');
 const label=busyLabel(control);const delayed=setTimeout(()=>{const n=document.createElement('div');n.className='wait-status';n.setAttribute('role','status');n.textContent=label;document.body.append(n)},420);
 try{await fn()}catch(e){if(e.status===401){clearSessionView();error='Session expirée. Reconnecte-toi avec le même compte.';render()}toast(e.name==='AbortError'?'Réponse non reçue. Vérifie avant de réessayer.':e.name==='TypeError'?'Connexion interrompue. Vérifie le résultat avant de réessayer.':e.message||'Une erreur est survenue.','error')}finally{clearTimeout(delayed);document.querySelector('.wait-status')?.remove();setBusy(false,control);
 const next=pendingTab;
 pendingTab='';allowTabRequest=false;
 if(target){const hash=target;target='';setTimeout(()=>openTarget(hash),0)}
 else if(again){again=false;setTimeout(()=>void refresh(),0)}
 if(next&&user?.state==='active'&&data&&detail!=='compose'&&!document.querySelector('dialog[open]'))navigate(next);
 }}
function confirmDialog(title,description,onYes,runTask=true){const d=document.createElement('dialog');d.className='dialog'+(/^(Supprimer|Se déconnecter|Masquer|Abandonner|Annuler ce plein|Déconnecter|Désactiver)/.test(title)?' destructive':'');d.innerHTML=`<h2>${E(title)}</h2><p class="detail-text section">${E(description)}</p><form class="form" method="dialog"><button class="primary" value="yes">Confirmer</button><button class="secondary" value="no">Annuler</button></form>`;document.body.append(d);d.addEventListener('close',()=>{const yes=d.returnValue==='yes';d.remove();if(yes){if(runTask)task(onYes);else onYes()}},{once:true});d.showModal()}
function parisEvent(value){if(!value)return null;const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);if(!m)throw Error('Date ou heure invalide.');const [y,mo,d,h,min]=m.slice(1).map(Number),utc=Date.UTC(y,mo-1,d,h,min);const f=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const matches=[60,120].map(offset=>new Date(utc-offset*60000)).filter(x=>{const p=Object.fromEntries(f.formatToParts(x).map(q=>[q.type,q.value]));return +p.year===y&&+p.month===mo&&+p.day===d&&+p.hour===h&&+p.minute===min});if(matches.length!==1)throw Error('Cette heure est inexistante ou ambiguë en France (changement d’heure). Choisis une autre heure.');return matches[0].toISOString()}
async function preparePhoto(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choisis une photo JPEG, PNG ou WebP de moins de 20 Mo.');const objectUrl=URL.createObjectURL(file);try{const img=new Image();img.src=objectUrl;await img.decode();const canvas=document.createElement('canvas');let scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));for(let i=0;i<7;i++){canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8));if(blob&&blob.size<=500000)return {photo:await base64(blob,500000),photo_mime:'image/jpeg'};scale*=.75}throw Error('Photo trop volumineuse après compression. Choisis une autre photo.')}finally{URL.revokeObjectURL(objectUrl)}}
async function base64(file,max){if(!file||!file.size||file.size>max)throw Error('Fichier absent ou trop volumineux.');return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file)})}
// Only confirmed flight refuels are persisted. Never cache the member feed or session.
const fuelProfile='apam:fuel-device:v1';
let lastSignal=0,localProfile=null,buffer=[],syncing=null,storageIssue=false;
function rememberDevice(){
 if(demo||!user||!data||pilot)return;
 const minimal={uid:user.uid,regs:data.aircraft.map(a=>a.reg),ready:data.tank.stock_ml!=null};
 try{localStorage.setItem(fuelProfile,JSON.stringify(minimal))}catch{}
}
function forgetDevice(){
 localProfile=null;buffer=[];
 try{localStorage.removeItem(fuelProfile)}catch{}
}
function fuelStore(change){
 return new Promise((resolve,reject)=>{
  const opening=indexedDB.open('apam-local-fuel',1);
  opening.onupgradeneeded=()=>opening.result.createObjectStore('outbox',{keyPath:'id'});
  opening.onerror=opening.onblocked=()=>reject(Error('Stockage indisponible.'));
  opening.onsuccess=()=>{
   const db=opening.result;
   try{
    const tx=db.transaction('outbox',change?'readwrite':'readonly',{durability:'strict'});
    const store=tx.objectStore('outbox'),req=store.getAll();
    let result;
    req.onsuccess=()=>{try{result=change?change(store,req.result):req.result}catch(e){tx.abort();reject(e)}};
    tx.oncomplete=()=>{db.close();resolve(result)};
    tx.onabort=()=>{db.close();reject(Error('Échec du stockage.'))};
   }catch(e){db.close();reject(e)}
  };
 });
}
const deviceUid=()=>user?.uid||localProfile?.uid;
async function queued(){
 const uid=deviceUid();
 try{
  const rows=await fuelStore();
  if(deviceUid()===uid){buffer=rows.filter(x=>x.uid===uid).sort((a,b)=>a.at-b.at);storageIssue=false}
 }catch{storageIssue=true}
}
function queueView(){
 if(storageIssue)return '<p class="notice error">Stockage inaccessible. Vérifie la cuve avec le bureau avant toute nouvelle saisie.</p>';
 if(!buffer.length)return '';
 return section('Sur cet appareil',group(buffer.map(x=>'<div class="row"><span class="fill"><strong>'+E(x.reg)+' · '+fmt(x.ml/1000)+' L</strong><small>'+E(date(x.at))+' · '+E(x.id.slice(0,8))+'</small><small>'+E(x.reason||'En attente d’envoi au club')+'</small></span></div>').join(''))+
 '<p class="muted">Ne ressaisis pas ces lignes. Garde l’application et ses données jusqu’à confirmation. Le stock affiché date de ta dernière connexion.</p><button class="secondary" data-action="fuel-sync">Vérifier et synchroniser</button>');
}
async function saveFlight(payload){
 const uid=deviceUid();
 if(!uid||storageIssue)throw Error('Saisie non enregistrée. Utilise le carnet et préviens le bureau.');
 const item={uid,reg:payload.reg,ml:Math.round(payload.litres*1000),id:newId(),at:Date.now()};
 let added;
 try{
  added=await fuelStore((store,rows)=>{
   if(rows.some(x=>x.uid===uid&&x.reg===item.reg&&x.ml===item.ml))return false;
   store.add(item);return true;
  });
 }catch{throw Error('Échec du stockage local. Aucun envoi. Note le mouvement sur le carnet.')}
 await queued();
 if(!added){render();throw Error('Une ligne identique attend déjà sa confirmation. Pour un second plein distinct, utilise le carnet et préviens le bureau.')}
 navigator.storage?.persist?.().catch(()=>{});
 render();
 toast('Enregistré sur cet appareil. En attente d’envoi au club.');
 await syncFuel(true);
}
async function syncFuel(explicit=false){
 if(demo||!buffer.length||!navigator.onLine||!user||user.state!=='active'||pilot)return;
 if(syncing){if(explicit){await syncing;return syncFuel(true)}return}
 const uid=user.uid;
 syncing=(async()=>{
  let sent=0;
  for(const x of [...buffer]){
   if(!user||user.uid!==uid||x.uid!==uid)break;
   if(!explicit&&x.reason)continue;
   try{
    const result=await api('fuel',{id:x.id,owner:uid,kind:'flight',reg:x.reg,litres:x.ml/1000,note:'Saisie appareil '+new Date(x.at).toISOString()});
    if(!result.ok||result.id!==x.id)throw Error('Confirmation absente.');
    await fuelStore(store=>store.delete(x.id));sent++;
   }catch(e){
    if(e.status&&e.status<500&&e.status!==429){
     await fuelStore(store=>{const read=store.get(x.id);read.onsuccess=()=>{if(read.result)store.put({...read.result,reason:e.message})}}).catch(()=>{});
    }
    if(explicit)toast('Ligne conservée. '+(e.status?e.message:'Réessaie avec du réseau.'),'error');
    if(e.status===400||e.status===409)continue;
    break;
   }
  }
  if(user?.uid!==uid)return;
  await queued();
  if(buffer.length&&user?.uid===uid&&navigator.onLine&&lastSignal<Date.now()-60000){
   lastSignal=Date.now();
   void api('fuel/pending',{refs:buffer.slice(0,20).map(x=>x.id)}).catch(()=>{});
  }
  if(sent){
   try{const fresh=await api('data');if(user?.uid===uid){data=fresh;offline=false}}catch{offline=true}
   if(!buffer.length)toast('Plein enregistré par le club.','success');
  }
  if(detail==='fuel'&&!document.querySelector('dialog[open]')&&!app.querySelector('form[data-dirty=yes]')&&!app.querySelector('[name=litres]')?.value)render();
  else updateFuelNotice();
 })();
 try{await syncing}finally{syncing=null}
}
function updateFuelNotice(){
 const account=app.querySelector('.content[data-page="account"] .profile');
 account?.querySelector('.fuel-notice')?.remove();
 if(account&&(buffer.length||storageIssue)){
  const link=document.createElement('button');link.className='link-btn fuel-notice';link.dataset.action='fuel';
  link.textContent=storageIssue?'Vérifier le stockage de la cuve':buffer.length+' en attente · Cuve';account.querySelector('.fill').append(link);
 }
 const link=app.querySelector('[data-action=fuel]');
 if(!link)return;
 link.querySelector('.fuel-notice')?.remove();
 link.querySelector('.stock-warning')?.remove();
 if(data?.tank?.low){const low=document.createElement('small');low.className='stock-warning';low.textContent='Seuil de stock atteint';link.append(low)}
 if(buffer.length||storageIssue){const label=document.createElement('small');label.className='fuel-notice';label.textContent=storageIssue?'Stockage indisponible':buffer.length+' en attente';link.append(label)}
}
async function offlineStart(){
 try{localProfile=JSON.parse(localStorage.getItem(fuelProfile))}catch{}
 if(!localProfile?.uid||!localProfile.ready||!localProfile.regs?.length){localProfile=null;return}
 await queued();
}
function localFlight(){
 return '<main class="login"><div class="login-head"><span class="login-mark wait">'+I('fuel')+'</span>'+intro('Cuve hors ligne','Dernier compte connecté sur cet appareil')+'</div>'+
 '<p class="notice">À utiliser uniquement sur ton appareil personnel. L’envoi attendra la vérification de ton compte.</p>'+queueView()+
 '<div class="card">'+fuelForm('flight')+'</div><button class="secondary" data-action="reload">Revenir à la connexion</button></main>';
}
const newsKey=()=>'apam:news-seen:v1:'+user.uid;
function showUnread(){
 const buttons=[...app.querySelectorAll('.tabbar [data-action=news],.side [data-action="side:news"]')];
 if(!buttons.length||!data||demo)return;
 const latest=data.posts.reduce((m,p)=>p.created_at>m?p.created_at:m,'');
 let seen;
 try{
  seen=localStorage.getItem(newsKey());
  if(seen===null||tab==='news'){localStorage.setItem(newsKey(),latest);seen=latest}
 }catch{return}
 const count=data.posts.filter(p=>p.created_at>seen).length;
 for(const button of buttons){
  button.classList.toggle('has-update',count>0);
  if(count)button.setAttribute('aria-label','Actualités, '+count+' non lue'+(count>1?'s':''));else button.removeAttribute('aria-label');
 }
}
function showUpdates(){
 for(const el of app.querySelectorAll('[data-action=account],[data-action="side:account"],.row[data-action=update]')){
  el.classList.toggle('has-update',updateAvailable);
  if(updateAvailable)el.setAttribute('aria-label',el.dataset.action!=='update'?'Compte, mise à jour disponible':'Mise à jour disponible');
  else el.removeAttribute('aria-label');
 }
}

async function fuelRequestId(payload){const key='apam-v4-pending-fuel:'+user.uid;const raw=JSON.stringify(payload);let signature=raw;if(crypto.subtle)signature=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');let pending=null;try{if(crypto.subtle)pending=JSON.parse(sessionStorage.getItem(key)||'null')}catch{}if(pending&&pending.signature!==signature)throw Error('Un mouvement précédent est incertain. Vérifie le registre avant de saisir un autre mouvement ou contacte le responsable.');if(!requestId||requestId.signature!==signature)requestId=pending||{signature,id:newId()};if(crypto.subtle)try{sessionStorage.setItem(key,JSON.stringify(requestId))}catch{}return requestId.id}
function clearFuelRequest(){try{sessionStorage.removeItem('apam-v4-pending-fuel:'+user.uid)}catch{}requestId=null}
function exportFuel(){const esc=v=>'"'+(typeof v==='number'?String(v).replace('.',','):String(v??'').replace(/^[\s]*[=+@\-]/,"'$&").replaceAll('"','""'))+'"';const lines=[['Date','Type','Immatriculation','Litres signés','Auteur','Acheteur','Montant EUR','Règlement','Référence','Note'],...data.fuel.map(f=>[f.created_at,f.kind,f.reg,f.delta_ml/1000,f.actor,f.buyer,f.price_cents==null?'':f.price_cents/100,f.payment,f.id,f.note])];const blob=new Blob(['\ufeff'+lines.map(l=>l.map(esc).join(';')).join('\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='apam-carburant.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
// iOS does not reliably paint :active during a touch. Cancel feedback when scrolling.
let pressed,pressTimer;
function releasePress(){clearTimeout(pressTimer);pressed?.classList.remove('touch-down');pressed=null}
app.addEventListener('pointerdown',e=>{
 releasePress();
 if(!e.isPrimary||e.pointerType==='mouse'||(busy&&!allowTabRequest))return;
 const el=e.target.closest('button:enabled,a[href],summary');
 pressed=el;
 // Comme sur iOS : poser le doigt pour faire défiler ne doit pas allumer la ligne.
 pressTimer=setTimeout(()=>{if(pressed===el)el?.classList.add('touch-down')},70);
},{passive:true});
for(const event of ['pointerup','pointercancel','pointerleave','lostpointercapture'])app.addEventListener(event,releasePress,{passive:true});
app.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
 if(!busy&&!detail&&data)readingPositions[tab]=window.scrollY;
 if(busy){
  if(allowTabRequest&&a.replace('side:','')in nav&&b.closest('.tabbar,.side')){
   pendingTab=a.replace('side:','');
   for(const btn of app.querySelectorAll('.tabbar button,.side button'))btn.classList.toggle('queued-tab',btn===b);
  }
  return;
 }
 if(!detail&&user?.state==='active')readingPositions[tab]=window.scrollY;
 if(a.startsWith('mail:')&&isTechnical()){
  task(async()=>{const result=await api('mail/status',{ref:a.slice(5)});diagnosis=await api('diagnostic');render();if(!result.updated)toast('Aucun nouveau statut confirmé.')},b);return;
 }
 const fuelInput=app.querySelector('form[data-form="fuel"] [name="litres"]');
 if(fuelInput?.value&&(b.closest('.side')||a in nav||a==='back'||a==='adminfuel'||a.startsWith('kind:')||a.startsWith('admin:')||a==='exit-admin')&&!b.dataset.leave){
  confirmDialog('Quitter la saisie ?','Le mouvement en cours n’a pas été enregistré. Annule pour continuer la saisie.',()=>{if(b.isConnected){b.dataset.leave='yes';b.click();delete b.dataset.leave}},false);return;
 }
 if(a.startsWith('askdone:')||a.startsWith('askopen:')){task(()=>write('request/done',{id:a.slice(8),done:a.startsWith('askdone:')}),b);return}
 if(a.startsWith('side:')){openSide(a.slice(5));return}
 if(a==='save-draft'){
  if(saveDraft(b.form)){editingPost=null;tab='news';detail='';render(true);toast('Brouillon conservé. Rouvre la rédaction pour le reprendre.','success')}
  return;
 }
 if(a==='leave-club'){confirmDialog('Supprimer ton compte ?','Le bureau recevra ta demande et te recontactera. Ton accès reste ouvert en attendant. Les pleins enregistrés sont conservés pour la comptabilité.',()=>write('account/delete-request',{}));return}
 if(a==='close-sessions'){confirmDialog('Déconnecter tes autres appareils ?','Tu restes connecté ici. Il faudra te reconnecter sur les autres.',()=>write('sessions/close',{}));return}
 if(a==='print-report'&&isOfficer()){window.print();return}
 if(a.startsWith('attend:')||a.startsWith('vote:')){task(()=>respond(a),b);return}
 if(a.startsWith('closepoll:')){confirmDialog('Clore ce sondage ?','Les résultats resteront visibles. Aucun nouveau vote ne sera possible.',()=>respond(a));return}
 if(a==='fuel-sync'){task(async()=>{if(!navigator.onLine)throw Error('Reviens avec du réseau.');if(!user||pilot)await load();else await syncFuel(true)},b);return}
 if(pushEnabled&&a==='push'){task(openPush,b);return}
 if(pushEnabled&&['push-save','push-test','push-off'].includes(a)){task(()=>changePush(a),b);return}
 if(a.startsWith('login:')){
  const credentials=app.querySelector('form[data-form="auth"]');
  if(credentials)loginEmail=credentials.elements.email.value.trim();
  draftName='';
  loginMode=a.slice(6);error='';authNotice='';render();return}if(a==='compose'){if(!publisher())return;editingPost=null;tab='news';detail='compose';expanded='';render(true);return}if(a.startsWith('editpost:')){const p=data.posts.find(x=>x.id===a.slice(9));if(!canManagePost(p))return;editingPost=p;tab='news';detail='compose';expanded='';render(true);return}if(a.startsWith('hidepost:')){const p=data.posts.find(x=>x.id===a.slice(9));if(!canManagePost(p))return;b.closest('details')?.removeAttribute('open');confirmDialog('Supprimer cette publication ?','Elle disparaîtra du fil et du site public. Cette action sera enregistrée.',async()=>{await api('post/hide',{id:p.id});if(detail==='post:'+p.id){detail='';tab='news'}await load({renderPage:false});render();toast(offline?'Suppression reçue ; actualisation indisponible.':'Publication supprimée.',offline?'info':'success')});return}if(a==='cancel-compose'){const f=app.querySelector('[data-form=post]');const values=f?Object.fromEntries(new FormData(f)):null;const dirty=values&&(f.dataset.dirty==='yes'||(editingPost?values.title!==editingPost.title||values.body!==editingPost.body||values.visibility!==editingPost.visibility||values.event_at!==eventInput(editingPost.event_at)||values.event_place!==(editingPost.event_place||'')||Boolean(values.remove_photo||values.file?.size):[...new FormData(f)].some(([k,v])=>!['visibility','notify'].includes(k)&&(typeof v==='string'?v.trim():v.size))));const leave=()=>{discardDraft();editingPost=null;detail='';tab='news';render(true)};if(dirty)confirmDialog(editingPost?'Abandonner les modifications ?':'Abandonner cette actualité ?','Le brouillon enregistré sur cet appareil sera supprimé.',leave);else leave();return}if(a==='exit-admin'){tab='account';navigate('account');return}if(a==='guide'||a==='guide-map'){void openGuide(a);return}if(a.startsWith('guide-role:')){guideRole=a.slice(11);render(true);return}if(a in nav||a==='back'){navigate(a==='back'?tab:a);return}if(a==='admin'||a==='adminfuel'||a.startsWith('admin:')){if(a==='adminfuel'&&fuelKind==='flight')fuelKind='purchase';void openAdmin(a==='adminfuel'?'fuel':a.startsWith('admin:')?a.slice(6):'overview');return}if(a.startsWith('kind:')){fuelKind=a.slice(5);requestId=null;render();return}if(a.startsWith('theme:')){applyTheme(a.slice(6));render();return}if(a.startsWith('role:')&&demo){user=demoModule.demoRole(a.slice(5));editingPost=null;detail='';task(()=>load());return}if(a==='logout'){confirmDialog('Se déconnecter ?',buffer.length?'Des avitaillements restent sur cet appareil. Reconnecte-toi avec ce compte pour les synchroniser. Les brouillons seront supprimés.':'Ta session sera fermée et tes brouillons locaux seront supprimés.',async()=>{await api('logout',{});if(user){pruneDrafts(true);forgetPush()}clearSessionView();error='';render()});return}if(a.startsWith('approve:')){const m=adminData?.members?.find(x=>x.uid===a.slice(8));if(manager()&&m&&m.state==='pending')confirmDialog('Valider cette inscription ?',m.name+' pourra accéder à l’espace membres après reconnexion.'+(adminData.clubMail?' Une confirmation sera demandée par e-mail.':' Aucun e-mail automatique ne sera envoyé.'),()=>write('member',{uid:m.uid,role:m.role,state:'active'}));return}if(a==='reload'){task(()=>load());return}if(a==='update'){task(updateApp,b);return}if(a==='resetself'){task(async()=>{await api('reset',{email:user.email});toast('Si le compte existe, un e-mail sera envoyé.')});return}if(a==='exportfuel'){exportFuel();return}if(a==='demodoc'){toast('Document fictif : aucun fichier réel.');return}if(a.startsWith('likers:')){showLikers(a.slice(7));return}if(a.startsWith('like:')){const p=data.posts.find(x=>x.id===a.slice(5));if(p)task(()=>toggleLike(p),b);return}if(a.startsWith('comments:')){const id=a.slice(9);if(expanded===id){expanded='';comments=[];render();return}void openTalk(id);return}for(const [prefix,path,title] of [['hidecomment:','comment/hide','Masquer ce commentaire ?'],['hidedoc:','document/hide','Masquer ce document ?'],['settle:','fuel/settle','Confirmer le règlement ?'],['cancelfuel:','fuel/cancel','Annuler ce plein ?'],['askdelete:','request/delete','Supprimer cette demande ?']]){if(a.startsWith(prefix)){confirmDialog(title,'Cette opération sera enregistrée.',()=>write(path,{id:a.slice(prefix.length)}));return}}detail=a;expanded='';requestId=null;render(true);if(a.startsWith('post:'))freshen()});
document.addEventListener('click',e=>{for(const menu of app.querySelectorAll('.post-menu[open]'))if(!menu.contains(e.target))menu.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){for(const menu of app.querySelectorAll('.post-menu[open]')){menu.open=false;menu.querySelector('summary').focus()}}});
app.addEventListener('change',e=>{if(e.target.name==='visibility')delete e.target.form.dataset.publicConfirmed;
 if(e.target.name==='month'&&isOfficer()&&report){
  const month=e.target.value;e.target.value=report.month;
  if(month)task(async()=>{report=await api('report?month='+encodeURIComponent(month));render()});
 }});
app.addEventListener('submit',e=>{const f=e.target.closest('[data-form]');if(!f)return;e.preventDefault();if(busy)return;const fd=new FormData(f),b=Object.fromEntries(fd),kind=f.dataset.form;if(pilot&&kind!=='auth'&&!(kind==='fuel'&&!user&&localProfile&&b.kind==='flight')){toast('Accès de vérification en lecture seule.','info');return}if(kind==='threshold'&&isOfficer()){
  const litres=decimal(b.litres)===''?null:Number(decimal(b.litres));
  if(litres!==null&&!(litres>0&&litres<=100000)){toast('Seuil invalide.','error');return}
  task(async()=>{await api('threshold',{litres});report=await api('report?month='+report.month);render();toast('Seuil enregistré.','success')},e.submitter);return
 }
 if('first'in b){b.name=fullName(b.first,b.last);delete b.first;delete b.last}
 if(kind==='auth'){loginEmail=String(b.email||'').trim();authNotice='';
 if(loginMode==='resend'&&resendEmail===loginEmail.toLowerCase()&&resendUntil>Date.now()){
  error='Demande récente. Aucun nouvel envoi.';loginMode='verifyFailed';render();return;
 }
 if(loginMode==='register'){
  draftName=String(b.name||'').trim();
  if(f.dataset.reviewed!==loginEmail){
   const address=loginEmail;
   confirmDialog('Vérifie ton adresse', 'Le lien de vérification sera demandé pour '+address+'. Si tu vois une erreur, annule pour la corriger.',()=>{if(f.isConnected){f.dataset.reviewed=address;f.requestSubmit()}},false);
   return;
  }
  delete f.dataset.reviewed;
 }
 task(async()=>{try{const mode=loginMode,j=await api(mode,b);if(mode==='login'){user=j.user;loginEmail='';draftName='';authNotice='';resendEmail='';if(location.hash==='#members')adminTab='members';detail=['#admin','#members'].includes(location.hash)?'admin':pushEnabled&&location.hash==='#fleet'?'fleet':'';await load();if(user?.approvedAt&&user.state==='active'&&!offline&&Date.now()-Date.parse(user.approvedAt)<86400000)toast('Le bureau a validé ton inscription. Ton accès est actif.','success');if(pushEnabled&&user?.state==='active'&&location.hash==='#notifications')await openPush().catch(e=>toast(e.message,'error'));if(pushEnabled)pumpAlerts();if(detail==='admin'&&manager()&&!adminData)await openAdmin(adminTab)}else{rememberDelay(j);
 draftName='';loginMode=verificationMode(mode,j);error=loginMode==='verifyFailed'?j.message:'';authNotice=error?'':j.message;render()}}catch(e){if(!resumeAuth(e))error=e.name==='TypeError'?'Connexion interrompue. Vérifie ton réseau puis réessaie.':e.name==='AbortError'?'Le service tarde à répondre. Réessaie dans un instant.':e.message;render()}},e.submitter);return}if(kind==='post'&&b.visibility==='public'&&f.dataset.publicConfirmed!=='yes'){confirmDialog(editingPost?'Enregistrer sur le site public ?':'Publier sur le site public ?','Tout le monde pourra lire le texte et voir la photo et le lieu. Vérifie les autorisations et retire les informations privées.',()=>{f.dataset.publicConfirmed='yes';f.requestSubmit();},false);return}if(kind==='fuel'){if(b.kind==='flight'&&!b.reg){toast('Choisis l’avion avitaillé.','error');return}const typed=decimal(b.litres),amount=/^\d+(\.\d{1,3})?$/.test(typed)?Number(typed):NaN,n=b.sign==='-'?-amount:amount;if(!(amount>0&&amount<=100000)){toast('Quantité invalide. Exemple : 12,5','error');return}if(b.kind==='purchase'){b.price=decimal(b.price);if(!/^\d+(\.\d{1,2})?$/.test(b.price)||Number(b.price)>10000){toast('Montant invalide. Exemple : 85,50','error');return}}const payload={kind:b.kind,reg:b.reg||'',litres:n,buyer:b.buyer||'',price_cents:b.kind==='purchase'?Math.round(Number(b.price)*100):null,note:b.note||''};confirmDialog(unusual(payload)?'Quantité inhabituelle':'Confirmer le mouvement',`${unusual(payload)?'C’est plus que ce que contiennent les réservoirs de cet avion. Vérifie la quantité. ':''}${fuelLabels[b.kind]} · ${fmt(n)} L${b.reg?' · '+b.reg:''}${b.kind==='purchase'?' · '+b.buyer+' · '+fmt(payload.price_cents/100)+' €':''}${b.note?' · '+b.note:''}`,async()=>{if(!demo&&payload.kind==='flight')return saveFlight(payload);payload.id=await fuelRequestId(payload);try{await write('fuel',payload);clearFuelRequest()}catch(e){if(e.status&&e.status>=400&&e.status<500&&e.status!==429)clearFuelRequest();throw e}});return}task(async()=>{if(kind==='post'){const edited=editingPost;const payload={id:edited?.id||f.dataset.postId||(f.dataset.postId=newId()),title:b.title,body:b.body,visibility:b.visibility,event_at:edited&&b.event_at===eventInput(edited.event_at)?edited.event_at:parisEvent(b.event_at),event_place:b.event_at?b.event_place:''};if(!edited){
 const options=[1,2,3,4,5].map(i=>b['choice'+i]?.trim()).filter(Boolean);
 if(b.question?.trim()||options.length){
  if(!b.question?.trim()||options.length<2||new Set(options.map(x=>x.normalize().toLowerCase())).size!==options.length){
   f.elements.question.closest('details').open=true;
   throw Error('Saisis une question et au moins deux choix différents.');
  }
  payload.poll={question:b.question.trim(),options};
 }
 }
 if(!b.title.trim()||!b.body.trim())throw Error('Ajoute un titre et un message.');
 if(b.event_place?.trim()&&!b.event_at)throw Error('Précise la date et l’heure de l’événement.');
 if(b.remove_photo&&b.file?.size)throw Error('Choisis de supprimer ou de remplacer la photo.');if(edited&&b.remove_photo)payload.remove_photo=true;if(b.file?.size){Object.assign(payload,await preparePhoto(b.file))}if(navigator.onLine===false&&!demo)throw Error('Connexion indisponible. Ton texte est conservé sur cet écran.');if(!edited&&pushEnabled&&b.notify==='yes')payload.notify=true;await api(edited?'post/update':'post',payload);if(payload.notify)pumpAlerts();photos.clear();discardDraft();editingPost=null;detail='';tab='news';await load({renderPage:false});render(true);toast(offline?'Publication reçue ; actualisation indisponible.':edited?'Publication modifiée.':'Actualité publiée.',offline?'info':'success')}else if(kind==='document'){await write('document',{id:newId(),title:b.title,category:b.category,content:await base64(b.file,950000)})}else if(kind==='comment'){await write('comment',{id:newId(),post:b.post,body:b.body})}else if(kind==='contacts'){const value=b.contacts.split('\n').filter(x=>x.trim()).map(x=>{const i=x.indexOf('|');if(i<1)throw Error('Chaque ligne doit contenir un intitulé et des coordonnées séparés par |.');return {title:x.slice(0,i).trim(),detail:x.slice(i+1).trim()}});await write('settings',{key:'contacts',value})}else if(kind==='site'){await write('settings',{key:'site',value:{contact:b.contact,tarifs:b.tarifs}})}else if(kind==='member'){const target=adminData?.members?.find(m=>m.uid===b.uid);
 const promotion=target?.temporary&&b.role==='president'&&b.state==='active';
 if(promotion)confirmDialog('Confirmer le rôle de président ?',`J’ai vérifié directement avec ${target.name} que ce compte lui appartient (${target.email}). Il pourra gérer les membres et le club. Il devra se reconnecter. Son accès reste valide sans confirmation par e-mail.`,()=>write('member',{...b,confirmIdentity:true}));
 else confirmDialog('Modifier les droits ?',`Nouveau rôle : ${roles[b.role]} · ${({pending:'En attente',active:'Actif',suspended:'Suspendu'})[b.state]}`,()=>write('member',b))}else await write(kind,b)},e.submitter||f.querySelector('button[type=submit]'))});
async function checkUpdate(){if(demo)return;try{const r=await fetch('/release.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();if(swReg)await swReg.update();updateAvailable=j.release!==RELEASE||Boolean(swReg?.waiting);showUpdates()}catch{/* no false success */}}
async function updateApp(){if(demo){toast('Démonstration : aucune mise à jour de production.');return}const r=await fetch('/release.json?check='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error('Impossible de vérifier la version.');const j=await r.json();if(swReg)await swReg.update();if(j.release===RELEASE&&!swReg?.waiting&&!swReg?.installing){toast('Tu utilises la dernière version publiée.');return}if(swReg){let w=swReg.waiting||swReg.installing;if(w&&w.state!=='installed'&&w.state!=='activated'){await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Installation non terminée. Réessaie.')),12000);w.addEventListener('statechange',()=>{if(w.state==='installed'||w.state==='activated'){clearTimeout(t);resolve()}else if(w.state==='redundant'){clearTimeout(t);reject(Error('Installation interrompue.'))}})})}w=swReg.waiting;if(w){await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Activation non confirmée. Réessaie.')),12000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(t);resolve()},{once:true});w.postMessage({type:'SKIP_WAITING'})})}}const page='/mon-compte.html?_v='+encodeURIComponent(j.release);
 const target=page+(detail==='push'||location.hash==='#notifications'?'#notifications':'#account');
 if(location.pathname+location.search===page){
  history.replaceState(null,'',target);
  location.reload();
 }else location.replace(target)}
async function syncAccess(){if(!productionHost)return;try{pilot=(await api('health')).accounts!=='open'}catch{if(!user)pilot=true}}
configureNativeViewport(window,document,navigator);
if(!demo){
 try{history.replaceState({apam:0},'');knownHash=location.hash;history.scrollRestoration='manual'}catch{}
 window.addEventListener('popstate',()=>{
  if(moving){moving=false;syncHistory();return}
  if(location.hash!==knownHash){knownHash=location.hash;openTarget(knownHash);return}
  goBack();
 });
 const workers=navigator.serviceWorker;
 workers?.addEventListener('message',e=>{
  if(e.data?.type==='OPEN')void takeTarget(e.data.hash);
  if(e.data?.type==='REFRESH')void refresh();
 });
 workers?.startMessages?.();
}

if((productionHost||!pilot)&&!demo&&'serviceWorker'in navigator){navigator.serviceWorker.addEventListener('controllerchange',()=>{if(productionHost&&pilot&&!busy&&!document.querySelector('form:focus-within,form[data-dirty=yes]'))task(()=>load())});navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>{swReg=r;checkUpdate();r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller){updateAvailable=true;showUpdates()}})})}).catch(()=>{});setInterval(checkUpdate,15*60*1000)}
app.addEventListener('input',e=>{if(e.target.form){
  e.target.form.dataset.dirty='yes';
  if(e.target.form.dataset.form==='post'){delete e.target.form.dataset.publicConfirmed;saveDraft(e.target.form)}
 }});
const editing=()=>busy||app.querySelector('[data-search]')?.value||app.querySelector('form[data-dirty=yes]')||detail==='compose'||document.querySelector('form:focus-within,dialog[open]')||app.querySelector('[name=litres]')?.value;
window.addEventListener('online',()=>{
 if(!editing())void refresh();
 else if(user){toast('Réseau retrouvé. Ta saisie est conservée.');void syncFuel()}
});
window.addEventListener('offline',()=>{offline=true;if(!editing())render()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){void takeTarget();setTimeout(takeTarget,1200);void refresh();checkUpdate()}});
setInterval(()=>{if(buffer.length&&!document.hidden&&!editing()&&navigator.onLine){if(user)void syncFuel();else task(()=>load())}},60000);
if(location.hash==='#admin'){detail='admin';tab='account'}
if(location.hash==='#members'){detail='admin';adminTab='members';tab='account'}
if(pushEnabled&&location.hash==='#news')tab='news';
if(location.hash==='#account'||(pushEnabled&&location.hash==='#notifications'))tab='account';
if(pushEnabled&&location.hash==='#fleet'){tab='club';detail='fleet'}
await task(()=>load());
if(pushEnabled&&user?.state==='active'&&location.hash==='#notifications')await task(openPush);
if(pushEnabled)pumpAlerts();
// Application ouverte : reprendre les nouveautés chaque minute, sans bloquer l'écran.
if(!demo)setInterval(()=>{if(!document.hidden&&!busy&&user&&data&&detail!=='admin')void refresh()},60000);
if(detail==='admin'&&manager()&&!adminData)await openAdmin(adminTab);
