// Four struck medals on a rail. The buttons in the page decide where they hang;
// this file makes them, swings them and lets them be flicked.
import * as T from './vendor/three.module.min.js'
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js'
import {theatre,drawing,carve,later,reduced} from './kit.js'
import {createHoar} from './hoar.js'
import {around,reverse} from './engrave.js'
import {play} from './sound.js'

const section=document.querySelector('.wins'),stage=document.querySelector('#stage')
const buttons=[...section.querySelectorAll('.prize')]
const INK='#141313',CREAM='#efe7d8',ORANGE='#f4430c'
const GOLD={metal:'#f3b54a',deep:'#b67a22',shine:'#ffe0a0'},SILVER={metal:'#d9dce1',deep:'#8d9198',shine:'#ffffff'},BRONZE={metal:'#c9804e',deep:'#8a4c29',shine:'#ffbf94'}
const looks=[
  {...GOLD,enamel:['#ff4d10','#c42a00'],ribbon:ORANGE,stripe:CREAM},
  {...GOLD,enamel:['#2b2a2a','#080808'],ribbon:INK,stripe:ORANGE},
  {...SILVER,enamel:['#ff4d10','#c42a00'],ribbon:CREAM,stripe:INK},
  {...BRONZE,enamel:['#2b2a2a','#080808'],ribbon:ORANGE,stripe:INK}
]
const words={'1st':'FIRST','2nd':'SECOND','3rd':'THIRD'}
const TAU=Math.PI*2

// Everything struck into the face. The same drawing is made three times: once for
// height, once for colour, and once for how each part is finished.
function strike(g,size,award,tone){
  const [org,rank,year]=award,c=size/2,R=c/.93
  const disc=(r,style)=>{g.fillStyle=style;g.beginPath();g.arc(c,c,r*R,0,TAU);g.fill()}
  const ring=(r,w,style)=>{g.strokeStyle=style;g.lineWidth=w*R;g.beginPath();g.arc(c,c,r*R,0,TAU);g.stroke()}
  disc(1.1,tone.band)
  // Fine rays, cut on a lathe.
  if(tone.ray){g.strokeStyle=tone.ray;g.lineWidth=.0035*R;g.beginPath();for(let i=0;i<360;i++){const a=i/360*TAU;g.moveTo(c+Math.cos(a)*.6*R,c+Math.sin(a)*.6*R);g.lineTo(c+Math.cos(a)*.9*R,c+Math.sin(a)*.9*R)}g.stroke()}
  ring(.915,.05,tone.rim)
  // A row of beads.
  g.fillStyle=tone.raised
  for(let i=0;i<108;i++){const a=i/108*TAU;g.beginPath();g.arc(c+Math.cos(a)*.868*R,c+Math.sin(a)*.868*R,.0145*R,0,TAU);g.fill()}
  disc(.625,tone.rim);disc(.572,tone.field)
  tone.turned?.(g,c,R)
  g.fillStyle=tone.raised;g.textAlign='center';g.textBaseline='middle'
  const set=(text,middle,flip,px)=>around(g,c,R,text,middle,flip,px)
  const top=set(org.toUpperCase(),-Math.PI/2,false,org.length>13?.128:.152)
  const low=set(words[rank]+' '+year,Math.PI/2,true,.132)
  // Laurel in the space that is left on either side.
  for(const side of [-1,1]){
    const from=Math.PI/2-low/2-.13,to=-(Math.PI/2-top/2)+.13,n=Math.max(2,Math.floor((from-to)/.135))
    g.lineWidth=.011*R;g.strokeStyle=tone.raised
    g.beginPath()
    for(let i=0;i<=20;i++){const a=from+(to-from)*i/20;g.lineTo(c+side*Math.cos(a)*.742*R,c+Math.sin(a)*.742*R)}
    g.stroke()
    for(let i=0;i<n;i++)for(const lean of [-1,1]){
      const a=from+(to-from)*(i+.5)/n,x=c+side*Math.cos(a)*.742*R,y=c+Math.sin(a)*.742*R
      g.save();g.translate(x,y);g.scale(side,1);g.rotate(a-Math.PI/2+lean*.62)
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.052*R,-.03*R,.108*R,0);g.quadraticCurveTo(.052*R,.03*R,0,0);g.fill()
      g.restore()
    }
  }
  // The placing, digit and suffix centred together inside the enamel.
  const face=px=>{g.font='italic 700 '+px*R+'px Georgia,serif'}
  face(1);const digit=g.measureText(rank[0]).width
  face(.36);const suffix=g.measureText(rank.slice(1)).width
  const k=Math.min(1,.84*R/(digit+suffix)),left=c-(digit+suffix)*k/2-.02*R
  g.textAlign='left';g.textBaseline='alphabetic'
  face(k);g.fillText(rank[0],left,c+(rank==='3rd'?.2:.31)*R*k)
  face(.36*k);g.fillText(rank.slice(1),left+digit*k*.98,c-.1*R*k)
}
// Engine turning: rosettes cut into the metal, seen through the enamel.
const rosette=(style,width)=>(g,c,R)=>{
  g.save();g.beginPath();g.arc(c,c,.572*R,0,TAU);g.clip();g.strokeStyle=style;g.lineWidth=width*R
  for(let j=0;j<34;j++){
    g.beginPath()
    for(let i=0;i<=360;i++){const a=i/360*TAU,r=(.03+j*.0172+.013*Math.sin(a*18+j*.62))*R;g.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}
    g.stroke()
  }
  g.restore()
}

