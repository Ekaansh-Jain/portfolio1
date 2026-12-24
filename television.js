// The set the projects are shown on: a moulded case with a glass front, a dial
// that turns as you scroll, and five keys. The robot stands on top of it and
// changes the channel by walking across. studio.js decides what is on.
import * as T from './vendor/three.module.min.js'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
import {theatre,later,reduced} from './kit.js'
import {bumps,lumps,spin,rounded} from './model.js'
import {createVisitor} from './visitor.js'
import {play} from './sound.js'

const stage=document.querySelector('#stage'),machine=document.querySelector('.machine')
const keys=[...document.querySelectorAll('.reel button')]
const WIDE=3.9,TALL=2.8,SHOWN={w:3.4,h:1.9125,y:.19}
const STRIP=-1.078,KEYS=[-.3,.05,.4,.75,1.1],DIAL=1.6
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

// Rounded rectangles, skinned from the inside of the opening to the back.
function skin(rings){
  const at=[],per=17,wide=per*4+1
  for(const {w,h,r,y=0,z} of rings)for(let i=0;i<wide;i++){
    const k=Math.floor((i%(wide-1))/per),a=(k+(i%per)/(per-1))*Math.PI/2,s=[[1,1],[-1,1],[-1,-1],[1,-1]][k]
    const last=i===wide-1
    at.push(s[0]*(w/2-r)+Math.cos(last?0:a)*r,s[1]*(h/2-r)+Math.sin(last?0:a)*r+y,z)
  }
  const index=[]
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<wide-1;i++){const p=j*wide+i,q=p+wide;index.push(p,q,p+1,q,q+1,p+1)}
  const g=new T.BufferGeometry(),uv=new Float32Array(at.length/3*2)
  for(let i=0;i<uv.length/2;i++){uv[i*2]=at[i*3]*.5;uv[i*2+1]=at[i*3+1]*.5}
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(at,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.computeVertexNormals()
  const m=g.attributes.normal,v=new T.Vector3(),o=new T.Vector3()
  for(let j=0;j<rings.length;j++){
    const p=j*wide,q=p+wide-1
    v.fromBufferAttribute(m,p).add(o.fromBufferAttribute(m,q)).normalize()
    m.setXYZ(p,...v);m.setXYZ(q,...v)
  }
  return g
}
function casing(){
  const rings=[],F=.66,open={w:3.47,h:1.985,r:.13,y:SHOWN.y},fillet=.045,edge=.1,R=.34
  const lip=(e,z)=>rings.push({w:open.w+e*2,h:open.h+e*2,r:open.r+e,y:open.y,z})
  lip(0,F-.2);lip(0,F-.12);lip(0,F-fillet)
  for(let i=1;i<=7;i++){const a=i/7*Math.PI/2;lip(fillet*(1-Math.cos(a)),F-fillet*(1-Math.sin(a)))}
  lip(fillet+.012,F)
  const side=(e,z,r=R)=>rings.push({w:WIDE-e*2,h:TALL-e*2,r:Math.max(.02,r-e),z})
  side(edge+.015,F);side(edge,F)
  for(let i=1;i<=9;i++){const a=i/9*Math.PI/2;side(edge*(1-Math.sin(a)),F-edge*(1-Math.cos(a)))}
  // Front and back halves meet in a groove.
  side(0,.22);side(.004,.212);side(.026,.208);side(.026,.186);side(.004,.182);side(0,.174)
  side(0,-.35)
  for(let i=1;i<=9;i++){const a=i/9*Math.PI/2;side(.3*(1-Math.cos(a)),-.35-.3*Math.sin(a))}
  side(1.2,-.66,1.25)
  return skin(rings)
}
// The picture tube bulges very slightly.
const bulge=(u,v)=>.05*(1-u*u)*(1-v*v)
function tube(w,h,z,r){
  const g=new T.PlaneGeometry(w,h,36,22),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i)
    const u=x/w*2,v=y/h*2
    // Pull the corners in to a small radius.
    const cx=w/2-r,cy=h/2-r,dx=Math.abs(x)-cx,dy=Math.abs(y)-cy
    if(r&&dx>0&&dy>0){const d=Math.hypot(dx,dy),m=Math.max(dx,dy);if(d>0){const k=m/d;x=Math.sign(x)*(cx+dx*k);y=Math.sign(y)*(cy+dy*k)}}
    p.setXYZ(i,x,y,z+bulge(u,v))
  }
  g.computeVertexNormals()
  return g
}

