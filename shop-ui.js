/* Store pages, reviews and product-to-store navigation. */
'use strict';
let openedShopId='',marketMemory=null,shopRenderToken=0;
function rememberMarket(){
  if(page==='market'&&$('#market-q'))marketMemory={q:$('#market-q').value,cat:$('#market-cat').value,sort:$('#market-sort').value};
}
function restoreMarket(){
  if(!marketMemory)return;
  $('#market-q').value=marketMemory.q;
  if([...$('#market-cat').options].some(o=>o.value===marketMemory.cat))$('#market-cat').value=marketMemory.cat;
  $('#market-sort').value=marketMemory.sort;
  marketMemory=null;
}
function openShop(id){
  if(!id)return;
  if(page==='shopdetail'&&openedShopId===id)return;
  rememberMarket();
  openedShopId=id;
  go('shopdetail',page==='shopdetail');
}
function bindProductCards(root){
  if(!root)return;
  root.querySelectorAll('[data-open-product]').forEach(card=>{
    card.onclick=e=>{
      if(e.target.closest('[data-open-shop],a'))return;
      showProductDetail(card.dataset.openProduct);
    };
    card.querySelectorAll('[data-open-shop]').forEach(b=>b.onclick=e=>{
      e.stopPropagation();
      openShop(b.dataset.openShop);
    });
  });
}
function localText(tk,en,ru){return currentLang==='ru'?ru:currentLang==='en'?en:tk;}
function starText(value){const n=Math.min(5,Math.max(0,Math.round(Number(value)||0)));return '★'.repeat(n)+'☆'.repeat(5-n);}
function ratingMarkup(rating){
  const count=Number(rating?.count)||0;
  if(!count)return '<span class="star-display empty-stars" aria-hidden="true">☆☆☆☆☆</span> <small>Entäk baha ýok</small>';
  const average=Number(rating.average);
  return `<span class="star-display" aria-hidden="true">${starText(average)}</span> <strong>${average.toFixed(1)}/5</strong> <small>(${count})</small>${Number(rating.sampleCount)>0?'<small class="sample-label">Nusga teswirler bar</small>':''}`;
}
function validHttps(raw){try{const u=new URL(String(raw||''));return u.protocol==='https:'?u.href:'';}catch{return '';}}
function storeLocationUrl(shop){
  const exact=validHttps(shop.storeMapUrl);
  if(exact)return {url:exact,exact:true};
  if(!shop.storeAddress)return {url:'',exact:false};
  return {url:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((shop.storeName||'')+' '+shop.storeAddress),exact:false};
}
function reviewMarkup(r){
  const date=new Date(r.updatedAt||r.createdAt);
  const dateText=Number.isNaN(date.getTime())?'':date.toLocaleDateString(currentLang==='ru'?'ru-RU':currentLang==='en'?'en-GB':'tk-TM');
  return `<article class="shop-review"><div class="review-head"><span class="review-avatar" aria-hidden="true">${safe((r.author||'U').slice(0,1).toUpperCase())}</span><div class="review-author"><b data-user-text>${safe(r.author||'Ulanyjy')}</b>${r.sample?'<span class="sample-label">Nusga teswir</span>':''}<small>${safe(dateText)}</small></div><span class="star-display" title="${Number(r.rating)}/5">${starText(r.rating)}</span></div><p data-user-text>${safe(r.text)}</p>${r.canDelete?`<button type="button" class="text-btn review-delete" data-delete-review="${safe(r.id)}">Teswiri poz</button>`:''}</article>`;
}
function reviewPanel(details){
  const mine=details.reviews.find(r=>r.mine),rating=mine?.rating||0;
  return `<section class="panel shop-review-panel" id="shop-reviews"><div class="shop-section-heading"><div><h3>Müşderileriň teswirleri</h3><div class="shop-rating-inline">${ratingMarkup(details.shop.rating)}</div></div></div>
  ${details.canReview?`<form id="shop-review-form" class="review-form"><fieldset><legend>Baha beriň</legend><div class="rating-picker" role="radiogroup" aria-label="Baha beriň">${[1,2,3,4,5].map(n=>`<label class="rating-choice"><input type="radio" name="shop-rating" value="${n}" ${n===rating?'checked':''} required aria-label="${n}/5"><span class="${n<=rating?'selected':''}" aria-hidden="true">★</span></label>`).join('')}</div></fieldset><label class="field">Teswir ýazyň<textarea id="shop-review-text" data-user-text rows="3" maxlength="500" required placeholder="Teswiriňizi ýazyň...">${safe(mine?.text||'')}</textarea></label><div class="review-form-footer"><small id="shop-review-counter">${(mine?.text||'').length}/500</small><button type="submit" class="btn primary">${mine?'Teswiri täzele':'Teswiri iber'}</button></div><p id="shop-review-error" class="error" role="status"></p></form>`:'<p class="helper">Öz dükanyňyza baha berip bilmersiňiz.</p>'}
  <div class="review-list">${details.reviews.length?details.reviews.map(reviewMarkup).join(''):'<p class="empty">Entäk teswir ýok.</p>'}</div></section>`;
}
function bindReviewPanel(details,id){
  const form=$('#shop-review-form');
  if(form){
    const text=$('#shop-review-text'),counter=$('#shop-review-counter'),error=$('#shop-review-error');
    text.addEventListener('input',()=>{counter.textContent=text.value.length+'/500';error.textContent='';});
    form.querySelectorAll('input[name="shop-rating"]').forEach(radio=>radio.addEventListener('change',()=>{
      const selected=Number(form.querySelector('input[name="shop-rating"]:checked')?.value)||0;
      form.querySelectorAll('.rating-choice').forEach(label=>label.querySelector('span').classList.toggle('selected',Number(label.querySelector('input').value)<=selected));
      error.textContent='';
    }));
    form.onsubmit=async e=>{
      e.preventDefault();
      const rating=Number(form.querySelector('input[name="shop-rating"]:checked')?.value),submit=form.querySelector('button[type="submit"]');
      submit.disabled=true;
      try{
        const result=await api('/api/shops/'+encodeURIComponent(id)+'/reviews',{method:'POST',body:JSON.stringify({rating,text:text.value})});
        if(page==='shopdetail'&&openedShopId===id)refreshReviewPanel(result,id);
        notify(localText('Teswiriňiz saklandy!','Your review was saved!','Ваш отзыв сохранён!'));window.mahirEvent?.('review');
      }catch(err){error.textContent=err.message;submit.disabled=false;}
    };
  }
  $$('[data-delete-review]').forEach(b=>b.onclick=()=>{
    confirmAction(localText('Bu teswiri pozmak isleýärsiňizmi?','Delete this review?','Удалить этот отзыв?'),async()=>{
      const result=await api('/api/shops/'+encodeURIComponent(id)+'/reviews/'+encodeURIComponent(b.dataset.deleteReview),{method:'DELETE'});
      if(page==='shopdetail'&&openedShopId===id)refreshReviewPanel(result,id);
      notify(localText('Teswir pozuldy.','Review deleted.','Отзыв удалён.'));
    });
  });
}
function refreshReviewPanel(details,id){
  const old=$('#shop-reviews');
  if(!old)return;
  old.outerHTML=reviewPanel(details);
  const rating=$('#shop-main-rating');if(rating)rating.innerHTML=ratingMarkup(details.shop.rating);
  bindReviewPanel(details,id);
  translatePage();
}
async function renderShopDetail(){
  const content=$('#content'),id=openedShopId,token=++shopRenderToken;
  content.innerHTML='<div class="empty">Dükanlar ýüklenýär...</div>';
  if(!id){content.innerHTML='<div class="empty">Dükan tapylmady.</div>';return;}
  try {
    const [details,catalog]=await Promise.all([api('/api/shops/'+encodeURIComponent(id)),api('/api/products')]);
    if(page!=='shopdetail'||id!==openedShopId||token!==shopRenderToken)return;
    const shop=details.shop;
    marketProducts=catalog.products;
    const products=catalog.products.filter(p=>p.merchantId===id);
    const location=storeLocationUrl(shop),website=validHttps(shop.storeWebsite);
    const image=shop.storeImage?'<img class="store-hero-image" src="'+safe(assetUrl(shop.storeImage))+'" alt="'+safe(shop.storeName)+'">':'<div class="store-hero-placeholder" aria-hidden="true">🛍️</div>';
    const phone=String(shop.storePhone||'').replace(/[^+0-9]/g,'');
    $('#page-title').textContent=shop.storeName;
    content.innerHTML=`<div class="shop-detail-page"><div class="shop-detail-top"><button class="btn secondary" id="shop-back" type="button">‹ Yza dolan</button><button class="btn secondary" id="shop-cart" type="button">🛒 Sebedim <span id="cart-count">${readCart().reduce((n,r)=>n+r.qty,0)}</span></button></div>
    <section class="panel store-hero">${image}<div class="store-hero-info"><span class="tag good">Işjeň</span><h1>${safe(shop.storeName||'Dükan')}</h1><div id="shop-main-rating" class="shop-rating-inline">${ratingMarkup(shop.rating)}</div><p data-user-text>${safe(shop.storeDescription||'Dükan barada maglumat ýok.')}</p><div class="shop-contact-grid"><div><small>Ýerleşýän ýeri</small><b data-user-text>${safe(shop.storeAddress||'Salgysy görkezilmedik')}</b>${location.url?`<a href="${safe(location.url)}" class="store-link" target="_blank" rel="noopener noreferrer">${location.exact?'Kartada aç':'Kartada gözle'} ↗</a>`:''}${!location.exact?'<small>Takyk salgy dükanyň eýesi tarapyndan goşulyp bilner.</small>':''}</div><div><small>Iş wagty</small><b>${safe(shop.storeHours||'Iş wagty görkezilmedik')}</b><small>Telefon belgisi</small>${phone?`<a href="tel:${safe(phone)}" class="store-link">${safe(shop.storePhone)}</a>`:'<b>Telefon görkezilmedik</b>'}</div></div>${website?`<a class="store-link" href="${safe(website)}" target="_blank" rel="noopener noreferrer">Web sahypa ↗</a>`:''}<div class="store-hero-actions"><button class="btn primary" id="shop-contact" type="button">Dükana / işgäre ýüzlen</button><button class="btn secondary" id="shop-jump-reviews" type="button">Müşderileriň teswirleri</button></div></div></section>
    <section class="shop-products-section"><div class="shop-section-heading"><h3>Dükanyň harytlary <span class="tag">${products.length}</span></h3></div><div class="product-grid" id="shop-products">${products.length?products.map(productCard).join(''):'<p class="empty">Häzirlikçe tassyklanan haryt ýok.</p>'}</div></section>
    ${reviewPanel(details)}</div>`;
    $('#shop-back').onclick=goBack;$('#shop-cart').onclick=showCart;$('#shop-contact').onclick=()=>openTicketComposer(shop).catch(e=>notify(e.message));
    $('#shop-jump-reviews').onclick=()=>$('#shop-reviews').scrollIntoView({behavior:'smooth',block:'start'});
    bindProductCards($('#shop-products'));bindReviewPanel(details,id);
    translatePage();
  }catch(err){if(page==='shopdetail'&&token===shopRenderToken)content.innerHTML=`<div class="empty">${safe(err.message)}</div><button class="btn secondary" id="shop-back">Yza dolan</button>`;$('#shop-back')?.addEventListener('click',goBack);}
}
