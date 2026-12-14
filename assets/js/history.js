(()=>{'use strict';
const host=document.querySelector('#history-list');if(!host)return;
const get=k=>DWC.get(k,[]),set=(k,v)=>DWC.set(k,v);
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function addLegacyEntries(){
 const h=get('order_history'),known=new Set(h.map(x=>String(x.orderId)+'|'+String(x.action)));
 [...get('orders'),...get('orders_archive')].forEach(o=>{
  const key=String(o.id)+'|Commande existante';
  if(!known.has(key)){
   h.push({id:DWC.id(),orderId:o.id,customer:o.customer||'Client',action:'Commande existante',detail:'Statut actuel : '+(o.status||'En attente')+' · Montant : '+DWC.money(o.amount),date:o.createdAt||o.date||'Date antérieure non disponible'});
   known.add(key);
  }
 });
 set('order_history',h);
}
function render(){
 addLegacyEntries();
 const rows=get('order_history').slice().sort((a,b)=>{
  const da=Date.parse(a.date)||0,db=Date.parse(b.date)||0;
  return db-da;
 });
 host.innerHTML=rows.length?rows.map(h=>'<tr><td>#'+safe(h.orderId)+'</td><td>'+safe(h.customer)+'</td><td><strong>'+safe(h.action)+'</strong></td><td>'+safe(h.detail)+'</td><td>'+safe(h.date)+'</td></tr>').join(''):'<tr><td colspan="5" class="empty-state">Aucune opération enregistrée pour le moment.</td></tr>';
}
render();
})();