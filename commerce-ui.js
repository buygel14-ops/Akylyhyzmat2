/* V23 offline commerce pages, sample accounts and simulated checkout. */
'use strict';
let commerceFilter={days:30,shopId:'',limit:20},commerceToken=0;
function commerceT(tk,en,ru){return currentLang==='ru'?ru:currentLang==='en'?en:tk;}
function setupDemoLogin(role){
  const box=$('#demo-login-box'),select=$('#demo-customer-select'),fill=$('#demo-fill-login');
  if(!box||!select||!fill)return;
  const demoPasswords={aygul_dukan:'Aygul2026!',berdi_dukan:'Berdi2026!',meryem_isgar:'Mahri2026!',serdar_isgar:'Serdar2026!'};
  const demos=!window.APP_CONFIG?.ONLINE?offlineDB().users.filter(u=>u.role===role&&u.status==='active'&&((role==='customer'&&u.sample)||Object.prototype.hasOwnProperty.call(demoPasswords,u.username))):[];
  box.classList.toggle('hidden',!demos.length);
  select.innerHTML=demos.map(u=>'<option value="'+safe(u.username)+'">'+safe(u.storeName||u.name)+' · '+safe(u.username)+'</option>').join('');
  fill.onclick=()=>{$('#username').value=select.value;$('#password').value=demoPasswords[select.value]||'Demo2026!';$('#auth-error').textContent='';};
}
function commerceDate(value,short=false){
  const d=new Date(value);if(!Number.isFinite(d.getTime()))return '—';
  return d.toLocaleDateString(currentLang==='ru'?'ru-RU':currentLang==='en'?'en-GB':'tk-TM',short?{day:'2-digit',month:'2-digit'}:{day:'2-digit',month:'2-digit',year:'numeric'});
}
function commerceNumber(n){return Number(n||0).toLocaleString(currentLang==='ru'?'ru-RU':currentLang==='en'?'en-GB':'tk-TM');}
function completeDemoCart(wrap){
  const button=wrap.querySelector('[data-cart-checkout]');
  if(!button||button.disabled)return;
  const items=readCart();
  const confirm=modal(commerceT('Demo sargydyny tassykla','Confirm demo order','Подтвердите демо-заказ'),
    '<p>'+commerceT('Bu diňe synag. Puluňyz alynmaz, ýöne harytlaryň sany we demo hasabat täzelener.','This is a simulation. No money will be charged, but demo stock and reports will update.','Это симуляция. Деньги не списываются, но демо-остатки и отчёты обновятся.')+'</p>',
    async()=>{
      if(button.disabled)return;button.disabled=true;
      try{
        const result=await api('/api/commerce/checkout',{method:'POST',body:JSON.stringify({items})});
        saveCart([]);wrap.remove();
        const badge=$('#cart-count');if(badge)badge.textContent='0';
        notify(commerceT('Demo sargyt üstünlikli edildi!','Demo order placed!','Демо-заказ оформлен!')+' '+money(result.total));
        go('orders');window.mahirEvent?.('purchase');
      }catch(e){button.disabled=false;throw e;}
    },commerceT('Tassykla','Confirm','Подтвердить'));
}
function orderMarkup(o,showCustomer=false){
  return `<article class="order-card"><div class="order-top"><div><b>${safe(o.shopName)}</b><small>${safe(commerceDate(o.at))}${showCustomer?' · '+safe(o.customerName):''}</small></div><div class="order-status"><span class="tag good">Demo</span>${o.sample?'<span class="sample-label">Nusga</span>':''}<strong>${money(o.total)}</strong></div></div><div class="order-lines">${o.lines.map(l=>`<div><span>${safe(l.name)} <small>× ${commerceNumber(l.quantity)}</small></span><b>${money(l.total)}</b></div>`).join('')}</div></article>`;
}
async function renderOrders(){
  const c=$('#content');c.innerHTML='<div class="empty">Ýüklenýär...</div>';
  try{
    const {orders}=await api('/api/commerce/orders');if(page!=='orders')return;
    c.innerHTML=`<div class="commerce-page"><div class="page-head"><div><h1>Sargytlarym</h1><p>${commerceT('Öňki we täze demo sargytlaryňyz.','Your previous and new demo orders.','Ваши прошлые и новые демо-заказы.')}</p></div><button class="btn primary" id="orders-market">Söwda bazary</button></div><div class="demo-banner">◆ ${commerceT('Synag maglumatlary. Hakyky töleg ýa-da eltip bermek ýok.','Demo data. No real payment or delivery.','Демо-данные. Нет реальной оплаты или доставки.')}</div><div class="commerce-stats compact"><div class="commerce-stat"><small>${commerceT('Sargyt sany','Orders','Заказы')}</small><b>${orders.length}</b></div><div class="commerce-stat"><small>${commerceT('Demo jemi','Demo total','Демо-сумма')}</small><b>${money(orders.reduce((n,o)=>n+o.total,0))}</b></div></div><div class="order-list">${orders.length?orders.map(o=>orderMarkup(o)).join(''):'<p class="empty">'+commerceT('Entäk sargyt ýok. Bazara girip haryt saýlaň.','No orders yet. Choose a product in the marketplace.','Пока нет заказов. Выберите товар в магазине.')+'</p>'}</div></div>`;
    $('#orders-market').onclick=()=>go('market');translatePage();
  }catch(e){if(page==='orders')c.innerHTML='<p class="error">'+safe(e.message)+'</p>';}
}
function stat(label,value,note='',tone=''){
 return `<div class="commerce-stat ${tone}"><small>${safe(label)}</small><b>${safe(value)}</b>${note?'<span>'+safe(note)+'</span>':''}</div>`;
}
function movementType(r){
  return ({sale:commerceT('Satuw','Sale','Продажа'),restock:commerceT('Haryt geldi','Stock received','Поступление'),adjustment:commerceT('Haryt çykdy','Stock removed','Выбытие'),correction:commerceT('Stok düzedişi','Stock correction','Коррекция'),expense:commerceT('Çykdajy','Expense','Расход')})[r.kind]||r.kind;
}
function reportChart(daily){
  const max=Math.max(1,...daily.flatMap(d=>[d.cashIn,d.cashOut]));
  return `<div class="commerce-chart-legend"><span><i class="legend-in"></i> ${commerceT('Satuw girdejisi','Sales income','Выручка')}</span><span><i class="legend-out"></i> ${commerceT('Çykdajy','Expense','Расход')}</span></div><div class="commerce-chart">${daily.map(d=>`<div class="commerce-chart-row"><span class="chart-date">${commerceDate(d.date,true)}</span><div class="chart-bars"><div class="chart-track"><span class="chart-bar bar-income" style="width:${d.cashIn/max*100}%"></span></div><div class="chart-track"><span class="chart-bar bar-expense" style="width:${d.cashOut/max*100}%"></span></div></div><div class="chart-values"><small>${money(d.cashIn)}</small><small>${money(d.cashOut)}</small></div></div>`).join('')}</div>`;
}
async function renderCommerce(){
  const c=$('#content'),token=++commerceToken;
  c.innerHTML='<div class="empty">Ýüklenýär...</div>';
  try{
    const d=await api('/api/commerce/report?'+new URLSearchParams({days:String(commerceFilter.days),shopId:commerceFilter.shopId}));
    if(page!=='commerce'||token!==commerceToken)return;
    const s=d.summary;
    const periodOptions=[[7,commerceT('Soňky 7 gün','Last 7 days','Последние 7 дней')],[30,commerceT('Soňky 30 gün','Last 30 days','Последние 30 дней')],[90,commerceT('Soňky 90 gün','Last 90 days','Последние 90 дней')],[0,commerceT('Ähli döwür','All time','За всё время')]];
    c.innerHTML=`<div class="commerce-page"><div class="page-head"><div><h1>Söwda hasabaty</h1><p>${commerceT('Girdeji, çykdajy we ammar hereketleri bir ýerde.','Income, expenses and stock movements in one place.','Выручка, расходы и движение товаров в одном месте.')}</p></div></div><div class="demo-banner">◆ ${commerceT('Nusga we demo amallary. Görkezilen pul hakyky däl.','Sample and simulated transactions. No real money is involved.','Демо-операции. Реальных денег нет.')}</div>
    <div class="commerce-filter"><label>${commerceT('Döwür','Period','Период')}<select id="commerce-days">${periodOptions.map(([v,label])=>`<option value="${v}" ${v===commerceFilter.days?'selected':''}>${label}</option>`).join('')}</select></label>${me.role==='admin'?'<label>Dükan<select id="commerce-shop"><option value="">Ähli dükanlar</option>'+d.shops.map(sh=>'<option value="'+safe(sh.id)+'" '+(sh.id===commerceFilter.shopId?'selected':'')+'>'+safe(sh.name)+'</option>').join('')+'</select></label>':''}<div class="commerce-filter-actions">${me.role==='merchant'?'<button class="btn primary" id="commerce-intake">+ Haryt girişi</button><button class="btn secondary" id="commerce-out">− Haryt çykyşy</button><button class="btn secondary" id="commerce-expense">+ Çykdajy</button>':''}</div></div>
    <div class="commerce-stats">
      ${stat(commerceT('Satuw girdejisi','Sales income','Выручка'),money(s.cashIn),commerceT('Demo satuwlar','Demo sales','Демо-продажи'),'tone-green')}
      ${stat(commerceT('Çykdajy','Recorded expenses','Расходы'),money(s.cashOut),commerceT('Haryt satyn alyş we beýleki','Stock purchases and other','Закупки и прочее'),'tone-amber')}
      ${stat(commerceT('Pul tapawudy','Cash difference','Разница денежных потоков'),money(s.balance),commerceT('Girdeji − çykdajy; peýda däl','Income − expenses; not profit','Выручка − расходы; не прибыль'),s.balance>=0?'tone-green':'tone-amber')}
      ${stat(commerceT('Sargytlar','Orders','Заказы'),commerceNumber(s.orders),commerceT('Satylan birlik: ','Units sold: ','Продано единиц: ')+commerceNumber(s.soldUnits))}
      ${stat(commerceT('Haryt girişi','Stock in','Поступление'),commerceNumber(s.inUnits),commerceT('Birlik','Units','Единиц'))}
      ${stat(commerceT('Haryt çykyşy','Stock out','Выбытие'),commerceNumber(s.outUnits),commerceT('Satuw we beýleki çykyşlar','Sales and other removals','Продажи и прочее выбытие'))}
      ${stat(commerceT('Häzirki stok','Current stock','Текущие остатки'),commerceNumber(s.stock),commerceT('Ähli galan birlik','All remaining units','Всего единиц'))}
      ${stat(commerceT('Pes stok','Low stock','Мало в наличии'),commerceNumber(s.lowStock),commerceT('3 birlik ýa-da az','3 units or fewer','3 единицы или меньше'),'tone-amber')}
    </div>
    <section class="panel commerce-panel"><div class="shop-section-heading"><h3>${commerceT('Soňky 7 günüň pul hereketi','7-day cash flow','Денежный поток за 7 дней')}</h3></div>${reportChart(d.daily)}</section>
    <section class="panel commerce-panel"><div class="shop-section-heading"><h3>${commerceT('Harytlaryň häzirki stogy','Current inventory','Текущие остатки')}</h3></div><div class="commerce-table-scroll"><table class="commerce-table"><thead><tr><th>${commerceT('Haryt','Product','Товар')}</th><th>${commerceT('Dükan','Store','Магазин')}</th><th>Stok</th><th>${commerceT('Ýagdaý','Status','Статус')}</th></tr></thead><tbody>${d.products.length?d.products.map(p=>`<tr><td>${safe(p.name)}</td><td>${safe(p.shopName)}</td><td><strong class="${p.stock<=3?'stock-low':''}">${commerceNumber(p.stock)}</strong></td><td>${statusTag(p.status)}</td></tr>`).join(''):'<tr><td colspan="4">—</td></tr>'}</tbody></table></div></section>
    <section class="panel commerce-panel"><div class="shop-section-heading"><h3>${commerceT('Giriş-çykyş žurnaly','Stock and cash journal','Журнал движения')}</h3><span class="caption">${d.movements.length}</span></div><div class="commerce-table-scroll"><table class="commerce-table"><thead><tr><th>${commerceT('Sene','Date','Дата')}</th><th>${commerceT('Hereket','Movement','Операция')}</th><th>${commerceT('Haryt / sebäp','Product / reason','Товар / причина')}</th><th>${commerceT('Mukdar','Quantity','Кол-во')}</th><th>${commerceT('Girdeji','Income','Приход')}</th><th>${commerceT('Çykdajy','Expense','Расход')}</th></tr></thead><tbody>${d.movements.slice(0,commerceFilter.limit).map(r=>`<tr><td>${safe(commerceDate(r.at))}</td><td><b>${safe(movementType(r))}</b>${r.sample?'<span class="sample-label">Nusga</span>':''}<small>${safe(r.shopName||'')}</small></td><td>${safe(r.productName||r.note||'—')}${r.productName&&r.note?'<small>'+safe(r.note)+'</small>':''}</td><td class="${r.direction==='in'?'cash-in':r.direction==='out'?'cash-out':''}">${r.direction?(r.direction==='in'?'+':'−')+commerceNumber(r.quantity):'—'}</td><td class="cash-in">${r.cashIn?money(r.cashIn):'—'}</td><td class="cash-out">${r.cashOut?money(r.cashOut):'—'}</td></tr>`).join('')||'<tr><td colspan="6">—</td></tr>'}</tbody></table></div>${d.movements.length>commerceFilter.limit?'<button class="btn secondary full" id="commerce-more">Ýene görkez</button>':''}</section>
    <section class="panel commerce-panel"><div class="shop-section-heading"><h3>${commerceT('Soňky sargytlar','Recent orders','Последние заказы')}</h3></div><div class="order-list">${d.orders.slice(0,8).map(o=>orderMarkup(o,true)).join('')||'<p class="empty">—</p>'}</div></section></div>`;
    $('#commerce-days').onchange=e=>{commerceFilter.days=Number(e.target.value);commerceFilter.limit=20;renderCommerce();};
    $('#commerce-shop')?.addEventListener('change',e=>{commerceFilter.shopId=e.target.value;commerceFilter.limit=20;renderCommerce();});
    $('#commerce-more')?.addEventListener('click',()=>{commerceFilter.limit+=20;renderCommerce();});
    $('#commerce-intake')?.addEventListener('click',()=>stockDialog(d.products,'in'));
    $('#commerce-out')?.addEventListener('click',()=>stockDialog(d.products,'out'));
    $('#commerce-expense')?.addEventListener('click',expenseDialog);
    translatePage();
  }catch(e){if(page==='commerce'&&token===commerceToken)c.innerHTML='<p class="error">'+safe(e.message)+'</p>';}
}
function stockDialog(products,direction){
  if(!products.length){notify(commerceT('Ilki haryt goşuň.','Add a product first.','Сначала добавьте товар.'));return;}
  const incoming=direction==='in';
  const w=modal(incoming?commerceT('Haryt girişi','Stock intake','Поступление товара'):commerceT('Haryt çykyşy','Stock removal','Выбытие товара'),
  `<label class="field">${commerceT('Haryt','Product','Товар')}<select id="move-product">${products.map(p=>`<option value="${safe(p.id)}">${safe(p.name)} · ${p.stock}</option>`).join('')}</select></label><label class="field">${commerceT('Mukdar','Quantity','Количество')}<input type="number" id="move-quantity" min="1" step="1" value="1" required></label>${incoming?'<label class="field">'+commerceT('Birligiň satyn alyş bahasy (TMT)','Purchase cost per unit (TMT)','Стоимость закупки за единицу (TMT)')+'<input type="number" id="move-cost" min="0" step="0.01" value="0"></label>':''}<label class="field">${commerceT('Bellik','Note','Примечание')}<input id="move-note" maxlength="180"></label><p class="helper">${commerceT('Demo amaly; hakyky pul geçirmeýär.','Demo transaction; no real payment.','Демо-операция без реальной оплаты.')}</p>`,
  async wrap=>{await api('/api/commerce/stock',{method:'POST',body:JSON.stringify({productId:wrap.querySelector('#move-product').value,direction,quantity:wrap.querySelector('#move-quantity').value,unitCost:wrap.querySelector('#move-cost')?.value,note:wrap.querySelector('#move-note').value})});notify(commerceT('Ammar hereketi saklandy.','Stock movement saved.','Операция сохранена.'));renderCommerce();},commerceT('Sakla','Save','Сохранить'));
}
function expenseDialog(){
  modal(commerceT('Çykdajy goş','Record an expense','Записать расход'),
  `<label class="field">${commerceT('Mukdar (TMT)','Amount (TMT)','Сумма (TMT)')}<input type="number" id="expense-amount" min=".01" step=".01"></label><label class="field">${commerceT('Sebäp','Reason','Причина')}<input id="expense-note" maxlength="180" required></label><p class="helper">${commerceT('Bu demo çykdajydyr.','This is a simulated expense.','Это демо-расход.')}</p>`,async wrap=>{await api('/api/commerce/expense',{method:'POST',body:JSON.stringify({amount:wrap.querySelector('#expense-amount').value,note:wrap.querySelector('#expense-note').value})});notify(commerceT('Çykdajy saklandy.','Expense saved.','Расход сохранён.'));renderCommerce();},commerceT('Sakla','Save','Сохранить'));
}
