// Winter on the robot. Snow lies where snow would lie: a thick pillow on its head with
// a rounded edge, a little on the antenna, on each ear and along the sill of the visor.
// Around that there is a dusting, ice creeps in from the edges of the glass, and its
// breath shows. One number, how long it has been out there, drives all of it.
import * as T from './vendor/three.module.min.js'
import {A,B,FRONT,BACK,N,M,VISOR,frontZ,normalAt} from './model.js'
import {NOISE,WATER} from './wet.js'
const TAU=Math.PI*2
const sat=v=>Math.max(0,Math.min(1,v)),mix=(a,b,k)=>a+(b-a)*k
const ease=(a,b,v)=>{const k=sat((v-a)/(b-a));return k*k*(3-2*k)}

// Smooth noise in space, the same every time.
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
export function noise(x,y,z=0){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=ease(0,1,x-i),v=ease(0,1,y-j),w=ease(0,1,z-k)
  const row=(b,c)=>mix(hash(i,b,c),hash(i+1,b,c),u),sheet=c=>mix(row(j,c),row(j+1,c),v)
  return mix(sheet(k),sheet(k+1),w)
}
export const cloud=(x,y,z=0)=>noise(x,y,z)*.6+noise(x*2.1+5,y*2.1,z)*.28+noise(x*4.3,y*4.3+9,z)*.12

