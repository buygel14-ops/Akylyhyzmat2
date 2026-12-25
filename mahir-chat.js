/* Mähir AI, a friendly offline assistant with catalog-aware and role-aware replies. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.MahirChat=v;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const jokes={
    tk:['Meniň jübim ýok, ýöne siziň býujetiňizi gorap bilerin! 😄','Arzanladyş görsem meniň batareýam 100%-e ýetýär! 🔋','Meni sebede goşmaň, men dükanyň mugt kömekçisi! 🤖','Menem söwda etjek boldum, ýöne kassa robot bolanymy bilip güldi. 😄','Sebet doýsa-da, meniň maslahatlarym entäk gutaranok!','Hasaplaýjym çalt, emma matematika öý işimi henizem soramaň! 😅','Harytlary deňeşdirýänçäm, meniň nauşniklerim hem gulak asýar.','Arzan baha görsem robot ýüregim hem şatlanýar.','Men ýaltalyk etmeýärin, diňe wagtal-wagtal batareýamy dynç alýaryn.','Men söwda bazarynda gezýärin, ýöne aýakgabym gerek däl!','Sebediňiziň agyrlygyny men göteremok, ýöne dogry saýlamaga kömek edýärin.','Men robot, ýöne gülküni mugt paýlaýaryn!','Bahany görüp geň galsaňyz, meniň gözlerim hem tegelek!','Biraz gülki, biraz söwda – ine, ajaýyp gün!','Arzan haryt tapsam, meniň ekranjygym sähelçe ýagtyrak ýanýar.','Meniň kofe içesim ýok, men diňe tok içýärin! ⚡'],
    en:['I have no pockets, but I can protect your budget! 😄','A discount charges my battery to 100%! 🔋','Please don’t put me in the cart—I’m the free helper!','I tried shopping, but the cashier asked if I was a barcode.','The cart may be full, but I still have advice left!','I’m a robot, but smiles are always free!','I don’t need coffee, just a little electricity.','I can walk the marketplace without buying shoes!'],
    ru:['Карманов у меня нет, зато ваш бюджет я берегу! 😄','Скидка заряжает мою батарейку на 100%! 🔋','Не кладите меня в корзину, я бесплатный помощник!','Хотел купить товар, а кассир принял меня за штрихкод.','Корзина полна, а советы ещё не закончились!','Я робот, но улыбки раздаю бесплатно!','Кофе мне не нужен, только немножко электричества.','Могу обходить магазин без новых ботинок!']
  };
  let turn=0;
  const normalize=s=>String(s||'').toLowerCase().replace(/ş/g,'s').replace(/ç/g,'c').replace(/ý/g,'y').replace(/ň/g,'n').replace(/ä/g,'a').replace(/ö/g,'o').replace(/ü/g,'u').replace(/ž/g,'z').replace(/ё/g,'е');
  const catalogTypes=[
    [/iphone|smartfon|smartphone|telefon|phone|телефон|смартфон/,/iphone|smartfon|smartphone|telefon|phone|телефон|смартфон/],
    [/gulaklyk|airpods|nausnik|earbud|headphone|наушник/,/gulaklyk|airpods|nausnik|earbud|headphone|наушник/],
    [/noutbuk|laptop|kompyuter|ноутбук|компьютер/,/noutbuk|laptop|kompyuter|ноутбук|компьютер/],
    [/caynek|caynek|caynek|kettle|чайник/,/caynek|caynek|kettle|чайник/],
    [/cyra|lamp|lampa|ламп/,/cyra|lamp|lampa|ламп/],
    [/suw|cup|bottle|бутыл/,/suw|bottle|бутыл/],
    [/zaryad|charger|adapter|заряд/,/zaryad|charger|adapter|заряд/],
    [/arassala|cleaning|уборк|чистящ/,/arassala|cleaning|уборк|чистящ/]
  ];
  function answer(db,user,input){
    const language=['tk','en','ru'].includes(input.language)?input.language:'tk';
    const t=(tk,en,ru)=>language==='en'?en:language==='ru'?ru:tk;
    const raw=String(input.message||'').trim(),q=normalize(raw);
    const quip=()=>jokes[language][turn++%jokes[language].length];
    const reply=(text,products=[],humor=true)=>({answer:text+(humor?'\n\n'+quip():''),products});
    const price=p=>Number(p.discountPrice||p.price)||0;
    const name=String(user.name||'').split(' ')[0];
    const products=db.products.filter(p=>p.status==='approved'&&p.stock>0&&db.users.some(s=>s.id===p.merchantId&&s.status==='active'&&s.role==='merchant'));
    const shops=db.users.filter(s=>s.role==='merchant'&&s.status==='active');
    if(/(^|\s)(yadadym|gynanyan|gaharly|nazar|gynandy|sad|upset|angry|complaint|problem|problemam|mesele|kyn|проблем|груст|злюсь|жалоб|обид)/i.test(q)){
      return reply(t('Bagyşlaň, bu ýagdaý size oňaýsyz bolup biler. Men sizi diňleýärin. Näme bolandygyny aýtsaňyz, degişli dükany we kömek merkezini tapmaga ýardam ederin.','I’m sorry this is frustrating. Tell me what happened and I’ll help you find the right store or support section.','Мне жаль, что возникла неприятная ситуация. Расскажите, что произошло, и я помогу найти нужный магазин или поддержку.'),[],false);
    }
    if(/degisme|gulkunc|guldur|anekdot|joke|funny|laugh|шутк|анекдот|смешн/.test(q))return {answer:t('Ine, bir degişme: ','Here’s one: ','Вот шутка: ')+quip(),products:[]};
    if(/^(salam|salawm|hello|hi|hey|привет|здравствуйте)[\s!?.]*$/.test(q))return reply(t('Salam, '+name+'! 😊 Men Mähir AI. Bu gün näme gözleýärsiňiz? Haryt, dükan ýa-da arzanladyş tapyp bilerin.','Hello, '+name+'! 😊 I’m Mähir AI. What are you looking for today?','Привет, '+name+'! 😊 Я Mähir AI. Что ищем сегодня?'));
    if(/^(sag bol|kop sag bol|thanks|thank you|спасибо)[\s!?.]*$/.test(q))return reply(t('Hoş geldiňiz! Size kömek etmek meniň üçin begenç.','You’re very welcome! Helping you makes my day.','Пожалуйста! Рад вам помочь.'));
    if(/(?:nadip|how|nace|kak|как|etmeli|place|satyn|покуп|оформ).*(?:sargyt|order|заказ|satyn)|(?:sargyt|order|заказ|satyn).*(?:nadip|how|etmeli|как|оформ)|(?:toleg|payment|оплат)/.test(q))return reply(t('Bazarda harydy saýlaň, sebede goşuň we «Demo sargyt et» düwmesine basyň. Soňra «Sargytlarym» bölüminden görüň. Hakyky pul alynmaýar.','Choose a product, add it to your cart and tap Place demo order. Find the receipt in My orders. No real money is charged.','Выберите товар, добавьте его в корзину и оформите демо-заказ. История будет в «Мои заказы». Реальных списаний нет.'));
    if(/sargyt|order|заказ/.test(q)&&user.role==='customer'){
      const orders=DemoCommerce.customerOrders(db,user);return reply(t('Siziň '+orders.length+' demo sargydyňyz bar. «Sargytlarym» bölüminden olaryň taryhyny görüň; hakyky töleg alynmaýar.','You have '+orders.length+' demo orders. Open My orders for their history. No real money is charged.','У вас '+orders.length+' демо-заказов. История доступна в «Мои заказы». Реальных списаний нет.'));
    }
    if(/hasabat|girdej|cykdaj|satuw|stok|ammar|gelis|giris-cykys|income|sales|expense|stock|report|выручк|расход|остат|отчет|продаж/.test(q)&&['admin','merchant','employee'].includes(user.role)){
      const s=DemoCommerce.report(db,user,{days:30}).summary;
      return reply(t('Soňky 30 gün: '+s.orders+' demo sargyt, '+s.cashIn+' TMT satuw girdejisi, '+s.cashOut+' TMT çykdajy. '+s.inUnits+' birlik geldi, '+s.outUnits+' birlik çykdy; häzirki stok '+s.stock+' birlik. Jikme-jik «Söwda hasabaty» bölüminde.','Last 30 days: '+s.orders+' demo orders, '+s.cashIn+' TMT sales income, '+s.cashOut+' TMT expenses. '+s.inUnits+' units in and '+s.outUnits+' out; current stock '+s.stock+'. See Sales report.','За 30 дней: '+s.orders+' демо-заказов, '+s.cashIn+' TMT выручки, '+s.cashOut+' TMT расходов. Поступило '+s.inUnits+', выбыло '+s.outUnits+'; остаток '+s.stock+'. Подробнее в отчёте.'));
    }
    if(/sebet|cart|basket|корзин/.test(q))return reply(t('Harydyň üstüne basyp «Sebede goş» saýlaň. Soňra «Sebedim» bölüminde demo sargyt edip bilersiňiz. Hakyky pul alynmaýar.','Tap a product, add it to your cart, and then place a demo order. No real payment is made.','Нажмите на товар, добавьте его в корзину и оформите демо-заказ. Реальная оплата не проводится.'));
    if(/teswir|koment|komment|yyldyz|baha ber|review|rating|star|отзыв|оценк|звезд/.test(q))return reply(t('Dükanyň adyna basyň, müşderileriň teswirlerini okaň we 1–5 ýyldyz saýlap öz teswiriňizi ýazyň. Nusga teswirleri aýratyn belläp goýdum.','Tap a store name, read reviews and choose 1–5 stars to write your own. Sample reviews are labelled.','Откройте магазин, прочитайте отзывы, выберите 1–5 звёзд и напишите свой. Демо-отзывы отмечены.'));
    if(/salg|nirde|yerles|karta|address|location|map|адрес|карт|где/.test(q)){
      const shop=shops.find(s=>normalize(s.storeName||s.name).split(' ').some(w=>w.length>3&&q.includes(w)));
      return reply(shop?t((shop.storeName||shop.name)+': '+(shop.storeAddress||'Takyk salgy goşulmady')+'. Dükanyň sahypasyndaky karta düwmesini ulanyň.',(shop.storeName||shop.name)+': '+(shop.storeAddress||'No address yet')+'. Use the map link on the store page.',(shop.storeName||shop.name)+': '+(shop.storeAddress||'Адрес пока не указан')+'. Откройте карту на странице магазина.'):t('«Dükanlar» bölüminde dükany saýlaň. Salgysy, telefon belgisi, iş wagty we karta baglanyşygy görkezilýär.','Choose a store in Stores to see its address, phone, hours and map link.','Выберите магазин: там есть адрес, телефон, часы работы и ссылка на карту.'));
    }
    if(/terjime|translate|перевод/.test(q))return reply(t('Meniň söhbet penjirämde «Çalt terjime» bölümini açyň. Dili we teksti saýlaň. Internet gerek bolup biler.','Open Quick translation in the chat and select the languages and text. It may require internet.','Откройте «Быстрый перевод», выберите языки и текст. Может потребоваться интернет.'));
    const budgetMatch=q.match(/(\d+(?:[.,]\d+)?)\s*(?:tmt|manat|манат)/)||q.match(/(?:byujet|budget|baha|до|under)\s*(\d+(?:[.,]\d+)?)/);
    const budget=budgetMatch?Number(budgetMatch[1].replace(',','.')):null;
    const type=catalogTypes.find(([intent])=>intent.test(q));
    const shop=shops.find(s=>normalize(s.storeName||s.name).split(' ').some(w=>w.length>3&&q.includes(w)));
    const discount=/arzanladys|discount|скидк/.test(q),cheap=/arzan|cheap|budget|дешев|недорог/.test(q);
    let list=products;
    if(type)list=list.filter(p=>type[1].test(normalize(p.name)));
    if(shop)list=list.filter(p=>p.merchantId===shop.id);
    if(budget!==null&&Number.isFinite(budget))list=list.filter(p=>price(p)<=budget);
    if(discount)list=list.filter(p=>p.discountPrice&&Number(p.discountPrice)<Number(p.price));
    if(cheap||budget!==null||discount)list.sort((a,b)=>price(a)-price(b));
    else list.sort((a,b)=>Number(b.quality||0)-Number(a.quality||0));
    if(type||shop||budget!==null||cheap||discount){
      if(!list.length)return reply(t('Bu gözlege laýyk elýeterli haryt tapmadym. Býujeti ýa-da harydyň görnüşini üýtgedip göreliňmi?','I found no available items matching that request. Shall we try a different budget or product type?','Подходящих товаров в наличии не нашёл. Попробуем другой бюджет или категорию?'));
      return reply(t(list.length+' sany laýyk haryt tapdym. Aşakdaky teklipleriň bahasyny we dükanlaryny deňeşdirip bilersiňiz.', 'I found '+list.length+' matching items. Compare their prices and stores below.', 'Нашёл подходящие товары: '+list.length+'. Сравните цены и магазины ниже.'),list.slice(0,5));
    }
    if(/dukan|dukkan|store|market|magazin|магазин/.test(q))return reply(t('«Dükanlar» bölüminde '+shops.length+' işjeň dükan bar. Dükanyň üstüne basyp harytlaryny, salgysyny we teswirlerini görüň.','There are '+shops.length+' active stores. Tap a store to see its catalog, address and reviews.','Активных магазинов: '+shops.length+'. Откройте магазин, чтобы посмотреть товары, адрес и отзывы.'));
    if(/parol|giris|hasap|login|password|account|парол|вход|аккаунт/.test(q))return reply(t('Profil bölüminde hasap maglumatlaryňyzy üýtgediň. Synag üçin müşderi girişinde nusga hasaby hem saýlap bilersiňiz.','Change account details in Profile. You can also choose a sample customer at sign-in.','Измените данные в профиле. На экране входа можно выбрать демо-покупателя.'));
    if(/bu yerde|adimme|dawam et|what can|show me the steps|что здесь|покажи шаги/.test(q)){
      const mode=input.page;
      if(mode==='commerce')return reply(t('Döwri saýlaň. Girdeji we çykdajy kartalaryny, ammar giriş-çykyş žurnalyny görüň. Dükançy täze hereket ýazyp biler.','Select a period. Check income, expenses and the stock journal; store owners can record movements.','Выберите период. Смотрите выручку, расходы и журнал; владелец может записывать операции.'));
      if(mode==='shopdetail')return reply(t('Bu dükanyň harytlaryny görüň, karta salgysyny açyň we müşderileriň teswirlerini okaň.','Explore this store’s products, map and reviews.','Посмотрите товары, карту и отзывы магазина.'));
      return reply(t('Gözleg meýdanyna harydyň adyny ýazyň, kategoriýany saýlaň we bahalary deňeşdiriň. Meniň üstüme basyp sorag hem berip bilersiňiz.','Type a product name, choose a category and compare prices. You can also tap me to ask questions.','Введите название товара, выберите категорию и сравните цены. Можно нажать на меня и задать вопрос.'));
    }
    return reply(t('Soragyňyzy düşündirmäge synanyşýaryn! Men offline kömekçi, şonuň üçin ähli zatlary bilemok. Harydyň adyny, býujetiňizi, dükany ýa-da sargyt barada näme bilmek isleýändigiňizi anyk ýazyň.','I’ll do my best! I’m an offline helper, so I may not know everything. Tell me the product, budget, store or order you want help with.','Постараюсь помочь! Я офлайн-помощник и знаю не всё. Уточните товар, бюджет, магазин или вопрос о заказе.'));
  }
  return {answer};
});
