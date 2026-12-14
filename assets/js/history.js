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
function toTime(value){
 const raw=String(value||'');
 const fr=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
 if(fr)return new Date(Number(fr[3]),Number(fr[2])-1,Number(fr[1]),Number(fr[4]||0),Number(fr[5]||0),Number(fr[6]||0)).getTime();
 const parsed=Date.parse(raw);return Number.isFinite(parsed)?parsed:0;
}
function render(){
 addLegacyEntries();
 const rows=get('order_history').slice().sort((a,b)=>toTime(b.date)-toTime(a.date));
 host.innerHTML=rows.length?rows.map(h=>'<tr><td>#'+safe(h.orderId)+'</td><td>'+safe(h.customer)+'</td><td><strong>'+safe(h.action)+'</strong></td><td>'+safe(h.detail)+'</td><td>'+safe(h.date)+'</td></tr>').join(''):'<tr><td colspan="5" class="empty-state">Aucune opération enregistrée pour le moment.</td></tr>';
}
render();
})();