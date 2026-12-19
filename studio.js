/* Offline product renderer. A and B share the same scene, camera and environment. */
window.createStudio = function createStudio() {
  const T=THREE;
  const F=FinishSettings;
  const stage = new T.Scene();
  const camera = new T.PerspectiveCamera(27,1,.02,180);
  const gl = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
  gl.setClearColor(0,0);
  gl.outputColorSpace=T.SRGBColorSpace;
  gl.toneMapping=T.ACESFilmicToneMapping;
  gl.toneMappingExposure=1.08;
  const pmrem = new T.PMREMGenerator(gl);
  const hemi = new T.HemisphereLight(0xfffaf2,0x44332a,.68);
  const key = new T.DirectionalLight(0xffeee0,1.42);
  const edge = new T.DirectionalLight(0xd6e6ff,2);
  key.position.set(-4,7,3);edge.position.set(1,4,-5);
  stage.add(hemi,key,edge);
  const finish = new T.MeshStandardMaterial({metalness:1,roughness:.18});
  let env, rig, subject, name, imported, contact=0;
  let cache={};
  let active=0, revision=0;
  const TAU=Math.PI*2;
  const backgrounds={
    studio:['#7e7b76','#4d4d4c','#262728'],
    day:['#f8f6f0','#d3d4d1','#a8abae'],
    ember:['#ae623d','#532c26','#21191d']
  };
  function destroy(group) {
    if (!group) return;
    const mats=new Set(), tex=new Set(), geo=new Set();
    group.traverse(o=>{
      if(o.geometry)geo.add(o.geometry);
      if(o.material)for(const m of [].concat(o.material))if(m!==finish)mats.add(m);
    });
    mats.forEach(m=>{for(const t of Object.values(m))if(t?.isTexture)tex.add(t);m.dispose()});
    tex.forEach(t=>{t.source?.data?.close?.();t.dispose()});geo.forEach(g=>g.dispose());
  }
  function lighting(light) {
    if(light===rig)return;
    const room=new T.Scene();
    const day=light==='day', ember=light==='ember';
    const panel=(x,y,z,w,h,color,intensity)=>{
      const m=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide});
      const obj=new T.Mesh(new T.PlaneGeometry(w,h),m);
      obj.position.set(x,y,z); obj.lookAt(0,0,0);room.add(obj);
    };
    room.background=new T.Color(day?0x9c9b9b:ember?0x2d1414:0x333333);
    panel(0,-6,0,28,28,ember?0x945432:day?0xe5e6ed:0xb6b0a7,day?.87:.42);
    panel(-4,4,3,day?7.4:3.6,6.6,ember?0xffbe88:0xfff4e3,day?3.7:6.5);
    panel(1,6,-3,6.4,2.4,0xfffcf6,4.7);
    panel(4,1,-2,1.1,7.8,ember?0xff6821:0xd9ecff,8);
    panel(5,2,2,1.2,6.5,ember?0xfb8345:0xfff6e8,3.8);
    panel(-5,.4,-1,.78,6.2,0xc0e5ff,3.8);
    panel(.5,0,5,3.5,5,0x1b1716,.45);
    panel(-1,2.2,5.3,1.15,3.4,0xfff6e4,3.1);
    panel(2,-1.7,4.6,3,.44,0xfff0cc,1.64);
    if(day)panel(1,1.9,6.5,4,4,0xf3fcff,1.48);
    const next=pmrem.fromScene(room,0,.1,70,{size:256});
    stage.environment=next.texture;
    env?.dispose(); env=next;rig=light;destroy(room);
    key.color.set(ember?0xffcc98:day?0xf9fcff:0xfff0df);
    edge.color.set(ember?0xff713b:0xc2dcff);
    hemi.intensity=day?.89:.59;
    key.intensity=day?1.86:1.55;
  }
  function select(id) {
    if(id===name&&(id!=='custom'||subject===imported?.group))return;
    if(id==='custom'&&!imported)throw new Error('Choose a local GLB first.');
    const next=id==='custom'?imported.group:makeSubject(id,finish);
    if(subject){
      stage.remove(subject);
      if(name!=='custom')destroy(subject);
    }
    subject=next;name=id;
    subject.updateMatrixWorld(true);
    const bb=new T.Box3().setFromObject(subject,true);
    const center=bb.getCenter(new T.Vector3()),dims=bb.getSize(new T.Vector3());
    // Recenter only the outer group. Keep animated or authored child transforms intact.
    subject.position.sub(center);
    const size=Math.max(dims.x,dims.y,dims.z);
    const factor=4.2/size;
    subject.scale.multiplyScalar(factor);subject.position.multiplyScalar(factor);
    subject.updateMatrixWorld(true);stage.add(subject);
    const aligned=new T.Box3().setFromObject(subject,true);
    contact=aligned.min.y;
    cache={};revision++;
  }
  function applyTarget(index) {
    if(!imported)return;
    active=Math.max(0,Math.min(imported.materials.length-1,index));
    for (const [part,original] of imported.slots) {
      const assign=m=>m===imported.materials[active]?finish:m;
      part.material=Array.isArray(original)?original.map(assign):assign(original);
    }
    revision++;cache={};
  }
  async function loadGLB(file) {
    if(!file || file.size>24*1024*1024)throw new Error('Choose a self-contained GLB under 24 MB.');
    const data=await file.arrayBuffer();
    const d=new DataView(data);
    if(data.byteLength<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||
        d.getUint32(8,true)!==data.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw new Error('Choose a valid binary glTF 2.0 (.glb) file.');
    const len=d.getUint32(12,true);
    if(!len||len+20>data.byteLength)throw new Error('Incomplete GLB file.');
    const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,len)));
    if([...(json.buffers||[]),...(json.images||[])].some(item=>item.uri&&!item.uri.startsWith('data:')))
      throw new Error('External files are disabled. Embed textures and buffers in your GLB.');
    const manager=new T.LoadingManager();
    manager.setURLModifier(u=>{
      if(/^(blob:|data:)/i.test(u))return u;
      throw new Error('Only local, embedded data is supported.');
    });
    const asset=await new T.GLTFLoader(manager).parseAsync(data,'');
    const group=new T.Group();group.add(asset.scene);
    const box=new T.Box3().setFromObject(group,true),size=box.getSize(new T.Vector3());
    const materials=[],slots=[];
    group.traverse(o=>{
      if(o.isLight)o.visible=false;
      if(!o.isMesh||!o.material)return;
      slots.push([o,o.material]);
      for(const m of [].concat(o.material))if(!materials.includes(m))materials.push(m);
    });
    const span=Math.max(size.x,size.y,size.z);
    if(!slots.length||!Number.isFinite(span)||span<1e-8){
      destroy(group);throw new Error('This GLB has no visible mesh with a usable size.');
    }
    if(imported){
      for(const [part,original] of imported.slots)part.material=original;
      destroy(imported.group);
    }
    imported={group,slots,materials};applyTarget(0);
    if(name==='custom')select('custom');
    return materials.map((m,i)=>(i+1)+' · '+(m.name||'Material '+(i+1)));
  }
  function pose(s,w,h) {
    const yaw=s.yaw*TAU/360,pitch=s.pitch*TAU/360;
    const dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    const fits={camera:[4.12,2.75],radio:[4.02,3.26],watch:[3,4.26],lamp:[3.92,4.21],custom:[4.7,4.7]}[name];
    const a=w/h;
    const dist=(Math.max(fits[1],fits[0]/a)*.5/Math.tan(camera.fov*Math.PI/360)*1.32+1.14)/s.zoom;
    camera.aspect=a;camera.near=.04;camera.far=240;
    camera.position.copy(dir).multiplyScalar(Math.max(2.56,dist));
    camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function backdrop(c,w,h,s) {
    const colors=backgrounds[s.light];
    const g=c.createRadialGradient(w*.36,h*.33,.04*h,w*.4,h*.3,Math.max(w,h)*.82);
    g.addColorStop(0,colors[0]);g.addColorStop(.55,colors[1]);g.addColorStop(1,colors[2]);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const pos=new T.Vector3(0,contact,0).project(camera);
    const groundY=h*(1-pos.y)/2;
    const extent=h*.5/Math.tan(camera.fov*Math.PI/360)/camera.position.length();
    const rad={lamp:1.42,camera:2.24,radio:2.2,watch:1.18,custom:1.82}[name]*extent;
    const shadow=(x,y,rx,ry,alpha)=>{
      c.save();c.translate(x,y);c.scale(rx,Math.max(1,ry));
      const v=c.createRadialGradient(0,0,0,0,0,1);
      v.addColorStop(0,'rgba(9,6,5,'+alpha+')');v.addColorStop(.42,'rgba(7,5,4,'+(alpha*.68)+')');v.addColorStop(1,'rgba(6,5,5,0)');
      c.fillStyle=v;c.fillRect(-1,-1,2,2);c.restore();
    };
    shadow(w*.5+.09*rad,groundY,rad*1.65,rad*.4,.47);
    shadow(w*.5,groundY,rad*1.11,rad*(.09+Math.sin(s.pitch*TAU/360)*.38),.87);
  }
  const sheet=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  function render(s,w,h,r) {
    if(name!==s.model)select(s.model);
    lighting(s.light);pose(s,w,h);
    finish.color.set(F.metals[s.metal][1]);finish.roughness=r;
    if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);
    gl.render(stage,camera);
    const pic=sheet(w,h),ctx=pic.getContext('2d',{alpha:false});
    backdrop(ctx,w,h,s);ctx.drawImage(gl.domElement,0,0);
    return pic;
  }
  function draw(canvas,s) {
    // Select before resolving either side. A new model invalidates the frame cache.
    if(name!==s.model)select(s.model);
    const {width:w,height:h}=canvas;
    const ctx=canvas.getContext('2d',{alpha:false});
    const frame=k=>{
      const key=[w,h,revision,s.model,s.light,s.metal,s[k],s.yaw,s.pitch,s.zoom].join('/');
      if(cache[k]?.key!==key)cache[k]={key,image:render(s,w,h,s[k])};
      return cache[k].image;
    };
    if(s.view==='split'){
      const x=Math.floor(w*s.split);
      ctx.drawImage(frame('a'),0,0);ctx.drawImage(frame('b'),x,0,w-x,h,x,0,w-x,h);
    }else ctx.drawImage(frame(s.view),0,0);
  }
  function compare(s,w=1000,h=960) {
    const c=sheet(w*3,h+116),ctx=c.getContext('2d');
    ctx.fillStyle='#151618';ctx.fillRect(0,0,c.width,c.height);
    [s.a,(s.a+s.b)/2,s.b].forEach((value,i)=>{
      ctx.drawImage(render(s,w,h,value),i*w,0);
      ctx.fillStyle='#f8f8f7';ctx.font='500 37px Arial';ctx.textAlign='center';
      ctx.fillText('Roughness   '+Number(value.toFixed(3)).toFixed(Math.round(value*1000)%10?3:2),w*(i+.5),h+70);
    });
    return c;
  }
  return {draw,render,compare,select,loadGLB,applyTarget,get context(){return gl}};
};
