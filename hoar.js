// Snow on the medals. It lies along the rail and over the ribbons, in a cap on every rim,
// and as powder on whatever is struck into the face and looks up. A few flakes still come
// down. Turning a medal throws its snow off, and it slowly settles again.
import * as T from './vendor/three.module.min.js'
import {snowy,pile,noise,cloud} from './frost.js'
import {NOISE} from './wet.js'
const TAU=Math.PI*2
const ease=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k)}

// A ridge of snow. place(u) says where it lies and which way it is piled, with u from
// 0 to 1 along it; every cross section goes from the back over the top to the front.
function ridge(along,across,place){
  const full=new Float32Array(along*across*3),seat=new Float32Array(along*across*3),shade=new Float32Array(along*across),index=[]
  for(let i=0;i<along;i++){
    const at=place(i/(along-1))
    for(let j=0;j<across;j++){
      const k=j*along+i,{p,s,d=0}=at(j/(across-1)*Math.PI)
      full.set(p,k*3);seat.set(s,k*3);shade[k]=d
    }
  }
  for(let j=0;j<across-1;j++)for(let i=0;i<along-1;i++){const p=j*along+i;index.push(p,p+along,p+1,p+1,p+along,p+along+1)}
  return {full,seat,shade,index}
}

// On the rim of a medal, in radii. Highest near the top, gone where the rim turns down.
function crest(seed){
  // No two alike: the wind has pushed each a little further to one side.
  const lean=(noise(seed,12.5)-.5)*.75,from=-.86-.24*noise(seed,3)+lean,to=.84+.26*noise(seed,8)+lean
  return ridge(190,19,u=>{
    const a=from+(to-from)*u,x=Math.sin(a),y=Math.cos(a),end=ease(0,.2,u)*ease(1,.8,u)
    const high=(.028+.082*ease(1.1,.1,Math.abs(a-lean*.6))+.11*(cloud(x*3.1+seed,2.4)-.45)+.045*(noise(x*10+seed,5)-.5))*end
    // Here and there it has slid forwards and hangs over the edge.
    const over=(.012+.085*ease(.45,.8,noise(x*3.4+seed*2,7))+.022*(noise(x*17+seed,9)-.4))*end
    return f=>{
      const lump=1+.34*(noise(x*7.5+seed,f*1.7,y*7.5)-.5)+.12*(noise(x*21+seed,f*4.3,y*21)-.5)
      const up=Math.sin(f)**.72*high*lump,front=ease(1.7,Math.PI,f),r=.992-.012*Math.abs(Math.cos(f)),z=-Math.cos(f)*(.108+.045*end*lump)
      // Piled straight up rather than outwards.
      return {p:[x*r+x*up*.35,y*r+up*(.65+.35*y)-over*front,z+.02*Math.sin(f)*end],s:[x*.97,y*.97,z*.8],d:Math.max(0,(f-2.3)/.84)}
    }
  })
}
// On the clasp, in front of the ribbon.
const ledge=seed=>ridge(46,8,u=>{
  const x=(u*2-1)*.345,end=ease(0,.13,u)*ease(1,.87,u),high=(.018+.04*cloud(x*7+seed,1.7))*end
  return f=>({p:[x,.047+Math.sin(f)*high,.022-Math.cos(f)*.04],s:[x,.03,.022-Math.cos(f)*.03],d:f>2.4?.5:0})
})

