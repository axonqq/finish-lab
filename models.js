/* All models are drawn in code at load time. Local +Z points toward the viewer. */
window.makeSubject = function makeSubject(id, finish) {
  const T = THREE, PI = Math.PI, TAU = 2*PI;
  const root = new T.Group();
  const mat = (color,metalness=0,roughness=.45,more={}) =>
    new T.MeshStandardMaterial({color,metalness,roughness,...more});
  const black=mat(0x151619,.52,.33), coal=mat(0x080a0b,.12,.58);
  const rim=mat(0x424347,.93,.27), silver=mat(0xc3c7c9,.97,.22);
  const milk=mat(0xffefd0,.12,.34), amber=mat(0xff5818,.42,.29);
  const paint=mat(0x153735,.6,.28), gold=mat(0xd09752,1,.21);
  const mesh = (g,m,x=0,y=0,z=0,p=root) => {
    const obj = new T.Mesh(g,m); obj.position.set(x,y,z); p.add(obj); return obj;
  };
  function group(x,y,z,p=root) {
    const g=new T.Group(); g.position.set(x,y,z); p.add(g); return g;
  }
  function box(w,h,d,r,m,x,y,z,p=root) {
    return mesh(r ? new T.RoundedBoxGeometry(w,h,d,4,r) : new T.BoxGeometry(w,h,d),m,x,y,z,p);
  }
  function cylinder(r,h,m,x,y,z,p=root,front=false) {
    const a=mesh(new T.CylinderGeometry(r,r,h,96),m,x,y,z,p);
    if(front)a.rotation.x=PI/2;
    return a;
  }
  function disk(r,h,m,x,y,z,p=root){return cylinder(r,h,m,x,y,z,p,true)}
  function ring(r,t,m,x,y,z,p=root,flat=false) {
    const a=mesh(new T.TorusGeometry(r,t,12,128),m,x,y,z,p);
    if(flat)a.rotation.x=PI/2;
    return a;
  }
  function turn(points,m,x,y,z,p=root,front=false) {
    const a=mesh(new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),144),m,x,y,z,p);
    if(front)a.rotation.x=PI/2;
    return a;
  }
  // Merge radial teeth or marks so that a knurled dial costs one draw call.
  function knurl(r,h,count,m,x,y,z,p=root,front=false,w=.012) {
    const geom=new T.BoxGeometry(w,h,w*1.35), parts=[];
    for(let i=0;i<count;i++)parts.push(geom.clone().translate(0,0,r).rotateY(TAU*i/count));
    const a=mesh(T.mergeGeometries(parts),m,x,y,z,p);
    if(front)a.rotation.x=PI/2;
    geom.dispose(); parts.forEach(item=>item.dispose());
    return a;
  }
  function texture(w,h,draw) {
    const el=document.createElement('canvas'); el.width=w;el.height=h;
    draw(el.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  function label(text,w,h,x,y,z,color='#ece5d7',p=root) {
    const map=texture(1024,180,(ctx,W,H)=>{
      ctx.font='bold 132px Arial';ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.fillStyle=color;ctx.translate(W/2,H/2);ctx.scale((W-28)/ctx.measureText(text).width,1);ctx.fillText(text,0,0);
    });
    return mesh(new T.PlaneGeometry(w,h),mat(0xffffff,.1,.4,{map,transparent:true,depthWrite:false}),x,y,z,p);
  }
  function textured(color) {
    const noise=texture(256,256,(ctx,w,h)=>{
      let seed=3819;
      const pixels=ctx.createImageData(w,h);
      for(let i=0;i<pixels.data.length;i+=4) {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const t=95+Math.round((seed>>>24)*.62);
        pixels.data.set([t,t,t,255],i);
      }
      ctx.putImageData(pixels,0,0);
    });
    noise.colorSpace=T.NoColorSpace;noise.wrapS=noise.wrapT=T.RepeatWrapping;
    noise.repeat.set(2.3,1.04);
    return mat(color,.05,.69,{map:noise,bumpMap:noise,bumpScale:.0064});
  }
  function bolt(x,y,z,p=root) {
    disk(.044,.018,rim,x,y,z,p);
    box(.062,.011,.007,0,coal,x,y,z+.01,p).rotation.z=.73;
  }

  function camera(){
    const leather=textured(0xc84913);
    box(4.12,2.25,1.37,.245,black,0,1.17,0);
    box(4.14,1.55,1.39,.216,leather,0,1.055,0);
    box(4.18,.32,1.4,.09,finish,0,.19,0);
    box(4.18,.56,1.41,.11,finish,0,2.06,0);
    box(4.12,.032,1.37,.012,black,0,1.783,0);
    box(4.08,.04,1.34,.016,coal,0,.035,0);
    box(1.19,.47,.105,.065,black,1.275,2.064,.7);
    box(.73,.316,.044,.035,mat(0x06313b,.68,.095),1.44,2.069,.758);
    box(.21,.306,.05,.024,mat(0x3d4748,.7,.13),.908,2.067,.758);
    box(.365,.29,.03,.044,black,-.82,2.07,.71);
    box(.285,.221,.031,.034,mat(0x071215,.5,.12),-.82,2.07,.741);
    label('A X O N',.81,.238,-1.505,2.068,.714,'#14151a');
    label('F  /  0 1',.58,.128,1.41,.194,.707,'#202229');
    for(let i of [-1,1]){
      const x=i*1.48;
      cylinder(.403,.088,black,x,2.361,0);
      cylinder(.385,.197,finish,x,2.485,0);
      knurl(.384,.139,88,finish,x,2.484,0,root,false,.017);
      cylinder(.32,.021,rim,x,2.591,0);
      cylinder(.285,.027,black,x,2.605,0);
      cylinder(.159,.033,i<0?amber:finish,x,2.624,0);
      box(.02,.012,.09,0,milk,x,2.62,.231);
      bolt(i*1.82,.198,.703);
      const hook=ring(.112,.027,finish,i*2.15,1.63,.02);
      hook.rotation.y=.31*i;
    }
    box(.71,.093,.48,.034,black,.012,2.37,0);
    for(let x of [-.235,.235])box(.142,.08,.428,.02,finish,x,2.422,0);
    cylinder(.159,.116,finish,-.773,2.36,.213);cylinder(.117,.052,amber,-.773,2.444,.213);
    const l=group(-.042,1.176,.677);
    for(let [r,d,z,m] of [[.978,.137,.04,black],[.95,.067,.135,finish],[.897,.184,.236,rim],
      [.852,.115,.37,black],[.88,.307,.55,finish],[.813,.095,.747,black],[.81,.21,.9,black],
      [.828,.044,1.027,finish],[.799,.084,1.086,coal],[.68,.041,1.138,black]]){
      disk(r,d,m,0,0,z,l);
    }
    knurl(.895,.115,152,black,0,0,.231,l,true,.021);
    knurl(.815,.18,140,black,0,0,.91,l,true,.021);
    ring(.846,.017,black,0,0,.704,l);ring(.798,.012,silver,0,0,1.131,l);
    for(let r of [.655,.61,.565,.52])ring(r,.019,rim,0,0,1.161,l);
    for(let i=0;i<38;i++){
      const a=TAU*i/38;
      box(.012,.006,i%2===0?.092:.046,0,i===0?amber:coal,Math.sin(a)*.882,Math.cos(a)*.882,.61,l).rotation.z=-a;
    }
    const glass=mat(0x243b52,.64,.12,{envMapIntensity:.34});
    const lens=mesh(new T.SphereGeometry(.496,88,48),glass,0,0,1.149,l);lens.scale.z=.18;
    const optics=texture(512,512,(ctx,w,h)=>{
      const gradient=ctx.createRadialGradient(253,256,2,256,256,256);
      for(const [pos,tint] of [[0,'#020611'],[.46,'#050411'],[.52,'#172241'],[.73,'#124555'],[.82,'#322447'],[1,'#0a1119']])
        gradient.addColorStop(pos,tint);
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
      for(const [x,y,a,b,color] of [[140,130,73,25,'#88bdff7a'],[180,150,22,12,'#fcfffab8'],[365,397,62,7,'#7f60ea91']]){
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,-.69,0,TAU);ctx.fill();
      }
    });
    mesh(new T.CircleGeometry(.349,96),new T.MeshBasicMaterial({map:optics}),0,0,1.244,l);
    ring(.351,.006,mat(0x00727f,.41,.23),0,0,1.245,l);
    const arcMap=texture(1024,1024,(ctx,w,h)=>{
      ctx.translate(w/2,h/2);ctx.fillStyle='#efe4c8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 36px Arial';
      function arc(str,start){
        const sign=start===0?1:-1;
        ctx.save();ctx.rotate(-(str.length-1)*.034*sign);
        for(let ch of str){ctx.fillText(ch,0,-453*sign);ctx.rotate(.068*sign)}
        ctx.restore();
      }
      arc('A X O N    O P T I C S',0);arc('1 : 1.8    /    45 mm',PI);
    });
    mesh(new T.PlaneGeometry(1.615,1.615),mat(0xffffff,0,.35,{map:arcMap,transparent:true,depthWrite:false}),0,0,1.154,l);
    disk(.134,.06,black,1.302,1.46,.699);
    disk(.109,.033,amber,1.302,1.46,.741);
    for(const i of [-1,1]) {
      box(1.02,.76,.045,.02,rim,i*.829,1.126,-.698);
      box(.93,.65,.045,.02,coal,i*.829,1.126,-.72);
    }
  }

  function lamp(){
    turn([[0,0],[.99,0],[1.04,.04],[1.04,.13],[1.02,.18],[.93,.208],[.56,.225],[.44,.254],[.36,.31],[.248,.52],[.196,.91],[.155,1.82],[.172,2.06],[.26,2.18],[0,2.19]],finish,0,0,0);
    for(let y of [.062,.096])ring(1.04,.008,coal,0,y,0,root,true);
    cylinder(.237,.154,black,0,1.87,0);
    for(let y of [1.804,1.84,1.876,1.913])ring(.24,.009,gold,0,y,0,root,true);
    const points=[];
    for(let i=0;i<=52;i++){const a=i*PI/104;points.push([1.51*Math.cos(a),1.292*Math.sin(a)])}
    turn([[0,-.055],[1.49,-.055],[1.51,-.029],...points],finish,0,1.985,0);
    ring(1.501,.012,black,0,1.998,0,root,true);
    const glow=mat(0xfdeac1,0,.41,{emissive:0xffcb76,emissiveIntensity:2});
    const dome=mesh(new T.SphereGeometry(1.435,88,42),glow,0,1.951,0);dome.scale.y=.25;
    const source=new T.PointLight(0xffae60,3.8,3.4,1.8);source.position.set(0,1.56,0);root.add(source);
    cylinder(.134,.052,black,0,3.288,0);
    cylinder(.118,.07,finish,0,3.326,0);
    for(let i=0;i<20;i++)mesh(new T.SphereGeometry(.019,12,8),gold,.813,1.777-i*.05,.21);
    cylinder(.044,.182,finish,.813,.749,.21);
    ring(.042,.006,black,.813,.739,.21,root,true);
  }

  function radio(){
    box(4.36,2.74,1.36,.285,finish,0,1.502,0);
    box(4.075,2.463,.16,.156,coal,0,1.504,.646);
    box(4.005,2.40,.126,.153,paint,0,1.503,.69);
    for(const i of [-1,1]){
      box(.576,.209,.71,.071,black,i*1.508,.112,0);
      box(.106,.856,.212,.049,finish,i*1.76,2.972,0);
      cylinder(.157,.088,black,i*1.759,2.88,0);
      disk(.092,.216,rim,i*1.758,3.306,0);
    }
    box(3.634,.132,.218,.057,finish,0,3.387,0);
    box(2.545,.177,.274,.087,textured(0x713117),0,3.39,0);
    const g=group(-.76,1.503,.787);
    disk(1.033,.106,finish,0,0,0,g);
    disk(.958,.077,black,0,0,.056,g);
    ring(.962,.017,coal,0,0,.102,g);
    for(let i=-16;i<=16;i++) {
      const y=i*.056;
      const w=2*Math.sqrt(.915**2-y*y);
      box(w,.023,.088,.011,finish,0,y,.126,g);
    }
    disk(.305,.103,black,0,0,.176,g);ring(.287,.012,finish,0,0,.227,g);
    disk(.222,.043,paint,0,0,.22,g);label('FM',.24,.141,0,0,.246,'#ffdea1',g);
    box(1.414,.616,.092,.044,finish,1.093,2.097,.786);
    box(1.327,.53,.053,.025,black,1.093,2.1,.828);
    for(let i=0;i<31;i++)box(.009,i%5?.092:.174,.009,0,milk,.494+i*.04,2.18,.865);
    box(.015,.404,.013,0,amber,1.27,2.085,.884);
    label('88   92   96   100   104   108',1.18,.183,1.09,1.98,.869);
    for(let x of [.773,1.424]){
      disk(.284,.145,black,x,1.275,.813);disk(.254,.259,finish,x,1.275,.943);
      knurl(.252,.183,68,finish,x,1.275,.93,root,true,.013);
      ring(.207,.006,rim,x,1.275,1.077);
      box(.019,.113,.016,.005,coal,x,1.416,1.079);
    }
    label('A X O N    •    R 2',1.129,.223,1.085,.724,.789);
  }

  function watch(){
    const g=group(0,2.47,0);g.rotation.x=-.14;
    const hide=textured(0x572916);
    for(let i of [-1,1]){
      box(1.484,1.506,.338,.138,hide,0,i*1.764,0,g);
      for(let side of [-1,1]){
        box(.339,1.07,.431,.11,finish,side*.901,i*1.216,0,g).rotation.z=side*i*.13;
        for(let j=0;j<6;j++)box(.026,.085,.014,.006,milk,side*.594,i*(1.638+j*.146),.17,g);
      }
    }
    disk(1.568,.536,finish,0,0,.05,g);
    knurl(1.563,.14,146,finish,0,0,.18,g,true,.034);
    disk(1.522,.19,black,0,0,.342,g);
    ring(1.415,.132,finish,0,0,.419,g);
    ring(1.293,.026,silver,0,0,.475,g);
    disk(1.28,.08,mat(0x083b36,.64,.34),0,0,.44,g);
    for(let i=0;i<60;i++){
      const a=TAU*i/60, major=i%5===0, r=major?1.063:1.168;
      const index=box(major?.083:.021,major?.244:.092,.037,.006,major?finish:milk,Math.sin(a)*r,Math.cos(a)*r,.505,g);
      index.rotation.z=-a;
      if(major)box(.036,.16,.014,0,milk,Math.sin(a)*r,Math.cos(a)*r,.531,g).rotation.z=-a;
    }
    for(const [a,len,w,z,m] of [[1.03,.706,.112,.589,finish],[-.98,1.045,.08,.627,finish],[3.5,1.108,.028,.665,amber]]){
      const hand=group(0,0,z,g);hand.rotation.z=a;
      box(w,len+.186,.034,.013,m,0,len/2-.093,0,hand);
      if(w>.04)box(w*.45,len*.68,.01,0,milk,0,len*.48,.02,hand);
    }
    disk(.103,.13,finish,0,0,.65,g);disk(.057,.013,amber,0,0,.725,g);
    label('A X O N',.712,.179,0,.536,.53,'#fff0cc',g);
    label('A U T O M A T I C',.82,.133,0,-.621,.532,'#fff0cc',g);
    const crown=group(1.641,0,.046,g);crown.rotation.z=PI/2;
    cylinder(.221,.246,finish,0,0,0,crown);knurl(.22,.211,36,finish,0,0,0,crown,false,.018);
  }
  ({camera,radio,lamp,watch})[id]();
  return root;
};
