import {products} from './catalog.mjs';
import {addItem,setQuantity,removeItem,getSummary} from './cart.mjs';

const $=selector=>document.querySelector(selector);
const productById=id=>products.find(p=>p.id===id);
const money=cents=>'¥'+(cents/100).toLocaleString('zh-CN',{maximumFractionDigits:2});
const grindNames={whole:'原豆',filter:'手冲研磨',espresso:'意式研磨'};
const storageKey='wake-coffee-cart-v1';
const bag=$('#bag-dialog'),order=$('#order-dialog');
let selected='fruit',quantity=1,size=250,grind='whole',cart=[],bagOrigin=null,orderOrigin=null;
let storageAvailable=true;
try{const saved=localStorage.getItem(storageKey);if(saved){const parsed=JSON.parse(saved);getSummary(parsed);cart=parsed;}}catch{storageAvailable=false;}

function persist(){try{localStorage.setItem(storageKey,JSON.stringify(cart));storageAvailable=true;}catch{storageAvailable=false;}}
function announce(text){$('#add-feedback').textContent=text;}
function updatePrice(){
  const p=productById(selected),total=p.prices[size]*quantity;
  $('#product-price').textContent=money(p.prices[size]);
  $('#add-price').innerHTML=money(total)+' <i aria-hidden="true">↗</i>';
  $('#quantity').value=quantity;
  const previouslyFocused=document.activeElement;
  $('#quantity-minus').disabled=quantity<=1;$('#quantity-plus').disabled=quantity>=20;
  if((previouslyFocused===$('#quantity-minus')||previouslyFocused===$('#quantity-plus'))&&previouslyFocused.disabled)$('#quantity').focus({preventScroll:true});
  $('#add-to-bag').setAttribute('aria-label',`加入购物袋：${p.name}，${size}克，${grindNames[grind]}，${quantity}袋，${money(total)}`);
}
function switchImage(img,p){
  if(img.getAttribute('src')===p.image)return;
  img.getAnimations().forEach(a=>a.cancel());
  img.src=p.image;img.alt=p.name+'原创概念咖啡包装';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.4},{opacity:1}],{duration:250,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function selectProduct(id){
  const p=productById(id);if(!p)return;selected=id;
  const index=products.indexOf(p)+1;
  $('.hero').dataset.flavor=id;$('#product-visual').dataset.flavor=id;
  switchImage($('#hero-image'),p);switchImage($('#product-image'),p);
  $('#hero-index').textContent=String(index).padStart(2,'0')+' / '+p.english;
  $('#hero-name').textContent=p.name;$('#hero-notes').textContent=p.notes.join(' · ');
  $('#hero-price').innerHTML=money(p.prices[250])+' <small>/ 250g</small>';
  $('#hero-product-panel').setAttribute('aria-labelledby','tab-'+id);$('#hero-product-panel').textContent='当前开场咖啡：'+p.name+'，'+p.notes.join('、');
  document.querySelectorAll('[role="tab"]').forEach(tab=>{const active=tab.dataset.flavor===id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
  document.querySelectorAll('input[name="flavor"]').forEach(input=>input.checked=input.value===id);
  $('#product-number').textContent='NO. '+String(index).padStart(2,'0')+' — '+p.english;
  $('#product-tag').textContent=p.tag+' / '+p.roast;$('#product-name').textContent=p.name;$('#product-description').textContent=p.description;
  $('#tasting-notes').innerHTML=p.notes.map(n=>'<span>'+n+'</span>').join('');
  $('#brew-notes').textContent=id==='fruit'?'明亮清爽的风味适合手冲。先按自己熟悉的配方冲一杯，再按口味调整。':id==='nut'?'温润坚果的风味可以从手冲或奶咖开始。喜欢更浓郁的口感，可减少加水量，按自己的习惯调整。':'可可与黑巧的醇厚联想适合浓一些的冲煮，也可以试试冰奶咖。好不好喝，由你的口味决定。';
  updatePrice();
}

$('#flavor-options').innerHTML=products.map((p,i)=>`<label class="flavor-choice" style="--swatch:${p.color}"><input type="radio" name="flavor" value="${p.id}" ${i===0?'checked':''}><span class="choice-line"><span class="swatch"></span><b>${p.name}</b></span><small>${p.tag}</small></label>`).join('');
$('#collection-grid').innerHTML=products.map((p,i)=>`<article class="coffee-card" data-flavor="${p.id}"><button class="coffee-card-media" data-choose="${p.id}" aria-label="选购${p.name}"><span>0${i+1}</span><img src="${p.image}" alt="${p.name}原创概念包装" width="1024" height="1536" loading="lazy"></button><div class="coffee-card-info"><div><h3>${p.name}</h3><p>${p.notes.join(' · ')}</p></div><strong>${money(p.prices[250])}<small>起</small></strong></div><button class="coffee-card-link" data-choose="${p.id}">选这款 <span aria-hidden="true">↗</span></button></article>`).join('');
for(const p of products){const img=new Image();img.src=p.image;}
document.querySelectorAll('[role="tab"]').forEach(tab=>{
  tab.addEventListener('click',()=>selectProduct(tab.dataset.flavor));
  tab.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const current=products.findIndex(p=>p.id===selected);const index=e.key==='Home'?0:e.key==='End'?2:(current+(e.key==='ArrowRight'?1:-1)+3)%3;selectProduct(products[index].id);$('#tab-'+products[index].id).focus({preventScroll:true});});
});
$('#flavor-options').addEventListener('change',e=>selectProduct(e.target.value));
document.querySelectorAll('input[name="size"]').forEach(input=>input.addEventListener('change',()=>{size=Number(input.value);updatePrice();}));
$('#grind').addEventListener('change',e=>{grind=e.target.value;updatePrice();});
$('#quantity-minus').addEventListener('click',()=>{quantity=Math.max(1,quantity-1);updatePrice();});
$('#quantity-plus').addEventListener('click',()=>{quantity=Math.min(20,quantity+1);updatePrice();});
$('#quantity').addEventListener('change',e=>{const value=Number(e.target.value);if(!Number.isInteger(value)||value<1||value>20){announce('每种规格可选择 1–20 袋，已保留原数量。');}else{quantity=value;}updatePrice();});
$('#grind-help').addEventListener('click',e=>{const button=e.currentTarget,expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));$('#grind-note').hidden=expanded;button.querySelector('span').textContent=expanded?'＋':'−';});
function goToShop(id){if(id)selectProduct(id);$('#shop').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});$('#shop-title').focus({preventScroll:true});}
document.querySelectorAll('[data-choose]').forEach(button=>button.addEventListener('click',()=>goToShop(button.dataset.choose)));