export function createHoar(scene,hung){
  const snow=snowy(undefined,1)
  let rail=null
  const caps=hung.map((m,i)=>{
    const cap=pile([crest(i*3.7+1.3)],snow),strip=pile([ledge(i*5.1+2)],snow)
    m.body.add(cap);m.clasp.add(strip)
    cap.receiveShadow=strip.receiveShadow=strip.castShadow=false
    return {cap,strip,cover:{value:1},melt:1}
  })
  // Powder: on the struck face it lies on every edge that looks up.
  hung.forEach((m,i)=>{
    const {cover}=caps[i]
    for(const [material,struck] of m.surfaces){
      material.onBeforeCompile=s=>{
        s.uniforms.cover=cover
        s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSpot;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position;')
        s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float cover;varying vec3 vSpot;'+NOISE)
          .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
            float powder=0.;
            if(cover>.01){
              vec3 spot=vSpot+${(i*7.3).toFixed(1)};
              float up=inverseTransformDirection(normal,viewMatrix).y${struck?'-inverseTransformDirection(nonPerturbedNormal,viewMatrix).y*.62':''},drifts=rough(spot*2.6).x,grains=rough(TURN*spot*31.).x*.6+rough(spot*74.).x*.4;
              ${struck?'float reach=mix(.3,.1,smoothstep(-.3,.95,vSpot.y))+(drifts-.5)*.3+.34*smoothstep(.6,.56,length(vSpot.xy));':'float reach=.5+(drifts-.5)*.5;'}
              powder=smoothstep(reach,reach+.24,up+(grains-.5)*.36)*smoothstep(0.,.6,cover)*${struck?'.92':'.95'};
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.87,.94),powder);
              roughnessFactor=mix(roughnessFactor,1.,powder);metalnessFactor*=1.-powder;
              normal=normalize(mix(normal,nonPerturbedNormal,powder*.55));
            }`)
          .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-powder;\n#endif')
      }
      material.needsUpdate=true
    }
  })

  // ---- in the air ----
  // The flakes only show against the medals; over the paper they are as white as it is.
  const FLAKES=innerWidth<800?160:340,BITS=360
  const cloudOf=(count,vertex,uniforms)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
    g.setAttribute('s',new T.BufferAttribute(Float32Array.from({length:count*4},Math.random),4))
    const points=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,vertexShader:vertex,fragmentShader:`
      varying float a,solid;
      void main(){
        vec2 q=(gl_PointCoord-.5)*2.;float d=length(q);
        vec3 c=mix(vec3(.985,.99,1.),mix(vec3(.985,.99,1.),vec3(.66,.73,.83),smoothstep(-.5,.9,q.y+q.x*.3)),solid);
        gl_FragColor=vec4(c,a*smoothstep(1.,mix(.35,.8,solid),d));
      }`}))
    points.frustumCulled=false;scene.add(points)
    return points
  }
  const air={t:{value:0},view:{value:new T.Vector3(1,1,1)}}
  const flakes=cloudOf(FLAKES,`
    attribute vec4 s;uniform float t;uniform vec3 view;varying float a,solid;
    void main(){
      float near=s.z,y=fract(s.y+t*mix(.028,.07,near)*(.8+s.w*.4));
      vec2 p=vec2(fract(s.x+sin(t*.31+s.w*30.)*.012+sin(t*.13+y*5.+s.w*9.)*.02+t*.006),y*.64);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x*view.x,-p.y*view.y,mix(-30.,60.,s.w),1.);
      gl_PointSize=mix(2.2,6.2,near*near)*view.z*view.y/900.;a=.92*smoothstep(0.,.05,y)*smoothstep(1.,.9,y);solid=0.;
    }`,air)
  // What a medal throws off: crumbs from its cap that fall apart on the way down.
  const thrown={now:{value:0},size:{value:1},from:{value:hung.map(()=>new T.Vector4(0,0,1,-9))}}
  const bits=cloudOf(BITS,`
    attribute vec4 s;uniform float now,size;uniform vec4 from[${hung.length}];varying float a,solid;
    void main(){
      int i=int(mod(float(gl_VertexID),${hung.length}.));
      vec4 o=from[i];float t=now-o.w-s.w*.16,R=o.z;
      if(t<0.||t>1.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      float b=(s.x-.5)*2.1,drag=(1.-exp(-t*2.4))/2.4,big=s.y*s.y;
      vec2 p=vec2(sin(b),cos(b)*.98+.05)*R,v=vec2(sin(b)*1.9+(s.z-.5)*2.2,.9+s.w*1.7)*R;
      p+=v*drag+vec2(0.,-3.7*R*t*t*mix(.62,1.,big));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(o.x+p.x,o.y+p.y,(s.z-.2)*R*(.4+t),1.);
      gl_PointSize=mix(2.,9.5,big*s.z)*size*(1.-t*.3)*R/98.;a=smoothstep(1.5,.75,t)*.96;solid=smoothstep(.1,.5,big);
    }`,thrown)
  let laid=''
  return {
    // Along the rail, over the ribbons and in between, with bare metal here and there.
    lay(W,H,y,r,ratio){
      air.view.value.set(W,H,ratio);thrown.size.value=ratio
      const key=[W,H,y,r].join()
      if(key===laid)return
      laid=key
      if(rail){scene.remove(rail);rail.geometry.dispose()}
      const unit=hung[0].R,n=Math.min(1400,Math.round(W/2.2))
      rail=pile([ridge(n,12,u=>{
        const x=(u*1.02-.01)*W,q=x/unit
        // On a ribbon there is more of it, and it lies a little higher.
        let strap=0
        for(const m of hung)strap=Math.max(strap,ease(.31,.2,Math.abs(x-m.x)/m.R))
        const lies=Math.max(strap*.96,ease(.45,.62,cloud(q*.55+3,1.2)+.1*(noise(q*5,4)-.5)))
        const high=lies*r*(.18+1.05*cloud(q*1.3+9,6)+.3*(noise(q*6.3,2)-.5)+strap*.5),base=r*(1+.14*strap)
        const wide=(.3+.6*lies+.25*noise(q*3.1,8))*(lies?1:0),hang=lies*r*.6*ease(.55,.9,noise(q*2.3+4,3))
        return f=>{
          const a=-Math.cos(f)*wide,c=Math.sin(f)**.6*(1+.2*(noise(q*9,f*2)-.5)),front=ease(1.8,Math.PI,f)
          return {p:[x,-y+Math.cos(a)*base+c*high-front*hang,Math.sin(a)*base*(1+.22*lies)+front*hang*.12],s:[x,-y+Math.cos(a)*r*.8,Math.sin(a)*r*.8],d:f>2.4?.6:0}
        }
      })],snow)
      // The pattern of the snow is measured in radii of a medal.
      const g=rail.geometry
      g.setAttribute('rest',new T.BufferAttribute(g.attributes.rest.array.map(v=>v/unit),3))
      rail.morphTargetInfluences[0]=1
      scene.add(rail)
    },
    // Off it comes, if there is any.
    toss(i,t){
      const m=hung[i],c=caps[i]
      const any=c.cover.value>.25
      if(any)thrown.from.value[i].set(m.body.position.x,m.body.position.y,m.R,t)
      c.melt=0
      return any
    },
    update(dt,t,still){
      air.t.value=still?0:t%4000;thrown.now.value=t
      flakes.visible=!still;bits.visible=thrown.from.value.some(o=>t-o.w<1.8)
      caps.forEach(c=>{
        // Gone in a moment, back in a quarter of a minute.
        c.melt=still?1:Math.min(1,c.melt+dt/15)
        const want=ease(.12,1,c.melt)
        c.cover.value+=(want-c.cover.value)*(want<c.cover.value?1-Math.exp(-dt*16):1-Math.exp(-dt*3))
        c.cap.morphTargetInfluences[0]=c.strip.morphTargetInfluences[0]=c.cover.value
        c.cap.visible=c.strip.visible=c.cover.value>.02
      })
    }
  }
}
