import {readFileSync} from 'node:fs';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {connectDatabase} from './db.mjs';
export const majors=['Công nghệ thông tin','Khoa học dữ liệu','Kỹ thuật phần mềm'];
export const formats=['Giáo trình','Bài thực hành','Video','Slide bài giảng','Đề ôn tập','Tài liệu tham khảo','Hướng dẫn trực tuyến','Khác'];
export const seed=JSON.parse(readFileSync(new URL('./catalog-v2.json',import.meta.url),'utf8'));
export const hash=v=>createHash('sha256').update(v).digest('hex');
export const token=()=>randomBytes(32).toString('base64url');
export const normalize=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
const now=()=>new Date().toISOString();
const publicReview=r=>({id:r._id,name:r.name,cohort:r.cohort,rating:r.rating,comment:r.comment,isSample:false,createdAt:r.createdAt});
const publicJournal=j=>j?{id:j._id,keyword:j.keyword,documentId:j.documentId,documentTitle:j.documentTitle,learned:j.learned,fit:j.fit,reason:j.reason,note:j.note,createdAt:j.createdAt,updatedAt:j.updatedAt}:null;
const fields={fileBytes:0};
const baseDoc={sourceUrl:null,publisher:null,language:null,sourceCheckedAt:null,summary:'',purpose:'',usage:'',objectives:[],prerequisites:[],duration:'',sampleMatch:null,isSample:false,fileName:'',fileSize:0,decidedAt:null,decisionNote:null,suitability:null,learningOrder:null};
export function catalogDocument(d){return {...baseDoc,...d,_id:d.id,status:'approved',createdAt:now(),decidedAt:now(),decisionNote:'Học liệu công khai có nguồn gốc; không phải đánh giá của giảng viên.'};}
export async function openStore(){
  const conn=await connectDatabase(),db=conn.db;
  const c=Object.fromEntries(['documents','reviews','feedback','journals','users','sessions','password_resets','legacy_claims'].map(n=>[n,db.collection(n)]));
  try{
    await Promise.all([
      c.documents.createIndex({status:1,courseCode:1,learningOrder:1}),c.documents.createIndex({owner:1,createdAt:-1}),
      c.documents.createIndex({sourceUrl:1},{unique:true,partialFilterExpression:{sourceUrl:{$type:'string'}}}),
      c.documents.createIndex({trackingHash:1},{unique:true,partialFilterExpression:{trackingHash:{$type:'string'}}}),
      c.reviews.createIndex({documentId:1,owner:1},{unique:true}),c.feedback.createIndex({documentId:1,owner:1},{unique:true}),
      c.journals.createIndex({owner:1,createdAt:-1}),c.users.createIndex({email:1},{unique:true}),
      c.sessions.createIndex({expiresAt:1},{expireAfterSeconds:0}),c.sessions.createIndex({userId:1}),
      c.password_resets.createIndex({tokenHash:1},{unique:true}),c.password_resets.createIndex({expiresAt:1},{expireAfterSeconds:0})]);
    for(const d of seed){if(new URL(d.sourceUrl).protocol!=='https:')throw new Error('Invalid catalog URL');await c.documents.updateOne({_id:d.id},{$setOnInsert:catalogDocument(d)},{upsert:true});}
  }catch(e){await conn.close();throw e;}
  const find=(id,admin=false)=>c.documents.findOne({_id:id,...(admin?{}:{status:'approved'})},{projection:fields});
  function present(row,rr=[],includeReviews=false){if(!row)return null;const {owner,trackingHash,fileBytes,_id,...d}=row;const real=rr.filter(r=>!r.isSample);return {...baseDoc,...d,id:_id,rating:real.length?Math.round(real.reduce((n,r)=>n+r.rating,0)/real.length*10)/10:null,reviewCount:real.length,sampleRating:null,...(includeReviews?{reviews:real.map(publicReview)}:{})};}
  async function get(id,admin=false){const r=await find(id,admin);return r?present(r,await c.reviews.find({documentId:id}).sort({createdAt:-1}).toArray(),true):null;}
  async function list({q='',major='',format='',content=''}={}){
    const terms=normalize(q).split(/\s+/).filter(Boolean),related=normalize(content).split(/\s+/).filter(Boolean);
    const rows=(await c.documents.find({status:'approved',...(major?{major}:{}),...(format?{format}:{})},{projection:fields}).toArray()).filter(r=>{
      const text=normalize([r.courseCode,r.courseName,r.title,r.major,r.summary,r.purpose,r.usage,r.objectives,r.publisher].join(' '));const body=normalize([r.title,r.summary,r.purpose,r.usage,r.objectives,r.prerequisites].join(' '));return terms.every(t=>text.includes(t))&&related.every(t=>body.includes(t));
    }).sort((a,b)=>a.courseCode.localeCompare(b.courseCode)||(a.learningOrder??Infinity)-(b.learningOrder??Infinity)||a.title.localeCompare(b.title));
    const rs=rows.length?await c.reviews.find({documentId:{$in:rows.map(r=>r._id)}}).toArray():[],by=new Map();for(const r of rs){if(!by.has(r.documentId))by.set(r.documentId,[]);by.get(r.documentId).push(r);}return rows.map(r=>present(r,by.get(r._id)||[]));
  }
  async function submit(d,owner){const id=randomUUID(),code=token(),createdAt=now();const {bytes,...meta}=d;await c.documents.insertOne({...baseDoc,...meta,_id:id,id,owner,trackingHash:hash(code),fileBytes:bytes,fileSize:bytes.length,status:'pending',createdAt});return {id,trackingCode:code,status:'pending',createdAt};}
  async function tracked(code){const r=await c.documents.findOne({trackingHash:hash(code)},{projection:fields});if(!r)return null;const {id,title,courseCode,courseName,major,format,source,summary,status,createdAt,decidedAt,decisionNote,suitability}=r;return {id,title,courseCode,courseName,major,format,source,summary,status,createdAt,decidedAt,decisionNote,suitability};}
  async function owned(owner){return (await c.documents.find({owner},{projection:fields}).sort({createdAt:-1}).toArray()).map(({_id:id,title,courseCode,status,createdAt,decidedAt,decisionNote})=>({id,title,courseCode,status,createdAt,decidedAt,decisionNote}));}
  async function queue(status){const rows=await c.documents.find(status?{status}:{},{projection:fields}).sort({createdAt:-1}).toArray();return Promise.all(rows.map(async r=>present(r,await c.reviews.find({documentId:r._id}).toArray())));}
  async function feedbackList(id){return (await c.feedback.find({documentId:id}).sort({createdAt:-1}).toArray()).map(({rating,comment,createdAt})=>({rating,comment,createdAt}));}
  async function feedback(id,owner,rating,comment){await c.feedback.updateOne({documentId:id,owner},{$set:{rating,comment,createdAt:now()},$setOnInsert:{_id:randomUUID(),documentId:id,owner}},{upsert:true});}
  async function decide(id,d){const r=await c.documents.updateOne({_id:id,status:'pending'},{$set:{status:d.status,summary:d.summary,purpose:d.purpose,usage:d.usage,decisionNote:d.note,suitability:d.suitability,learningOrder:d.status==='approved'?d.learningOrder:null,decidedAt:now()}});return r.modifiedCount?get(id,true):null;}
  async function file(id,admin=false){const r=await c.documents.findOne({_id:id,...(admin?{}:{status:'approved'})});if(!r)return null;return {file_name:r.fileName,source_url:r.sourceUrl,file_bytes:Buffer.from(r.fileBytes||[])};}
  async function review(id,owner,d){await c.reviews.updateOne({documentId:id,owner},{$set:{...d,createdAt:now(),isSample:false},$setOnInsert:{_id:randomUUID(),documentId:id,owner}},{upsert:true});return get(id);}
  async function courses(){const m=new Map();for(const d of await list())if(!m.has(d.courseCode))m.set(d.courseCode,{code:d.courseCode,name:d.courseName});return [...m.values()].sort((a,b)=>a.code.localeCompare(b.code));}
  async function roadmap(code){const docs=(await list()).filter(d=>d.courseCode===code);return {course:docs.length?{code,name:docs[0].courseName}:null,ordered:docs.filter(d=>d.learningOrder!==null).sort((a,b)=>a.learningOrder-b.learningOrder||a.title.localeCompare(b.title)),unassigned:docs.filter(d=>d.learningOrder===null)};}
  async function journalList(owner){return (await c.journals.find({owner}).sort({createdAt:-1,_id:1}).toArray()).map(publicJournal);}
  async function journalGet(owner,id){return publicJournal(await c.journals.findOne({_id:id,owner}));}
  async function journalSave(owner,d,id=null,createdAt=null){const time=now();if(id){const r=await c.journals.updateOne({_id:id,owner},{$set:{...d,updatedAt:time}});if(!r.matchedCount)return null;}else{id=randomUUID();await c.journals.insertOne({_id:id,owner,...d,createdAt:createdAt||time,updatedAt:time});}return journalGet(owner,id);}
  async function journalDelete(owner,id){return (await c.journals.deleteOne({_id:id,owner})).deletedCount>0;}
  // Old browser identity can be claimed only by presenting the original random cookie.
  async function claimLegacy(guestHash,userId){const owner='legacy:'+guestHash;const existing=await c.legacy_claims.findOne({_id:owner});if(existing&&existing.userId!==userId)return {conflict:true};if(!existing){let found=false;for(const n of ['documents','journals','reviews','feedback'])if(await c[n].findOne({owner},{projection:{_id:1}})){found=true;break;}if(!found)return {migrated:0,noRecords:true};try{await c.legacy_claims.insertOne({_id:owner,userId,createdAt:now()});}catch(e){if(e.code!==11000)throw e;const r=await c.legacy_claims.findOne({_id:owner});if(r.userId!==userId)return {conflict:true};}}
    let migrated=0;for(const n of ['documents','journals','reviews','feedback']){const rows=await c[n].find({owner},{projection:fields}).toArray();for(const r of rows){if((n==='reviews'||n==='feedback')&&await c[n].findOne({documentId:r.documentId,owner:userId})){await c[n].deleteOne({_id:r._id,owner});continue;}try{migrated+=(await c[n].updateOne({_id:r._id,owner},{$set:{owner:userId}})).modifiedCount;}catch(e){if(e.code!==11000||!['reviews','feedback'].includes(n))throw e;await c[n].deleteOne({_id:r._id,owner});}}}return {migrated};}
  return {c,db,kind:conn.kind,close:conn.close,list,get,submit,tracked,owned,queue,feedbackList,feedback,decide,file,review,courses,roadmap,journalList,journalGet,journalSave,journalDelete,claimLegacy};
}
