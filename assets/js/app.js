(()=>{'use strict';
const $=s=>document.querySelector(s);
const tenantKey=()=>String(localStorage.getItem('dwc_active_tenant')||'').trim();
const storageKey=k=>{const tenant=tenantKey();return tenant?'dwc_tenant_'+tenant+'_'+k:null};
const workspaceKeys=['products','products_trash','customers','customers_trash','orders','orders_archive','order_history','activity_log','profile'];
let workspaceSyncReady=false;const pendingWrites=new Map(),workspaceVersions={};let resolveReady;const ready=new Promise(resolve=>{resolveReady=resolve});
function syncWorkspace(k,v){if(!workspaceKeys.includes(k)||window.DWC?.access===false)return;const token=localStorage.getItem('dwc_token');if(!token)return;const previous=pendingWrites.get(k)||Promise.resolve();const next=previous.catch(()=>{}).then(async()=>{const r=await fetch('https://dw-commerce-api.amosceaf.workers.dev/api/workspace/'+encodeURIComponent(k),{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({payload:v,version:workspaceVersions[k]||0})});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Enregistrement serveur impossible');workspaceVersions[k]=Number(data.version||0);return data}).catch(err=>{console.error('DW Commerce sync:',err);notify(err.message||'Synchronisation serveur impossible. Vérifiez votre connexion.');});pendingWrites.set(k,next);return next}
const read=(k,fallback=[])=>{try{const key=storageKey(k);if(!key)return fallback;const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}};
const write=(k,v)=>{try{const key=storageKey(k);if(!key)return false;localStorage.setItem(key,JSON.stringify(v));if(workspaceSyncReady)syncWorkspace(k,v);return true}catch(e){console.error('DW Commerce storage',e);notify('Enregistrement impossible sur cet appareil.');return false}};
function notify(message){let el=$('#dwc-toast');if(!el){el=document.createElement('div');el.id='dwc-toast';el.className='dwc-toast';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el)}el.textContent=message;el.classList.add('show');clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.classList.remove('show'),2600)}
const applyTheme=t=>{const theme=t==='dark'?'dark':'light';document.documentElement.dataset.theme=theme;try{localStorage.setItem('dwc_theme',theme)}catch{}};
applyTheme(localStorage.getItem('dwc_theme')||'light');
function logActivity(action,detail,meta={}){const entries=read('activity_log',[]);entries.unshift({id:globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2),action:String(action||'Action'),detail:String(detail||''),category:meta.category||'Général',createdAt:new Date().toISOString(),weekKey:(()=>{const d=new Date();const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));x.setUTCDate(x.getUTCDate()+4-(x.getUTCDay()||7));const y=new Date(Date.UTC(x.getUTCFullYear(),0,1));return x.getUTCFullYear()+'-S'+String(Math.ceil((((x-y)/86400000)+1)/7)).padStart(2,'0')})()});write('activity_log',entries);return entries[0]}
window.DWC={$: $,get:read,set:write,ready,readyOk:null,logActivity,money:n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}).format(Number(n)||0)+' FCFA',id:()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2,11).toUpperCase(),api:'https://dw-commerce-api.amosceaf.workers.dev',token:()=>localStorage.getItem('dwc_token'),access:null,subscription:null,applyTheme,toast:notify};
function addLink(host,href,label,cls){if(!host||host.querySelector('.'+cls))return;const a=document.createElement('a');a.className='btn btn-primary '+cls;a.href=href;a.textContent=label;host.appendChild(a)}
function setupShell(){
 const sidebar=$('.sidebar');if(!sidebar)return;
 if(!sidebar.id)sidebar.id='sidebar';
 const nav=sidebar.querySelector('.side-nav');
 if(nav&&!nav.querySelector('a[href="history.html"]')){const ordersLink=nav.querySelector('a[href="orders.html"]');const a=document.createElement('a');a.href='history.html';a.textContent='◷  Historique';if(ordersLink)ordersLink.insertAdjacentElement('afterend',a);else nav.appendChild(a)}
 if(nav&&!nav.querySelector('a[href="settings.html"]')){const a=document.createElement('a');a.href='settings.html';a.textContent='⚙  Paramètres';nav.appendChild(a)}
 if(nav&&!nav.querySelector('a[href="guide-utilisation.html"]')){const a=document.createElement('a');a.href='guide-utilisation.html';a.textContent='?  Aide & guide d’utilisation';nav.appendChild(a)}
 const logout=sidebar.querySelector('#logout,[data-dwc-logout]');if(logout)logout.setAttribute('data-dwc-logout','');else{const out=document.createElement('button');out.type='button';out.className='sidebar-logout';out.setAttribute('data-dwc-logout','');out.textContent='↪ Déconnexion';sidebar.appendChild(out)}
 const top=$('.app-topbar');if(top){let menu=$('#menu-toggle');if(!menu){menu=document.createElement('button');menu.type='button';menu.id='menu-toggle';menu.className='menu-toggle';menu.setAttribute('aria-label','Ouvrir le menu');menu.textContent='☰';top.prepend(menu)}addLink(top,'subscription.html','Abonnement','subscription-global')}
 let scrim=$('#sidebar-scrim');if(!scrim){scrim=document.createElement('button');scrim.type='button';scrim.id='sidebar-scrim';scrim.className='sidebar-scrim';scrim.setAttribute('aria-label','Fermer le menu');document.body.appendChild(scrim)}
}
function closeMenu(){$('#sidebar')?.classList.remove('open');$('#sidebar-scrim')?.classList.remove('visible');document.body.classList.remove('menu-open')}
function openMenu(){$('#sidebar')?.classList.add('open');$('#sidebar-scrim')?.classList.add('visible');document.body.classList.add('menu-open')}
function lockMutations(reason='expired'){
 document.body.classList.add('read-only','subscription-expired');
 if(location.pathname.endsWith('/subscription.html'))return;
 const isSettings=location.pathname.endsWith('/settings.html');
 document.querySelectorAll('form').forEach(f=>{
  if(isSettings&&f.closest('.data-management'))return;
  f.querySelectorAll('input,select,textarea,button').forEach(el=>{el.disabled=true});
  f.addEventListener('submit',e=>e.preventDefault(),{capture:true});
 });
 document.querySelectorAll('button,[role="button"],[data-action]').forEach(el=>{
  const keepNavigation=el.closest('.side-nav')||el.closest('.app-topbar')||el.id==='menu-toggle'||el.id==='sidebar-scrim'||el.matches('[data-dwc-logout]')||el.closest('.data-management')||el.closest('#dwc-expired-lock');
  if(!keepNavigation){el.setAttribute('aria-disabled','true');el.disabled=true}
 });
 if(isSettings)return;
 if(document.getElementById('dwc-expired-lock'))return;
 const overlay=document.createElement('div');
 overlay.id='dwc-expired-lock';overlay.setAttribute('role','status');overlay.setAttribute('aria-labelledby','dwc-expired-title');
 Object.assign(overlay.style,{position:'fixed',top:'16px',right:'16px',zIndex:'2147483000',width:'min(460px,calc(100vw - 32px))',padding:'0',background:'transparent',color:'#fff',fontFamily:'inherit',pointerEvents:'none'});
 const panel=document.createElement('div');
 Object.assign(panel.style,{width:'100%',padding:'20px',border:'1px solid rgba(255,255,255,.14)',borderRadius:'16px',background:'#111916',boxShadow:'0 16px 48px rgba(0,0,0,.28)',pointerEvents:'auto'});
 const title=document.createElement('h2');title.id='dwc-expired-title';title.textContent=reason==='unverified'?'Vérification de l’accès indisponible':reason==='pending'?'Abonnement requis':'Votre abonnement a expiré';Object.assign(title.style,{fontSize:'20px',margin:'0 0 8px'});
 const desc=document.createElement('p');desc.textContent=reason==='unverified'?'Votre espace est en lecture seule pendant la vérification. Actualisez la page ou vérifiez votre connexion. Vos données restent conservées.':reason==='pending'?'Votre espace est en lecture seule jusqu’à l’activation d’un abonnement. Vos données restent conservées.':'Votre abonnement a expiré. Votre espace reste consultable et vos données sont conservées. Renouvelez votre accès pour modifier vos données.';Object.assign(desc.style,{fontSize:'14px',lineHeight:'1.55',color:'#c5d0ca',margin:'0 0 16px'});
 const link=document.createElement('a');link.href='subscription.html';link.textContent='Essayer gratuitement ou choisir une formule';Object.assign(link.style,{display:'inline-flex',alignItems:'center',justifyContent:'center',padding:'11px 16px',borderRadius:'9px',background:'#79b84a',color:'#081006',fontWeight:'700',textDecoration:'none'});
 panel.append(title,desc,link);overlay.append(panel);document.body.append(overlay);
}
function accessNotice(data){
 const host=$('.dashboard-content')||$('.storefront');if(!host||host.querySelector('.access-notice'))return;
 const s=data.subscription||{};
 if(data.access===true&&s.status==='trialing'){
  const end=s.ends_at?new Date(s.ends_at):null;const date=end&&!isNaN(end)?end.toLocaleDateString('fr-FR'):'dans 7 jours';
  host.insertAdjacentHTML('afterbegin','<div class="access-notice trial-notice"><div><strong>Essai gratuit en cours</strong><span>Votre accès complet est actif jusqu’au '+date+'.</span></div><a class="btn btn-primary" href="subscription.html">Voir les abonnements</a></div>');
 }else if(data.access===false){
  lockMutations();
  host.insertAdjacentHTML('afterbegin','<div class="access-notice locked-notice"><div><strong>Votre accès est en attente d’activation</strong><span>Vous pouvez consulter votre espace. Pour ajouter des produits, gérer les stocks et enregistrer des commandes, activez votre abonnement.</span></div><a class="btn btn-primary" href="subscription.html">Activer mon abonnement</a></div>');
 }
}
setupShell();
document.addEventListener('click',e=>{
 const menu=e.target.closest('#menu-toggle');if(menu){e.preventDefault();$('#sidebar')?.classList.contains('open')?closeMenu():openMenu();return}
 if(e.target.closest('#sidebar-scrim')){closeMenu();return}
 if(e.target.closest('.side-nav a'))closeMenu();
 const logout=e.target.closest('[data-dwc-logout]');if(logout){e.preventDefault();localStorage.removeItem('dwc_token');localStorage.removeItem('dwc_profile');location.href='login.html'}
});
if(document.body.classList.contains('app-page')){
 const token=localStorage.getItem('dwc_token');
 if(!token){window.DWC.readyOk=false;resolveReady(false);location.replace('login.html');}
 else{
  fetch(window.DWC.api+'/api/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'})
   .then(async r=>{const data=await r.json().catch(()=>({}));if(r.status===401){localStorage.removeItem('dwc_token');location.replace('login.html');throw new Error('Session expirée')}if(!r.ok)throw new Error(data.error||'Vérification du compte impossible');return data})
   .then(async data=>{
    const s=data.subscription||{};const inferred=s.status==='active'||(s.status==='trialing'&&(!s.ends_at||new Date(s.ends_at)>new Date()));
    const access=typeof data.access==='boolean'?data.access:inferred;
    window.DWC.access=access;window.DWC.subscription=s;
    const serverTenant=String(data.company?.id||'');
    if(!serverTenant){throw new Error('Identifiant de votre espace introuvable.');}
    if(tenantKey()!==serverTenant){localStorage.setItem('dwc_active_tenant',serverTenant);resolveReady(false);location.reload();return;}
    const workspaceResponse=access===true?await fetch(window.DWC.api+'/api/workspace',{headers:{Authorization:'Bearer '+token},cache:'no-store'}):null;
    const workspaceData=workspaceResponse?await workspaceResponse.json().catch(()=>({})):{workspace:{},versions:{}};
    if(workspaceResponse&&!workspaceResponse.ok)throw new Error(workspaceData.error||'Chargement de vos données impossible.');
    const remote=workspaceData.workspace&&typeof workspaceData.workspace==='object'?workspaceData.workspace:{};const remoteVersions=workspaceData.versions&&typeof workspaceData.versions==='object'?workspaceData.versions:{};
    workspaceSyncReady=false;
    for(const key of workspaceKeys){
     workspaceVersions[key]=Number(remoteVersions[key]||0);
     if(access===true&&Object.prototype.hasOwnProperty.call(remote,key)){const localKey=storageKey(key);if(localKey)localStorage.setItem(localKey,JSON.stringify(remote[key]));}
     else if(access===true){
      const local=read(key,key==='profile'?{}:[]);
      const hasData=key==='profile'?local&&typeof local==='object'&&Object.keys(local).length>0:Array.isArray(local)&&local.length>0;
      if(hasData){
       const migrated=await fetch(window.DWC.api+'/api/workspace/'+encodeURIComponent(key),{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({payload:local,version:0})});
       const result=await migrated.json().catch(()=>({}));if(!migrated.ok)throw new Error(result.error||'Migration des données locales impossible.');workspaceVersions[key]=Number(result.version||0);
      }
     }else{const localKey=storageKey(key);if(localKey)localStorage.removeItem(localKey);}
    }
    workspaceSyncReady=true;
    const saved=read('profile',{});
    const profile={...saved,business:data.company?.name||'',owner:data.user?.full_name||'',email:data.user?.email||''};
    write('profile',profile);window.dispatchEvent(new CustomEvent('dwc:profile-updated',{detail:profile}));
    const name=$('#business-name');if(name)name.textContent=profile.business||'Ma boutique';
    const owner=$('#owner-name');if(owner)owner.textContent=(profile.owner||'commerçant').split(' ')[0];
    accessNotice({...data,access,subscription:s});
    if(access===true&&s.ends_at){
     const scheduleExpiry=()=>{
      const remaining=new Date(s.ends_at).getTime()-Date.now();
      if(!Number.isFinite(remaining))return;
      if(remaining<=0){window.DWC.access=false;lockMutations('expired');return}
      setTimeout(scheduleExpiry,Math.min(remaining,2147483647));
     };
     scheduleExpiry();
    }
    if(access===false)lockMutations(s.status==='expired'?'expired':'pending');
    window.DWC.readyOk=true;resolveReady(true);
   })
   .catch(err=>{console.error('DW Commerce access check:',err);workspaceSyncReady=false;window.DWC.readyOk=false;resolveReady(false);window.DWC.access=false;lockMutations('unverified');const host=$('.dashboard-content')||$('.storefront');if(host&&!host.querySelector('.access-notice')){lockMutations();host.insertAdjacentHTML('afterbegin','<div class="access-notice locked-notice"><div><strong>Vérification de votre accès indisponible</strong><span>Actualisez la page ou vérifiez votre connexion avant de modifier vos données.</span></div><a class="btn btn-primary" href="subscription.html">Abonnement</a></div>')}})
 }
}
if(document.body.classList.contains('app-page')&&!location.pathname.endsWith('/subscription.html')&&localStorage.getItem('dwc_token')){
 let checking=false;
 const refreshAccess=async()=>{
  if(checking)return;checking=true;
  try{
   const token=localStorage.getItem('dwc_token');if(!token)return;
   const response=await fetch(window.DWC.api+'/api/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   const data=await response.json().catch(()=>({}));
   if(response.status===401){localStorage.removeItem('dwc_token');localStorage.removeItem('dwc_profile');location.replace('login.html');return}
   const sub=data.subscription||{};
   const inferred=sub.status==='active'||(sub.status==='trialing'&&(!sub.ends_at||new Date(sub.ends_at)>new Date()));
   const hasAccess=typeof data.access==='boolean'?data.access:inferred;
   if(!response.ok||!hasAccess){window.DWC.access=false;lockMutations(sub.status==='expired'?'expired':response.ok?'pending':'unverified');return}
   const wasLocked=document.body.classList.contains('subscription-expired')||!!document.getElementById('dwc-expired-lock');
   window.DWC.access=true;window.DWC.subscription=sub;
   if(wasLocked){location.reload();return}
   if(data.subscription?.ends_at){
    const remaining=new Date(data.subscription.ends_at).getTime()-Date.now();
    if(Number.isFinite(remaining)&&remaining<=0){window.DWC.access=false;lockMutations()}
   }
  }catch(error){console.error('DW Commerce subscription refresh:',error)}
  finally{checking=false}
 };
 setInterval(refreshAccess,30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAccess()});
}
const year=$('#year');if(year)year.textContent=new Date().getFullYear();
if(!document.body.classList.contains('app-page')){window.DWC.readyOk=true;resolveReady(true)}
})();