function medal(award,look,renderer,i){
  const group=new T.Group()
  const {normal,crevice}=carve(renderer,1024,(g,s)=>strike(g,s,award,{band:'#4a4a4a',ray:'#555',rim:'#a4a4a4',raised:'#e6e6e6',field:'#3a3a3a'}),{depth:1.55,shade:.62})
  const map=drawing(1024,1024,(g,s)=>{
    const c=s/2,R=c/.93,glow=g.createRadialGradient(c,c-.16*R,0,c,c,.6*R)
    glow.addColorStop(0,look.enamel[0]);glow.addColorStop(1,look.enamel[1])
    strike(g,s,award,{band:look.deep,ray:look.metal+'38',rim:look.metal,raised:look.shine,field:glow,turned:rosette('#ffffff17',.0052)})
  })
  // red: glassy coat, green: roughness, blue: metalness
  const finish=drawing(1024,1024,(g,s)=>strike(g,s,award,{band:'rgb(0,112,255)',ray:'rgb(0,74,255)',rim:'rgb(0,40,255)',raised:'rgb(0,36,255)',field:'rgb(255,112,0)'}),false)
  const struck=new T.MeshPhysicalMaterial({map,normalMap:normal,normalScale:new T.Vector2(1,1),aoMap:crevice,aoMapIntensity:1,roughnessMap:finish,metalnessMap:finish,roughness:1,metalness:1,clearcoat:1,clearcoatMap:finish,clearcoatRoughness:.04})
  const metal=new T.MeshStandardMaterial({color:look.metal,metalness:1,roughness:.16})
  // The back: nothing but metal, frosted where it is low and polished where it is high.
  const px=innerWidth<800?512:1024,back=carve(renderer,px,(g,s)=>reverse(g,s,i,award,h=>{const v=38+h*196|0;return `rgb(${v},${v},${v})`},true),{depth:1.7*px/1024,shade:.7})
  // Darkened where it is low, as if it had been handled for years, and bright where it is high.
  const dark=new T.Color(look.deep).multiplyScalar(.3),deep=new T.Color(look.deep).multiplyScalar(.82),plain=new T.Color(look.metal),shine=new T.Color(look.shine),tone=new T.Color()
  const patina=h=>'#'+(h<.12?tone.copy(dark).lerp(deep,Math.max(0,h)/.12):h<.6?tone.copy(deep).lerp(plain,(h-.12)/.48):tone.copy(plain).lerp(shine,Math.min(1,(h-.6)/.35))).getHexString()
  const aged=drawing(px,px,(g,s)=>reverse(g,s,i,award,patina,false))
  const polish=drawing(px,px,(g,s)=>reverse(g,s,i,award,h=>`rgb(0,${(.47-.34*Math.min(1,h*1.25))*255|0},255)`),false)
  const cut=new T.MeshStandardMaterial({map:aged,metalness:1,roughness:1,roughnessMap:polish,normalMap:back.normal,aoMap:back.crevice,aoMapIntensity:1})
  // A stepped rim with a milled edge, like a coin.
  const t=.1,profile=[[.905,t*.72],[.915,t*.86],[.93,t*.94],[.944,t*1.16],[.958,t*1.24],[.975,t*1.18],[.99,t*.94],[1,t*.68],[1,0]]
  const geometry=new T.LatheGeometry([...profile,...profile.slice(0,-1).reverse().map(([x,y])=>[x,-y])].reverse().map(p=>new T.Vector2(...p)),540),p=geometry.attributes.position
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);if(Math.hypot(x,z)>.996){const f=1-.0075*(.5+.5*Math.cos(Math.atan2(z,x)*135));p.setX(i,x*f);p.setZ(i,z*f)}}
  geometry.computeVertexNormals()
  const edge=new T.Mesh(geometry,metal)
  edge.rotation.x=Math.PI/2
  group.add(edge)
  // Very slightly domed, so the light rolls across it instead of filling it.
  const o=new T.Vector3(),field=new T.RingGeometry(.0001,.932,128,10),q=field.attributes.position,w=field.attributes.normal
  for(let i=0;i<q.count;i++){o.set(q.getX(i)*.3,q.getY(i)*.3,1).normalize();w.setXYZ(i,...o)}
  for(const side of [1,-1]){
    const face=new T.Mesh(field,side>0?struck:cut)
    face.position.z=side*t*.8
    if(side<0)face.rotation.y=Math.PI
    group.add(face)
  }
  const lug=new T.Mesh(new RoundedBoxGeometry(.22,.17,.13,6,.05),metal)
  lug.position.y=1.04
  const eye=new T.Mesh(new T.TorusGeometry(.128,.028,24,72),metal)
  eye.position.y=1.185
  group.add(lug,eye)
  // The detailed faces throw no shadow. A plain disc hidden between them does it instead.
  const core=new T.Mesh(new T.CircleGeometry(.94,48),new T.MeshBasicMaterial({side:T.DoubleSide}))
  group.add(core)
  for(const o of [edge,lug,eye,core])o.castShadow=true
  return {group,cut,surfaces:[[struck,true],[cut,true],[metal,false]]}
}

