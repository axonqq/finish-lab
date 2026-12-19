import { mkdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import path from 'node:path';
import { inStudio } from './browser.mjs';
import F from './settings.js';

const keys=[...Object.keys(F.defaults),'out'];
const {values}=parseArgs({options:Object.fromEntries(keys.map(k=>[k,{type:'string'}]))});
const {out='finish-'+Date.now(),...args}=values;
const state=F.parse(args);
for (const [k,v] of Object.entries(args)) {
  if(typeof state[k]==='string'?state[k]!==v:v.trim()===''||Math.abs(state[k]-Number(v))>.00051||!Number.isFinite(Number(v)))
    throw new Error('Unsupported '+k+' value. See README.md for available options.');
}
const location=path.resolve(out);
const info=await inStudio(state,async page=>{
  await mkdir(location,{recursive:false});
  const proof=await page.evaluate(()=>({...FinishLab.recipe(),test:FinishLab.repeat()}));
  for (const mode of ['a','b','split','sheet']){
    const data=await page.evaluate(k=>FinishLab.snapshot(k).toDataURL('image/png').split(',')[1],mode);
    await writeFile(path.join(location,mode+'.png'),Buffer.from(data,'base64'),{flag:'wx'});
  }
  await writeFile(path.join(location,'recipe.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
  return proof;
});
console.log(location);
console.log('960 × 720 check. A/B changed '+info.test.changed+' pixels. A/A changed '+info.test.repeat+'.');
if(info.test.repeat)process.exitCode=2;
