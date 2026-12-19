import test from 'node:test';
import assert from 'node:assert/strict';
import F from './settings.js';
import { listen } from './serve.mjs';

test('URL settings round-trip without changing the model pose',()=>{
  const params=F.parse({model:'lamp',metal:'brass',a:.14,b:.68,split:.32});
  assert.equal(params.pitch,9);
  assert.deepEqual(F.parse(Object.fromEntries(new URLSearchParams(params))),params);
});
test('out-of-range values are clamped and missing inputs keep the defaults',()=>{
  const s=F.parse({a:-2,b:5,yaw:365,zoom:1e10,pitch:'NaN',split:0,light:'bogus'});
  assert.deepEqual([s.a,s.b,s.yaw,s.zoom,s.pitch,s.split,s.light],[0,1,180,3.8,16,.04,'studio']);
  assert.deepEqual(F.parse({a:'',b:null,model:'custom',zoom:'Infinity'}),F.defaults);
});
test('local models require an explicit import',()=>{
  assert.equal(F.parse({model:'custom'}).model,'camera');
  assert.equal(F.parse({model:'custom'},true).model,'custom');
});
test('brief preserves the selected finish and the exact middle value',()=>{
  const q=F.brief(F.parse({model:'lamp',metal:'brass',a:.13,b:.68}));
  assert.match(q,/Dome lamp with the Brass/);
  assert.match(q,/0\.13, 0\.405 and 0\.68/);
});
test('local server serves an allowlist and leaves project files private',async()=>{
  const {server,origin}=await listen();
  try{
    const home=await fetch(origin+'/?model=radio');assert.equal(home.status,200);
    assert.match(await home.text(),/Finish Lab/);
    for(const f of ['package.json','README.md','serve.mjs','not-found']){
      const r=await fetch(origin+'/'+f);assert.equal(r.status,404);
    }
  }finally{server.close()}
});
