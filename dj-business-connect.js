
(() => {
'use strict';
const API='https://script.google.com/macros/s/AKfycbxZt-FCxq_iC5_tDpyholxinAszfvvgNN3HUqGKMhkQ73rj7YeB2XyAKcPbycEqY5q2/exec';
const phone='919106465665';
const grid=document.getElementById('djbc-product-grid');
const status=document.getElementById('djbc-products-status');
const form=document.getElementById('djbc-enquiry-form');
const selectedWrap=document.getElementById('djbc-selected-items');
const selectedCount=document.getElementById('djbc-selected-count');
const message=document.getElementById('djbc-form-message');
const products=new Map(), selected=new Map();
document.getElementById('djbc-year').textContent=String(new Date().getFullYear());
const text=v=>String(v??'').trim();
function jsonp(url,callbackName){return new Promise((resolve,reject)=>{const s=document.createElement('script');let done=false;const timer=setTimeout(()=>finish(new Error('સમય પૂરો થયો. ફરી પ્રયાસ કરો.')),18000);function finish(err,data){if(done)return;done=true;clearTimeout(timer);s.remove();try{delete window[callbackName]}catch(_){window[callbackName]=undefined}err?reject(err):resolve(data)}window[callbackName]=data=>finish(null,data);s.onerror=()=>finish(new Error('પ્રોડક્ટ્સ લોડ થઈ શક્યા નથી.'));s.src=url;s.dataset.callback=callbackName;document.head.appendChild(s)})}
function productName(p){return text(p.nameGujarati||p.nameEnglish||p.productId)}
function renderSelected(){
 selectedWrap.replaceChildren();
 selectedCount.textContent=`${selected.size} selected`;
 if(!selected.size){const p=document.createElement('p');p.className='djbc-selected-empty';p.textContent='હજુ કોઈ પ્રોડક્ટ પસંદ કરી નથી. ઉપરથી પ્રોડક્ટ પસંદ કરો.';selectedWrap.append(p);return}
 selected.forEach((item,id)=>{
  const row=document.createElement('div');row.className='djbc-selected-item';
  const top=document.createElement('div');top.className='djbc-selected-item-top';
  const title=document.createElement('strong');title.textContent=item.name;
  const remove=document.createElement('button');remove.type='button';remove.textContent='Remove ×';remove.addEventListener('click',()=>{selected.delete(id);renderSelected();const card=grid.querySelector(`[data-id="${CSS.escape(id)}"] button`);if(card){card.textContent='Add to enquiry +';card.classList.remove('is-added')}});
  top.append(title,remove);
  const fields=document.createElement('div');fields.className='djbc-item-fields';
  [['Quantity','quantity','number','1'],['Colour','colour','text','Preferred colour'],['Customization','customization','text','Design / customization']].forEach(([label,key,type,placeholder])=>{
   const wrap=document.createElement('label');wrap.textContent=label;
   const input=document.createElement('input');input.type=type;input.placeholder=placeholder;input.value=item[key];if(type==='number'){input.min='1';input.max='10000';input.step='1'}
   input.addEventListener('input',()=>{item[key]=input.value});wrap.append(input);fields.append(wrap);
  });
  row.append(top,fields);selectedWrap.append(row);
 });
}
function addProduct(id,button){
 const p=products.get(id);if(!p)return;
 if(selected.has(id)){message.textContent='આ પ્રોડક્ટ પહેલેથી પસંદ કરેલી છે.';return}
 selected.set(id,{productId:id,name:productName(p),quantity:'1',colour:'',customization:''});
 button.textContent='Added ✓';button.classList.add('is-added');renderSelected();message.textContent='પ્રોડક્ટ enquiry listમાં ઉમેરાઈ ગઈ છે.';
}
function renderProducts(list){
 grid.replaceChildren();
 if(!list.length){grid.textContent='હાલમાં કોઈ Active પ્રોડક્ટ ઉપલબ્ધ નથી.';return}
 list.forEach(p=>{
  const id=text(p.productId);if(!id)return;
  products.set(id,p);
  const card=document.createElement('article');card.className='djbc-product-card';card.dataset.id=id;
  const img=document.createElement('img');img.loading='lazy';img.alt=productName(p);img.src=text(p.mainImageUrl)||'brand-logo.png';img.onerror=()=>{img.src='brand-logo.png'};
  const body=document.createElement('div');body.className='djbc-product-card-body';
  const cat=document.createElement('small');cat.textContent=text(p.category)||'HANDMADE COLLECTION';
  const title=document.createElement('h3');title.textContent=productName(p);
  const button=document.createElement('button');button.type='button';button.textContent='Add to enquiry +';button.addEventListener('click',()=>addProduct(id,button));
  body.append(cat,title,button);card.append(img,body);grid.append(card);
 });
 initScrollReveal();
}

function initScrollReveal(){
 const selectors=[
  '.djbc-intro-band > *','.djbc-section-heading > *',
  '.djbc-audience-grid article','.djbc-why-photo','.djbc-why-copy > *',
  '.djbc-catalogue-heading > *','.djbc-product-tools','.djbc-product-card',
  '.djbc-catalogue-footnote','.djbc-process-grid article',
  '.djbc-enquiry-aside > *','.djbc-enquiry-form > *'
 ];
 const nodes=document.querySelectorAll(selectors.join(','));
 nodes.forEach(node=>{
  if(node.hasAttribute('data-djbc-reveal'))return;
  node.setAttribute('data-djbc-reveal','');
 });
 if(!('IntersectionObserver' in window)){
  nodes.forEach(node=>node.classList.add('djbc-revealed'));return;
 }
 if(!window.djbcRevealObserver){
  window.djbcRevealObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.isIntersecting){
     entry.target.classList.add('djbc-revealed');
     window.djbcRevealObserver.unobserve(entry.target);
    }
   });
  },{threshold:0.12,rootMargin:'0px 0px -35px 0px'});
 }
 nodes.forEach(node=>{if(!node.classList.contains('djbc-revealed'))window.djbcRevealObserver.observe(node)});
}

