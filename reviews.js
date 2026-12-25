/* Shared review rules; works in the browser and in Node. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.ShopReviews=v;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function rows(db){if(!Array.isArray(db.shopReviews))db.shopReviews=[];return db.shopReviews;}
  function summary(db,shopId){
    const reviews=rows(db).filter(r=>r.shopId===shopId&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5);
    const count=reviews.length;
    return {count,sampleCount:reviews.filter(r=>r.sample).length,average:count?Math.round(reviews.reduce((sum,r)=>sum+r.rating,0)/count*10)/10:null};
  }
  function canReview(user,shopId){return !!user&&user.id!==shopId&&!(user.role==='employee'&&user.merchantId===shopId);}
  function list(db,shopId,user){
    return rows(db).filter(r=>r.shopId===shopId).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).map(r=>({
      id:r.id,author:r.author,sample:!!r.sample,rating:r.rating,text:r.text,createdAt:r.createdAt,updatedAt:r.updatedAt,mine:!!user&&r.userId===user.id,canDelete:!!user&&(r.userId===user.id||user.role==='admin')
    }));
  }
  function upsert(db,shopId,user,input,newId){
    if(!canReview(user,shopId))throw Error('Öz dükanyňyza baha berip bilmersiňiz.');
    const rating=Number(input.rating),text=String(input.text??'').trim();
    if(!Number.isInteger(rating)||rating<1||rating>5)throw Error('1-den 5-e çenli ýyldyz saýlaň.');
    if(text.length<1||text.length>500)throw Error('Teswiriňizi 1–500 belgi aralygynda ýazyň.');
    const now=new Date().toISOString();
    let r=rows(db).find(r=>r.shopId===shopId&&r.userId===user.id);
    if(!r){r={id:newId,shopId,userId:user.id,createdAt:now};rows(db).push(r);}
    Object.assign(r,{author:String(user.name||'Ulanyjy').slice(0,100),rating,text,updatedAt:now,sample:false});
    return r;
  }
  function remove(db,shopId,reviewId,user){
    const all=rows(db),i=all.findIndex(r=>r.id===reviewId&&r.shopId===shopId);
    if(i<0)throw Error('Teswir tapylmady.');
    if(!user||(all[i].userId!==user.id&&user.role!=='admin'))throw Error('Bu teswiri pozmaga rugsadyňyz ýok.');
    all.splice(i,1);
  }
  return {rows,summary,canReview,list,upsert,remove};
});