function updateCounts(){const summary=getSummary(cart);$('#bag-count').textContent=summary.itemsCount;$('#dialog-count').textContent=summary.itemsCount;$('#open-bag').setAttribute('aria-label',`打开购物袋，${summary.itemsCount}袋咖啡`);$('#view-bag').hidden=!summary.itemsCount;}
function renderBag(){
  updateCounts();const summary=getSummary(cart);
  if(!cart.length){$('#bag-body').innerHTML='<div class="empty-bag"><span aria-hidden="true">↗</span><h3>好喝的，还在等你。</h3><p>选一袋喜欢的咖啡，为今天开场。</p><button class="action action-dark" id="empty-shop">去选咖啡 <span aria-hidden="true">↗</span></button></div>';$('#bag-summary').innerHTML='';$('#empty-shop').addEventListener('click',()=>{bagOrigin=null;bag.close();goToShop();});return;}
  $('#bag-body').innerHTML=cart.map(item=>{const p=productById(item.productId);return `<article class="bag-row" data-key="${item.key}"><img src="${p.image}" alt="${p.name}概念包装" width="1024" height="1536"><div class="bag-row-info"><h3>${p.name}</h3><p>${item.size}g / ${grindNames[item.grind]}</p><div class="bag-row-controls"><div class="stepper"><button data-bag-action="minus" aria-label="减少${p.name}数量" ${item.quantity===1?'disabled':''}>−</button><span aria-label="数量">${item.quantity}</span><button data-bag-action="plus" aria-label="增加${p.name}数量" ${item.quantity===20?'disabled':''}>＋</button></div><button class="remove-item" data-bag-action="remove" aria-label="移除${p.name}，${item.size}克，${grindNames[item.grind]}">移除</button></div></div><strong class="bag-row-price">${money(p.prices[item.size]*item.quantity)}</strong></article>`;}).join('');
  $('#bag-summary').innerHTML=`<p class="shipping-note">${summary.subtotal>=20000?'这袋好选择，已享概念免运。':'再选 '+money(20000-summary.subtotal)+'，即可免运。'}</p><div class="summary-row"><span>商品小计</span><span>${money(summary.subtotal)}</span></div><div class="summary-row"><span>概念运费</span><span>${summary.shipping?money(summary.shipping):'免运'}</span></div><div class="summary-row total"><strong>合计</strong><strong>${money(summary.total)}</strong></div><button class="action action-dark checkout" id="checkout">确认这份选择 <span aria-hidden="true">↗</span></button><p class="checkout-note">本地体验确认，不产生真实付款。</p>`;
  $('#checkout').addEventListener('click',confirmOrder);
}
function changeCart(next){cart=next;persist();renderBag();}
$('#bag-body').addEventListener('click',e=>{
  const button=e.target.closest('[data-bag-action]');if(!button)return;
  const row=button.closest('[data-key]'),key=row.dataset.key,action=button.dataset.bagAction;
  const item=cart.find(v=>v.key===key);const previousIndex=cart.findIndex(v=>v.key===key);
  try{changeCart(action==='remove'?removeItem(cart,key):setQuantity(cart,key,item.quantity+(action==='plus'?1:-1)));
    let focus;
    if(action==='remove'){const rows=[...$('#bag-body').querySelectorAll('.bag-row')];focus=rows[Math.min(previousIndex,rows.length-1)]?.querySelector('.remove-item')||$('#empty-shop');}
    else{const current=[...$('#bag-body').querySelectorAll('.bag-row')].find(el=>el.dataset.key===key);focus=current?.querySelector(`[data-bag-action="${action}"]:not(:disabled)`)||current?.querySelector('[data-bag-action]:not(:disabled)');}
    focus?.focus({preventScroll:true});
  }catch(error){announce(error.message);}
});
$('#add-to-bag').addEventListener('click',()=>{
  try{changeCart(addItem(cart,{productId:selected,size,grind,quantity}));announce(`已加入 ${quantity} 袋「${productById(selected).name}」· ${size}g / ${grindNames[grind]}${storageAvailable?'':'；本次购物袋暂未保存到浏览器'}`);
    $('#add-to-bag').getAnimations().forEach(a=>a.cancel());if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#add-to-bag').animate([{backgroundColor:'#e9ff00',color:'#111'},{backgroundColor:'#111',color:'#fff'}],{duration:600});
  }catch(error){announce(error.message);}
});
function openBag(e){bagOrigin=e.currentTarget;renderBag();bag.showModal();document.body.classList.add('modal-open');$('#close-bag').focus({preventScroll:true});}
$('#open-bag').addEventListener('click',openBag);$('#view-bag').addEventListener('click',openBag);
$('#close-bag').addEventListener('click',()=>bag.close());
bag.addEventListener('click',e=>{if(e.target===bag&&e.clientX<bag.getBoundingClientRect().left)bag.close();});
bag.addEventListener('close',()=>{if(!order.open)document.body.classList.remove('modal-open');if(bagOrigin?.isConnected)(bagOrigin.hidden?$('#add-to-bag'):bagOrigin).focus({preventScroll:true});});
function confirmOrder(){
  const summary=getSummary(cart);if(!cart.length)return;
  const snapshot=cart.map(i=>({...i}));orderOrigin=bagOrigin||$('#open-bag');
  $('#order-content').innerHTML=snapshot.map(item=>{const p=productById(item.productId);return `<div class="order-line"><span>${p.name}<small>${item.size}g / ${grindNames[item.grind]} × ${item.quantity}</small></span><strong>${money(p.prices[item.size]*item.quantity)}</strong></div>`;}).join('')+`<div class="summary-row"><span>概念运费</span><span>${summary.shipping?money(summary.shipping):'免运'}</span></div><div class="summary-row total"><strong>确认合计</strong><strong>${money(summary.total)}</strong></div>`;
  bagOrigin=null;bag.close();order.showModal();document.body.classList.add('modal-open');$('#return-shop').focus({preventScroll:true});
}
$('#close-order').addEventListener('click',()=>order.close());
$('#return-shop').addEventListener('click',()=>order.close());
order.addEventListener('close',()=>{document.body.classList.remove('modal-open');orderOrigin?.focus({preventScroll:true});});
selectProduct('fruit');renderBag();
if(!storageAvailable)announce('本次购物袋可正常使用；此前数据未恢复或浏览器存储不可用。');
document.documentElement.dataset.ready='true';