// ---- the shapes ----
// A drift on any surface. point(s,a) finds a place on it and which way that faces, going
// outwards from the middle; rim(a) is where the snow ends. From there it rolls under.
function drift(point,rim,depth,lip,{around=96,rings=20,under=9,settle=.45}={}){
  const wide=around,rows=rings+1+under,full=new Float32Array(rows*wide*3),seat=new Float32Array(rows*wide*3),shade=new Float32Array(rows*wide)
  let ends=Array.from({length:around},(_,i)=>rim(i/around*TAU))
  for(let n=0;n<2;n++)ends=ends.map((e,i)=>(ends[(i+around-1)%around]+e*2+ends[(i+1)%around])/4)
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),run=new T.Vector3(),at=new T.Vector3()
  const put=(row,i,v,base,dark)=>{const k=row*wide+i;v.toArray(full,k*3);base.toArray(seat,k*3);shade[k]=dark}
  for(let i=0;i<around;i++){
    const a=i/around*TAU,end=ends[i],edge=point(end,a),r=lip(a,edge.p)
    const sunk=q=>q.p.clone().addScaledVector(q.n,-.035)
    for(let j=0;j<=rings;j++){
      const s=Math.sin(j/rings*Math.PI/2),q=j===rings?edge:point(end*s,a)
      dir.copy(q.n).lerp(up,settle*(1-s**4)).normalize()
      put(j,i,at.copy(q.p).addScaledVector(dir,mix(depth(q.p),r*2,s**3.2)),sunk(q),0)
    }
    run.copy(point(end*1.012,a).p).sub(point(end*.988,a).p).normalize()
    for(let j=1;j<=under;j++){
      const f=j/under*Math.PI*1.04,out=Math.sin(f)
      at.copy(edge.p).addScaledVector(edge.n,r*(1+Math.cos(f))).addScaledVector(run,r*1.1*out)
      at.y-=r*.3*out
      put(rings+j,i,at,sunk(edge),j/under)
    }
  }
  const index=[]
  for(let j=0;j<rows-1;j++)for(let i=0;i<wide;i++){
    const p=j*wide+i,q=j*wide+(i+1)%wide,u=p+wide,v=q+wide
    index.push(p,q,u,q,v,u)
  }
  return {full,seat,shade,index}
}
// Where on top of the shell something is, going out from the mast.
function crown(s,a){
  const z=s*Math.sin(a)*(Math.sin(a)>0?FRONT:BACK),x=s*Math.cos(a)*A
  const R=Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/(z>0?FRONT:BACK),M)),1/M)
  const y=B*Math.pow(Math.max(0,Math.pow(R,N)-Math.pow(Math.abs(x)/A,N)),1/N)
  return {p:new T.Vector3(x,y,z),n:normalAt(x,y,z)}
}
function head(){
  const edge=a=>{
    // It ends where the shell turns down, or just before the glass. Here and there it
    // has slipped a little and hangs over.
    const x=Math.cos(a),z=Math.sin(a),wander=cloud(x*2.6+3,z*2.6+7),slip=ease(.6,.74,noise(x*3.4+11,z*2.2+2.4))
    const steep=.5+.1*x*x+(wander-.5)*.62+(noise(x*8+2,z*8+5)-.5)*.16,gap=mix(.12+wander*.5,-.2,slip)
    let lo=.1,hi=.999
    for(let n=0;n<24;n++){
      const s=(lo+hi)/2,{p,n:face}=crown(s,a)
      const glass=p.z>0&&Math.pow(Math.abs(p.x)/(VISOR.a+.055),VISOR.n)+Math.pow(p.y/(VISOR.b+.055),VISOR.n)<1+gap
      if(face.y>steep&&!glass)lo=s;else hi=s
    }
    return lo
  }
  const deep=p=>{
    const mast=Math.hypot(p.x,p.z)
    return (.34*(1-.42*Math.pow(Math.abs(p.x)/A,2.6))*(1-.2*Math.pow(Math.abs(p.z)/BACK,2))+(cloud(p.x*2.2+4,p.z*2.4)-.5)*.24+(cloud(p.x*4.4+1,p.z*4.4+3)-.5)*.055)*(1-.42*(1-ease(.09,.34,mast)))
  }
  return drift(crown,edge,deep,(a,p)=>(.04+.06*noise(p.x*2.7+1,p.z*2.7+6)+.014*noise(p.x*9,p.z*9+4))*(1-.3*Math.pow(Math.abs(p.x)/A,3)),{around:260,rings:38,under:12})
}
const ear=side=>drift((s,a)=>{
  const R=.594,z=s*Math.sin(a)*.4,y=Math.sqrt(R*R-z*z)
  return {p:new T.Vector3(side*1.655+s*Math.cos(a)*.165,y,z),n:new T.Vector3(0,y/R,z/R)}
},a=>.86+.2*noise(Math.cos(a)*1.7+side*4,Math.sin(a)*1.7+3),p=>.105+.07*noise(p.x*5,p.z*5+side),()=>.034,{around:72,rings:14,under:8})
const ball=()=>drift((s,a)=>{
  const n=new T.Vector3(Math.sin(s)*Math.cos(a),Math.cos(s),Math.sin(s)*Math.sin(a))
  return {p:n.clone().multiplyScalar(.186).add(new T.Vector3(0,.508,0)),n}
},a=>1.02+.34*(noise(Math.cos(a)*1.9+8,Math.sin(a)*1.9+1)-.5),p=>.07+.03*noise(p.x*9,p.z*9),()=>.017,{around:56,rings:14,under:7,settle:.6})
// What has blown in at the bottom of the window, deepest in the corners.
function sill(){
  const wide=170,rows=9,full=new Float32Array(wide*rows*3),seat=new Float32Array(wide*rows*3),shade=new Float32Array(wide*rows),index=[]
  for(let i=0;i<wide;i++){
    const u=i/(wide-1)*2-1,x=u*1.2,y=-(VISOR.b-.008)*Math.pow(1-Math.pow(Math.abs(x)/VISOR.a,VISOR.n),1/VISOR.n),z=frontZ(x,y)-.028
    const high=(.012+.06*ease(.35,.75,cloud(x*2.7+2,1.5))+.13*ease(.5,1.05,Math.abs(x)))*ease(1,.9,Math.abs(u))
    for(let j=0;j<rows;j++){
      const f=j/(rows-1)*Math.PI,k=j*wide+i
      full.set([x,y+Math.sin(f)*high-.004,z-Math.cos(f)*.05],k*3);seat.set([x,y-.05,z-.05],k*3);shade[k]=j>rows-3?.5:0
    }
  }
  for(let j=0;j<rows-1;j++)for(let i=0;i<wide-1;i++){const p=j*wide+i;index.push(p,p+wide,p+1,p+1,p+wide,p+wide+1)}
  return {full,seat,shade,index}
}
export function pile(parts,material){
  const size=parts.reduce((n,p)=>n+p.shade.length,0),full=new Float32Array(size*3),seat=new Float32Array(size*3),shade=new Float32Array(size),index=[]
  let from=0
  for(const p of parts){
    full.set(p.full,from*3);seat.set(p.seat,from*3);shade.set(p.shade,from)
    for(const i of p.index)index.push(i+from)
    from+=p.shade.length
  }
  const g=new T.BufferGeometry()
  g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(full,3));g.computeVertexNormals()
  g.setAttribute('rest',new T.BufferAttribute(full,3));g.setAttribute('shade',new T.BufferAttribute(shade,1))
  g.setAttribute('position',new T.BufferAttribute(seat,3))
  g.morphAttributes.position=[new T.BufferAttribute(full,3)]
  const mesh=new T.Mesh(g,material)
  mesh.morphTargetInfluences=[0];mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false
  return mesh
}

