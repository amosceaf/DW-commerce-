(()=>{'use strict';
const f=document.querySelector('#settings-form');
if(f){const p=DWC.get('profile',{});for(const k of ['business','owner','email'])if(f.elements[k])f.elements[k].value=p[k]||'';f.addEventListener('submit',e=>{e.preventDefault();const next={...DWC.get('profile',{}),...Object.fromEntries(new FormData(f))};DWC.set('profile',next);DWC.logActivity('Paramètres du commerce modifiés','Informations du commerce mises à jour',{category:'Paramètres'});const m=document.querySelector('#settings-message');if(m)m.textContent='Informations enregistrées sur cet appareil.';const name=document.querySelector('#business-name');if(name)name.textContent=next.business||'Ma boutique';DWC.toast('Paramètres enregistrés.')})}
const choices=[...document.querySelectorAll('[data-theme-choice]')];
function sync(){const t=localStorage.getItem('dwc_theme')||'light';choices.forEach(b=>{const active=b.dataset.themeChoice===t;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))})}
choices.forEach(b=>b.addEventListener('click',()=>{DWC.applyTheme(b.dataset.themeChoice);DWC.logActivity('Thème modifié',b.dataset.themeChoice==='dark'?'Thème noir activé':'Thème blanc activé',{category:'Apparence'});sync();const m=document.querySelector('#theme-message');if(m)m.textContent='Thème appliqué et enregistré.';DWC.toast('Thème mis à jour.') }));sync();
})();
