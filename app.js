(() => {
  'use strict';
  const $ = sel=>document.querySelector(sel);
  const F=window.FinishSettings;
  const canvas=$('#frame'), stage=$('#stage'), modal=$('#exports'), msg=$('#feedback');
  const loading=$('#loading');
  if(!F){
    loading.textContent='Settings unavailable. Reload the page or open index.html in the complete project folder.';
    return;
  }
  const forced=new URLSearchParams(location.search).get('preview')==='1';
  let lab, images, request=0;
  if(!forced){
    try { lab=createStudio() }
    catch(e){ console.warn('Live renderer unavailable. Using the saved pairs.',e) }
  }
  document.documentElement.dataset.mode=lab?'live':'preview';
  const parseURL=()=>F.parse(Object.fromEntries(new URLSearchParams(location.search)));
  let state=parseURL(), queued=false, busy=false, fileName='', targetName='';
  const stageButtons=[...document.querySelectorAll('[data-model],[data-light],[data-metal],[data-view]')];

  function refresh() {
    const s=state;
    for(const btn of stageButtons){
      const k=Object.keys(btn.dataset)[0];
      btn.setAttribute('aria-pressed',String(btn.dataset[k]===s[k]));
    }
    for(const k of ['a','b']) {
      const field=$('#'+k);
      field.value=s[k];field.style.setProperty('--progress',s[k]*100+'%');
      $('output[for="'+k+'"]').value=s[k].toFixed(2);
      $('#v'+k).textContent=s[k].toFixed(2);
    }
    $('#subjectName').textContent=F.models[s.model]||'Local GLB';
    $('#metalName').textContent=F.metals[s.metal][0];
    $('#wipe').hidden=s.view!=='split';
    $('#capA').hidden=s.view==='b';$('#capB').hidden=s.view==='a';
    $('#split').value=s.split*100;
    $('#wipe').style.setProperty('--x',(s.split*100)+'%');
    const custom=s.model==='custom';
    $('#targetRow').hidden=!custom;
    $('#localFile').setAttribute('aria-pressed',String(custom));
    $('#link').hidden=custom||location.protocol==='file:';
    const help=lab?'Arrow keys rotate. Plus and minus zoom. Home resets the camera.':'Use left and right arrows to compare saved images. Home centers the split.';
    canvas.setAttribute('aria-label',$('#subjectName').textContent+', '+F.metals[s.metal][0]+'. '+help);
  }
  // Keep the comparison usable on devices where a WebGL context cannot be created.
  async function loadPair(model){
    const ticket=++request;
    const [metal,light]={camera:['nickel','studio'],lamp:['brass','studio'],watch:['brass','day'],radio:['copper','studio']}[model];
    state=F.parse({model,metal,light,view:state.view,split:state.split,a:.14,b:.68});
    images=null;
    document.documentElement.dataset.ready='false';
    loading.hidden=false;loading.textContent='Loading saved renders…';
    $('#overlay').hidden=true;$('#export').disabled=true;
    $('#manual').hidden=true;msg.textContent='';
    $('#metalName').textContent=F.metals[metal][0];
    $('#savedLight').textContent=light==='day'?'Daylight':'Studio';
    refresh();
    try{
      const pair=await Promise.all(['a','b'].map(async key=>{
        const img=new Image();img.src=model+'-'+key+'.jpg';await img.decode();return img;
      }));
      if(ticket!==request)return;
      images=pair;$('#export').disabled=false;redraw();
    }catch{
      if(ticket===request)loading.textContent='Saved images unavailable. Pick another subject or select this one to retry.';
    }
  }
  function drawPair(w,h){
    const ctx=canvas.getContext('2d');
    const width=Math.min(w,4*h/3),height=width*.75;
    const draw=i=>ctx.drawImage(images[i],(w-width)/2,(h-height)/2,width,height);
    ctx.fillStyle='#272727';ctx.fillRect(0,0,w,h);
    draw(state.view==='b'?1:0);
    if(state.view==='split'){
      ctx.save();ctx.beginPath();ctx.rect(w*state.split,0,w,h);ctx.clip();draw(1);ctx.restore();
    }
  }
  function paint() {
    queued=false;
    const rect=stage.getBoundingClientRect();
    const scale=Math.min(2,devicePixelRatio||1,2000/Math.max(rect.width,rect.height));
    const w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(lab)lab.draw(canvas,state);
    else if(images)drawPair(w,h);
    else return;
    $('#overlay').hidden=false;loading.hidden=true;
    document.documentElement.dataset.ready='true';
  }
  function redraw(){
    if(!queued){queued=true;requestAnimationFrame(paint)}
  }
  function change(patch) {
    state=F.parse({...state,...patch},Boolean(fileName));
    refresh();redraw();msg.textContent='';$('#manual').hidden=true;
  }
  function home(id=state.model) {
    if(!lab)return loadPair(id);
    const [yaw,pitch]=F.poses[id];change({model:id,yaw,pitch,zoom:1});
  }
  function turn(dx,dy){
    change({yaw:((state.yaw+dx+180)%360+360)%360-180,pitch:state.pitch+dy});
  }
  function zoom(mult){change({zoom:state.zoom*mult})}
  stageButtons.forEach(btn=>btn.addEventListener('click',()=>{
    if(btn.dataset.model)home(btn.dataset.model);
    else change({...btn.dataset});
  }));
  for (const k of ['a','b','split']) {
    $('#'+k).addEventListener('input',e=>change({[k]:Number(e.target.value)/(k==='split'?100:1)}));
  }
  $('#swap').onclick=()=>change({a:state.b,b:state.a});
  $('#home').onclick=()=>home();
  $('#minus').onclick=()=>zoom(1/1.16);
  $('#plus').onclick=()=>zoom(1.16);
  canvas.addEventListener('keydown',e=>{
    if(!lab){
      if(['ArrowLeft','ArrowRight','Home'].includes(e.key)){
        e.preventDefault();
        change({view:'split',split:e.key==='Home'?.5:state.split+(e.key==='ArrowLeft'?-.025:.025)});
      }
      return;
    }
    const action={ArrowLeft:()=>turn(-5,0),ArrowRight:()=>turn(5,0),ArrowUp:()=>turn(0,5),
      ArrowDown:()=>turn(0,-5),Home:()=>home(),'+':()=>zoom(1.12),'=':()=>zoom(1.12),'-':()=>zoom(1/1.12)}[e.key];
    if(action){e.preventDefault();action()}
  });
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    const pos=canvas.getBoundingClientRect();
    const divider=!lab||(state.view==='split' && Math.abs(e.clientX-pos.left-state.split*pos.width)<23);
    if(!lab)change({view:'split',split:(e.clientX-pos.left)/pos.width});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,divider,pos};canvas.setPointerCapture(e.pointerId);
  });
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.divider)change({split:(e.clientX-drag.pos.left)/drag.pos.width});
    else turn((drag.x-e.clientX)*.33,(e.clientY-drag.y)*.28);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{drag=undefined};
  canvas.onwheel=e=>{
    if(!lab||e.ctrlKey||e.metaKey||matchMedia('(max-width:780px)').matches)return;
    e.preventDefault();zoom(Math.exp(-F.clamp(e.deltaY,-150,150)*.001));
  };
  async function copy(text) {
    const manual=$('#manual');
    try{await navigator.clipboard.writeText(text);manual.hidden=true;msg.textContent='Copied to clipboard.'}
    catch{manual.hidden=false;manual.value=text;manual.focus();manual.select();msg.textContent='Copy the selected text manually.'}
  }
  $('#prompt').onclick=()=>copy(F.brief(state,targetName));
  $('#link').onclick=()=>{
    const url=new URL(location.href);
    url.search=new URLSearchParams(state);url.hash='';
    copy(url.href);
  };
  if(!lab){
    for(const sel of ['#open','.orbit','.metal','#swap','#a','.lights']){
      const el=$(sel);
      if(sel==='#a'||sel==='.lights')el.closest('section').hidden=true;
      else el.hidden=true;
    }
    const box=$('#metalName').closest('section');
    const row=document.createElement('div');row.className='line';
    row.innerHTML='<h2>Lighting</h2><span id="savedLight"></span>';box.append(row);
    const note=document.createElement('p');
    note.textContent='Drag across the image to compare roughness 0.14 and 0.68. These are saved renders. Live 3D controls and GLB import require WebGL 2.';
    box.append(note);
    canvas.style.cursor='ew-resize';
    $('#export').onclick=()=>modal.showModal();
    $('#report').textContent='Saved studio renders at 1600 × 1200 pixels each.';
    for(const btn of modal.querySelectorAll('[data-shot]')){
      const k=btn.dataset.shot;
      if(k!=='a'&&k!=='b'){btn.hidden=true;continue}
      btn.querySelector('span').textContent='JPG';
      btn.onclick=()=>{
        const link=document.createElement('a');
        link.download=state.model+'-'+k+'.jpg';link.href=link.download;link.click();
      };
    }
    new ResizeObserver(redraw).observe(stage);
    loadPair(state.model);
    return;
  }
  $('#open').onclick=()=>$('#upload').click();
  $('#upload').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';$('#open').disabled=true;loading.hidden=false;loading.textContent='Reading your GLB locally…';
    try{
      const names=await lab.loadGLB(file);
      fileName=file.name;targetName=names[0];
      $('#localFile').textContent=fileName;$('#local').hidden=false;
      $('#target').replaceChildren(...names.map((n,i)=>new Option(n,String(i))));
      home('custom');
    }catch(error){
      msg.textContent='Could not load the model. '+error.message;
      msg.scrollIntoView({block:'nearest'});
    }finally{$('#open').disabled=false;loading.hidden=true}
  });
  $('#localFile').onclick=()=>home('custom');
  $('#target').onchange=e=>{
    targetName=e.target.selectedOptions[0].textContent;
    lab.applyTarget(Number(e.target.value));change({});
  };

  function snapshot(mode,s=state) {
    if(mode==='sheet')return lab.compare(s);
    const c=document.createElement('canvas');c.width=2400;c.height=1800;
    lab.draw(c,{...s,view:mode});return c;
  }
  function repeat(s=state) {
    const w=960,h=720;
    const pixels=value=>lab.render(s,w,h,value).getContext('2d').getImageData(0,0,w,h).data;
    const a=new Uint32Array(pixels(s.a).buffer);
    const b=new Uint32Array(pixels(s.b).buffer);
    const again=new Uint32Array(pixels(s.a).buffer);
    let changed=0,repeat=0;
    for(let i=0;i<a.length;i++){if(a[i]!==b[i])changed++;if(a[i]!==again[i])repeat++}
    return {width:w,height:h,pixels:w*h,changed,repeat};
  }
  function recipe(){
    return {version:1,settings:{...state},...(state.model==='custom'?{file:fileName,target:targetName}:{}),
      metalColor:F.metals[state.metal][1],middle:Number(((state.a+state.b)*.5).toFixed(3))};
  }
  function save(blob,name){
    if(!blob)throw new Error('Empty image. Try a device with more graphics memory.');
    const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  $('#export').onclick=()=>modal.showModal();
  const report=$('#report');
  for(const button of modal.querySelectorAll('[data-shot]')){
    button.onclick=async()=>{
      if(busy)return;busy=true;
      const mode=button.dataset.shot;
      report.textContent=mode==='check'?'Comparing the pixels in A, B and a second A…':'Preparing file…';
      const buttons=[...modal.querySelectorAll('[data-shot]')];buttons.forEach(b=>b.disabled=true);
      const frozen={...state};
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      try{
        const slug=frozen.model+'-'+frozen.metal+'-'+frozen.light+'-'+mode;
        if(mode==='check'){
          const r=repeat(frozen);
          report.textContent='A to B changed '+r.changed.toLocaleString('en-US')+' of 691,200 pixels. Repeating A changed '+r.repeat.toLocaleString('en-US')+' pixels.';
        }else{
          if(mode==='json')save(new Blob([JSON.stringify(recipe(),null,2)],{type:'application/json'}),slug+'.json');
          else{
            const pic=snapshot(mode,frozen);
            save(await new Promise(resolve=>pic.toBlob(resolve,'image/png')),slug+'.png');
          }
          report.textContent='Requested download of '+slug+(mode==='json'?'.json':'.png')+'.';
        }
      }catch(e){report.textContent='Export failed. '+e.message}
      finally{busy=false;buttons.forEach(b=>b.disabled=false)}
    };
  }
  lab.context.domElement.addEventListener('webglcontextlost',()=>{
    loading.hidden=false;loading.textContent='Graphics context lost. Reload this page to start again.';
  });
  function sweep(t,w=1280,h=960) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const phase=t*Math.PI*2;
    const x=.5-.46*Math.cos(phase);
    const yaw=((state.yaw+Math.sin(phase)*13+540)%360)-180;
    lab.draw(c,{...state,yaw,split:x,view:'split'});
    const ctx=c.getContext('2d');
    ctx.fillStyle='rgba(255,255,255,.92)';
    ctx.fillRect(Math.floor(x*w)-1,0,2,h);
    for (const [k,left] of [['a',32],['b',w-238]]) {
      ctx.fillStyle='rgba(14,15,17,.9)';ctx.beginPath();
      ctx.roundRect(left,h-94,206,62,12);ctx.fill();
      ctx.fillStyle='#fff';ctx.font='bold 30px Arial';ctx.textAlign='center';
      ctx.fillText(k.toUpperCase()+'    '+state[k].toFixed(2),left+103,h-52);
    }
    return c;
  }
  window.FinishLab = {snapshot,repeat,recipe,sweep,set:patch=>change(patch)};
  new ResizeObserver(redraw).observe(stage);
  refresh();redraw();
})();
