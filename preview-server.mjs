import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = process.cwd();
const types={'.html':'text/html','.svg':'image/svg+xml','.json':'application/json'};
createServer(async(req,res)=>{try{const path=normalize(decodeURIComponent((req.url||'/').split('?')[0]));const file=join(root,path==='/'?'preview.html':path);const body=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(body);}catch{res.writeHead(404);res.end('Not found');}}).listen(4173,()=>console.log('Preview: http://localhost:4173'));
