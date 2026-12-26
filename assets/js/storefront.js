DWC.ready.then(()=>{'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 const p=DWC.get('profile',{}),products=DWC.get('products',[]);
 const name=$('#store-name'),desc=$('#store-description'),details=$('#store-company-details'),count=$('#store-count'),root=$('#store-products');
 if(name)name.textContent=p.business||'Nom de votre entreprise';
 if(desc)desc.textContent=p.description||'Découvrez les produits et l’activité de votre entreprise.';
 if(details){
  const bits=[];
  if(p.owner)bits.push('<span><small>RESPONSABLE</small><strong>'+esc(p.owner)+'</strong></span>');
  if(p.email)bits.push('<span><small>CONTACT</small><a href="mailto:'+esc(p.email)+'">'+esc(p.email)+'</a></span>');
  if(p.phone)bits.push('<span><small>TÉLÉPHONE</small><a href="tel:'+esc(p.phone)+'">'+esc(p.phone)+'</a></span>');
  if(p.address)bits.push('<span><small>ADRESSE</small><strong>'+esc(p.address)+'</strong></span>');
  details.innerHTML=bits.join('');
 }
 if(count)count.textContent=products.length+' produit(s)';
 if(!root)return;
 root.innerHTML=products.length?products.map(x=>{
  const stock=Number(x.stock||0),available=stock>0;
  return '<article class="store-product"><div class="product-placeholder" aria-hidden="true"><span>▧</span><small>PRODUIT</small></div><div class="store-product-info"><h3>'+esc(x.name)+'</h3><strong class="store-product-price">'+DWC.money(x.price)+'</strong><span class="store-stock '+(available?'in-stock':'out-stock')+'">'+(available?'En stock : '+stock:'Rupture de stock')+'</span></div></article>';
 }).join(''):'<div class="store-empty"><span class="store-empty-icon">▧</span><h3>Aucun produit dans le catalogue</h3><p>Les produits ajoutés dans la rubrique « Produits » de votre espace commerçant apparaîtront ici.</p><a class="btn btn-primary" href="products.html">Ajouter un produit</a></div>';
}
render();
window.addEventListener('dwc:profile-updated',render);
window.addEventListener('pageshow',render);
});
