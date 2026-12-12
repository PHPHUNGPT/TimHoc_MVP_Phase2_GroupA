// API-only server for contract tests / backend development (not the UI).
import http from 'node:http';
import {handleApi,closeStore} from './api.mjs';
const HOST=process.env.HOST||'127.0.0.1',PORT=Number(process.env.PORT||3000);
const server=http.createServer(async(req,res)=>{if(new URL(req.url,'http://localhost').pathname.startsWith('/api/'))return handleApi(req,res);res.writeHead(404);res.end('API only; run npm run dev for the Next.js UI.');});
server.listen(PORT,HOST,()=>console.log(`TimHoc API: http://${HOST}:${server.address().port}`));
process.on('SIGTERM',()=>server.close(async()=>{await closeStore();process.exit(0);}));
