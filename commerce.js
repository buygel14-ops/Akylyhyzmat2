/* V23 offline demo commerce and sample data. No actual payments are made. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.DemoCommerce=v;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const round=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
  const sampleCustomers=[
    ['demo-customer-1','demo_maya','Maýa H.'],
    ['demo-customer-2','demo_kerim','Kerim A.'],
    ['demo-customer-3','demo_ayna','Aýna S.'],
    ['demo-customer-4','demo_mekan','Mekan B.'],
    ['demo-customer-5','demo_selbi','Selbi N.'],
    ['demo-customer-6','demo_dowlet','Döwlet M.'],
    ['demo-customer-7','demo_guncha','Gunça R.'],
    ['demo-customer-8','demo_yusup','Ýusup K.']
  ];
  const sampleReviews=[
    ['shop-a',0,5,'Çäýnek örän amatly. Işgärler hem güler ýüzli hyzmat etdiler!'],
    ['shop-a',1,4,'Bahalar gowy, harytlar düşnükli ýerleşdirilen. Has köp görnüş bolsa has gowy bolardy.'],
    ['shop-a',2,5,'Suw çüýşesini aldym. Okuwa götürmäge örän amatly.'],
    ['shop-a',3,4,'Çyranyň hili gowy, düşündirişleri anyk.'],
    ['shop-a',4,5,'Öý hojalyk önümlerini bir ýerden tapdym, sag boluň!'],
    ['shop-a',6,3,'Saýlaw gowy, ýöne gerekli harydymyň täzeden gelmegine garaşýaryn.'],
    ['shop-b',1,5,'Gulaklygyň sesi arassa, bahasy hem göwnüme ýarady.'],
    ['shop-b',2,4,'Noutbuk sumkasy amatly. Işgär soraglaryma jogap berdi.'],
    ['shop-b',3,5,'Telefonlar barada düşnükli maglumat aldym. Maslahat üçin sag boluň!'],
    ['shop-b',5,4,'Zarýad berijini tapdym. Has köp reňk saýlawy bolan bolsa gowy.'],
    ['shop-b',6,5,'Hyzmat çalt, haryt maglumatlary düşnükli.'],
    ['shop-b',7,4,'Tehnika önümlerini deňeşdirmek aňsat, täze harytlara garaşýaryn.']
  ];
  function ensure(db){if(!Array.isArray(db.orders))db.orders=[];if(!Array.isArray(db.movements))db.movements=[];if(!Array.isArray(db.shopReviews))db.shopReviews=[];return db;}
  function uid(prefix){return prefix+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}
  const dated=(n,h=12)=>{const now=new Date(),t=new Date(now);t.setDate(t.getDate()-n);t.setHours(h,0,0,0);return new Date(Math.min(t.getTime(),now.getTime())).toISOString();};
  function shopName(db,shopId){const s=db.users.find(x=>x.id===shopId);return s?.storeName||s?.name||'Dükan';}
  function productPrice(p){const v=Number(p.discountPrice||p.price);if(!Number.isFinite(v)||v<=0||v>10000000)throw Error('Harydyň bahasy nädogry.');return round(v);}
  function makeLine(p,quantity){const unitPrice=productPrice(p);return {productId:p.id,name:p.name,quantity,unitPrice,total:round(unitPrice*quantity)};}
  function order(db,shopId,user,lines,at,sample=false,id=uid('order')){
    const total=round(lines.reduce((sum,l)=>sum+l.total,0));
    const o={id,shopId,shopName:shopName(db,shopId),customerId:user.id,customerName:user.name,lines,total,at,sample,mode:'demo'};
    db.orders.push(o);
    for(const l of lines)db.movements.push({id:uid('move'),shopId,shopName:o.shopName,productId:l.productId,productName:l.name,direction:'out',quantity:l.quantity,kind:'sale',cashIn:l.total,cashOut:0,orderId:id,actor:user.name,at,sample});
    return o;
  }
  function seed(db){
    ensure(db);
    if(db.demoCommerceVersion===1||db.demoCatalogCleared)return db;
    db.demoCommerceVersion=1;
    sampleCustomers.forEach(([id,username,name])=>{
      if(!db.users.some(x=>x.id===id||x.username===username))db.users.push({id,username,name,role:'customer',status:'active',password:'Demo2026!',sample:true,createdAt:dated(20)});
    });
    const demoUsers=sampleCustomers.map(([id])=>db.users.find(x=>x.id===id&&x.sample));
    const existsShop=shopId=>db.users.some(x=>x.id===shopId&&x.role==='merchant'&&x.status==='active');
    for(const [i,[shopId,userIndex,rating,text]] of sampleReviews.entries()){
      const user=demoUsers[userIndex];
      if(!user||!existsShop(shopId)||db.shopReviews.some(r=>r.shopId===shopId&&r.userId===user.id))continue;
      db.shopReviews.push({id:'sample-review-'+(i+1),shopId,userId:user.id,author:user.name,rating,text,createdAt:dated(10-i%9),updatedAt:dated(10-i%9),sample:true});
    }
    const seeds=[
      [6,0,'demo-4',1],[6,1,'demo-1',2],[5,2,'demo-6',2],[5,3,'demo-2',1],
      [4,4,'demo-8',2],[4,2,'demo-3',1],[3,3,'demo-5',1],[3,5,'demo-7',1],
      [2,0,'demo-6',1],[2,6,'demo-1',1],[1,4,'demo-4',1],[1,7,'demo-3',2],
      [0,6,'demo-5',1],[0,1,'demo-2',1]
    ];
    const sold={};
    for(const [i,[daysAgo,userIndex,pid,qty]] of seeds.entries()){
      const p=db.products.find(x=>x.id===pid&&x.status==='approved'),user=demoUsers[userIndex];
      if(!user||!p||!existsShop(p.merchantId))continue;
      order(db,p.merchantId,user,[makeLine(p,qty)],dated(daysAgo,11+i%6),true,'sample-order-'+(i+1));
      sold[pid]=(sold[pid]||0)+qty;
    }
    // Historical opening receipt reconciles the already-existing demo stock with sample sales.
    for(const p of db.products.filter(p=>/^demo-\d+$/.test(p.id)&&existsShop(p.merchantId))){
      const qty=Math.max(0,Math.floor(Number(p.stock)||0))+(sold[p.id]||0);
      if(!qty)continue;
      const unitCost=round(productPrice(p)*.60);
      db.movements.push({id:'sample-intake-'+p.id,shopId:p.merchantId,shopName:shopName(db,p.merchantId),productId:p.id,productName:p.name,direction:'in',quantity:qty,kind:'restock',cashIn:0,cashOut:round(qty*unitCost),unitCost,actor:'Nusga ammar',at:dated(6,9),sample:true});
    }
    for(const [shopId,amount,days,note] of [['shop-a',45,3,'Gaplama çykdajysy'],['shop-b',65,1,'Ulag çykdajysy']])if(existsShop(shopId))db.movements.push({id:'sample-expense-'+shopId,shopId,shopName:shopName(db,shopId),kind:'expense',direction:null,quantity:0,cashIn:0,cashOut:amount,note,actor:'Nusga ammar',at:dated(days,15),sample:true});
    if(!db.activity.length)db.activity.push({actor:'Demo',action:'Nusga söwda maglumatlary döredildi',at:dated(0)});
    return db;
  }
  function checkout(db,user,input){
    ensure(db);
    if(!user||user.role!=='customer')throw Error('Sargyt etmek üçin müşderi hasabyna giriň.');
    if(!Array.isArray(input)||!input.length||input.length>100)throw Error('Sebediňiz boş ýa-da nädogry.');
    const qtyById=new Map();
    for(const r of input){const id=String(r.id||''),q=Number(r.qty);if(!id||!Number.isInteger(q)||q<1||q>1000)throw Error('Harydyň mukdary nädogry.');qtyById.set(id,(qtyById.get(id)||0)+q);}
    const validated=[];
    for(const [id,q] of qtyById){
      const p=db.products.find(v=>v.id===id&&v.status==='approved');
      if(!p||!db.users.some(v=>v.id===p.merchantId&&v.role==='merchant'&&v.status==='active'))throw Error('Haryt indi elýeterli däl.');
      if(!Number.isFinite(Number(p.stock))||q>Number(p.stock))throw Error(p.name+': stokda ýeterlik haryt ýok.');
      validated.push({p,line:makeLine(p,q)});
    }
    // All products are validated before any stock change.
    const groups=new Map();
    for(const {p,line} of validated){p.stock=Number(p.stock)-line.quantity;if(!groups.has(p.merchantId))groups.set(p.merchantId,[]);groups.get(p.merchantId).push(line);}
    const at=new Date().toISOString(),orders=[];
    for(const [shopId,lines] of groups)orders.push(order(db,shopId,user,lines,at));
    db.activity.unshift({actor:user.name,action:'Demo sargyt edildi',at});
    return {orders,total:round(orders.reduce((sum,o)=>sum+o.total,0))};
  }
  function stockMovement(db,user,input){
    ensure(db);
    if(!user||user.role!=='merchant')throw Error('Diňe dükançy haryt giriş-çykyşyny ýazyp biler.');
    const p=db.products.find(x=>x.id===String(input.productId)&&x.merchantId===user.id);
    if(!p)throw Error('Haryt tapylmady.');
    const qty=Number(input.quantity),direction=input.direction;
    if(!Number.isInteger(qty)||qty<1||qty>100000||!['in','out'].includes(direction))throw Error('Mukdary we hereketiň görnüşini barlaň.');
    const stock=Number(p.stock)||0;
    if(direction==='out'&&qty>stock)throw Error('Stokda ýeterlik haryt ýok.');
    const cost=input.unitCost===''||input.unitCost==null?0:Number(input.unitCost);
    if(!Number.isFinite(cost)||cost<0||cost>10000000)throw Error('Çykdajy nädogry.');
    const note=String(input.note||'').trim().slice(0,180);
    p.stock=stock+(direction==='in'?qty:-qty);
    const at=new Date().toISOString(),r={id:uid('move'),shopId:user.id,shopName:shopName(db,user.id),productId:p.id,productName:p.name,direction,quantity:qty,kind:direction==='in'?'restock':'adjustment',cashIn:0,cashOut:direction==='in'?round(qty*cost):0,unitCost:direction==='in'?round(cost):0,note,actor:user.name,at,sample:false};
    db.movements.push(r);return r;
  }
  function expense(db,user,input){
    ensure(db);if(!user||user.role!=='merchant')throw Error('Diňe dükançy çykdajy ýazyp biler.');
    const amount=Number(input.amount),note=String(input.note||'').trim().slice(0,180);
    if(!Number.isFinite(amount)||amount<=0||amount>100000000||!note)throw Error('Çykdajynyň mukdaryny we sebäbini ýazyň.');
    const r={id:uid('move'),shopId:user.id,shopName:shopName(db,user.id),kind:'expense',direction:null,quantity:0,cashIn:0,cashOut:round(amount),note,actor:user.name,at:new Date().toISOString(),sample:false};db.movements.push(r);return r;
  }
  function recordStockEdit(db,user,p,previous){
    ensure(db);const delta=Number(p.stock)-Number(previous);if(!Number.isInteger(delta)||!delta)return;
    db.movements.push({id:uid('move'),shopId:p.merchantId,shopName:shopName(db,p.merchantId),productId:p.id,productName:p.name,direction:delta>0?'in':'out',quantity:Math.abs(delta),kind:'correction',cashIn:0,cashOut:0,note:'Stok düzedildi',actor:user.name,at:new Date().toISOString(),sample:false});
  }
  function scope(db,user,shopId=''){
    if(!user||!['admin','merchant','employee'].includes(user.role))throw Error('Bu hasabaty görmäge rugsadyňyz ýok.');
    const all=db.users.filter(x=>x.role==='merchant').map(x=>({id:x.id,name:x.storeName||x.name}));if(user.role==='admin')for(const r of [...db.orders,...db.movements])if(!all.some(x=>x.id===r.shopId))all.push({id:r.shopId,name:r.shopName||'Dükan'});
    const allowed=user.role==='admin'?all:user.role==='merchant'?all.filter(s=>s.id===user.id):all.filter(s=>s.id===user.merchantId);
    if(shopId&&!allowed.some(s=>s.id===shopId))throw Error('Bu dükanyň hasabatyna rugsadyňyz ýok.');
    return {shops:allowed,ids:new Set(shopId?[shopId]:allowed.map(s=>s.id))};
  }
  function report(db,user,{shopId='',days=30}={}){
    ensure(db);const {shops,ids}=scope(db,user,shopId);
    days=[0,7,30,90].includes(Number(days))?Number(days):30;
    const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(days-1));
    const validAt=t=>!days||new Date(t)>=start;
    const movements=db.movements.filter(m=>ids.has(m.shopId)&&validAt(m.at)).sort((a,b)=>b.at.localeCompare(a.at));
    const orders=db.orders.filter(o=>ids.has(o.shopId)&&validAt(o.at)).sort((a,b)=>b.at.localeCompare(a.at));
    const products=db.products.filter(p=>ids.has(p.merchantId)).map(p=>({id:p.id,name:p.name,shopId:p.merchantId,shopName:shopName(db,p.merchantId),stock:Number(p.stock)||0,status:p.status}));
    const total=(key)=>round(movements.reduce((sum,r)=>sum+Number(r[key]||0),0));
    const units=direction=>movements.filter(r=>r.direction===direction).reduce((sum,r)=>sum+(Number(r.quantity)||0),0);
    const cashIn=total('cashIn'),cashOut=total('cashOut');
    const daily=[];
    // Seven actual calendar days, independent of report period.
    for(let i=6;i>=0;i--){
      const day=new Date();day.setDate(day.getDate()-i);day.setHours(0,0,0,0);
      const next=new Date(day);next.setDate(next.getDate()+1);
      const rows=movements.filter(m=>new Date(m.at)>=day&&new Date(m.at)<next);
      daily.push({date:day.toISOString(),cashIn:round(rows.reduce((n,x)=>n+(x.cashIn||0),0)),cashOut:round(rows.reduce((n,x)=>n+(x.cashOut||0),0))});
    }
    return {shops,products,orders,movements,daily,summary:{cashIn,cashOut,balance:round(cashIn-cashOut),inUnits:units('in'),outUnits:units('out'),soldUnits:movements.filter(x=>x.kind==='sale').reduce((n,x)=>n+x.quantity,0),stock:products.reduce((n,p)=>n+p.stock,0),lowStock:products.filter(p=>p.stock<=3).length,orders:orders.length,samples:orders.filter(o=>o.sample).length}};
  }
  function customerOrders(db,user){ensure(db);if(!user||user.role!=='customer')throw Error('Müşderi hasaby gerek.');return db.orders.filter(o=>o.customerId===user.id).sort((a,b)=>b.at.localeCompare(a.at));}
  return {ensure,seed,checkout,stockMovement,expense,recordStockEdit,report,customerOrders,sampleCustomers};
});
