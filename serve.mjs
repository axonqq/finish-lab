import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const allowed = new Set([
  'index.html','app.js','style.css','models.js','studio.js','settings.js','three-webgl.js',
  't-camera.png','t-radio.png','t-lamp.png','t-watch.png',
  ...['camera','lamp','watch','radio'].flatMap(id=>[id+'-a.jpg',id+'-b.jpg'])
]);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'};
export function listen(port=0) {
  const server=createServer(async(req,res)=>{
    const pathname=(req.url||'/').split('?')[0];
    const file=pathname==='/'?'index.html':pathname.slice(1);
    if(!['GET','HEAD'].includes(req.method)||!allowed.has(file)){
      res.writeHead(404);res.end('Not found');return;
    }
    try{
      const data=await readFile(new URL(file,import.meta.url));
      res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':data.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:data);
    }catch{res.writeHead(404);res.end('Asset missing')}
  });
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,'127.0.0.1',()=>resolve({server,origin:'http://127.0.0.1:'+server.address().port}));
  });
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const {origin}=await listen(Number(process.env.PORT??4173));
  console.log('Finish Lab is ready at '+origin+'   •   Press Ctrl+C to stop.');
}
