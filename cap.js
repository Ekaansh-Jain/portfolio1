// A Santa hat, for the holidays. Felt with real folds, fur that is grown in layers, and a
// tail with a pompom that swings behind every movement and hangs the way gravity pulls.
import * as T from './vendor/three.module.min.js'
import {bumps,lumps,normalAt} from './model.js'
import {noise,cloud} from './frost.js'
const TAU=Math.PI*2
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}
// From the first of December until the decorations come down.
export const festive=(d=new Date)=>d.getMonth()===11||d.getMonth()===0&&d.getDate()<7
const X=.79,Z=.02,BONES=7,ROUND=60,ROWS=64

export function createCap(body){
  const hat=new T.Group(),lean=new T.Quaternion()
  const y=1.17*Math.pow(1-Math.pow(X/1.55,3.9),1/3.9),up=normalAt(X,y,Z)
  lean.setFromUnitVectors(new T.Vector3(0,1,0),up.clone().lerp(new T.Vector3(.1,1,.13),.5).normalize())
  hat.quaternion.copy(lean);body.add(hat)

  // ---- the shape ---- a tube that narrows as it goes up, over and down.
  const spine=new T.CatmullRomCurve3([[0,-.03,0],[0,.18,0],[.015,.38,.005],[.09,.56,.02],[.25,.655,.05],[.42,.6,.085],[.53,.45,.115],[.575,.27,.13]].map(p=>new T.Vector3(...p)))
  spine.arcLengthDivisions=400
  const width=t=>mix(.465,.058,Math.pow(t,.86))*(1+.1*Math.sin(Math.min(1,t*1.5)*Math.PI))
  const long=spine.getLength()
  const at=[],uv=[],skin=[],much=[],index=[],c=new T.Vector3(),n=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),FLAT=new T.Vector3(0,0,1)
  for(let j=0;j<=ROWS;j++){
    const t=j/ROWS,r=width(t)
    spine.getPointAt(t,c);spine.getTangentAt(t,d)
    // The curve bends in one plane, near enough, so this frame never twists.
    b.copy(FLAT).addScaledVector(d,-FLAT.dot(d)).normalize();n.crossVectors(d,b).normalize()
    for(let i=0;i<=ROUND;i++){
      const a=i%ROUND/ROUND*TAU,cs=Math.cos(a),sn=Math.sin(a)
      // Cloth gathers on the inside of the bend, sags a little, and has soft dents.
      const inner=clamp(cs*.9+.35),bend=ease(.24,.42,t)*(1-ease(.72,.92,t))
      const pleat=Math.sin(t*66+Math.sin(a*2+1)*1.1+noise(cs*2+4,sn*2,t*7)*5)
      const soft=(cloud(cs*1.4+7,sn*1.4+3,t*5.5)-.5)*.17*Math.sin(Math.min(1,t*1.25)*Math.PI)
      const slack=Math.sin(a*3+t*9+1)*.028*ease(.04,.25,t)*(1-t)
      const k=r*(1+soft+slack+pleat*.036*bend*inner)
      const flat=1-.13*ease(.1,.45,t)*(1-t*.5)
      at.push(c.x+(n.x*cs+b.x*sn*flat)*k,c.y+(n.y*cs+b.y*sn*flat)*k,c.z+(n.z*cs+b.z*sn*flat)*k)
      uv.push(i/ROUND*3,t*long*1.05)
      const q=t*(BONES-1),bone=Math.min(BONES-2,Math.floor(q)),w=q-bone
      skin.push(bone,bone+1,0,0);much.push(1-w,w,0,0)
    }
  }
  const wide=ROUND+1
  for(let j=0;j<ROWS;j++)for(let i=0;i<ROUND;i++){const p=j*wide+i,q=p+wide;index.push(p,q,p+1,q,q+1,p+1)}
  const cloth=new T.BufferGeometry()
  cloth.setIndex(index)
  cloth.setAttribute('position',new T.Float32BufferAttribute(at,3));cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  cloth.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));cloth.setAttribute('skinWeight',new T.Float32BufferAttribute(much,4))
  cloth.computeVertexNormals()
  {const m=cloth.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
    for(let j=0;j<=ROWS;j++){const p=j*wide,q=p+ROUND;v.fromBufferAttribute(m,p).add(w.fromBufferAttribute(m,q)).normalize();m.setXYZ(p,...v);m.setXYZ(q,...v)}}
  const nap=lumps(256,64,2),weave=bumps(256,nap,1.5,3)
  const felt=new T.MeshPhysicalMaterial({color:0xb00d18,roughness:.94,specularIntensity:.18,normalMap:weave,normalScale:new T.Vector2(.42,.42),sheen:1,sheenRoughness:.42,sheenColor:new T.Color(0xff5a52).multiplyScalar(.62),envMapIntensity:.95,side:T.DoubleSide})
  const sock=new T.SkinnedMesh(cloth,felt),bones=[]
  sock.castShadow=sock.receiveShadow=true;sock.frustumCulled=false
  for(let i=0;i<BONES;i++){
    const bone=new T.Bone(),here=spine.getPointAt(i/(BONES-1))
    if(i){bone.position.copy(here).sub(spine.getPointAt((i-1)/(BONES-1)));bones[i-1].add(bone)}
    else{bone.position.copy(here);sock.add(bone)}
    bones.push(bone)
  }
  sock.updateMatrixWorld(true);sock.bind(new T.Skeleton(bones));hat.add(sock)

  // ---- the fur ---- the same surface many times over, each a little further out, with
  // only the hairs left standing.
  function furry(shape,{hair,cells,layers,droop=.35,ball}){
    const g=new T.InstancedBufferGeometry()
    g.setIndex(shape.index);for(const k of ['position','normal','uv'])g.setAttribute(k,shape.attributes[k])
    // Outermost first, so that what it hides is never worked out. count: how many.
    const count={value:layers}
    g.instanceCount=layers
    const m=new T.MeshStandardMaterial({color:0xfaf4ea,roughness:1,envMapIntensity:.5})
    // Two kinds of fur, two programs.
    m.customProgramCacheKey=()=>'fur'+cells+hair+!!ball
    m.onBeforeCompile=s=>{
      s.uniforms.count=count
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
        uniform float count;varying float vLayer;${ball?'':'varying vec2 vHair;'}varying vec3 vRoot;`)
        .replace('#include <begin_vertex>',`
        float layer=1.-float(gl_InstanceID)/(count-1.);vLayer=layer;${ball?'':'vHair=uv*vec2('+cells.map(v=>v.toFixed(1)).join(',')+');'}vRoot=normal;
        // Hairs lean over as they get longer, each tuft its own way.
        vec3 lie=vec3(sin(position.y*19.+position.z*13.),-.9,cos(position.x*17.-position.y*11.))*${droop.toFixed(2)};
        vec3 transformed=position+(normal+lie*layer)*layer*${hair.toFixed(3)};`)
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying float vLayer;${ball?'':'varying vec2 vHair;'}varying vec3 vRoot;
        vec2 lot2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
        float tuft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lot2(i).x,lot2(i+vec2(1,0)).x,f.x),mix(lot2(i+vec2(0,1)).x,lot2(i+vec2(1,1)).x,f.x),f.y);}`)
        .replace('#include <alphatest_fragment>',`
        ${ball?`// A ball has no seam: six patches, like a die.
        vec3 r=normalize(vRoot),q=abs(r);
        vec2 vHair=(q.x>q.y&&q.x>q.z?r.yz/q.x+vec2(r.x>0.?3.:9.):q.y>q.z?r.zx/q.y+vec2(r.y>0.?15.:21.):r.xy/q.z+vec2(r.z>0.?27.:33.))*${(cells[0]).toFixed(1)};`:''}
        float clump=${ball?'.5+.2*sin(r.x*8.+sin(r.y*7.+1.)*2.)+.2*sin(r.y*9.+sin(r.z*8.)*2.+2.)+.12*sin(r.z*17.+r.x*15.)':'tuft(vHair*.16+3.)*.6+tuft(vHair*.37)*.4'};
        vec2 bent=vHair+(vec2(tuft(vHair*.3+9.),tuft(vHair*.3+31.))-.5)*vLayer*2.4;
        float hairs=0.;
        for(int i=0;i<=1;i++)for(int j=0;j<=1;j++){
          vec2 cell=floor(bent-.5)+vec2(i,j),own=lot2(cell);
          float tall=(.45+.55*own.y)*(.55+.62*clump),far=length(bent-cell-.2-own*.6);
          float thick=.62*(1.-vLayer/max(.01,tall));
          hairs=max(hairs,smoothstep(thick,thick*.45,far)*step(vLayer,tall));
        }
        // Seen small, single hairs only flicker, so there they run together.
        float fine=clamp(length(fwidth(vHair))*1.1-.25,0.,1.),mass=smoothstep(1.05,.35,vLayer/(.55+.62*clump));
        if(vLayer>.02&&mix(hairs,mass,fine*.75)<.5)discard;
        // Dark and warm down between the hairs, bright at the tips.
        diffuseColor.rgb*=mix(vec3(.46,.43,.42),vec3(1.),smoothstep(-.05,.85,vLayer+(clump-.5)*.55));`)
    }
    const mesh=new T.Mesh(g,m)
    mesh.dense=n=>{count.value=g.instanceCount=Math.max(6,Math.min(layers,n))}
    mesh.frustumCulled=false;mesh.receiveShadow=true
    return mesh
  }
  // The brim, uneven like something sewn by hand.
  const ring=new T.TorusGeometry(.475,.098,14,72);ring.rotateX(Math.PI/2)
  {const p=ring.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x),r=Math.hypot(x,z),plump=1+(noise(Math.cos(a)*2.4+5,Math.sin(a)*2.4+2)-.5)*.3,k=(.475+(r-.475)*plump)/r
      p.setXYZ(i,x*k,p.getY(i)*plump*1.12+(noise(Math.cos(a)*1.5,Math.sin(a)*1.5+8)-.5)*.03,z*k)
    }
    ring.computeVertexNormals()
    // The seam of a torus: both ends face the same way.
    const m=ring.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
    for(let j=0;j<=14;j++){const s=j*73,e=s+72;v.fromBufferAttribute(m,s).add(w.fromBufferAttribute(m,e)).normalize();m.setXYZ(s,...v);m.setXYZ(e,...v)}
    for(let i=0;i<=72;i++){const s=i,e=14*73+i;v.fromBufferAttribute(m,s).add(w.fromBufferAttribute(m,e)).normalize();m.setXYZ(s,...v);m.setXYZ(e,...v)}
  }
  const brim=furry(ring,{hair:.075,cells:[210,44],layers:15});brim.position.y=.045;hat.add(brim)
  const ball=new T.SphereGeometry(.118,28,20),pompom=furry(ball,{hair:.098,cells:[11,11],layers:16,droop:.2,ball:true})
  const end=bones[BONES-1];pompom.position.set(.012,-.085,.004);end.add(pompom)
  // Fur does not cast a shadow of its own, so a plain shape inside it does.
  const dark=new T.MeshStandardMaterial({color:0xd9d2c8,roughness:1})
  for(const [g,on] of [[new T.TorusGeometry(.475,.125,10,48).rotateX(Math.PI/2),brim],[new T.SphereGeometry(.15,20,14),pompom]]){
    const m=new T.Mesh(g,dark);m.castShadow=true;m.material.colorWrite=false;m.material.depthWrite=false;on.add(m)
  }

  // ---- how it moves ----
  const s={x:0,z:0,vx:0,vz:0},trail=Array.from({length:BONES},()=>({x:0,z:0}))
  let was=null
  return {
    felt,hat,
    // Knocked by a finger.
    flick(way=1){s.vz+=way*9;s.vx-=3},
    // frost: with snow on its head the hat sits a little higher, on top of it.
    // size: how big the robot is, in real pixels. Small, a few layers of fur are plenty.
    update(dt,frost,still,size=900){
      const n=Math.round(size/62);brim.dense(n);pompom.dense(n+1)
      const deep=ease(0,1,frost)
      hat.position.set(X,y-.015+deep*.15,Z)
      if(still)return
      const r=body.rotation,p=body.position,now=[r.x,r.y,r.z,p.x,p.y]
      was||=now
      const v=now.map((n,i)=>clamp((n-was[i])/dt,-14,14));was=now
      // It lags behind, and hangs straight down whichever way the head is.
      s.vz+=((-r.z*.62-s.z)*62-s.vz*5.4-v[2]*9-v[3]*7+v[1]*3.2)*dt
      s.vx+=((-r.x*.5-s.x)*62-s.vx*5.4-v[0]*9+v[4]*5)*dt
      s.z=clamp(s.z+s.vz*dt,-.85,.85);s.x=clamp(s.x+s.vx*dt,-.75,.75)
      const k=1-Math.exp(-dt*17)
      let lead=s
      for(let i=1;i<BONES;i++){
        // Each part of the tail follows the one before it.
        const f=trail[i],share=[0,.05,.14,.26,.32,.3,.24][i]
        f.x+=(lead.x-f.x)*k;f.z+=(lead.z-f.z)*k;lead=f
        bones[i].rotation.set(f.x*share*1.25,0,f.z*share*1.25)
      }
    },
    get lively(){return Math.abs(s.vx)+Math.abs(s.vz)>.05}
  }
}