async function loadProducts(){
 try{
  const cb='djbcProducts_'+Date.now();
  const data=await jsonp(`${API}?action=wholesaleProducts&callback=${cb}&_=${Date.now()}`,cb);
  const list=data&&data.success&&Array.isArray(data.products)?data.products:[];
  renderProducts(list);status.textContent=`${list.length} Active products available`;
 }catch(e){status.textContent=e.message;grid.textContent='પ્રોડક્ટ્સ હાલમાં લોડ થઈ શક્યા નથી. કૃપા કરીને WhatsApp પર સંપર્ક કરો.'}
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!form.reportValidity())return;
 if(!selected.size){message.textContent='કૃપા કરીને ઓછામાં ઓછી એક પ્રોડક્ટ પસંદ કરો.';document.getElementById('djbc-product-grid').scrollIntoView({behavior:'smooth'});return}
 const fd=new FormData(form),mobile=text(fd.get('mobile')).replace(/\D/g,''),wa=text(fd.get('whatsapp')).replace(/\D/g,'');
 if(!/^[6-9]\d{9}$/.test(mobile)){message.textContent='યોગ્ય 10 અંકનો મોબાઇલ નંબર દાખલ કરો.';return}
 if(wa&&!/^[6-9]\d{9}$/.test(wa)){message.textContent='યોગ્ય WhatsApp નંબર દાખલ કરો.';return}
 const items=[...selected.values()].map(x=>({productId:x.productId,quantity:Number(x.quantity),colour:text(x.colour),customization:text(x.customization),notes:''}));
 if(items.some(x=>!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>10000)){message.textContent='દરેક પ્રોડક્ટનો જથ્થો 1 થી 10000 વચ્ચે હોવો જોઈએ.';return}
 const payload={action:'submitWholesaleEnquiry',customerName:text(fd.get('customerName')),businessName:text(fd.get('businessName')),mobile,whatsapp:wa||mobile,email:text(fd.get('email')),city:text(fd.get('city')),state:text(fd.get('state')),businessType:text(fd.get('businessType')),additionalMessage:text(fd.get('additionalMessage')),items};
 const btn=form.querySelector('.djbc-submit');btn.disabled=true;btn.textContent='Sending enquiry...';message.textContent='તમારી પૂછપરછ મોકલાઈ રહી છે...';
 try{
  await fetch(API,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
  const lines=items.map((x,i)=>`${i+1}. ${selected.get(x.productId).name} | Qty: ${x.quantity}${x.colour?` | Colour: ${x.colour}`:''}${x.customization?` | Custom: ${x.customization}`:''}`).join('\n');
  const waMsg=`નમસ્તે Divyajyot Hastkala,\nDJ Business Connect enquiry:\nName: ${payload.customerName}\nBusiness: ${payload.businessName}\nMobile: ${mobile}\nCity: ${payload.city}, ${payload.state}\nBusiness Type: ${payload.businessType}\n\nProducts:\n${lines}\n\nAdditional: ${payload.additionalMessage}`;
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(waMsg)}`,'_blank','noopener,noreferrer');
  message.textContent='પૂછપરછ મોકલવાનો પ્રયાસ થયો છે. WhatsAppમાં વિગતો મોકલીને અમારી ટીમ સાથે સંપર્ક કન્ફર્મ કરો.';
  if(typeof window.gtag==='function')window.gtag('event','wholesale_enquiry_submitted',{items:items.length});
 }catch(_){message.textContent='પૂછપરછ મોકલી શકાઈ નથી. કૃપા કરીને WhatsApp પર સીધો સંપર્ક કરો.'}
 finally{btn.disabled=false;btn.innerHTML='Send Business Enquiry <span>↗</span>'}
});
const menu=document.querySelector('.djbc-topbar .menu'),nav=document.getElementById('djbc-nav');
menu?.addEventListener('click',()=>{const open=!nav.classList.contains('is-open');nav.classList.toggle('is-open',open);menu.setAttribute('aria-expanded',String(open));});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('is-open');menu?.setAttribute('aria-expanded','false')}));
initScrollReveal();
loadProducts();
})();
