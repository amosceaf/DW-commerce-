DWC.ready.then(()=>{if(DWC.readyOk===false)return;'use strict';
const host=document.querySelector('#history-content'),form=document.querySelector('#activity-note-form'),filter=document.querySelector('#history-filter'),weekSelect=document.querySelector('#week-filter'),weekWrap=document.querySelector('#week-filter-wrap'),count=document.querySelector('#history-count');
if(!host)return;
const get=k=>DWC.get(k,[]),set=(k,v)=>DWC.set(k,v),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function weekInfo(value){
 const d=new Date(value);if(Number.isNaN(d.getTime()))return {key:'unknown',label:'Date non disponible'};
 const date=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=date.getUTCDay()||7;date.setUTCDate(date.getUTCDate()+4-day);
 const year=date.getUTCFullYear(),start=new Date(Date.UTC(year,0,1));const number=Math.ceil((((date-start)/86400000)+1)/7);
 const monday=new Date(d);monday.setDate(d.getDate()-((d.getDay()+6)%7));monday.setHours(0,0,0,0);const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);
 return {key:year+'-S'+String(number).padStart(2,'0'),label:'Semaine '+number+' · du '+monday.toLocaleDateString('fr-FR')+' au '+sunday.toLocaleDateString('fr-FR')};
}
function legacyDate(value){const raw=String(value||''),m=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);if(m)return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),Number(m[4]||0),Number(m[5]||0),Number(m[6]||0)).toISOString();const d=new Date(raw);return Number.isNaN(d.getTime())?new Date().toISOString():d.toISOString()}
function migrateLegacy(){const entries=get('activity_log',[]),seen=new Set(entries.map(x=>x.legacyId).filter(Boolean));get('order_history',[]).forEach(h=>{if(seen.has(String(h.id)))return;entries.push({id:DWC.id(),legacyId:String(h.id),action:h.action||'Opération de commande',detail:(h.orderId?'Commande #'+h.orderId+' · ':'')+(h.customer||'')+' '+(h.detail||''),category:'Commandes',createdAt:legacyDate(h.date)});seen.add(String(h.id))});set('activity_log',entries)}
function rebuildWeeks(entries){const previous=weekSelect.value;const keys=[...new Set(entries.map(x=>weekInfo(x.createdAt).key))].filter(x=>x!=='unknown').sort().reverse();const current=weekInfo(new Date()).key;weekSelect.innerHTML='<option value="all">Toutes</option>'+keys.map(k=>'<option value="'+k+'">'+k+'</option>').join('');weekSelect.value=keys.includes(previous)?previous:'all';if(!keys.includes(current)&&weekSelect.value===current)weekSelect.value='all'}
function render(){
 migrateLegacy();const entries=get('activity_log',[]),mode=filter.value,current=weekInfo(new Date()).key,active=entries.filter(x=>!x.deletedAt),trash=entries.filter(x=>x.deletedAt);
 rebuildWeeks(active);weekWrap.hidden=mode!=='all';
 let shown=mode==='trash'?trash:mode==='current'?active.filter(x=>weekInfo(x.createdAt).key===current):active;
 if(mode==='all'&&weekSelect.value!=='all')shown=shown.filter(x=>weekInfo(x.createdAt).key===weekSelect.value);
 count.textContent=mode==='trash'?trash.length+' élément(s) dans la corbeille':shown.length+' activité(s) affichée(s)';
 if(!shown.length){host.innerHTML='<div class="chart-empty">'+(mode==='trash'?'La corbeille est vide.':mode==='current'?'Aucune activité cette semaine pour le moment.':'Aucune activité pour cette sélection.')+'</div>';return}
 const groups=new Map();shown.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).forEach(x=>{const w=weekInfo(x.createdAt);if(!groups.has(w.key))groups.set(w.key,{label:w.label,items:[]});groups.get(w.key).items.push(x)});
 host.innerHTML=[...groups.entries()].map(([key,g])=>'<section class="activity-week"><header><div><h3>'+safe(g.label)+'</h3><small>'+g.items.length+' activité(s)</small></div>'+((mode==='all'||mode==='current')?'<button type="button" class="text-button week-delete" data-week="'+safe(key)+'">Supprimer cette semaine</button>':'')+'</header><div class="activity-cards">'+g.items.map(x=>'<article class="activity-card"><div class="activity-marker">◷</div><div class="activity-main"><div class="activity-card-top"><strong>'+safe(x.action)+'</strong><span class="activity-category">'+safe(x.category||'Général')+'</span></div><p>'+safe(x.detail)+'</p><small>'+new Date(x.createdAt).toLocaleString('fr-FR')+'</small></div><div class="activity-actions">'+(mode==='trash'?'<button type="button" class="text-button restore-activity" data-restore="'+safe(x.id)+'">Restaurer</button><button type="button" class="text-button permanent-activity-delete" data-purge="'+safe(x.id)+'">Effacer définitivement</button>':'<button type="button" class="text-button delete-activity" data-delete="'+safe(x.id)+'">Supprimer</button>')+'</div></article>').join('')+'</div></section>').join('');
}
form?.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(form));DWC.logActivity(d.title,d.detail||'Note de travail ajoutée',{category:'Note de travail'});form.reset();filter.value='current';render();DWC.toast('Note ajoutée à cette semaine.')});
filter?.addEventListener('change',render);weekSelect?.addEventListener('change',render);
host.addEventListener('click',e=>{
 const del=e.target.closest('[data-delete]');if(del){const a=get('activity_log'),item=a.find(x=>x.id===del.dataset.delete);if(!item)return;item.deletedAt=new Date().toISOString();set('activity_log',a);render();DWC.toast('Activité déplacée dans la corbeille.');return}
 const restore=e.target.closest('[data-restore]');if(restore){const a=get('activity_log'),item=a.find(x=>x.id===restore.dataset.restore);if(!item)return;delete item.deletedAt;set('activity_log',a);render();DWC.toast('Activité restaurée.');return}
 const purge=e.target.closest('[data-purge]');if(purge){if(!confirm('Effacer définitivement cette activité ?'))return;set('activity_log',get('activity_log').filter(x=>x.id!==purge.dataset.purge));render();DWC.toast('Activité effacée définitivement.');return}
 const week=e.target.closest('[data-week]');if(week){const key=week.dataset.week;if(!confirm('Envoyer toutes les activités de '+key+' dans la corbeille ? Tu pourras les restaurer.'))return;const a=get('activity_log');a.forEach(x=>{if(!x.deletedAt&&weekInfo(x.createdAt).key===key)x.deletedAt=new Date().toISOString()});set('activity_log',a);render();DWC.toast('Semaine déplacée dans la corbeille.')}
});
render();
});