// ---- how it looks ----
// Light goes into snow and comes out somewhere else. So its shaded side is blue rather
// than black, there are no hard edges in it, and single crystals catch the sun.
// slush: how far it has begun to thaw. It sinks in, goes glassy and darkens a little.
// crisp: how strongly the grains stand out, for snow that is seen small on white.
export function snowy(slush={value:0},crisp=0){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,envMapIntensity:.2})
  m.onBeforeCompile=s=>{
    s.uniforms.slush=slush
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float shade;varying vec3 vRest;varying float vShade;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;vShade=shade;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform mat3 normalMatrix;uniform float slush;varying vec3 vRest;varying float vShade;'+NOISE)
      .replace('#include <normal_fragment_maps>',`
        float fine=length(fwidth(vRest));
        vec3 a1=TURN*vRest,a2=TURN*a1,a3=TURN*a2;
        vec3 slope=rough(vRest*4.6).yzw*.26+rough(a1*11.).yzw*TURN*.24+rough(a2*27.).yzw*TURN*TURN*.26*smoothstep(.05,.015,fine)+rough(a3*61.).yzw*TURN*TURN*TURN*.3*smoothstep(.02,.006,fine);
        normal=normalize(normal-normalMatrix*slope*(${(.62-crisp*.2).toFixed(2)}-.36*slush));`)
      .replace('#include <opaque_fragment>',`
        vec3 facing=inverseTransformDirection(normal,viewMatrix),eye=normalize(vViewPosition);
        float open=facing.y*.5+.5+facing.x*-.06+facing.z*.05;
        vec3 snow=mix(vec3(.31,.37,.48),vec3(.6,.66,.77),smoothstep(.12,.56,open));
        snow=mix(snow,vec3(.95,.965,1.),smoothstep(.46,1.02,open));
        // Next to the shell some of its orange comes back up.
        snow=mix(snow,snow*vec3(.9,.66,.6)+vec3(.05,.01,0.),smoothstep(.45,1.,vShade)*.6);
        // Thawing, it soaks up its own water from below.
        float soaked=slush*smoothstep(1.05,.2,open+(rough(a1*3.).x-.5)*.5);
        snow=mix(snow,snow*vec3(.74,.82,.9),soaked*.75);
        outgoingLight=snow*${(.75+crisp*.03).toFixed(3)}+reflectedLight.directDiffuse*.46;${crisp?`
        // Little hollows between the lumps, and a blue foot where it meets the metal.
        outgoingLight*=1.-${crisp.toFixed(2)}*(.05*smoothstep(.62,.25,rough(a1*15.).x)+.07*smoothstep(.55,.2,rough(a2*42.).x));
        outgoingLight*=mix(vec3(1.),vec3(.8,.865,.95),smoothstep(.1,1.,vShade)*${crisp.toFixed(2)});`:''}
        outgoingLight+=pow(max(0.,dot(normal,normalize(eye+vec3(-.35,.75,.5)))),60.)*slush*.5;
        vec3 cell=floor(vRest*52.);float lot=hash1(cell+3.);
        vec3 facet=normalize(normal+(vec3(hash1(cell),hash1(cell+7.),hash1(cell+13.))-.5)*1.5);
        vec3 off=fract(vRest*52.)-.5;
        outgoingLight+=step(.72,lot)*smoothstep(.34,.12,length(off))*pow(max(0.,dot(facet,normalize(eye+vec3(-.35,.75,.5)))),90.)*1.1*smoothstep(.03,.01,fine);
        #include <opaque_fragment>`)
  }
  return m
}
// Water bends the light on top and leaves the colour below it a little deeper.
const GLOSS=`
  if(wet>.002){
    vec3 tilt=(posed*vec4(beads.xyz,0.)).xyz;
    #ifdef USE_CLEARCOAT
      clearcoatNormal=normalize(clearcoatNormal+tilt);
    #else
      normal=normalize(normal+tilt);
    #endif
  }`
const COAT=`
  #ifdef USE_CLEARCOAT
    material.clearcoat=mix(material.clearcoat,1.,max(beads.w,damp*.6));
    material.clearcoatRoughness=mix(material.clearcoatRoughness,.0525,max(beads.w,damp*.5));
  #endif`
