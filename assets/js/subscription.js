(()=>{'use strict';
const API='https://dw-commerce-api.amosceaf.workers.dev',token=localStorage.getItem('dwc_token'),msg=document.querySelector('#subscription-message'),buttons=[...document.querySelectorAll('[data-plan]')],trialButton=document.querySelector('[data-start-trial]');
const say=t=>{if(msg)msg.textContent=t;};
if(!token){
 say('Connectez-vous ou créez votre compte pour choisir un abonnement ou activer les 7 jours gratuits.');
 buttons.forEach(b=>b.addEventListener('click',()=>location.href='login.html?next=subscription.html'));
 if(trialButton)trialButton.addEventListener('click',()=>location.href='login.html?next=subscription.html');
 return;
}
async function checkTrial(){
 if(!trialButton)return;
 try{
  const r=await fetch(API+'/api/auth/me',{headers:{Authorization:'Bearer '+token},cache:'no-store'}),d=await r.json().catch(()=>({}));
  if(!r.ok||!d.trial_available){trialButton.hidden=true;return;}
  trialButton.hidden=false;
 }catch{trialButton.hidden=true;}
}
async function verify(ref){
 say('Vérification du paiement auprès de SaaS Pay…');
 try{
  const r=await fetch(API+'/api/subscription/verify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({payment_reference:ref})}),d=await r.json();
  if(!r.ok)throw new Error(d.error||'Vérification impossible.');
  if(d.paid){say('Paiement confirmé. Votre espace DW Commerce est activé.');setTimeout(()=>location.href='dashboard.html',1200);}
  else say('Paiement encore en attente. Si vous venez de payer, réessayez dans quelques instants.');
 }catch(e){say(e.message||'Impossible de vérifier le paiement.');}
}
const params=new URLSearchParams(location.search);
if(params.get('payment')==='return'&&params.get('ref'))verify(params.get('ref'));
const chosen=Number(params.get('plan'));if([1,3,6,12].includes(chosen)){const b=buttons.find(x=>Number(x.dataset.plan)===chosen);if(b)b.classList.add('plan-preselected');}
buttons.forEach(btn=>btn.addEventListener('click',async()=>{
 const months=Number(btn.dataset.plan);buttons.forEach(b=>{b.disabled=true;b.textContent='Préparation…';});say('Préparation de votre paiement sécurisé sur Digital World…');
 try{const r=await fetch(API+'/api/subscription/payment-request',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({months})}),d=await r.json();if(!r.ok)throw new Error(d.error||'Impossible de préparer le paiement.');if(!d.checkout_url)throw new Error('Lien de paiement indisponible.');location.href=d.checkout_url;}
 catch(e){say(e.message||'Une erreur est survenue.');buttons.forEach(b=>{b.disabled=false;b.textContent='Choisir cette formule';});}
}));
if(trialButton)trialButton.addEventListener('click',async()=>{
 trialButton.disabled=true;trialButton.textContent='Activation…';say('Activation de votre essai gratuit…');
 try{const r=await fetch(API+'/api/subscription/trial',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{}'}),d=await r.json();if(!r.ok)throw new Error(d.error||'Impossible d’activer l’essai.');say('Votre essai gratuit de 7 jours est activé.');location.href='dashboard.html';}
 catch(e){say(e.message||'Une erreur est survenue.');trialButton.disabled=false;trialButton.textContent='Essayer gratuitement pendant 7 jours';}
});
checkTrial();
})();