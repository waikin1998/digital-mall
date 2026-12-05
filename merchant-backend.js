import {doc,collection,query,where,orderBy,limit,onSnapshot,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {onIdTokenChanged} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
export const MERCHANT_ADMIN_UID='Jhxd2XpkKXQcnlRYz0MX4g2ifu32';
const verified=u=>!!u?.emailVerified;
export function validateApplicationDraft(draft){
 const p=draft?.product,m=draft?.merchant,fail=message=>{throw Error(message)};
 if(!m||typeof m.name!=='string'||!m.name.trim()||m.name.length>80)fail('请填写 1–80 字的店铺名称。');
 if(!p||typeof p.title!=='string'||!p.title.trim()||p.title.length>160)fail('请填写商品名称。');
 if(typeof p.category!=='string'||!p.category||p.category.length>120)fail('请选择商品分类。');
 if(typeof p.subcategory!=='string'||p.subcategory.length>160||typeof p.variant!=='string'||p.variant.length>200)fail('商品分类或规格格式不正确。');
 if(p.currency!=='USD'||!Number.isSafeInteger(p.priceCents)||p.priceCents<=0||p.priceCents>999999999)fail('请填写有效的 USD 售价，最多两位小数。');
 if(!Number.isSafeInteger(p.stock)||p.stock<0||p.stock>999999)fail('库存必须是 0–999999 的整数。');
 if(typeof p.imageUrl!=='string'||p.imageUrl.length>240000||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.imageUrl))fail('请上传商品图片。');
 if(typeof p.description!=='string'||!p.description.trim()||p.description.length>12000)fail('请填写商品描述。');
 if(typeof p.purchaseNotes!=='string'||!p.purchaseNotes.trim()||p.purchaseNotes.length>12000)fail('请填写购买须知。');
 const a=p.afterSales;if(!a||a.policyVersion!==1||typeof a.enabled!=='boolean'||(a.enabled?(!Number.isInteger(a.hours)||a.hours<1||a.hours>24):a.hours!==null))fail('请选择不支持售后，或 1–24 小时的售后时间。');
 return {merchant:{name:m.name.trim()},product:{title:p.title.trim(),category:p.category,subcategory:p.subcategory,variant:p.variant,priceCents:p.priceCents,currency:'USD',stock:p.stock,imageUrl:p.imageUrl,description:p.description.trim(),purchaseNotes:p.purchaseNotes.trim(),afterSales:{policyVersion:1,enabled:a.enabled,hours:a.hours}}};
}
export function createMerchantRepository(db,auth){
 function user(){if(!verified(auth.currentUser))throw Error('请先登录并验证邮箱。');return auth.currentUser}
 function admin(){const u=user();if(u.uid!==MERCHANT_ADMIN_UID)throw Error('当前账号没有审核权限。');return u}
 return {
  async submit(draft){const u=user(),data=validateApplicationDraft(draft),ref=doc(db,'merchantApplications',u.uid);return runTransaction(db,async tx=>{const old=await tx.get(ref),prior=old.exists()?old.data():null;if(prior?.status==='pending')throw Error('申请已提交，请等待审核，勿重复提交。');if(prior?.status==='approved')throw Error('你的商家申请已经通过。');const revision=(prior?.revision||0)+1;tx.set(ref,{uid:u.uid,email:u.email,...data,status:'pending',revision,createdAt:prior?.createdAt||serverTimestamp(),submittedAt:serverTimestamp(),reviewedAt:null,reviewedBy:'',reviewNote:''});return revision})},
  async review(uid,revision,status,note='',options={}){const u=admin();if(!['approved','rejected'].includes(status))throw Error('审核结果无效。');note=note.trim();if(note.length>1000||status==='rejected'&&!note)throw Error('拒绝时请填写原因，最多 1000 字。');const ref=doc(db,'merchantApplications',uid);return runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())throw Error('申请不存在。');const a=snap.data();if(a.revision!==revision||a.status!=='pending')throw Error('申请已更新或已审核，请刷新后再操作。');const result={status,reviewedAt:serverTimestamp(),reviewedBy:u.uid,reviewNote:note};tx.update(ref,result);tx.set(doc(db,'merchantApplications',uid,'reviews',String(revision)),{...result,revision,merchant:a.merchant,product:a.product,submittedAt:a.submittedAt});if(status==='approved'){const published=!!(options.published||options.sponsorLeft||options.sponsorRight);tx.set(doc(db,'merchantAccounts',uid),{uid,name:a.merchant.name,status:'approved',applicationRevision:revision,approvedAt:serverTimestamp(),approvedBy:u.uid});tx.set(doc(db,'publicProducts',uid),{merchantId:uid,merchantName:a.merchant.name,applicationRevision:revision,product:a.product,published,sponsorLeft:published&&!!options.sponsorLeft,sponsorRight:published&&!!options.sponsorRight,createdAt:serverTimestamp(),updatedAt:serverTimestamp()})}return status})},
  async publication(uid,changes){admin();const ref=doc(db,'publicProducts',uid);return runTransaction(db,async tx=>{const snap=await tx.get(ref);if(!snap.exists())throw Error('请先审核通过该申请。');const p=snap.data(),next={published:p.published,sponsorLeft:p.sponsorLeft,sponsorRight:p.sponsorRight};for(const key of Object.keys(next))if(key in changes)next[key]=!!changes[key];if(changes.published===false){next.sponsorLeft=false;next.sponsorRight=false}else if(next.sponsorLeft||next.sponsorRight)next.published=true;tx.update(ref,{...next,updatedAt:serverTimestamp()});return next})}
 }
}
export function initMerchantBackend({db,auth}){
 const repo=createMerchantRepository(db,auth);window.mallMerchantApi=repo;
 const state={ready:false,user:null,isAdmin:false,application:null,applicationReady:false,applications:[],products:[],listLimit:25,error:'',publicError:'',fromCache:true};let stops=[],generation=0,adminLimit=25;
 const paint=()=>window.renderMerchantSession?.(state);
 const error=e=>e.code==='permission-denied'?'申请服务权限尚未就绪，请稍后重试。':e.code==='unavailable'?'网络连接失败，请检查网络后重试。':e.message||'申请服务暂时无法连接。';
 function subscriptions(){stops.forEach(f=>f());stops=[];const revision=++generation;state.application=null;state.applicationReady=false;state.applications=[];state.products=[];state.error='';state.fromCache=true;paint();const slug=window.supportSlug();if(!verified(auth.currentUser))return;
  if(slug==='user/seller/apply')stops.push(onSnapshot(doc(db,'merchantApplications',auth.currentUser.uid),{includeMetadataChanges:true},snap=>{if(revision!==generation)return;state.application=snap.exists()?{id:snap.id,...snap.data()}:null;state.applicationReady=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites;state.fromCache=snap.metadata.fromCache||snap.metadata.hasPendingWrites;paint()},e=>{if(revision!==generation)return;state.error=error(e);state.applicationReady=false;paint()}));
  if(slug==='admin/merchants'&&state.isAdmin){stops.push(onSnapshot(query(collection(db,'merchantApplications'),orderBy('submittedAt','desc'),limit(adminLimit)),{includeMetadataChanges:true},snap=>{if(revision!==generation)return;state.applications=snap.docs.map(d=>({id:d.id,...d.data()}));state.applicationReady=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites;state.fromCache=snap.metadata.fromCache||snap.metadata.hasPendingWrites;paint()},e=>{if(revision!==generation)return;state.error=error(e);paint()}));stops.push(onSnapshot(collection(db,'publicProducts'),{includeMetadataChanges:true},snap=>{if(revision!==generation)return;state.products=snap.docs.map(d=>({id:d.id,...d.data()}));paint()},e=>{if(revision!==generation)return;state.error=error(e);paint()}))}
 }
 window.mallMerchantMore=()=>{adminLimit+=25;state.listLimit=adminLimit;subscriptions()};
 onIdTokenChanged(auth,u=>{state.ready=true;state.user=u?{uid:u.uid,email:u.email,emailVerified:u.emailVerified}:null;state.isAdmin=verified(u)&&u.uid===MERCHANT_ADMIN_UID;subscriptions();window.addMerchantAccountLinks?.(state.isAdmin)});
 window.addEventListener('mall-account-painted',()=>window.addMerchantAccountLinks?.(state.isAdmin));
 window.addEventListener('offline',()=>{state.applicationReady=false;state.fromCache=true;paint()});
 onSnapshot(query(collection(db,'publicProducts'),where('published','==',true),limit(100)),{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;window.applyPublicMerchandise?.(snap.docs.map(d=>({id:d.id,...d.data()})));state.publicError=''},e=>{state.publicError=error(e);window.merchantPublicFailure?.(state.publicError)});
 paint();
}
