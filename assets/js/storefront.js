(()=>{'use strict';
const p=DWC.get('profile',{}),products=DWC.get('products',[]);
const name=document.querySelector('#store-name'),count=document.querySelector('#store-count'),root=document.querySelector('#store-products');
if(name)name.textContent=p.business||'Ma boutique';
if(count)count.textContent=products.length+' produit(s) au catalogue';
if(!root)return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
root.innerHTML=products.length?products.map(x=>{
 const stock=Number(x.stock||0),available=stock>0;
 return '<article class="store-product"><div class="product-placeholder" aria-hidden="true"><span>DW</span><small>APERÇU PRODUIT</small></div><div class="store-product-info"><h3>'+esc(x.name)+'</h3><strong class="store-product-price">'+DWC.money(x.price)+'</strong><span class="store-stock '+(available?'in-stock':'out-stock')+'">'+(available?'Disponible · '+stock+' en stock':'Indisponible · rupture de stock')+'</span></div></article>';
}).join(''):'<div class="store-empty"><span class="store-empty-icon">▧</span><h3>Votre catalogue est vide</h3><p>Les produits que vous ajoutez dans la rubrique « Produits » apparaîtront ici automatiquement.</p></div>';
})();