// Changing channel: the new picture is first drawn in coarse dots, the way the
// robot's own face is, and sharpens behind the edge as the robot walks past.
const blank=()=>{const t=new T.DataTexture(new Uint8Array([12,12,13,255]),1,1);t.needsUpdate=true;return t}
function picture(){
  return new T.ShaderMaterial({
    uniforms:{one:{value:blank()},two:{value:blank()},f:{value:0},way:{value:1},on:{value:0},off:{value:0},guest:{value:blank()},there:{value:0},spot:{value:new T.Vector3()},wave:{value:new T.Vector3(0,0,9)}},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform sampler2D one,two,guest;uniform float f,way,on,off,there;uniform vec3 spot,wave;varying vec2 at;
      const vec2 N=vec2(80.,45.);
      void main(){
        // Switched off, the picture falls into a line, and the line into a point.
        vec2 v=(at-.5)/vec2(mix(1.,.004,smoothstep(.6,1.,off)),mix(1.,.007,smoothstep(0.,.62,off)))+.5;
        // Something has gone through the glass: a ring runs outwards from the place.
        vec2 from=(v-wave.xy)*vec2(1.7778,1.);float far=length(from);
        float ring=exp(-pow((far-wave.z*1.15)*8.5,2.))*exp(-wave.z*2.3);
        v-=from/max(far,.001)*ring*.035/vec2(1.7778,1.);
        // And where the robot is held in front of it, the picture comes apart.
        float hole=spot.z*smoothstep(.36,.1,length((v-spot.xy)*vec2(1.7778,1.)));
        float lit=step(abs(v.x-.5),.5)*step(abs(v.y-.5),.5)*(1.-smoothstep(.9,1.,off));
        float band=.42,s=way>0.?v.x:1.-v.x;
        float wave=.03*sin(v.y*9.+f*5.);
        float p=clamp((f*(1.+band+.06)-s-.03+wave)/band,0.,1.),k=max(1.-abs(p*2.-1.),max(hole,ring*.9));
        vec3 sharp=p<.5?texture2D(one,v).rgb:texture2D(two,v).rgb;
        vec2 cell=v*N,c=(floor(cell)+.5)/N;
        vec3 flat_=p<.5?textureLod(one,c,4.5).rgb:textureLod(two,c,4.5).rgb;
        float d=length(fract(cell)-.5),aa=max(fwidth(cell.x),.001);
        float R=mix(.78,.25,smoothstep(.0,1.,k));
        float dot_=1.-smoothstep(-aa,aa,d-R);
        vec3 col=mix(sharp,flat_*dot_*1.12+.012,smoothstep(.0,.2,k));
        if(there>.5){
          vec4 me=texture2D(guest,v);vec2 g=v*vec2(160.,90.);
          float ga=max(fwidth(g.x),.001),led=1.-smoothstep(-ga,ga,length(fract(g)-.5)-.47);
          col=mix(col,me.rgb*mix(led*1.12,1.,smoothstep(.25,.6,ga)),me.a);
        }
        col=mix(col,vec3(1.,.96,.88),smoothstep(.18,.6,off))*lit;
        vec2 e=min(at,1.-at);
        float rim=smoothstep(0.,.006,e.x)*smoothstep(0.,.01,e.y);
        // Rounded corners, cut here so that the picture itself is not bent.
        vec2 q=abs(at-.5)*vec2(3.4,1.9125)-vec2(1.62,.87625);
        float corner=length(max(q,0.))-.08;
        if(corner>.004)discard;
        rim*=1.-smoothstep(-.008,.004,corner);
        gl_FragColor=vec4(col*rim*on,1.);
        #include <colorspace_fragment>
      }`
  })
}

function open(){
  const canvas=document.createElement('canvas')
  canvas.className='set';canvas.setAttribute('aria-hidden','true')
  machine.prepend(canvas)
  let view
  try{view=theatre(canvas,{ratio:2})}catch{canvas.remove();return}
  const {scene,renderer,camera}=view
  renderer.toneMapping=T.NeutralToneMapping
  renderer.shadowMap.type=T.PCFShadowMap
  const key=new T.DirectionalLight(0xfff6ec,2.3)
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=4
  // Its shadows are only worked out again once something has moved far enough to see.
  key.shadow.autoUpdate=false;key.shadow.needsUpdate=true
  let cast=-9
  scene.add(key,key.target)
  const set=new T.Group(),body=new T.Group()
  set.add(body);scene.add(set)

  const peel=bumps(256,lumps(256,26,2),1.3,2),grain=bumps(256,lumps(256,96,1),.55,7)
  const ivory=new T.MeshPhysicalMaterial({color:0xf5eee1,roughness:.5,specularIntensity:.4,normalMap:grain,normalScale:new T.Vector2(.16,.16),clearcoat:.75,clearcoatRoughness:.14,clearcoatNormalMap:peel,clearcoatNormalScale:new T.Vector2(.016,.016),envMapIntensity:1})
  const black=new T.MeshPhysicalMaterial({color:0x101011,roughness:.42,clearcoat:.35,clearcoatRoughness:.28})
  const steel=new T.MeshStandardMaterial({color:0xd4d2cf,roughness:.24,metalness:1})
  const orange=new T.MeshPhysicalMaterial({color:0xff5000,roughness:.44,specularIntensity:.3,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.86})
  const add=(geometry,material,x=0,y=0,z=0,parent=body)=>{
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  add(casing(),ivory)
  add(new T.PlaneGeometry(3.52,2.04),new T.MeshBasicMaterial({color:0x050505}),0,SHOWN.y,.5)
  const film=picture()
  const shown=add(tube(SHOWN.w,SHOWN.h,.56,0),film,0,SHOWN.y,0);shown.castShadow=shown.receiveShadow=false
  // Only what the glass reflects is added over the picture.
  const glass=new T.MeshPhysicalMaterial({color:0x000000,roughness:.05,envMapIntensity:.3,specularIntensity:1,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const pane=add(tube(SHOWN.w+.05,SHOWN.h+.05,.575,.09),glass,0,SHOWN.y,0);pane.castShadow=pane.receiveShadow=false

  // Speaker: rows of drilled holes.
  const dimple=document.createElement('canvas');dimple.width=dimple.height=64
  {
    const g=dimple.getContext('2d'),r=g.createRadialGradient(32,40,6,32,32,31)
    r.addColorStop(0,'#17120d');r.addColorStop(.72,'#0b0805');r.addColorStop(.86,'#6d6251');r.addColorStop(1,'#d9d0bf00')
    g.fillStyle=r;g.beginPath();g.arc(32,32,31,0,7);g.fill()
  }
  const drilled=new T.CanvasTexture(dimple);drilled.colorSpace=T.SRGBColorSpace;drilled.anisotropy=8
  const cols=23,rows=6,holes=new T.InstancedMesh(new T.PlaneGeometry(.036,.036),new T.MeshBasicMaterial({map:drilled,transparent:true,depthWrite:false}),cols*rows)
  const place=new T.Matrix4()
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)holes.setMatrixAt(j*cols+i,place.makeTranslation(-1.7+i*.05,STRIP+(j-(rows-1)/2)*.05,.662))
  body.add(holes)

  // Keys, in a shallow black tray.
  add(new RoundedBoxGeometry(1.83,.3,.08,5,.035),black,.4,STRIP,.638)
  const cap=new RoundedBoxGeometry(.31,.2,.16,6,.04)
  const buttons=KEYS.map(x=>{
    const face=new T.MeshPhysicalMaterial({color:0xece4d4,roughness:.46,clearcoat:.6,clearcoatRoughness:.2,emissive:0xff3d00,emissiveIntensity:0,envMapIntensity:.82})
    const m=add(cap,face,x,STRIP,.69)
    return {m,face,in:0,v:0,lit:0,over:0}
  })

  // The dial.
  const dial=new T.Group()
  dial.position.set(DIAL,STRIP,.655);dial.rotation.x=Math.PI/2
  body.add(dial)
  add(spin(rounded(0,.235,-.02,.012,.008)),black,0,0,0,dial)
  const knurl=spin(rounded(0,.2,.01,.12,.012),480),k=knurl.attributes.position
  for(let i=0;i<k.count;i++){const x=k.getX(i),z=k.getZ(i),r=Math.hypot(x,z);if(r>.194){const f=1-.02*(.5+.5*Math.cos(Math.atan2(z,x)*60));k.setXYZ(i,x*f,k.getY(i),z*f)}}
  knurl.computeVertexNormals()
  add(knurl,steel,0,0,0,dial)
  add(spin([[0,.138],[.1,.14],[.15,.15],[.165,.15],[.172,.142],[.172,.11]]),orange,0,0,0,dial)
  add(new RoundedBoxGeometry(.022,.014,.1,2,.005),ivory,0,.146,-.085,dial)
  dial.scale.setScalar(.88)

  // Feet, and the shade it stands in.
  for(const x of [-1.38,1.38])add(spin(rounded(0,.13,-1.54,-1.36,.02)),black,x,0,.1)
  const shade=document.createElement('canvas');shade.width=256;shade.height=64
  {
    const g=shade.getContext('2d'),d=g.createImageData(256,64)
    for(let y=0;y<64;y++)for(let x=0;x<256;x++){
      const u=Math.abs(x/127.5-1),v=Math.abs(y/31.5-1),q=clamp(1-Math.pow(Math.pow(u,3.4)+Math.pow(v,2),1/2.4)),i=(y*256+x)*4
      d.data[i]=48;d.data[i+1]=32;d.data[i+2]=20;d.data[i+3]=Math.pow(q,1.5)*190
    }
    g.putImageData(d,0,0)
  }
  const pool=new T.Mesh(new T.PlaneGeometry(5.1,.62),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false,toneMapped:false}))
  pool.position.set(0,-1.54,-.4);pool.renderOrder=-1;set.add(pool)
  // Where the robot stands: the shade it throws down over the front of the case.
  const patch=document.createElement('canvas');patch.width=128;patch.height=64
  {
    const g=patch.getContext('2d'),r=g.createRadialGradient(64,0,2,64,0,64)
    for(let i=0;i<=8;i++)r.addColorStop(i/8,'rgba(58,30,12,'+(.9*(1-i/8)**1.9).toFixed(3)+')')
    g.fillStyle=r;g.fillRect(0,0,128,64)
  }
  const under=new T.Mesh(new T.PlaneGeometry(.86,.24),new T.MeshBasicMaterial({map:new T.CanvasTexture(patch),transparent:true,depthWrite:false,toneMapped:false}))
  under.position.set(0,TALL/2-.123,.67);body.add(under)

  // ---- who is in there ----
  const visitor=createVisitor(),inside=new T.CanvasTexture(visitor.canvas)
  inside.magFilter=T.NearestFilter;inside.minFilter=T.LinearFilter;inside.generateMipmaps=false;inside.colorSpace=T.SRGBColorSpace
  film.uniforms.guest.value=inside
  let held=null,shownOn=-1
  // u and v run from the top left corner of the picture. hands.js does the carrying.
  stage.tube={
    hover(at){if(held!==at){held=at;view.wake()}},
    take(u,v){visitor.enter(u,v);film.uniforms.wave.value.set(u,1-v,0);pv+=.55;machine.classList.add('haunted');view.wake()},
    give(){const at={u:visitor.u,v:visitor.v};visitor.clear();inside.needsUpdate=true;film.uniforms.there.value=0;film.uniforms.wave.value.set(at.u,1-at.v,0);pv-=.45;machine.classList.remove('haunted');view.wake();return at},
    get at(){return {u:visitor.u,v:visitor.v}}
  }

  // ---- turning the dial by hand ----
  // It clicks from one channel to the next, and pulls a little towards the nearest.
  const NOTCH=.62,knob=document.createElement('div')
  let twist=null,letting=0,keen=0,wants=0
  {
    knob.className='knob'
    for(const [k,v] of Object.entries({role:'slider',tabindex:0,'aria-label':'Channel dial','aria-valuemin':1,'aria-valuemax':CASES.length}))knob.setAttribute(k,v)
    machine.append(knob)
    const most=CASES.length-1,on=()=>stage.view?.on||0
    let grip=null
    const tell=()=>{knob.setAttribute('aria-valuenow',on()+1);knob.setAttribute('aria-valuetext',stage.names?.[on()]||'')}
    const tune=n=>{wants=n;stage.tune(n);play('notch')}
    // Where it is let go of, it falls into place.
    const rest=n=>{twist=n;clearTimeout(letting);letting=setTimeout(()=>{twist=null;view.wake()},650);view.wake()}
    const angle=e=>{const r=knob.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;return Math.hypot(x,y)<r.width*.1?null:Math.atan2(y,x)}
    knob.addEventListener('pointerdown',e=>{
      if(e.button)return
      clearTimeout(letting);knob.setPointerCapture(e.pointerId);knob.classList.add('turning')
      wants=on();grip={last:angle(e),turned:0,from:wants,far:0}
    })
    knob.addEventListener('pointermove',e=>{
      if(!grip)return
      const a=angle(e)
      if(a===null)return
      if(grip.last!==null){let by=a-grip.last;by-=Math.round(by/6.2832)*6.2832;grip.turned+=by;grip.far=Math.max(grip.far,Math.abs(grip.turned))}
      grip.last=a
      // Past the ends it gives a little and no more, and turning back is felt at once.
      grip.turned=clamp(grip.turned,(-grip.from-.45)*NOTCH,(most-grip.from+.45)*NOTCH)
      const at=grip.from+grip.turned/NOTCH,n=clamp(Math.abs(at-wants)>.56?Math.round(at):wants,0,most),off=clamp(at-n,-.56,.56)
      if(n!==wants)tune(n)
      twist=n+Math.sign(off)*Math.abs(off*1.78)**1.7*.42
      view.wake()
    })
    const done=()=>{
      if(!grip)return
      const {far}=grip
      grip=null;knob.classList.remove('turning')
      // Only pressed: on to the next one.
      if(far<.12)tune((wants+1)%CASES.length)
      rest(wants)
    }
    knob.addEventListener('pointerup',done);knob.addEventListener('pointercancel',done)
    knob.addEventListener('keydown',e=>{
      const by={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]
      if(!by)return
      e.preventDefault()
      const n=clamp(on()+by,0,most);if(n!==on())tune(n)
    })
    knob.addEventListener('pointerenter',()=>{keen=1;view.wake()});knob.addEventListener('pointerleave',()=>{keen=0;view.wake()})
    stage.addEventListener('shown',tell);tell()
  }

  // ---- what is on ----
  const small=matchMedia('(max-width:800px)').matches,reels=CASES.map(()=>null)
  const fetching=[]
  const load=i=>fetching[i]||=calm.then(()=>bring(i))
  async function bring(i){
    reels[i]=0
    const img=new Image()
    img.src=small?CASES[i].image.replace('.jpg','-sm.webp'):CASES[i].image.replace('.jpg','.webp')
    try{
      await img.decode()
      const wide=small?1024:1600
      const bitmap=await createImageBitmap(img,{resizeWidth:wide,resizeHeight:wide*9/16,resizeQuality:'high',imageOrientation:'flipY'})
      const t=new T.Texture(bitmap)
      t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true
      renderer.initTexture(t)
      reels[i]=t
      view.wake()
    }catch{reels[i]=fetching[i]=null}
  }
  let U=1,cx=0,cy=0,px=0,py=0,yaw=0,pitch=0,yv=0,pv=0,turn=0,tv=0,warm=0,hot=-1,first=true,latch=-1,latching=0
  const spot=new T.Vector3(),seat={x:-1,y:-1}
  function project(x,y,z){
    body.updateWorldMatrix(true,false)
    spot.set(x,y,z).applyMatrix4(body.matrixWorld).project(camera)
    const r=canvas.getBoundingClientRect()
    return {x:r.left+(spot.x*.5+.5)*r.width,y:r.top+(-spot.y*.5+.5)*r.height}
  }
  view.resize=()=>{
    U=machine.offsetWidth/WIDE
    cx=machine.offsetWidth/2-canvas.offsetLeft;cy=machine.offsetHeight/2-canvas.offsetTop
    set.position.set(cx,-cy,0);set.scale.setScalar(U)
    key.position.set(cx-U*2.8,-cy+U*4.4,U*6.4);key.target.position.set(cx,-cy,0)
    const c=key.shadow.camera
    c.left=c.bottom=-U*2.9;c.right=c.top=U*2.9;c.near=U;c.far=U*12;c.updateProjectionMatrix()
    key.shadow.normalBias=U*.012;key.shadow.bias=-.0006;key.shadow.needsUpdate=true
  }
  view.frame=dt=>{
    const show=stage.view
    if(!show)return false
    const still=reduced.matches,{a:one,b:two,f,forwards,travel,pos,on}=show
    if(first){first=false;load(on);setTimeout(()=>CASES.forEach((_,n)=>load(n)),500)}
    const a=reels[one],b=reels[two],near=f<.5?a:b
    warm+=((near?1:0)-warm)*(still?1:1-Math.exp(-dt*7))
    film.uniforms.one.value=a||b||film.uniforms.one.value
    film.uniforms.two.value=b||a||film.uniforms.two.value
    film.uniforms.f.value=f;film.uniforms.way.value=forwards?1:-1;film.uniforms.on.value=warm
    film.uniforms.off.value=still?0:stage.off||0

    const hole=film.uniforms.spot.value,wave=film.uniforms.wave.value
    if(held){hole.x=held.u;hole.y=1-held.v}
    hole.z+=((held?1:0)-hole.z)*(1-Math.exp(-dt*11))
    if(hole.z<.004&&!held)hole.z=0
    if(wave.z<4)wave.z+=dt
    if(visitor.here){
      if(shownOn!==on&&shownOn>=0)visitor.startle()
      const r=stage.glass(),u=(seat.x-r.left)/r.width,v=(seat.y-r.top)/r.height
      visitor.call(u>0&&u<1&&v>0&&v<1?u:null)
      visitor.update(dt);inside.needsUpdate=true;film.uniforms.there.value=1
    }
    shownOn=on

    // It leans a little towards the pointer, and rocks when the channel changes.
    const lean=still?0:1,aimY=-.07+px*.11*lean,aimX=.045+py*.045*lean
    yv+=((aimY-yaw)*60-yv*11)*dt;yaw+=yv*dt
    pv+=((aimX+travel*.035-pitch)*70-pv*10)*dt;pitch+=pv*dt
    if(still){yaw=aimY;pitch=aimX}
    body.rotation.set(pitch,yaw,0)
    const goal=((twist??pos)-2)*NOTCH,firm=twist===null?1:3.4
    tv+=((goal-turn)*150*firm-tv*13*Math.sqrt(firm)*1.2)*dt;turn+=tv*dt;if(still)turn=goal
    dial.rotation.y=-turn;dial.scale.setScalar(dial.scale.x+(.88+.035*keen-dial.scale.x)*Math.min(1,dt*12))
    let busy=Math.abs(.88+.035*keen-dial.scale.x)>.001||visitor.here||held||hole.z>0||wave.z<2.4||Math.abs(yv)+Math.abs(pv)+Math.abs(tv)>.0015||Math.abs(aimY-yaw)+Math.abs(goal-turn)>.002||warm>.001&&warm<.996
    buttons.forEach((q,n)=>{
      const down=n===(latch<0?on:latch)?1:0
      q.v+=((down-q.in)*420-q.v*26)*dt;q.in+=q.v*dt
      q.lit+=(down-q.lit)*Math.min(1,dt*14);q.over+=((hot===n)-q.over)*Math.min(1,dt*14)
      if(still){q.in=q.lit=down}
      q.m.position.z=.69-q.in*.052-q.over*(1-down)*.012
      q.face.color.setRGB(.84+q.lit*.08,.775-q.lit*.71+q.over*.03,.66-q.lit*.66+q.over*.03)
      q.face.emissiveIntensity=q.lit*.1;q.face.clearcoat=.6-q.lit*.35
      if(Math.abs(q.v)>.002||Math.abs(q.over-(hot===n))>.01)busy=true
    })
    const stance=Math.round(pitch*140)+Math.round(yaw*140)*1e3+Math.round(buttons.reduce((sum,q)=>sum+q.in,0)*12)*1e6
    if(stance!==cast){cast=stance;key.shadow.needsUpdate=true}
    const walk=stage.pose||{dock:.5,lift:0}
    under.position.x=(walk.dock-.5)*WIDE
    const near2=stage.stood??1
    under.material.opacity=near2*(1-walk.lift*.85);under.scale.x=1+walk.lift*.4
    // For the robot: where the top edge is. For the project page: where the picture is.
    stage.perch=u=>project((u-.5)*WIDE,TALL/2,.05)
    stage.glass=()=>{
      const p=project(-SHOWN.w/2,SHOWN.y+SHOWN.h/2,.6),q=project(SHOWN.w/2,SHOWN.y-SHOWN.h/2,.6)
      return {left:p.x,top:p.y,width:q.x-p.x,height:q.y-p.y}
    }
    return busy||one!==two
  }
  addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return
    px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1
    seat.x=e.clientX;seat.y=e.clientY
    view.wake()
  },{passive:true})
  // They go down under the finger, and not only once the picture has got there.
  let held_=-1
  const push=n=>{
    const was=latch>=0?latch:stage.view?.on??-1
    play('press',{i:n,was})
    clearTimeout(latching);latch=n;buttons[n].v+=was===n?4.5:0;view.wake()
  }
  // Up to where it catches. It stays there until the channel it stands for is on.
  const free=chosen=>{latching=setTimeout(()=>{latch=-1;view.wake()},chosen?800:0)}
  keys.forEach((el,n)=>{
    el.addEventListener('pointerenter',()=>{hot=n;view.wake()})
    el.addEventListener('pointerleave',()=>{hot=-1;if(held_===n){held_=-1;play('release',n);free(false)}view.wake()})
    el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button){held_=n;push(n)}})
    el.addEventListener('pointerup',()=>{if(held_===n)play('release',n)})
    // A finger may only be on its way down the page, so there it waits for the tap.
    el.addEventListener('click',()=>{
      if(held_!==n){push(n);setTimeout(play,95,'release',n)}
      held_=-1;free(true)
    })
  })
  stage.addEventListener('shown',view.wake)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();machine.classList.remove('built');canvas.style.display='none';knob.remove();stage.perch=stage.glass=stage.tube=null})
  return view.begin().then(()=>{
    machine.classList.add('built');view.wake()
    // All five pictures are fetched as soon as the robot is up, the one that is on first.
    load(stage.view?.on||0).then(()=>CASES.forEach((_,n)=>load(n)))
  })
}
later(open,350)
