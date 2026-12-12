import {extname} from 'node:path';
import {openStore,majors,formats,hash} from './store.mjs';
import {authService,bootstrapAdmin,cleanEmail,validEmail,validPassword,createUser,publicUser,resetConfig} from './auth.mjs';
const SECURE=process.env.SECURE_COOKIES==='1';
const config=resetConfig();
const store=await openStore();
await bootstrapAdmin(store);
const auth=authService(store);
const MAX_FILE=10*1024*1024, MAX_BODY=MAX_FILE+128*1024;
const attempts=new Map();
class ApiError extends Error{constructor(status,message,code='REQUEST_ERROR'){super(message);this.status=status;this.code=code;}}
const error=(status,message,code)=>{throw new ApiError(status,message,code);};
function cookieMap(req){return Object.fromEntries((req.headers.cookie||'').split(';').map(c=>c.trim().split(/=(.*)/s).slice(0,2)).filter(a=>a.length===2));}
function cookie(res,name,value,age){const list=res.getHeader('Set-Cookie')||[];res.setHeader('Set-Cookie',[...list,`${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${SECURE?'; Secure':''}`]);}
const sessionToken=req=>cookieMap(req).timhoc_session;
async function user(req){return auth.current(sessionToken(req));}
async function mustUser(req){const u=await user(req);if(!u)error(401,'Bạn cần đăng nhập để sử dụng chức năng này.','AUTH_REQUIRED');return u;}
async function mustAdmin(req){const u=await mustUser(req);if(u.role!=='admin')error(403,'Chỉ quản trị viên được phép thực hiện thao tác này.','FORBIDDEN');return u;}
async function owner(req){return (await mustUser(req))._id;}
async function newSession(req,res,u){await auth.logout(sessionToken(req));cookie(res,'timhoc_session',await auth.session(u),7*86400);cookie(res,'timhoc_admin','',0);}
function throttle(req,scope,email='',max=8,window=15*60000){const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);const ip=req.socket.remoteAddress||'local';for(const [k,limit] of [[scope+':ip:'+ip,email?max*4:max],...(email?[[scope+':email:'+email,max]]:[])]){let a=attempts.get(k);if(!a){if(attempts.size>=20000)error(429,'Máy chủ đang nhận quá nhiều yêu cầu.');a={count:0,until:now+window};attempts.set(k,a);}if(a.count>=limit)error(429,'Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.','RATE_LIMIT');a.count++;}}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
const ok=(res,data,status=200)=>json(res,status,{ok:true,data});
function textField(data,key,max,{required=false}={}){const v=data?.[key];if(v!==undefined&&v!==null&&typeof v!=='string')error(400,`Trường ${key} phải là văn bản.`, 'VALIDATION');const s=String(v??'').trim();if(required&&!s)error(400,`Vui lòng nhập ${fieldNames[key]||key}.`,'VALIDATION');if(s.length>max)error(400,`${fieldNames[key]||key} vượt quá ${max} ký tự.`,'VALIDATION');return s;}
const fieldNames={title:'tên tài liệu',courseCode:'mã học phần',courseName:'tên môn học',major:'chuyên ngành',format:'loại tài liệu',source:'nguồn gốc',summary:'tóm tắt',purpose:'mục đích sử dụng',usage:'hướng dẫn sử dụng',name:'tên hiển thị',cohort:'khóa học',comment:'nhận xét',keyword:'từ khóa',learned:'kiến thức đã học',reason:'lý do phù hợp/không phù hợp',note:'ghi chú',trackingCode:'mã theo dõi'};
function integer(v,min,max,label){if(v===null||v===''||typeof v==='boolean'||!['number','string'].includes(typeof v)||!Number.isInteger(Number(v))||Number(v)<min||Number(v)>max)error(400,`${label} phải là số nguyên từ ${min} đến ${max}.`,'VALIDATION');return Number(v);}
async function body(req,limit){let size=0;const arr=[];if(Number(req.headers['content-length']||0)>limit)error(413,'Dữ liệu vượt quá dung lượng cho phép.','TOO_LARGE');for await(const chunk of req){size+=chunk.length;if(size>limit){error(413,'Dữ liệu vượt quá dung lượng cho phép.','TOO_LARGE');}arr.push(chunk);}return Buffer.concat(arr);}
async function jsonBody(req){if(!String(req.headers['content-type']).startsWith('application/json'))error(415,'Yêu cầu Content-Type application/json.');try{const data=JSON.parse((await body(req,128*1024)).toString('utf8'));if(!data||Array.isArray(data)||typeof data!=='object')throw new Error('object');return data;}catch(e){if(e instanceof ApiError)throw e;error(400,'Dữ liệu JSON không hợp lệ.');}}
function filter(url){const obj={};for(const k of ['q','major','format','content']){const all=url.searchParams.getAll(k);if(all.length>1)error(400,'Tham số tìm kiếm không hợp lệ.');obj[k]=textField({[k]:all[0]},k,k==='q'||k==='content'?200:100);}if(obj.major&&!majors.includes(obj.major))error(400,'Chuyên ngành không hợp lệ.');if(obj.format&&!formats.includes(obj.format))error(400,'Loại tài liệu không hợp lệ.');return obj;}
async function upload(req,owner){
  if(!String(req.headers['content-type']).startsWith('multipart/form-data'))error(415,'Yêu cầu multipart/form-data.');
  const raw=await body(req,MAX_BODY);let fd;try{fd=await new Request('http://localhost/upload',{method:'POST',headers:{'Content-Type':req.headers['content-type']},body:raw}).formData();}catch{error(400,'Biểu mẫu hoặc tệp không hợp lệ.');}
  const values=Object.fromEntries(fd);const d={};
  for(const [k,max] of Object.entries({title:180,courseCode:32,courseName:180,major:100,format:100,source:500}))d[k]=textField(values,k,max,{required:true});
  d.courseCode=d.courseCode.toUpperCase();if(!/^[A-Z0-9][A-Z0-9._-]{0,31}$/.test(d.courseCode))error(400,'Mã học phần chỉ chứa chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.','VALIDATION');
  if(!majors.includes(d.major)||!formats.includes(d.format))error(400,'Chuyên ngành hoặc loại tài liệu không hợp lệ.','VALIDATION');
  for(const k of ['summary','purpose','usage'])d[k]=textField(values,k,2000);
  const file=fd.get('file');if(!file||typeof file==='string'||file.size===0)error(400,'Vui lòng chọn tệp đính kèm không rỗng.','VALIDATION');
  if(file.size>MAX_FILE)error(413,'Tệp không được vượt quá 10 MB.','TOO_LARGE');
  d.fileName=file.name.split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g,'').slice(0,180);const ext=extname(d.fileName).toLowerCase();
  if(!['.pdf','.docx','.pptx','.xlsx','.txt','.md'].includes(ext))error(400,'Chỉ chấp nhận PDF, DOCX, PPTX, XLSX, TXT, MD.','VALIDATION');
  d.bytes=Buffer.from(await file.arrayBuffer());
  if(ext==='.pdf'&&!d.bytes.subarray(0,5).equals(Buffer.from('%PDF-')))error(400,'Nội dung tệp PDF không hợp lệ.','VALIDATION');
  if(['.docx','.pptx','.xlsx'].includes(ext)&&!d.bytes.subarray(0,4).equals(Buffer.from([0x50,0x4b,0x03,0x04])))error(400,'Tệp Office không có định dạng phù hợp.','VALIDATION');
  if(['.txt','.md'].includes(ext)){try{new TextDecoder('utf-8',{fatal:true}).decode(d.bytes);if(d.bytes.includes(0))throw new Error();}catch{error(400,'Tệp văn bản phải sử dụng UTF-8.','VALIDATION');}}
  if(fd.get('permission')!=='yes')error(400,'Cần xác nhận quyền chia sẻ tài liệu.','VALIDATION');
  return store.submit(d,owner);
}
async function journalData(b){const d={keyword:textField(b,'keyword',200,{required:true}),learned:textField(b,'learned',4000,{required:true}),fit:textField(b,'fit',30,{required:true}),reason:textField(b,'reason',4000,{required:true}),note:textField(b,'note',4000),documentId:textField(b,'documentId',100)||null,documentTitle:textField(b,'documentTitle',180)};if(!['phu-hop','khong-phu-hop','chua-ro'].includes(d.fit))error(400,'Mức độ phù hợp không hợp lệ.');if(d.documentId){const doc=await store.get(d.documentId);if(!doc)error(400,'Tài liệu liên kết không tồn tại hoặc chưa công khai.');d.documentTitle=doc.title;}return d;}
async function sendFile(res,id,isAdmin){const f=await store.file(id,isAdmin);if(!f)error(404,'Không tìm thấy tài liệu công khai.','NOT_FOUND');if(f.source_url)error(409,'Học liệu này được truy cập tại website nguồn, không lưu bản sao tệp.','EXTERNAL_RESOURCE');const filename=encodeURIComponent(f.file_name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16));res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="document${extname(f.file_name).replace(/[^.a-zA-Z0-9]/g,'')}"; filename*=UTF-8''${filename}`,'Content-Length':f.file_bytes.length,'Cache-Control':'private, no-store'});res.end(f.file_bytes);}
async function route(req,res,url){
  const method=req.method,p=url.pathname;
  if(!['GET','POST','PATCH','DELETE'].includes(method))error(405,'Phương thức không được hỗ trợ.');
  if(method!=='GET'){const origin=req.headers.origin;const allowed=new Set([config.url.origin]);if(!SECURE&&['127.0.0.1','localhost','::1'].includes(process.env.HOST||'127.0.0.1'))allowed.add(`http://${req.headers.host}`);if(req.headers['sec-fetch-site']==='cross-site'||(origin&&!allowed.has(origin)))error(403,'Nguồn yêu cầu không hợp lệ.');}
  let m;
  if(method==='GET'&&p==='/api/health')return ok(res,{version:'2.2.0',group:'A',database:store.kind});
  if(method==='GET'&&p==='/api/auth/me')return ok(res,{user:publicUser(await user(req))});
  if(method==='POST'&&p==='/api/auth/register'){
    const b=await jsonBody(req),email=cleanEmail(b.email);throttle(req,'register',email,5);const name=textField(b,'name',80,{required:true});
    if(!validEmail(email)||!validPassword(b.password))error(400,'Email không hợp lệ hoặc mật khẩu chưa đủ 12–128 ký tự.','VALIDATION');
    if(email===cleanEmail(process.env.ADMIN_EMAIL)&&email)error(409,'Email không thể đăng ký.','EMAIL_UNAVAILABLE');
    let u;try{u=await createUser(store,{name,email,password:b.password});}catch(e){if(e.code===11000)error(409,'Email đã được sử dụng.','EMAIL_UNAVAILABLE');throw e;}await newSession(req,res,u);return ok(res,{user:publicUser(u)},201);
  }
  if(method==='POST'&&p==='/api/auth/login'){
    const b=await jsonBody(req),email=cleanEmail(b.email);throttle(req,'login',email);if(!validEmail(email)||typeof b.password!=='string'||b.password.length>128||Buffer.byteLength(b.password)>512)error(401,'Email hoặc mật khẩu không đúng.','INVALID_CREDENTIALS');
    const u=await auth.login(email,b.password);if(!u)error(401,'Email hoặc mật khẩu không đúng.','INVALID_CREDENTIALS');await newSession(req,res,u);return ok(res,{user:publicUser(u)});
  }
  if(method==='POST'&&p==='/api/auth/logout'){await auth.logout(sessionToken(req));cookie(res,'timhoc_session','',0);return ok(res,{user:null});}
  if(method==='POST'&&p==='/api/auth/forgot-password'){
    const b=await jsonBody(req),email=cleanEmail(b.email);throttle(req,'forgot',email,4);if(!validEmail(email))error(400,'Email không hợp lệ.','VALIDATION');if(config.mode==='disabled')error(503,'Chức năng gửi liên kết chưa được cấu hình. Liên hệ quản trị viên.','RESET_DISABLED');
    try{await auth.requestReset(email);}catch{console.error('Password reset delivery failed; check SMTP configuration.');}
    return ok(res,{message:config.mode==='local'?'Nếu tài khoản tồn tại, liên kết sẽ được ghi vào hộp thư kiểm thử trên máy chủ.':'Nếu tài khoản tồn tại, hệ thống sẽ cố gắng gửi liên kết đặt lại mật khẩu. Kiểm tra hộp thư và thư rác.'});
  }
  if(method==='POST'&&p==='/api/auth/reset-password'){
    const b=await jsonBody(req);throttle(req,'reset','',10);if(typeof b.token!=='string'||b.token.length!==43||!validPassword(b.password))error(400,'Liên kết không hợp lệ hoặc mật khẩu chưa đủ 12–128 ký tự.','VALIDATION');if(!await auth.reset(b.token,b.password))error(400,'Liên kết không hợp lệ, đã dùng hoặc hết hạn.','INVALID_RESET');cookie(res,'timhoc_session','',0);return ok(res,{message:'Đã đặt lại mật khẩu. Hãy đăng nhập lại.'});
  }
  if(method==='POST'&&p==='/api/auth/claim-legacy'){const u=await mustUser(req),old=cookieMap(req).timhoc_guest;if(!old||!(/^[A-Za-z0-9_-]{32}$/).test(old))return ok(res,{migrated:0});const result=await store.claimLegacy(hash(old),u._id);if(result.conflict)error(409,'Dữ liệu trình duyệt này đã được liên kết với tài khoản khác.');if(!result.noRecords)cookie(res,'timhoc_guest','',0);return ok(res,result);}
  if(method==='GET'&&p==='/api/admin/users'){await mustAdmin(req);return ok(res,(await store.c.users.find({},{projection:{passwordHash:0,authVersion:0}}).sort({createdAt:-1}).toArray()).map(publicUser));}
  if(method==='GET'&&p==='/api/options')return ok(res,{majors,formats,courses:await store.courses()});
  if(method==='GET'&&p==='/api/documents')return ok(res,await store.list(filter(url)));
  if(method==='POST'&&p==='/api/documents')return ok(res,await upload(req,await owner(req)),201);
  if(method==='GET'&&(m=p.match(/^\/api\/documents\/([\w-]+)$/))){const d=await store.get(m[1]);if(!d)error(404,'Không tìm thấy tài liệu công khai.','NOT_FOUND');return ok(res,d);}
  if(method==='GET'&&(m=p.match(/^\/api\/documents\/([\w-]+)\/file$/)))return sendFile(res,m[1],false);
  if(method==='POST'&&(m=p.match(/^\/api\/documents\/([\w-]+)\/reviews$/))){const u=await mustUser(req);if(!await store.get(m[1]))error(404,'Không tìm thấy tài liệu công khai.');const b=await jsonBody(req);return ok(res,await store.review(m[1],u._id,{name:u.name,cohort:textField(b,'cohort',80,{required:true}),rating:integer(b.rating,1,5,'Điểm'),comment:textField(b,'comment',2000,{required:true})}),201);}
  if(method==='GET'&&p==='/api/submissions')return ok(res,await store.owned(await owner(req)));
  if(method==='POST'&&p==='/api/status'){await mustUser(req);const b=await jsonBody(req);const d=await store.tracked(textField(b,'trackingCode',100,{required:true}));if(!d)error(404,'Mã theo dõi không đúng.','NOT_FOUND');return ok(res,d);}
  if(method==='POST'&&p==='/api/status/feedback'){await mustUser(req);const b=await jsonBody(req),d=await store.tracked(textField(b,'trackingCode',100,{required:true}));if(!d)error(404,'Mã theo dõi không đúng.');if(d.status!=='pending')error(409,'Tài liệu đã được xử lý.');if(b.confirm!==true)error(400,'Cần xác nhận đã đọc tài liệu do người gửi chia sẻ.');await store.feedback(d.id,await owner(req),integer(b.rating,1,5,'Điểm phù hợp'),textField(b,'comment',2000,{required:true}));return ok(res,{message:'Đã lưu đánh giá để Admin tham khảo.'},201);}
  if(method==='GET'&&p==='/api/roadmap'){const code=textField({courseCode:url.searchParams.get('courseCode')},'courseCode',32,{required:true}).toUpperCase();const r=await store.roadmap(code);if(!r.course)error(404,'Chưa có tài liệu công khai cho học phần này.');return ok(res,r);}
  if(method==='GET'&&p==='/api/journal')return ok(res,await store.journalList(await owner(req)));
  if(method==='POST'&&p==='/api/journal'){const b=await jsonBody(req);return ok(res,await store.journalSave(await owner(req),await journalData(b)),201);}
  if(method==='POST'&&p==='/api/journal/import'){const b=await jsonBody(req);if(!Array.isArray(b.entries)||b.entries.length>100)error(400,'Chỉ nhập tối đa 100 mục.');const ownerId=await owner(req);const checked=await Promise.all(b.entries.map(async e=>{if(!e||typeof e!=='object')error(400,'Mục nhật ký không hợp lệ.');return {d:await journalData({keyword:e.keyword,learned:e.learned,fit:'chua-ro',reason:e.mismatch||'Không có ghi chú về mức độ phù hợp.',note:e.note||''}),date:typeof e.createdAt==='string'&&!Number.isNaN(Date.parse(e.createdAt))?new Date(e.createdAt).toISOString():null};}));const existing=await store.journalList(ownerId);let count=0;for(const e of checked){if(!existing.some(x=>x.keyword===e.d.keyword&&x.learned===e.d.learned&&x.reason===e.d.reason&&(!e.date||x.createdAt===e.date))){const x=await store.journalSave(ownerId,e.d,null,e.date);existing.push(x);count++;}}return ok(res,{imported:count});}
  if((m=p.match(/^\/api\/journal\/([a-f0-9-]+)$/))){const ownerId=await owner(req),id=m[1];if(method==='GET'){const d=await store.journalGet(ownerId,id);if(!d)error(404,'Không tìm thấy nhật ký của bạn.');return ok(res,d);}if(method==='PATCH'){const d=await store.journalSave(ownerId,await journalData(await jsonBody(req)),id);if(!d)error(404,'Không tìm thấy nhật ký của bạn.');return ok(res,d);}if(method==='DELETE'){if(!await store.journalDelete(ownerId,id))error(404,'Không tìm thấy nhật ký của bạn.');return ok(res,{deleted:true});}}
  if(method==='GET'&&p==='/api/admin/session')return ok(res,{authenticated:(await user(req))?.role==='admin'});
  if(p.startsWith('/api/admin/')){
    await mustAdmin(req);
    if(method==='GET'&&p==='/api/admin/documents'){const status=url.searchParams.get('status')||'';if(status&&!['pending','approved','rejected'].includes(status))error(400,'Trạng thái không hợp lệ.');return ok(res,await store.queue(status));}
    if(method==='GET'&&(m=p.match(/^\/api\/admin\/documents\/([\w-]+)$/))){const d=await store.get(m[1],true);if(!d)error(404,'Không tìm thấy tài liệu.');return ok(res,{...d,feedback:await store.feedbackList(d.id)});}
    if(method==='GET'&&(m=p.match(/^\/api\/admin\/documents\/([\w-]+)\/file$/)))return sendFile(res,m[1],true);
    if(method==='PATCH'&&(m=p.match(/^\/api\/admin\/documents\/([\w-]+)\/decision$/))){const d0=await store.get(m[1],true);if(!d0)error(404,'Không tìm thấy tài liệu.');if(d0.status!=='pending')error(409,'Tài liệu đã được xử lý; không thể duyệt lần nữa.','INVALID_TRANSITION');const b=await jsonBody(req);if(!['approved','rejected'].includes(b.status))error(400,'Chỉ được chọn approved hoặc rejected.');const approve=b.status==='approved';const d={status:b.status,note:textField(b,'note',2000,{required:true}),suitability:integer(b.suitability,1,5,'Điểm kiểm tra'),learningOrder:b.learningOrder===undefined||b.learningOrder===null||b.learningOrder===''?null:integer(b.learningOrder,1,999,'Thứ tự học')};for(const k of ['summary','purpose','usage'])d[k]=textField({[k]:b[k]??d0[k]},k,2000,{required:approve});const result=await store.decide(m[1],d);if(!result)error(409,'Tài liệu đã được xử lý.','INVALID_TRANSITION');return ok(res,result);}
  }
  error(404,'Không tìm thấy đường dẫn API.','NOT_FOUND');
}
export async function handleApi(req,res){
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');
  try{await route(req,res,new URL(req.url,'http://localhost'));}
  catch(e){if(res.headersSent){res.end();return;}if(e instanceof ApiError)json(res,e.status,{ok:false,error:{code:e.code,message:e.message}});else{console.error(e);json(res,500,{ok:false,error:{code:'SERVER_ERROR',message:'Đã xảy ra lỗi máy chủ. Vui lòng thử lại.'}});}}
}
export function closeStore(){return store.close();}
