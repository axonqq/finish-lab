import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { inStudio } from './browser.mjs';

// Tiny self-contained binary glTF fixture. Two triangles, two named materials.
function sample(external=false) {
  const pos=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]);
  const gltf={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
    meshes:[{primitives:[0,1].map(i=>({attributes:{POSITION:i},material:i}))}],
    materials:[{name:'Left'},{name:'Right'}],
    buffers:[{byteLength:pos.byteLength,...(external?{uri:'unsupported.bin'}:{})}],
    bufferViews:[{buffer:0,byteLength:pos.byteLength}],
    accessors:[0,1].map(i=>({bufferView:0,byteOffset:i*36,componentType:5126,count:3,type:'VEC3',min:[-1,-1,0],max:[1,1,0]}))};
  const json=JSON.stringify(gltf);
  const bytes=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4));
  const result=Buffer.alloc(28+bytes.length+pos.byteLength);
  [0x46546c67,2,result.length,bytes.length,0x4e4f534a].forEach((v,i)=>result.writeUInt32LE(v,4*i));
  bytes.copy(result,20);
  result.writeUInt32LE(pos.byteLength,20+bytes.length);result.writeUInt32LE(0x004e4942,24+bytes.length);
  Buffer.from(pos.buffer).copy(result,28+bytes.length);
  return result;
}

await inStudio({model:'lamp',metal:'brass',a:.14,b:.68},async(page,origin)=>{
  const state=()=>page.evaluate(()=>FinishLab.recipe());
  const wait=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const click=async selector=>{await page.locator(selector).click();await wait()};
  const proof=await page.evaluate(()=>FinishLab.repeat());
  assert(proof.changed>1000,'The two settings must be visibly distinct.');
  assert.equal(proof.repeat,0,'The original finish must be repeatable on this device.');
  console.log('Lamp A/B/A',proof);
  const hashes=new Set();
  for(const id of ['camera','watch','lamp','radio']){
    await click('[data-model='+id+']');
    const hash=await page.evaluate(()=>{
      const frame=document.querySelector('#frame');
      const data=frame.getContext('2d').getImageData(0,0,frame.width,frame.height).data;
      let s=0;for(let i=0;i<data.length;i+=212)s=(Math.imul(s,31)+data[i])>>>0;
      return s;
    });
    assert.equal((await state()).settings.model,id);
    assert(!hashes.has(hash),'Switching a model must replace the first displayed image.');
    hashes.add(hash);
  }
  await click('[data-metal=copper]');await click('[data-light=ember]');await click('#swap');
  let s=(await state()).settings;
  assert.deepEqual([s.metal,s.light,s.a,s.b],['copper','ember',.68,.14]);
  await page.locator('#a').press('ArrowRight');assert.equal((await state()).settings.a,.69);
  const r=await page.locator('#frame').boundingBox();
  const from=r.x+r.width*.5,to=r.x+r.width*.73,y=r.y+r.height*.5;
  await page.mouse.move(from,y);await page.mouse.down();await page.mouse.move(to,y);await page.mouse.up();
  s=(await state()).settings;assert(Math.abs(s.split-.73)<.01,'Comparison drag');
  await click('[data-view=b]');assert(await page.locator('#wipe').isHidden());
  await page.locator('#frame').press('ArrowRight');assert.equal((await state()).settings.yaw,s.yaw+5);
  await click('#home');assert.equal((await state()).settings.yaw,s.yaw);
  await click('[data-view=split]');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
  await click('#prompt');
  assert.match(await page.locator('#manual').inputValue(),/0\.69/);
  await click('#link');
  const link=await page.locator('#manual').inputValue();assert(link.startsWith(origin));
  await page.goto(link);await page.waitForSelector('html[data-ready=true]');assert.deepEqual((await state()).settings,s);
  const upload=buffer=>page.locator('#upload').setInputFiles({name:'fixture.glb',mimeType:'model/gltf-binary',buffer});
  await upload(Buffer.from('invalid'));await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('binary glTF'));
  await upload(sample(true));await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('External files'));
  await upload(sample());await page.waitForSelector('#target',{state:'visible'});
  await page.locator('#target').selectOption('1');await wait();
  assert.match((await state()).target,/Right/);
  await upload(sample());await page.waitForFunction(()=>window.FinishLab.recipe().target.includes('Left'));
  assert.equal((await state()).settings.model,'custom');
  assert(await page.locator('#link').isHidden());
  await click('[data-model=lamp]');await click('#localFile');assert.equal((await state()).settings.model,'custom');
  await click('[data-model=camera]');await click('#export');
  for(const key of ['json','sheet','split']){
    const got=page.waitForEvent('download');await page.locator('[data-shot='+key+']').click();
    const download=await got;const bytes=await readFile(await download.path());
    if(key==='json')assert.deepEqual(JSON.parse(bytes.toString()),await state());
    else assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],key==='sheet'?[3000,1076]:[2400,1800]);
  }
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:375,height:812});await wait();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Small-screen reflow');
  console.log('OK: four models, A/B controls, camera, shared URL, local GLB, error recovery, PNG, JSON and mobile layout.');
  await page.goto(origin+'/?model=lamp&preview=1');
  const ready=()=>page.waitForSelector('html[data-mode=preview][data-ready=true]');
  await ready();
  assert(await page.locator('#a').isHidden());
  assert(await page.locator('#open').isHidden());
  assert.equal(await page.locator('#subjectName').textContent(),'Dome lamp');
  await click('[data-view=b]');assert(await page.locator('#wipe').isHidden());
  await page.locator('#frame').press('ArrowLeft');await wait();
  assert.equal(await page.locator('#split').inputValue(),'47.5');
  for(const id of ['camera','watch','lamp','radio']){
    await click('[data-model='+id+']');await ready();
    assert.equal(await page.locator('[data-model='+id+']').getAttribute('aria-pressed'),'true');
  }
  await click('#export');
  const got=page.waitForEvent('download');await page.locator('[data-shot=b]').click();
  const download=await got;assert.equal(download.suggestedFilename(),'radio-b.jpg');
  assert.deepEqual(await readFile(await download.path()),await readFile(new URL('radio-b.jpg',import.meta.url)));
  await page.keyboard.press('Escape');
  await page.route('**/camera-b.jpg',r=>r.abort());
  await click('[data-model=camera]');
  await page.waitForFunction(()=>document.querySelector('#loading').textContent.includes('unavailable'));
  await click('[data-model=lamp]');await ready();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Small-screen preview');
  console.log('OK: saved pairs, keyboard controls, JPEG download and missing file recovery.');
});
