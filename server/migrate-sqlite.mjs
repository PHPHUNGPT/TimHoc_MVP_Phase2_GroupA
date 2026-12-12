// One-time, opt-in migration. SQLite is used only to read the old backup, never at runtime.
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
import {loadEnvFile} from 'node:process';
import {resolve} from 'node:path';
import {openStore,seed} from './store.mjs';
const arg=process.argv[2];if(!arg||!existsSync(arg)){console.error('Usage: npm run migrate -- "C:/path/to/old/data/timhoc.sqlite"');process.exit(1);}
if(existsSync('.env'))loadEnvFile('.env');
const sqlite=new DatabaseSync(resolve(arg),{readOnly:true});const store=await openStore();
const counts={documents:0,journals:0,reviews:0,feedback:0};
const seedIds=new Set(seed.map(d=>d.id));const read=table=>sqlite.prepare(`SELECT * FROM ${table}`).all();const parse=s=>{try{return JSON.parse(s||'[]')}catch{return []}};
const safeOwner=async(r)=>{const legacy=/^[0-9a-f]{64}$/.test(r.owner||'')?'legacy:'+r.owner:'orphan:'+r.id;const claimed=await store.c.legacy_claims.findOne({_id:legacy});return claimed?.userId||legacy;};
const put=async(n,r)=>{const result=await store.c[n].updateOne({_id:r._id},{$setOnInsert:r},{upsert:true});counts[n]+=result.upsertedCount||0;};
try{
 const docs=read('documents');const samples=new Set(docs.filter(r=>r.is_sample).map(r=>r.id));
 for(const r of docs){if(r.is_sample||seedIds.has(r.id))continue;const bytes=Buffer.from(r.file_bytes||[]);if(bytes.length>10*1024*1024)throw new Error('Legacy attachment exceeds supported size: '+r.id);const d={_id:r.id,id:r.id,title:r.title,courseCode:r.course_code,courseName:r.course_name,major:r.major,format:r.format,source:r.source,summary:r.summary,purpose:r.purpose,usage:r.usage,objectives:parse(r.objectives),prerequisites:parse(r.prerequisites),duration:r.duration,sampleMatch:null,isSample:false,fileName:r.file_name,fileBytes:bytes,fileSize:bytes.length,status:r.status,owner:await safeOwner(r),createdAt:r.created_at,decidedAt:r.decided_at,decisionNote:r.decision_note,suitability:r.suitability,learningOrder:r.learning_order,sourceUrl:r.source_url||null,publisher:r.publisher||null,language:r.language||null,sourceCheckedAt:r.source_checked_at||null,...(r.tracking_hash?{trackingHash:r.tracking_hash}:{})};await put('documents',d);}
 for(const r of read('journals')){const documentId=r.document_id&&!samples.has(r.document_id)&&await store.c.documents.findOne({_id:r.document_id},{projection:{_id:1}})?r.document_id:null;await put('journals',{_id:r.id,owner:await safeOwner(r),keyword:r.keyword,documentId,documentTitle:r.document_title||'',learned:r.learned,fit:r.fit,reason:r.reason,note:r.note,createdAt:r.created_at,updatedAt:r.updated_at});}
 for(const n of ['reviews','feedback'])for(const r of read(n)){if(r.is_sample||samples.has(r.document_id)||!await store.c.documents.findOne({_id:r.document_id},{projection:{_id:1}}))continue;const owner=await safeOwner(r);if(await store.c[n].findOne({documentId:r.document_id,owner}))continue;await put(n,{_id:r.id,documentId:r.document_id,owner,rating:r.rating,comment:r.comment,createdAt:r.created_at,...(n==='reviews'?{name:r.name,cohort:r.cohort,isSample:false}:{})});}
 console.log('Migration complete; original SQLite file unchanged. Imported:',counts);
}finally{sqlite.close();await store.close();}
