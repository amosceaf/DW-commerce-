(()=>{'use strict';
const f=document.querySelector('#order-form'),l=document.querySelector('#orders-list');if(!f||!l)return;
const $=s=>document.querySelector(s),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses=['En attente','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
let view='active';
const get=(key)=>DWC.get(key,[]);
const set=(key,value)=>DWC.set(key,value);
const stamp=()=>new Date().toLocaleString('fr-FR');
function log(order,action,detail){const h=get('order_history');h.unshift({id:DWC.id(),orderId:order.id,customer:order.customer||'Client',action,detail,date:stamp()});set('order_history',h)}
function ensureLegacyHistory(){
 const history=get('order_history');
 const known=new Set(history.filter(h=>h.action==='Création').map(h=>String(h.orderId)));
 [...get('orders'),...get('orders_archive')].forEach(order=>{
  if(!known.has(String(order.id))){
   history.push({id:DWC.id(),orderId:order.id,customer:order.customer||'Client',action:'Commande existante',detail:'Statut actuel : '+(order.status||'En attente')+' · Montant : '+DWC.money(order.amount),date:order.createdAt||order.date||'Date antérieure non disponible'});
   known.add(String(order.id));
  }
 });
 set('order_history',history);
}
function render(){
 const active=get('orders'),archived=get('orders_archive');
 if(view==='history')ensureLegacyHistory();
 const history=get('order_history');
 $('#order-history-panel').hidden=view!=='history';
 $('.orders-toolbar')?.classList.toggle('history-mode',view==='history');
 document.querySelectorAll('.order-view').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 if(view==='history'){
  const rows=history.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date),'fr'));
  l.innerHTML=rows.length?rows.map(h=>'<tr><td>#'+safe(h.orderId)+'</td><td>'+safe(h.customer)+'</td><td><strong>'+safe(h.action)+'</strong></td><td>'+safe(h.detail)+'</td><td>'+safe(h.date)+'</td></tr>').join(''):'<tr><td colspan="5" class="empty-state">Aucun historique disponible.</td></tr>';
  $('#orders-head').innerHTML='<tr><th>Commande</th><th>Client</th><th>Action</th><th>Détail</th><th>Date / heure</th></tr>';
  return;
 }
 $('#orders-head').innerHTML='<tr><th>Référence</th><th>Client</th><th>Montant</th><th>Statut</th><th>Date</th><th>Actions</th></tr>';
 const list=view==='archive'?archived:active;
 l.innerHTML=list.length?list.slice().reverse().map(o=>{
  const status=view==='archive'?'<span class="status">Archivée</span>':'<select class="order-status-select" data-status="'+safe(o.id)+'" aria-label="Modifier le statut de la commande">'+statuses.map(s=>'<option '+(s===o.status?'selected':'')+'>'+s+'</option>').join('')+'</select>';
  const actions=view==='archive'?'<button type="button" class="text-button restore-order" data-restore="'+safe(o.id)+'">Restaurer</button><button type="button" class="text-button permanent-delete" data-purge="'+safe(o.id)+'">Effacer définitivement</button>':'<button type="button" class="text-button archive-order" data-archive="'+safe(o.id)+'">Archiver</button>';
  return '<tr><td>#'+safe(o.id)+'</td><td>'+safe(o.customer)+'</td><td>'+DWC.money(o.amount)+'</td><td>'+status+'</td><td>'+safe(o.date)+'</td><td class="order-actions">'+actions+'</td></tr>'
 }).join(''):'<tr><td colspan="6" class="empty-state">'+(view==='archive'?'La corbeille est vide.':'Aucune commande enregistrée.')+'</td></tr>';
}
f.addEventListener('submit',e=>{e.preventDefault();if(DWC.access===false){DWC.toast('Activez votre abonnement pour enregistrer une commande.');return}const d=Object.fromEntries(new FormData(f));const a=get('orders');const order={...d,id:DWC.id(),amount:Number(d.amount),date:new Date().toLocaleDateString('fr-FR'),createdAt:stamp()};a.push(order);set('orders',a);log(order,'Création','Commande enregistrée');f.reset();render();DWC.toast('Commande enregistrée.')});
document.addEventListener('change',e=>{const sel=e.target.closest('[data-status]');if(!sel)return;const a=get('orders'),i=a.findIndex(o=>String(o.id)===sel.dataset.status);if(i<0)return;const old=a[i].status||'En attente';if(old===sel.value)return;a[i].status=sel.value;a[i].updatedAt=stamp();set('orders',a);log(a[i],'Changement de statut',old+' → '+sel.value);render();DWC.toast('Statut de la commande mis à jour.')});
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-view]');if(tab){view=tab.dataset.view;render();return}
 const archive=e.target.closest('[data-archive]');if(archive){const id=archive.dataset.archive,a=get('orders'),i=a.findIndex(x=>String(x.id)===id);if(i<0)return;const [item]=a.splice(i,1);item.archivedAt=stamp();set('orders',a);const bin=get('orders_archive');bin.push(item);set('orders_archive',bin);log(item,'Archivage','Commande déplacée dans la corbeille');render();DWC.toast('Commande archivée. Vous pourrez la restaurer.');return}
 const restore=e.target.closest('[data-restore]');if(restore){const bin=get('orders_archive'),i=bin.findIndex(x=>String(x.id)===restore.dataset.restore);if(i<0)return;const [item]=bin.splice(i,1);delete item.archivedAt;const a=get('orders');a.push(item);set('orders_archive',bin);set('orders',a);log(item,'Restauration','Commande restaurée dans les commandes actives');render();DWC.toast('Commande restaurée.');return}
 const purge=e.target.closest('[data-purge]');if(purge){if(!confirm('Effacer définitivement cette commande ? Cette action est irréversible.'))return;const bin=get('orders_archive'),i=bin.findIndex(x=>String(x.id)===purge.dataset.purge);if(i<0)return;const [item]=bin.splice(i,1);set('orders_archive',bin);log(item,'Suppression définitive','Commande effacée de la corbeille');render();DWC.toast('Commande effacée définitivement.')}
});
render();
})();