// Grosgrain: fine cross ribs, a stitched edge, and stripes woven in.
function ribbon(look){
  const map=drawing(512,256,(g,w,h)=>{
    g.fillStyle=look.ribbon;g.fillRect(0,0,w,h)
    g.fillStyle=look.stripe;g.fillRect(w*.4,0,w*.2,h);g.fillRect(w*.085,0,w*.035,h);g.fillRect(w*.88,0,w*.035,h)
    for(let y=0;y<h;y+=8){
      const r=g.createLinearGradient(0,y,0,y+8)
      r.addColorStop(0,'#0000004d');r.addColorStop(.35,'#ffffff14');r.addColorStop(.6,'#ffffff0d');r.addColorStop(1,'#00000040')
      g.fillStyle=r;g.fillRect(0,y,w,8)
    }
    for(let i=0;i<5200;i++){g.fillStyle=i%2?'#ffffff0f':'#00000014';g.fillRect(Math.random()*w,Math.floor(Math.random()*h/8)*8+1+Math.random()*4,2+Math.random()*7,1)}
    const side=g.createLinearGradient(0,0,w,0)
    side.addColorStop(0,'#00000052');side.addColorStop(.035,'#0000');side.addColorStop(.965,'#0000');side.addColorStop(1,'#00000052')
    g.fillStyle=side;g.fillRect(0,0,w,h)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const rows=44,cols=9,geometry=new T.PlaneGeometry(1,1,cols-1,rows-1)
  const material=new T.MeshPhysicalMaterial({map,roughness:.82,specularIntensity:.5,sheen:.35,sheenRoughness:.4,sheenColor:new T.Color(look.ribbon).lerp(new T.Color('#fff'),.35),side:T.DoubleSide,envMapIntensity:.8})
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=true;mesh.frustumCulled=false
  return {mesh,geometry,rows,cols}
}

// What the back of a medal shows of the robot: a small bent picture of it, tinted by the
// metal and broken up by whatever is cut into it.
function mirror(cut){
  const twin={on:{value:0},at:{value:new T.Vector3(0,0,.3)},tilt:{value:0},open:{value:1}},snowed=cut.onBeforeCompile
  cut.onBeforeCompile=(s,renderer)=>{
    snowed(s,renderer)
    Object.assign(s.uniforms,{twinOn:twin.on,twinAt:twin.at,twinTilt:twin.tilt,twinOpen:twin.open})
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform float twinOn,twinTilt,twinOpen;uniform vec3 twinAt;
      float slab(vec2 q,vec2 half_,float r){vec2 d=abs(q)-half_+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}`)
      .replace('#include <opaque_fragment>',`
        if(twinOn>.004){
          // Which way the light that reaches the eye from here has come.
          vec3 way=reflect(-normalize(vViewPosition),normalize(mix(nonPerturbedNormal,normal,.1)));
          vec2 q=(way.xy/max(.2,way.z)-twinAt.xy)/twinAt.z;
          float cs=cos(twinTilt),sn=sin(twinTilt);q=vec2(cs*q.x+sn*q.y,cs*q.y-sn*q.x);
          float soft=.045+roughnessFactor*.12;
          float shell=smoothstep(soft,-soft,slab(q,vec2(1.,.76),.42)),pane=smoothstep(soft,-soft,slab(q,vec2(.8,.56),.3));
          float ears=smoothstep(soft,-soft,slab(q,vec2(1.17,.36),.12)),ball=smoothstep(soft,-soft,length(q-vec2(0.,1.13))-.12),mast=smoothstep(soft,-soft,slab(q-vec2(0.,.88),vec2(.035,.2),.02));
          vec2 e=vec2(abs(q.x)-.36,q.y-.03);float eyes=smoothstep(soft,-soft*.4,slab(e,vec2(.13,.27*twinOpen+.02),.12));
          vec3 lit=vec3(1.,.21,.03)*(.62+.5*smoothstep(-.8,.8,q.y));
          vec3 seen=mix(lit,vec3(.012),pane);seen=mix(seen,vec3(1.5,1.35,1.05),eyes*pane);
          float cover_=max(max(shell,ears*.9),max(ball,mast*.7))*twinOn*(1.-powder)*mix(.9,.66,smoothstep(.12,.5,roughnessFactor));
          vec3 tint=diffuseColor.rgb/max(.001,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
          outgoingLight=mix(outgoingLight,seen*mix(vec3(1.),tint,.5)+outgoingLight*.16,cover_);
        }
        #include <opaque_fragment>`)
  }
  cut.needsUpdate=true
  return twin
}

function open(){
  const canvas=section.querySelector('.props')
  let view
  try{view=theatre(canvas,{ratio:2,crop:.64,light:{front:2.1}})}catch{document.body.classList.add('flat');return}
  const {scene,renderer}=view
  renderer.shadowMap.type=T.VSMShadowMap
  renderer.toneMapping=T.NeutralToneMapping
  const key=new T.DirectionalLight(0xfff6ea,1.7)
  // It is so soft that a quarter of the pixels and half of the samples look the same.
  key.castShadow=true;key.shadow.mapSize.set(1024,512);key.shadow.radius=5;key.shadow.blurSamples=9
  scene.add(key,key.target)
  const wall=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({color:0x4a2c17,opacity:.2}))
  wall.receiveShadow=true
  scene.add(wall)
  const steel=new T.MeshStandardMaterial({color:0xcfccc8,metalness:1,roughness:.19})
  const rail=new T.Mesh(new T.CylinderGeometry(1,1,1,40),steel)
  rail.rotation.z=Math.PI/2;rail.castShadow=true
  scene.add(rail)
  const clasps=new T.MeshStandardMaterial({color:0xd6d2cc,metalness:1,roughness:.22})
  const hung=AWARDS.map((award,i)=>{
    const strap=ribbon(looks[i]),{group:body,surfaces,cut}=medal(award,looks[i],renderer,i)
    const clasp=new T.Mesh(new RoundedBoxGeometry(.74,.1,.12,5,.045),clasps)
    clasp.castShadow=true
    scene.add(strap.mesh,body,clasp)
    return {strap,body,clasp,surfaces,cut,x:0,y:0,R:1,L:1,swing:0,sv:0,lean:0,lv:0,push:0,pv:0,yaw:0,yv:0,goal:0,rate:3.1+i*.17,out:1,ov:0,full:1,way:i%2?-1:1,turned:false,away:true}
  })
  // The shade on the wall is soft and moves slowly, so it need not be new on every frame.
  let beat=0
  const hoar=createHoar(scene,hung),twins=hung.map(m=>mirror(m.cut))
  let railY=0,railR=6,chosen=0
  view.resize=()=>{
    const {W,H}=view,box=canvas.getBoundingClientRect()
    railY=section.querySelector('.rail').offsetTop
    railR=Math.max(3.5,Math.min(W,H*1.5)*.0052)
    rail.scale.set(railR,W*1.2,railR);rail.position.set(W/2,-railY,0)
    wall.scale.set(W*1.6,H*1.6,1);wall.position.set(W/2,-H/2,-Math.min(40,view.narrow?W*.06:40))
    key.position.set(W*.5-H*.34,H*.42,H*1.05);key.target.position.set(W/2,-H/2,0)
    const c=key.shadow.camera
    c.left=-W*.62;c.right=W*.62;c.top=H*.75;c.bottom=-H*.75;c.near=H*.1;c.far=H*3;c.updateProjectionMatrix()
    hung.forEach((m,i)=>{
      const r=buttons[i].querySelector('.disc').getBoundingClientRect()
      m.R=r.width/2;m.x=r.left+r.width/2-box.left;m.y=r.top+r.height/2-box.top
      m.full=m.y-railY-m.R*1.34
      // The weave keeps its size where the ribbon turns over the rail.
      const {geometry,rows,cols}=m.strap,uv=geometry.attributes.uv,arc=Math.PI*railR*1.12,over=8
      for(let j=0;j<rows;j++){
        const s=j<over?arc*j/(over-1):arc+m.full*(j-over+1)/(rows-over)
        for(let k=0;k<cols;k++)uv.setY(j*cols+k,1-s/(arc+m.full))
      }
      uv.needsUpdate=true
    })
    hoar.lay(W,H,railY,railR,renderer.getPixelRatio())
  }
  function weave(m){
    const {geometry,rows,cols}=m.strap,p=geometry.attributes.position,half=m.R*.3
    m.L=m.full*m.out
    const turns=m.L/(m.R*.6)*2.05
    m.strap.mesh.material.map.repeat.y=turns
    const bend=m.swing-(m.lean-m.swing)*.55
    const ex=Math.sin(m.swing)*m.L,ey=-Math.cos(m.swing)*m.L,ez=Math.sin(m.push)*m.L
    const mx=Math.sin(bend)*m.L*.5,my=-Math.cos(bend)*m.L*.5
    const over=8
    for(let j=0;j<rows;j++){
      let x,y,z,turn=0
      if(j<over){const a=Math.PI*(1-j/(over-1));x=0;y=Math.sin(a)*railR*1.12;z=Math.cos(a)*railR*1.12}
      else{
        const s=(j-over+1)/(rows-over),q=1-s
        x=2*q*s*mx+s*s*ex;y=2*q*s*my+s*s*ey;z=railR*1.12*q*q+s*s*ez
        turn=Math.max(-.5,Math.min(.5,m.yaw-m.goal))*.3*s*s
      }
      for(let i=0;i<cols;i++){
        const u=i/(cols-1)*2-1,cup=(1-u*u)*half*.07
        p.setXYZ(j*cols+i,m.x+x+u*half*Math.cos(turn),-railY+y,z+cup+u*half*Math.sin(turn))
      }
    }
    p.needsUpdate=true
    geometry.computeVertexNormals()
    m.clasp.position.set(m.x+ex,-railY+ey-m.R*.02,ez);m.clasp.rotation.z=m.lean*.6+m.swing*.4;m.clasp.scale.setScalar(m.R)
    m.body.scale.setScalar(m.R)
    m.body.rotation.set(-m.push*.9,m.yaw,m.lean,'ZXY')
    // Tipped towards you, it still has to hang from its clasp.
    const tip=m.push*.9,drop=m.R*1.32*Math.cos(tip)
    m.body.position.set(m.x+ex+Math.sin(m.lean)*drop,-railY+ey-Math.cos(m.lean)*drop,ez+Math.sin(tip)*m.R*1.32)
  }
  // Always on round the same way.
  const turn=m=>{m.turned=!m.turned;m.goal+=Math.PI*m.way;stage.flipped=hung.findIndex(o=>o.turned)}
  let lowered=null,lastTop=null,hx=0,over=-1
  // While the robot is in front of them they are not drawn at all.
  view.covered=()=>stage.choreography?.stack>=1
  addEventListener('scroll',()=>view.wake(),{passive:true})
  view.frame=(dt,t)=>{
    const fresh=quality.pick(4,2,1)
    renderer.shadowMap.autoUpdate=fresh===1
    if(fresh>1&&beat++%fresh===0)renderer.shadowMap.needsUpdate=true
    const box=canvas.getBoundingClientRect(),scroll=lastTop===null?0:box.top-lastTop
    lastTop=box.top
    const steps=2,h=dt/steps
    // The medals wait close to the rail, and are let down as the page comes up.
    if(box.top>view.H*.96)lowered=null
    else if(lowered===null&&box.top<view.H*.62)lowered=t
    else if(lowered===null&&box.bottom<view.H)lowered=-9
    hung.forEach((m,i)=>{
      // They wait with their backs to you, and turn round as they are let down.
      m.away=lowered===null||t-lowered<=i*.085
      if(m.away&&m.turned)turn(m)
      // The page is what they hang from: scrolling it sets them moving.
      m.pv+=Math.max(-40,Math.min(40,scroll))*.0026
      m.sv+=Math.max(-40,Math.min(40,scroll))*.00025*(1+(i%2)*.25)
      if(!reduced.matches)for(let k=0;k<steps;k++){
        m.sv+=(-Math.sin(m.swing)*m.rate**2-m.sv*2+Math.sin(t*.7+i*1.9)*.012)*h
        m.swing+=m.sv*h
        m.lv+=((m.swing-m.lean)*95-m.lv*5.2)*h
        m.lean+=m.lv*h
        m.pv+=(-m.push*m.rate**2*1.6-m.pv*3)*h
        m.push+=m.pv*h
        const aim=m.goal-(m.away?Math.PI*m.way:0)+Math.sin(t*.53+i*2.1)*.05+(over===i?(hx-m.x)/m.R*.26:0)
        m.yv+=((aim-m.yaw)*7.5-m.yv*4.6)*h
        m.yaw+=m.yv*h
        // Let down once, and drawn up out of the way when the robot comes forward.
        const rest=!m.away?1-.62*Math.min(1,(stage.choreography?.stack||0)*1.5):.34
        m.ov+=((rest-m.out)*58-m.ov*13)*h
        m.out+=m.ov*h
      }else{m.yaw=m.goal;m.out=1}
      weave(m)
    })
    hoar.update(dt,t,reduced.matches)
    // The robot in the polished back. It comes in from its own side as it leans over.
    const {vain}=stage
    twins.forEach((twin,i)=>{
      const k=vain?.i===i?vain.k:0
      twin.on.value=k
      if(!k)return
      const m=hung[i],dx=(vain.x-box.left-m.body.position.x)/m.R,dy=-(vain.y-box.top+m.body.position.y)/m.R
      twin.at.value.set(Math.sign(dx)*(.2+.45*(1-k)),Math.max(-.12,Math.min(.06,dy*.05))-.03,.16+.05*k)
      twin.tilt.value=vain.roll*1.4
      twin.open.value=(t*.31+i*.3)%1<.045?.1:1
    })
    // The reflections drift with the pointer, so the metal is never flat.
    scene.environmentRotation.y+=((hx/view.W-.5)*.9+Math.sin(t*.21)*.16-scene.environmentRotation.y)*Math.min(1,dt*2.4)
    const m=hung[chosen]
    stage.focus={...stage.focus,6:{x:box.left+m.body.position.x,y:box.top-m.body.position.y}}
    return true
  }
  const hit=(x,y)=>hung.findIndex(m=>Math.hypot(x-m.body.position.x,y+m.body.position.y)<m.R*1.08)
  section.addEventListener('pointermove',e=>{
    const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
    const dx=Math.max(-60,Math.min(60,x-hx))
    hx=x
    const now=e.pointerType==='mouse'?hit(x,y):-1
    // Brushing past one knocks it.
    if(now>=0){hung[now].sv+=dx*.0016;hung[now].yv+=dx*.022}
    over=now
  },{passive:true})
  section.addEventListener('pointerleave',()=>{over=-1})
  section.addEventListener('award',e=>{
    const i=chosen=e.detail,m=hung[i]
    // A press turns it over, another turns it back, and only one shows its back at a time.
    for(const other of hung)if(other!==m&&other.turned)turn(other)
    turn(m)
    if(!reduced.matches){m.yv+=m.way*2.4;m.pv-=.35;m.sv+=m.way*.12}
    if(!reduced.matches&&hoar.toss(i,performance.now()/1000))play('snow')
    view.wake()
  })
  // A sneeze goes through all of them, and takes the snow off the two nearest.
  section.addEventListener('gust',e=>{
    if(reduced.matches)return
    const box=canvas.getBoundingClientRect(),x=e.detail.x-box.left,now=performance.now()/1000
    const far=hung.map((m,i)=>[Math.abs(m.x-x),i]).sort((a,b)=>a[0]-b[0])
    far.forEach(([d,i],n)=>{
      const m=hung[i],k=Math.exp(-Math.max(0,d-e.detail.w*.5)/(e.detail.w*1.3))
      setTimeout(()=>{m.sv+=Math.sign(m.x-x)*1.05*k;m.pv-=.55*k;m.yv+=m.way*1.5*k;if(n<2)hoar.toss(i,now+n*.05);view.wake()},40+n*70)
    })
  })
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();document.body.classList.add('flat')})
  return view.begin()
}
later(open,1100)
