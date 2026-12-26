DWC.ready.then(()=>{if(DWC.readyOk===false)return;'use strict';
const f=document.querySelector('#order-form'),l=document.querySelector('#orders-list');if(!f||!l)return;
const $=s=>document.querySelector(s),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statuses=['En attente','Confirmée','En préparation','Expédiée','Livrée','Annulée'];
let view='active';
const get=k=>DWC.get(k,[]),set=(k,v)=>DWC.set(k,v),stamp=()=>new Date().toLocaleString('fr-FR');
const productSelect=$('#order-product'),quantityInput=$('#order-quantity'),amountInput=$('#order-amount'),hint=$('#order-stock-hint');
function selectedProduct(){return get('products').find(p=>String(p.id)===String(productSelect?.value))}
function updateQuote(){
 const p=selectedProduct(),qty=Math.max(1,Number(quantityInput?.value)||1);
 if(amountInput)amountInput.value=p?String(Number(p.price||0)*qty):'';
 if(hint)hint.textContent=p?'Prix unitaire : '+DWC.money(p.price)+' · Stock disponible : '+Number(p.stock||0)+' · Total : '+DWC.money(Number(p.price||0)*qty):'Sélectionnez un article pour voir son prix et son stock disponible.';
 if(quantityInput&&p){quantityInput.max=String(Math.max(1,Number(p.stock||0)))}
}
function fillProducts(){
 if(!productSelect)return;
 const previous=productSelect.value,products=get('products');
 productSelect.innerHTML='<option value="">Choisir un produit du catalogue</option>'+products.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+' — '+DWC.money(p.price)+' (stock : '+Number(p.stock||0)+')</option>').join('');
 if(products.some(p=>String(p.id)===previous))productSelect.value=previous;
 updateQuote();
}
function log(order,action,detail){const h=get('order_history');h.unshift({id:DWC.id(),orderId:order.id,customer:order.customer||'Client',action,detail,date:stamp()});set('order_history',h)}
function moveStock(productId,delta,reason){
 const products=get('products'),p=products.find(x=>String(x.id)===String(productId));if(!p)return {ok:false,missing:true};
 const before=Number(p.stock||0),after=before+delta;if(after<0)return {ok:false,stock:before};
 p.stock=after;set('products',products);
 DWC.logActivity('Stock mis à jour automatiquement',p.name+' : '+before+' → '+after+' unité(s) · '+reason,{category:'Stocks'});
 return {ok:true,product:p,before,after};
}
function render(){
 const archived=get('orders_archive'),list=view==='archive'?archived:get('orders');
 document.querySelectorAll('.order-view').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 l.innerHTML=list.length?list.slice().reverse().map(o=>{
  const status=view==='archive'?'<span class="status">Archivée · '+safe(o.status||'En attente')+'</span>':'<select class="order-status-select" data-status="'+safe(o.id)+'" aria-label="Modifier le statut de la commande">'+statuses.map(s=>'<option value="'+s+'" '+(s===(o.status||'En attente')?'selected':'')+'>'+s+'</option>').join('')+'</select>';
  const actions=view==='archive'?'<button type="button" class="text-button restore-order" data-restore="'+safe(o.id)+'">Restaurer</button><button type="button" class="text-button permanent-delete" data-purge="'+safe(o.id)+'">Supprimer définitivement</button>':'<button type="button" class="text-button archive-order" data-archive="'+safe(o.id)+'">Archiver</button>';
  const item=o.productName?'<strong>'+safe(o.productName)+'</strong><br><small>'+Number(o.quantity||1)+' article(s)</small>':'<span class="muted">Non renseigné</span>';
  return '<tr><td>#'+safe(o.id)+'</td><td>'+safe(o.customer)+'</td><td>'+item+'</td><td>'+DWC.money(o.amount)+'</td><td>'+status+'</td><td>'+safe(o.date)+'</td><td class="order-actions">'+actions+'</td></tr>';
 }).join(''):'<tr><td colspan="7" class="empty-state">'+(view==='archive'?'Aucune commande archivée.':'Aucune commande enregistrée.')+'</td></tr>';
}
productSelect?.addEventListener('change',updateQuote);quantityInput?.addEventListener('input',updateQuote);
f.addEventListener('submit',e=>{
 e.preventDefault();
 if(DWC.access===false){DWC.toast('Votre abonnement doit être actif pour créer une commande.');return}
 const d=Object.fromEntries(new FormData(f)),products=get('products'),product=products.find(p=>String(p.id)===String(d.productId)),quantity=Math.floor(Number(d.quantity));
 if(!product){DWC.toast('Choisissez un article présent dans votre catalogue.');return}
 if(!Number.isInteger(quantity)||quantity<1){DWC.toast('La quantité doit être au moins égale à 1.');return}
 const stock=Number(product.stock||0),status=d.status||'En attente';
 if(status!=='Annulée'&&stock<quantity){DWC.toast('Stock insuffisant : '+product.name+' — '+stock+' disponible(s).');return}
 const amount=Number(product.price||0)*quantity;
 const order={id:DWC.id(),customer:d.customer,productId:product.id,productName:product.name,quantity,unitPrice:Number(product.price||0),amount,status,date:new Date().toLocaleDateString('fr-FR'),createdAt:stamp(),stockRestored:status==='Annulée'};
 if(status!=='Annulée'){
  const result=moveStock(product.id,-quantity,'commande #'+order.id);
  if(!result.ok){DWC.toast('Impossible de mettre à jour le stock.');return}
 }
 const a=get('orders');a.push(order);set('orders',a);
 log(order,'Création','Commande de '+quantity+' × '+product.name+' · '+DWC.money(amount)+' · '+status);
 DWC.logActivity('Commande créée','#'+order.id+' · '+order.customer+' · '+quantity+' × '+product.name+' · '+DWC.money(amount)+' · '+status,{category:'Commandes'});
 f.reset();if(quantityInput)quantityInput.value='1';fillProducts();render();DWC.toast('Commande enregistrée et stock mis à jour.');
});
document.addEventListener('change',e=>{
 const sel=e.target.closest('select[data-status]');if(!sel)return;
 const a=get('orders'),i=a.findIndex(o=>String(o.id)===sel.dataset.status);if(i<0)return;
 const order=a[i],old=order.status||'En attente',next=sel.value;if(old===next)return;
 const wasCancelled=old==='Annulée',willCancel=next==='Annulée';
 if(!wasCancelled&&willCancel&&order.productId){
  const result=moveStock(order.productId,Number(order.quantity||1),'annulation de la commande #'+order.id);
  if(!result.ok){DWC.toast('Le produit lié à cette commande est introuvable. Vérifiez le stock manuellement.');render();return}
  order.stockRestored=true;
 }else if(wasCancelled&&!willCancel&&order.productId){
  const result=moveStock(order.productId,-Number(order.quantity||1),'réactivation de la commande #'+order.id);
  if(!result.ok){DWC.toast('Stock insuffisant pour réactiver cette commande.');render();return}
  order.stockRestored=false;
 }
 order.status=next;order.updatedAt=stamp();set('orders',a);
 log(order,'Changement de statut',old+' → '+next);DWC.logActivity('Statut de commande modifié','#'+order.id+' · '+old+' → '+next,{category:'Commandes'});
 DWC.toast('Statut mis à jour : '+next);fillProducts();render();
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
fillProducts();render();
});
