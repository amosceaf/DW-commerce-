(()=>{'use strict';
const f=document.querySelector('#order-form'),l=document.querySelector('#orders-list');if(!f||!l)return;
const $=s=>document.querySelector(s),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses=['En attente','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
let view='active';
const get=k=>DWC.get(k,[]),set=(k,v)=>DWC.set(k,v),stamp=()=>new Date().toLocaleString('fr-FR');
function log(order,action,detail){const h=get('order_history');h.unshift({id:DWC.id(),orderId:order.id,customer:order.customer||'Client',action,detail,date:stamp()});set('order_history',h)}
function render(){
 const archived=get('orders_archive'),list=view==='archive'?archived:get('orders');
 document.querySelectorAll('.order-view').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 l.innerHTML=list.length?list.slice().reverse().map(o=>{
  const status=view==='archive'?'<span class="status">Archivée · '+safe(o.status||'En attente')+'</span>':'<select class="order-status-select" data-status="'+safe(o.id)+'" aria-label="Modifier le statut de la commande">'+statuses.map(s=>'<option value="'+s+'" '+(s===(o.status||'En attente')?'selected':'')+'>'+s+'</option>').join('')+'</select>';
  const actions=view==='archive'?'<button type="button" class="text-button restore-order" data-restore="'+safe(o.id)+'">Restaurer</button><button type="button" class="text-button permanent-delete" data-purge="'+safe(o.id)+'">Supprimer définitivement</button>':'<button type="button" class="text-button archive-order" data-archive="'+safe(o.id)+'">Archiver</button>';
  return '<tr><td>#'+safe(o.id)+'</td><td>'+safe(o.customer)+'</td><td>'+DWC.money(o.amount)+'</td><td>'+status+'</td><td>'+safe(o.date)+'</td><td class="order-actions">'+actions+'</td></tr>';
 }).join(''):'<tr><td colspan="6" class="empty-state">'+(view==='archive'?'Aucune commande archivée.':'Aucune commande enregistrée.')+'</td></tr>';
}
f.addEventListener('submit',e=>{
 e.preventDefault();
 if(DWC.access===false){DWC.toast('Votre abonnement doit être actif pour créer une commande.');return}
 const d=Object.fromEntries(new FormData(f)),a=get('orders');
 const order={...d,id:DWC.id(),amount:Number(d.amount),status:d.status||'En attente',date:new Date().toLocaleDateString('fr-FR'),createdAt:stamp()};
 a.push(order);set('orders',a);log(order,'Création','Commande créée avec le statut : '+order.status);DWC.logActivity('Commande créée','#'+order.id+' · '+order.customer+' · '+DWC.money(order.amount)+' · '+order.status,{category:'Commandes'});
 f.reset();render();DWC.toast('Commande enregistrée.');
});
document.addEventListener('change',e=>{
 const sel=e.target.closest('select[data-status]');if(!sel)return;
 const a=get('orders'),i=a.findIndex(o=>String(o.id)===sel.dataset.status);if(i<0)return;
 const old=a[i].status||'En attente';if(old===sel.value)return;
 a[i].status=sel.value;a[i].updatedAt=stamp();set('orders',a);
 log(a[i],'Changement de statut',old+' → '+sel.value);DWC.logActivity('Statut de commande modifié','#'+a[i].id+' · '+old+' → '+sel.value,{category:'Commandes'});
 DWC.toast('Statut mis à jour : '+sel.value);render();
});
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-view]');if(tab){view=tab.dataset.view;render();return}
 const archive=e.target.closest('[data-archive]');if(archive){
  const id=archive.dataset.archive,a=get('orders'),i=a.findIndex(x=>String(x.id)===id);if(i<0)return;
  const [item]=a.splice(i,1);item.archivedAt=stamp();set('orders',a);
  const bin=get('orders_archive');bin.push(item);set('orders_archive',bin);
  log(item,'Archivage','Commande déplacée dans les commandes archivées');DWC.logActivity('Commande archivée','#'+item.id+' · '+item.customer,{category:'Commandes'});render();DWC.toast('Commande archivée.');return;
 }
 const restore=e.target.closest('[data-restore]');if(restore){
  const bin=get('orders_archive'),i=bin.findIndex(x=>String(x.id)===restore.dataset.restore);if(i<0)return;
  const [item]=bin.splice(i,1);delete item.archivedAt;const a=get('orders');a.push(item);
  set('orders_archive',bin);set('orders',a);log(item,'Restauration','Commande rétablie dans les commandes actives');DWC.logActivity('Commande restaurée','#'+item.id+' · '+item.customer,{category:'Commandes'});
  render();DWC.toast('Commande restaurée.');return;
 }
 const purge=e.target.closest('[data-purge]');if(purge){
  if(!confirm('Supprimer définitivement cette commande ? Cette action est irréversible.'))return;
  const bin=get('orders_archive'),i=bin.findIndex(x=>String(x.id)===purge.dataset.purge);if(i<0)return;
  const [item]=bin.splice(i,1);set('orders_archive',bin);log(item,'Suppression définitive','Commande supprimée des archives');DWC.logActivity('Commande supprimée définitivement','#'+item.id+' · '+item.customer,{category:'Commandes'});
  render();DWC.toast('Commande supprimée définitivement.');
 }
});
render();
})();