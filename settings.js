// The same parser drives the UI, links, tests and command-line renderer.
(function (root) {
  'use strict';
  const models = { camera: 'Rangefinder', watch: 'Field watch', radio: 'FM radio', lamp: 'Dome lamp' };
  const metals = {
    nickel: ['Nickel', '#d2d3d0'], brass: ['Brass', '#e9b86c'],
    copper: ['Copper', '#e49876'], steel: ['Blue steel', '#718a9f'], carbon: ['Graphite', '#424751']
  };
  const poses = { camera: [24,16], watch: [-22,17], radio: [-25,13], lamp: [24,9], custom: [26,16] };
  const defaults = { model:'camera', metal:'nickel', light:'studio', a:0.12, b:0.68, split:0.5,
    yaw:24, pitch:16, zoom:1, view:'split' };
  const clamp = (x,lo,hi) => Math.min(hi, Math.max(lo,x));
  function parse(input = {}, custom = false) {
    const s = {...defaults};
    const pick = (val,options,d) => options.includes(val) ? val : d;
    s.model = pick(input.model,custom ? [...Object.keys(models),'custom'] : Object.keys(models),s.model);
    s.metal = pick(input.metal,Object.keys(metals),s.metal);
    s.light = pick(input.light,['studio','day','ember'],s.light);
    s.view = pick(input.view,['split','a','b'],s.view);
    [s.yaw,s.pitch] = poses[s.model];
    for (const [k,min,max] of [['a',0,1],['b',0,1],['split',.04,.96],['zoom',.6,3.8],['pitch',-8,80],['yaw',-180,180]]) {
      const x = input[k];
      if ((typeof x==='number'||typeof x==='string') && String(x).trim() && Number.isFinite(Number(x)))
        s[k] = clamp(Math.round(Number(x)*1000)/1000,min,max);
    }
    return s;
  }
  function brief(s, target) {
    const label = s.model==='custom' ? 'my local GLB, material '+JSON.stringify(target) : models[s.model];
    const mid = ((s.a+s.b)/2).toFixed(3);
    return [
      'Open Finish Lab. Use '+label+' with the '+metals[s.metal][0]+' finish under the '+s.light+' rig.',
      'Hold the camera at yaw '+s.yaw+'°, pitch '+s.pitch+'°, zoom '+s.zoom+'. Keep the metal color, geometry, framing, light and resolution fixed.',
      'Change only roughness. Render '+s.a.toFixed(2)+', '+mid+' and '+s.b.toFixed(2)+' in order, then repeat the first setting.',
      'Export a labeled comparison sheet and the matching recipe. Check the two first-setting images pixel by pixel on this device. Report the changed pixel count and show where the reflection softens. Do not claim a match unless you measured it.'
    ].join('\n\n');
  }
  const api = { models, metals, poses, defaults, clamp, parse, brief };
  if (typeof module !== 'undefined') module.exports = api;
  else root.FinishSettings = api;
})(globalThis);
