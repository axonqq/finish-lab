import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { inStudio } from './browser.mjs';
import F from './settings.js';

const keys=['model','metal','light','a','b','yaw','pitch','zoom','out'];
const {values}=parseArgs({options:Object.fromEntries(keys.map(k=>[k,{type:'string'}]))});
const {out='sweep-'+Date.now()+'.mp4',...args}=values;
const s=F.parse(args);
for (const [k,v] of Object.entries(args)) {
  if(typeof s[k]==='string'?s[k]!==v:v.trim()===''||Math.abs(s[k]-Number(v))>.00051||!Number.isFinite(Number(v)))
    throw new Error('Unsupported '+k+' value.');
}
if(!out.toLowerCase().endsWith('.mp4')||existsSync(out))throw new Error('Choose a new .mp4 filename.');
if(spawnSync('ffmpeg',['-version'],{stdio:'ignore'}).status!==0)throw new Error('Install FFmpeg with libx264 first.');
await inStudio(s,async page=>{
  const proc=spawn('ffmpeg',['-n','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','pipe:0','-an','-vcodec','libx264','-preset','medium','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',resolve(out)],{stdio:['pipe','ignore','inherit']});
  let writeError;
  proc.stdin.on('error',e=>{writeError=e});
  const exit=once(proc,'close');
  try{
    for(let i=0;i<144;i++){
      const data=await page.evaluate(t=>FinishLab.sweep(t).toDataURL('image/jpeg',.98).split(',')[1],i/144);
      if(writeError || proc.exitCode!==null)throw writeError||new Error('FFmpeg stopped.');
      if(!proc.stdin.write(Buffer.from(data,'base64')))await once(proc.stdin,'drain');
      if(i%24===23)console.log('Frame '+(i+1)+' of 144');
    }
  }finally{proc.stdin.end()}
  const [code]=await exit;
  if(code)throw new Error('FFmpeg failed with exit code '+code);
  console.log(resolve(out));
});
