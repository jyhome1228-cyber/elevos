import http from 'node:http';
import {readFile,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=await realpath(fileURLToPath(new URL('../../',import.meta.url)));
const host='127.0.0.1',port=4173;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const csp="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; media-src 'self' blob: data: https:; connect-src 'self'; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";
const config="window.ELEVOS_FIREBASE_CONFIG = Object.freeze({}); window.ELEVOS_DEV_MODE = true; console.info('ELEVOS isolated UI sandbox: cloud disabled');";
const server=http.createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',csp);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
  if(req.headers.host!==host+':'+port){res.writeHead(403);return res.end();}
  try{
    const url=new URL(req.url,'http://'+host+':'+port);
    const relative=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'home.html';
    if(relative==='firebase-config.js'){
      res.writeHead(200,{'Content-Type':mime['.js']});return res.end(req.method==='HEAD'?undefined:config);
    }
    const segments=relative.split('/');
    if(segments.some(s=>!s||s==='..'||s.startsWith('.')||s.includes('\\'))||['functions','docs','tools','admin'].includes(segments[0])){res.writeHead(404);return res.end();}
    const target=await realpath(path.resolve(root,relative));
    if(!target.startsWith(root+path.sep)||!(await stat(target)).isFile()||!mime[path.extname(target)]){res.writeHead(404);return res.end();}
    const body=await readFile(target);
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]});res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404);res.end('Not found');}
});
server.listen(port,host,()=>console.log('Isolated UI sandbox: http://'+host+':'+port+'/home.html (cloud disabled)'));
