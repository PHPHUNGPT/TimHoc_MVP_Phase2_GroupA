import http from 'node:http';
import next from 'next';
import {handleApi,closeStore} from './api.mjs';
const dev=!process.argv.includes('--production');
const hostname=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||3000);
const app=next({dev,hostname,port});
await app.prepare();
const handler=app.getRequestHandler();
const server=http.createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://localhost').pathname;
 if(path.startsWith('/api/'))return await handleApi(req,res);
 if(path==='/reset-password'){res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');}
 await handler(req,res);
 }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end('Internal server error');}
});
server.listen(port,hostname,()=>console.log(`Tìm Học | MVP Phase 2 Group A: http://${hostname}:${port}`));
process.on('SIGTERM',()=>server.close(async()=>{await closeStore();process.exit(0);}));