// A dusting on whatever faces up, more of it the longer it has been out. And water.
function dust(material,shared){
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared)
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 upright;varying vec3 vPlace,vUpward;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPlace=(upright*modelMatrix*vec4(position,1.)).xyz;vUpward=mat3(upright)*mat3(modelMatrix)*normal;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float frost;uniform mat4 posed;varying vec3 vPlace,vUpward;'+NOISE+WATER)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        float dusting=0.;
        // Most of the shell never faces up enough for any of this.
        if(frost>.001&&normalize(vUpward).y>-.3+(1.-frost)*.8){
          float coarse=rough(vPlace*5.3).x*.6+rough(TURN*vPlace*14.).x*.4,grains=rough(TURN*TURN*vPlace*38.).x*.6+rough(TURN*vPlace*83.).x*.4;
          float lies=normalize(vUpward).y-.56+(coarse-.5)*.95-(1.-frost)*.8;
          dusting=smoothstep(-.05,.5,lies+(grains-.5)*.62)*.94;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95),dusting);
          roughnessFactor=mix(roughnessFactor,1.,dusting);metalnessFactor*=1.-dusting;
        }
        vec4 beads=vec4(0.);float damp=0.;
        if(wet>.002){
          float lit;
          beads=water(vPlace,normalize(vUpward),length(fwidth(vPlace))*.6,lit)*(1.-dusting);
          damp=smoothstep(0.,.35,wet)*(1.-dusting);
          diffuseColor.rgb*=(1.-.1*damp)*max(.45,1.+lit*(1.-dusting));
          #ifndef USE_CLEARCOAT
            roughnessFactor=mix(roughnessFactor,.08,max(beads.w,damp*.3));
          #endif
        }`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.97,.92)*glint*beads.w*.6;')
      .replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>'+GLOSS)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-dusting;\n#endif'+COAT)
  }
  material.needsUpdate=true
}
// Ice flowers: needles that start at the frame and branch at sixty degrees.
function flowers(){
  const S=1024,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S,S);g.lineCap='round';g.globalCompositeOperation='lighter'
  let seed=7
  const chance=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  function needle(x,y,a,long,depth){
    const steps=Math.max(3,Math.round(long/7)),bend=(chance()-.5)*.05
    for(let i=0;i<steps;i++){
      const k=1-i/steps,nx=x+Math.cos(a)*long/steps,ny=y+Math.sin(a)*long/steps
      g.strokeStyle='rgba(255,255,255,'+(.1+.5*k)*(depth?.5:.9)+')';g.lineWidth=(depth?.7:1.7)*k+.4
      g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke()
      x=nx;y=ny;a+=bend+(chance()-.5)*.05
      if(depth<2&&i>0&&chance()<.86)for(const side of [-1,1])needle(x,y,a+side*(1.0+chance()*.1),long*k*(depth?.3:.36)*(.6+chance()*.6),depth+1)
    }
  }
  const a=VISOR.a-.05,b=VISOR.b-.05
  for(let i=0;i<300;i++){
    const q=(i+chance())/300*TAU,cs=Math.cos(q),sn=Math.sin(q),r=1/Math.pow(Math.pow(Math.abs(cs)/a,VISOR.n)+Math.pow(Math.abs(sn)/b,VISOR.n),1/VISOR.n)
    const x=r*cs,y=r*sn,corner=ease(.62,1,Math.abs(x)/a)*ease(.55,1,Math.abs(y)/b)
    const u=(x*.36+.5)*S,v=(.5-y*.36)*S
    needle(u,v,Math.atan2(S/2-v,S/2-u)+(chance()-.5)*1.5,(14+70*chance()**2.2+170*corner*chance()**1.4)*(y>0?.75:1),0)
  }
  const t=new T.CanvasTexture(c);t.anisotropy=8
  return t
}
function icy(material,shared){
  const ice={value:flowers()}
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared,{ice})
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vIce;varying vec3 vPlace,vUpward;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIce=position.xy;vPlace=position;vUpward=normal;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float frost;uniform sampler2D ice;uniform mat4 posed;varying vec2 vIce;varying vec3 vPlace,vUpward;'+NOISE+WATER)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        vec4 beads=vec4(0.);float damp=0.,lit=0.;
        if(wet>.002){beads=water(vPlace,normalize(vUpward),length(fwidth(vPlace))*.6,lit);damp=smoothstep(0.,.35,wet);}`)
      .replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>'+GLOSS)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float frozen=0.;
        if(frost>.001){
          // Grows inwards from the frame.
          vec2 w=abs(vIce)/vec2(1.255,.86);float inward=1.-pow(pow(w.x,4.3)+pow(w.y,4.3),1./4.3);
          float needles=texture2D(ice,vIce*.36+.5).r;
          if(inward<.62){
          float mist=rough(vec3(vIce*3.1,1.)).x*.6+rough(vec3(vIce*8.3,4.)).x*.3+rough(vec3(vIce*46.,2.)).x*.1;
          float haze=pow(smoothstep(.34,-.04,inward+(mist-.5)*.2),2.2)*.5*frost;
          frozen=min(1.,haze+needles*smoothstep(0.,.1,frost*.62-inward)*.85);
          totalEmissiveRadiance+=vec3(.6,.69,.82)*frozen*.6;roughnessFactor=mix(roughnessFactor,.9,frozen);
          }
        }
        // On black there is only the light a drop gathers.
        beads*=1.-frozen;totalEmissiveRadiance+=vec3(.34,.4,.5)*max(0.,lit)*beads.w*.2+vec3(1.,.97,.92)*glint*beads.w*.42;`)
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-frozen*.8;\n#endif'+COAT)
  }
  material.needsUpdate=true
}

export function createFrost({body,antenna,beacon,glass,surfaces},wet){
  const shared={frost:{value:0},upright:{value:new T.Matrix4()}},rime={frost:{value:0}},slush={value:0},snow=snowy(slush)
  // What is on the ball has to swing along with it.
  const tip={value:new T.Matrix4()}
  for(const m of surfaces)dust(m,{...shared,...wet.shell,...(m===beacon?{upright:tip}:{})})
  icy(glass,{...rime,...wet.glass})
  const cap=pile([head(),ear(-1),ear(1),sill()],snow),bobble=pile([ball()],snow)
  body.add(cap);antenna.add(bobble)

  // ---- its breath ----
  const puff=document.createElement('canvas');puff.width=puff.height=128
  const g=puff.getContext('2d'),image=g.createImageData(128,128)
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const r=Math.hypot(x-64,y-64)/64,k=(y*128+x)*4
    image.data[k]=image.data[k+1]=image.data[k+2]=255
    image.data[k+3]=255*ease(1,.05,r+(cloud(x/21,y/21)-.5)*.75)*.8
  }
  g.putImageData(image,0,0)
  const map=new T.CanvasTexture(puff);map.colorSpace=T.SRGBColorSpace
  const EVERY=3.5,puffs=Array.from({length:5},(_,i)=>{
    const s=new T.Sprite(new T.SpriteMaterial({map,color:0xeef4ff,transparent:true,opacity:0,depthWrite:false}))
    s.center.set(.5,.5);s.renderOrder=5;s.lag=i*.13;s.side=(i%2?-1:1)*(.05+i*.02);s.turn=i*1.9
    body.add(s)
    return s
  })
  let warm=2
  return {
    // out: how long it has been out there. cold: how it feels. thaw: how long it has
    // been back in the warm. bare: how much of what was on the ball has been knocked off.
    // All from 0 to 1. The ice on the glass is the first to go.
    update(out,t,cold,still,thaw=0,bare=0){
      const depth=ease(0,1,out),on=depth>.004
      // Shown once while it is still dark, so that nothing has to be prepared later on.
      const first=warm>0&&warm--
      cap.visible=on||!!first;bobble.visible=on&&bare<.97||!!first
      cap.morphTargetInfluences[0]=depth;bobble.morphTargetInfluences[0]=depth*(1-bare)
      shared.frost.value=on?depth:0;rime.frost.value=ease(.28,1,out)*(1-ease(0,.8,thaw));slush.value=ease(0,1,thaw)
      if(on||wet.amount){body.updateMatrixWorld();shared.upright.value.copy(body.matrixWorld).invert();tip.value.copy(antenna.matrixWorld).invert()}
      for(const s of puffs){
        const a=(t-s.lag)%EVERY/1.9,k=1-(1-sat(a))**2.2
        s.visible=!!first||!still&&cold>.35&&a>0&&a<1
        if(!s.visible)continue
        s.position.set(.02+k*.62+s.side*k,-.24+k*.2+s.side*k*1.6,1.12+k*.5)
        s.scale.setScalar(.12+k*(.62+s.lag*.4))
        s.material.rotation=s.turn+k*.7
        s.material.opacity=first?0:.34*cold*ease(0,.14,a)*(1-ease(.35,1,a))
      }
    }
  }
}
