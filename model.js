// The robot itself: a moulded shell with a real opening, a curved glass visor
// sitting in a gasket, turned metal, a sprung antenna, and the studio it is lit in.
import * as T from './vendor/three.module.min.js'
const TAU=Math.PI*2
const sat=v=>Math.max(0,Math.min(1,v))
const ease=(a,b,v)=>{const k=sat((v-a)/(b-a));return k*k*(3-2*k)}

// ---- the form ---- a superellipsoid, so the curvature never breaks and neither
// do the reflections running over it.
export const A=1.55,B=1.17,FRONT=1.02,BACK=.9,N=3.9,M=3.1
const reach=(x,y)=>Math.pow(Math.pow(Math.abs(x)/A,N)+Math.pow(Math.abs(y)/B,N),1/N)
export const frontZ=(x,y)=>FRONT*Math.pow(Math.max(0,1-Math.pow(reach(x,y),M)),1/M)
const field=(x,y,z)=>Math.pow(Math.pow(reach(x,y),M)+Math.pow(Math.abs(z)/(z>0?FRONT:BACK),M),1/M)
export function normalAt(x,y,z){
  const e=.002,n=new T.Vector3(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e))
  return n.normalize()
}

// Skin a list of superellipse rings, from the middle outwards.
function loft(rings,segments,shade){
  const rows=rings.length,wide=segments+1,at=new Float32Array(rows*wide*3),uv=new Float32Array(rows*wide*2),tint=shade&&new Float32Array(rows*wide*3)
  let run=0
  for(let j=0;j<rows;j++){
    const {a,b,n=N,z,d=0}=rings[j]
    for(let i=0;i<wide;i++){
      const q=(i%segments)/segments*TAU,c=Math.cos(q),s=Math.sin(q)
      const r=1/Math.pow(Math.pow(Math.abs(c)/a,n)+Math.pow(Math.abs(s)/b,n),1/n)
      const x=r*c,y=r*s,k=(j*wide+i)*3
      at[k]=x;at[k+1]=y;at[k+2]=(typeof z==='function'?z(x,y):z)-d
      if(tint){const v=shade(x,y,at[k+2],rings[j]);tint[k]=v;tint[k+1]=v;tint[k+2]=v}
    }
    if(j)run+=Math.hypot(at[j*wide*3]-at[(j-1)*wide*3],at[j*wide*3+2]-at[(j-1)*wide*3+2])
    for(let i=0;i<wide;i++){uv[(j*wide+i)*2]=i/segments*8;uv[(j*wide+i)*2+1]=run}
  }
  const index=[]
  for(let j=0;j<rows-1;j++)for(let i=0;i<segments;i++){
    const p=j*wide+i,q=p+wide
    index.push(p,q,p+1,q,q+1,p+1)
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.BufferAttribute(at,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(tint)g.setAttribute('color',new T.BufferAttribute(tint,3))
  g.computeVertexNormals()
  // Close the seam, so no line shows where the ring meets itself.
  const m=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
  for(let j=0;j<rows;j++){
    const p=j*wide,q=p+segments
    v.fromBufferAttribute(m,p).add(w.fromBufferAttribute(m,q)).normalize()
    m.setXYZ(p,...v);m.setXYZ(q,...v)
  }
  return g
}

export const VISOR={a:1.3,b:.905,n:4.3}
function shellGeometry(){
  const rings=[],fillet=.055
  const open=(e,d,k=1)=>rings.push({a:VISOR.a+e,b:VISOR.b+e,n:VISOR.n,z:frontZ,d,dark:k})
  // Up the wall of the opening and over a small radius.
  open(-.05,.2,.12);open(-.012,.19,.14);open(0,.13,.2);open(0,fillet+.02,.42)
  for(let i=0;i<=9;i++){const f=i/9*Math.PI/2;open(fillet*(1-Math.cos(f)),fillet*(1-Math.sin(f)),.5+.5*ease(0,1,i/9))}
  // Across the front and round to the widest point.
  const start=.93
  for(let i=1;i<=34;i++){
    const q=start*(1-i/34),k=Math.pow(1-Math.pow(q,M),1/M),k0=Math.pow(1-Math.pow(start,M),1/M),f=(k-k0)/(1-k0)
    const a0=VISOR.a+fillet,b0=VISOR.b+fillet
    rings.push({a:a0+(A-a0)*f,b:b0+(B-b0)*f,n:VISOR.n+(N-VISOR.n)*f,z:i===34?0:frontZ})
  }
  // The two halves of the casing meet in a fine groove.
  const side=(z,e=0,dark)=>{const k=Math.pow(1-Math.pow(-z/BACK,M),1/M);rings.push({a:A*k-e,b:B*k-e,z,dark})}
  side(-.05);side(-.092);side(-.099,.004,.7);side(-.102,.03,.16);side(-.116,.03,.16);side(-.119,.004,.7);side(-.126);side(-.16)
  for(let i=1;i<=24;i++)side(-.16-(BACK-.16)*Math.sin(i/24*Math.PI/2)*.99999)
  rings.push({a:.0001,b:.0001,z:-BACK})
  // Shade where parts meet: ears, neck, antenna and the lip of the visor.
  return loft(rings,264,(x,y,z,ring)=>{
    const ear=ease(.55,.86,Math.hypot(y,z))+ease(1.45,1.2,Math.abs(x))
    const neck=y<0?ease(.5,1,Math.hypot(x,z))+ease(1.12,.9,-y):1
    const mast=y>0?ease(.2,.44,Math.hypot(x,z))+ease(1.1,.9,y):1
    const v=(.4+.6*sat(ear))*(.35+.65*sat(neck))*(.45+.55*sat(mast))*(ring.dark??1)
    // A little deeper on top, where all of the light falls.
    return v*(.9+.1*ease(-1.2,.3,y))*(1-.2*ease(.86,1.14,y))
  })
}
function glassGeometry(){
  const rings=[],edge=.05,a=VISOR.a-.045,b=VISOR.b-.045,sink=.034
  rings.push({a:.0001,b:.0001,n:2.4,z:frontZ,d:sink})
  for(let i=1;i<=26;i++){const k=i/26;rings.push({a:(a-edge)*k,b:(b-edge)*k,n:2.4+(VISOR.n-2.4)*k,z:frontZ,d:sink})}
  for(let i=1;i<=9;i++){const f=i/9*Math.PI/2;rings.push({a:a-edge+edge*Math.sin(f),b:b-edge+edge*Math.sin(f),n:VISOR.n,z:frontZ,d:sink+edge*(1-Math.cos(f))})}
  rings.push({a,b,n:VISOR.n,z:frontZ,d:.2})
  const g=loft(rings,220),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.36+.5,p.getY(i)*.36+.5)
  return g
}
function gasketGeometry(){
  const rings=[],r=.032
  for(let i=0;i<=12;i++){const f=Math.PI*(1-i/12);rings.push({a:VISOR.a-.022+Math.cos(f)*r,b:VISOR.b-.022+Math.cos(f)*r,n:VISOR.n,z:frontZ,d:.075-Math.sin(f)*r})}
  return loft(rings,220)
}

// ---- surfaces ----
export function texture(size,paint,repeat){
  const c=document.createElement('canvas')
  c.width=c.height=size
  paint(c.getContext('2d'),size)
  const t=new T.CanvasTexture(c)
  if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(repeat)}
  t.anisotropy=8
  return t
}
// Smooth noise that tiles, as heights.
export function lumps(size,cells,octaves=1){
  const out=new Float32Array(size*size)
  for(let o=0,gain=1,sum=0;o<octaves;o++,gain*=.5){
    const n=cells<<o,grid=Float32Array.from({length:n*n},Math.random)
    sum+=gain
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size*n,v=y/size*n,i=Math.floor(u),j=Math.floor(v),f=ease(0,1,u-i),g=ease(0,1,v-j)
      const at=(a,b)=>grid[(b%n)*n+a%n]
      out[y*size+x]+=gain*((at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g)
    }
  }
  return out
}
export function bumps(size,h,strength,repeat){
  return texture(size,g=>{
    const image=g.createImageData(size,size),d=image.data
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const at=(a,b)=>h[((b+size)%size)*size+(a+size)%size]
      const dx=(at(x-1,y)-at(x+1,y))*strength,dy=(at(x,y+1)-at(x,y-1))*strength,n=1/Math.hypot(dx,dy,1),i=(y*size+x)*4
      d[i]=(dx*n*.5+.5)*255;d[i+1]=(dy*n*.5+.5)*255;d[i+2]=(n*.5+.5)*255;d[i+3]=255
    }
    g.putImageData(image,0,0)
  },repeat)
}
// Metal turned on a lathe stretches its highlights around the axis.
export const turned=()=>texture(256,(g,s)=>{
  const image=g.createImageData(s,s),d=image.data
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    const a=Math.atan2(-(y-s/2),x-s/2)+Math.PI/2,i=(y*s+x)*4
    d[i]=(Math.cos(a)*.5+.5)*255;d[i+1]=(Math.sin(a)*.5+.5)*255;d[i+2]=255;d[i+3]=255
  }
  g.putImageData(image,0,0)
})

// ---- the studio ---- softboxes with soft edges over a pale floor, and dark
// flags to either side, which is what gives the edges of the shell their line.
export function studio(renderer,{warmth=0,level=1,front=0}={}){
  const room=new T.Scene()
  const soft=texture(128,(g,s)=>{
    const image=g.createImageData(s,s),d=image.data
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const u=Math.abs(x/s*2-1),v=Math.abs(y/s*2-1),k=(1-ease(.55,1,u))*(1-ease(.55,1,v))*255,i=(y*s+x)*4
      d[i]=d[i+1]=d[i+2]=k;d[i+3]=255
    }
    g.putImageData(image,0,0)
  })
  const box=(w,h,color,power,x,y,z)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:soft,color:new T.Color(color).multiplyScalar(power*level),side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m)
  }
  const shell=new T.SphereGeometry(40,48,32),p=shell.attributes.position,c=new Float32Array(p.count*3)
  const sky=new T.Color(0xf1f2f4).lerp(new T.Color(0xffe2c0),warmth),floor=new T.Color(0xe9dfd2),wall=new T.Color(0x4c4946),mixed=new T.Color()
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)/40,z=p.getZ(i)/40
    mixed.copy(wall).multiplyScalar(.42+.3*ease(-.2,.9,z)+front*3.3*ease(.1,.95,z)*(.55+.45*ease(-.5,.5,y)))
    mixed.lerp(sky,.62*ease(.25,1,y)).lerp(floor,.6*ease(-.3,-.95,y))
    c.set([mixed.r*level,mixed.g*level,mixed.b*level],i*3)
  }
  shell.setAttribute('color',new T.BufferAttribute(c,3))
  room.add(new T.Mesh(shell,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})))
  box(24,7,0xffffff,10,-5,17,8)
  box(5,24,0xfff4e8,6.5,-21,4,5)
  box(3.4,22,0xf2f6ff,7,20,5,-3)
  box(26,8,0xffe9d6,1.1,0,-18,9)
  // Metal that faces you mirrors whatever is behind you: a bright panel up high,
  // broken by a dark one, so that it never looks like flat paint.
  if(front){box(30,12,0xffffff,front,-4,11,24);box(9,20,0xfff0dc,front*.7,-17,-3,20);box(5,16,0xffffff,front*.9,15,-4,21)}
  const pmrem=new T.PMREMGenerator(renderer),light=pmrem.fromScene(room,.008).texture
  pmrem.dispose();soft.dispose()
  room.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  return light
}

// Profiles are drawn as they come; facing outwards is worked out here.
export function spin(points,segments=128){
  let turn=0
  for(let i=0;i<points.length-1;i++)turn+=(points[i][0]+points[i+1][0])*(points[i+1][1]-points[i][1])
  return new T.LatheGeometry((turn<0?[...points].reverse():points).map(p=>new T.Vector2(...p)),segments)
}
// A rectangular section with every corner eased, ready for the lathe.
export function rounded(r0,r1,y0,y1,r=.02){
  const out=[],turn=(x,y,from)=>{for(let i=0;i<=5;i++){const a=from+i/5*Math.PI/2;out.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}}
  out.push([r0,y0]);turn(r1-r,y0+r,-Math.PI/2);turn(r1-r,y1-r,0)
  if(r0>.001)turn(r0+r,y1-r,Math.PI/2);else out.push([0,y1])
  return out
}

export function build(){
  const body=new T.Group()
  const peel=bumps(256,lumps(256,26,2),1.3,3),grain=bumps(256,lumps(256,96,1),.55,9)
  const smear=lumps(256,4,4)
  const smudged=texture(256,(g,s)=>{
    const image=g.createImageData(s,s),d=image.data
    for(let i=0;i<s*s;i++){const v=90+ease(.75,1.35,smear[i])*150;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
    g.putImageData(image,0,0)
  })
  const round=turned()
  const lacquer=new T.MeshPhysicalMaterial({color:0xff5000,vertexColors:true,roughness:.5,specularIntensity:.3,metalness:0,normalMap:grain,normalScale:new T.Vector2(.16,.16),clearcoat:.85,clearcoatRoughness:.13,clearcoatNormalMap:peel,clearcoatNormalScale:new T.Vector2(.018,.018),envMapIntensity:.86})
  const orange=new T.MeshPhysicalMaterial({color:0xff5000,roughness:.44,specularIntensity:.3,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.86})
  const deep=new T.MeshStandardMaterial({color:0x8f1d00,roughness:.55})
  const rubber=new T.MeshStandardMaterial({color:0x131313,roughness:.72,normalMap:grain,normalScale:new T.Vector2(.35,.35),envMapIntensity:.8})
  const black=new T.MeshPhysicalMaterial({color:0x101011,roughness:.36,clearcoat:.3,clearcoatRoughness:.3})
  const steel=new T.MeshStandardMaterial({color:0xd4d2cf,roughness:.24,metalness:1})
  const lathed=new T.MeshPhysicalMaterial({color:0xd8d6d3,roughness:.3,metalness:1,anisotropy:.85,anisotropyMap:round})
  const glass=new T.MeshPhysicalMaterial({color:0x040507,roughness:.55,roughnessMap:smudged,metalness:0,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:.82,ior:1.5})
  const add=(geometry,material,parent=body,x=0,y=0,z=0)=>{
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true
    parent.add(m)
    return m
  }
  add(shellGeometry(),lacquer)
  add(gasketGeometry(),rubber)
  add(glassGeometry(),glass).castShadow=false

  // ---- on the shell ----
  const Z=new T.Vector3(0,0,1)
  function stick(geometry,material,x,y,front=true,lift=0){
    const z=front?frontZ(x,y):-BACK*Math.pow(1-Math.pow(reach(x,y),M),1/M),n=normalAt(x,y,z)
    const m=add(geometry,material,body,x+n.x*lift,y+n.y*lift,z+n.z*lift)
    m.quaternion.setFromUnitVectors(Z,n);m.castShadow=false
    return m
  }
  // Slots: a raised lip with darkness inside.
  const capsule=(w,h)=>{const s=new T.Shape(),r=w/2,k=h/2-r;s.absarc(0,k,r,0,Math.PI);s.absarc(0,-k,r,Math.PI,TAU);s.closePath();return s}
  const slot=(w,h)=>{const o=capsule(w+.026,h+.026);o.holes.push(capsule(w,h));return new T.ExtrudeGeometry(o,{depth:.004,bevelEnabled:true,bevelThickness:.007,bevelSize:.006,bevelSegments:3,curveSegments:14})}
  const lip=slot(.036,.15),hole=new T.ShapeGeometry(capsule(.04,.154),14),dark=new T.MeshBasicMaterial({color:0x170400})
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const x=s*(.36+j*.088)
    stick(hole,dark,x,-1.035,true,.0045)
    stick(lip,orange,x,-1.035,true,.0005)
  }
  const long=slot(.05,.62),deepHole=new T.ShapeGeometry(capsule(.054,.624),14)
  for(let j=-4;j<=4;j++){stick(deepHole,dark,j*.16,.02,false,.006);stick(long,orange,j*.16,.02,false,.001)}
  // Hex screws at the back corners.
  const head=spin([[0,.018],[.03,.018],[.036,.03],[.062,.03],[.07,.022],[.072,0]],48);head.rotateX(Math.PI/2)
  for(const x of [-1,1])for(const y of [-.72,.72])stick(head,steel,x*1.02,y,false,-.004)

  // ---- ears ----
  const mesh=texture(512,(g,s)=>{
    g.fillStyle='#2b2b2c';g.fillRect(0,0,s,s);g.fillStyle='#030303'
    for(let r=0;r<13;r++){const n=r?r*6:1;for(let i=0;i<n;i++){const a=i/n*TAU+r*.12;g.beginPath();g.arc(s/2+Math.cos(a)*r*s*.0365,s/2+Math.sin(a)*r*s*.0365,s*.0118,0,TAU);g.fill()}}
  })
  mesh.colorSpace=T.SRGBColorSpace
  const grille=new T.MeshStandardMaterial({map:mesh,roughness:.38,metalness:.75})
  // The fluting on the metal ring is cut, not drawn.
  const knurl=spin(rounded(.5,.602,.15,.262,.014),480),k=knurl.attributes.position
  for(let i=0;i<k.count;i++){const x=k.getX(i),z=k.getZ(i),r=Math.hypot(x,z);if(r>.59){const f=1-.0085*(.5+.5*Math.cos(Math.atan2(z,x)*120));k.setXYZ(i,x*f,k.getY(i),z*f)}}
  knurl.computeVertexNormals()
  const flat=(r0,r1)=>{const g=new T.RingGeometry(r0,r1,128,1);g.rotateX(-Math.PI/2);return g}
  for(const s of [-1,1]){
    const pod=new T.Group()
    pod.position.set(s*1.44,0,0);pod.rotation.z=-s*Math.PI/2
    body.add(pod)
    add(spin([[.612,-.34],[.612,.02],[.606,.05],[.59,.07],[.565,.08],[.45,.082]]),rubber,pod)
    add(spin(rounded(.4,.585,.06,.16,.018)),black,pod)
    // Its shadow falls inside those of the rings on either side.
    add(knurl,steel,pod).castShadow=false
    add(spin([[.42,.24],[.55,.24],[.578,.262],[.582,.3],[.574,.352],[.55,.392],[.512,.414],[.47,.416],[.438,.404],[.42,.38],[.413,.34]],160),orange,pod)
    add(flat(.355,.416),lathed,pod,0,.352)
    add(spin([[.36,.345],[.362,.362],[.35,.37],[.335,.366],[.33,.35]],96),steel,pod)
    const cover=add(new T.CircleGeometry(.336,96),grille,pod,0,.352);cover.rotation.x=-Math.PI/2
    add(spin(rounded(0,.05,.35,.372,.008),64),steel,pod)
  }

  // ---- antenna ----
  add(spin([[0,1.2],[.3,1.13],[.302,1.18],[.292,1.2],[.25,1.212],[0,1.215]]),deep)
  add(spin(rounded(0,.215,1.2,1.262,.014)),lathed)
  add(spin(rounded(0,.12,1.25,1.3,.012)),black)
  const antenna=new T.Group()
  antenna.position.y=1.29
  body.add(antenna)
  class Coil extends T.Curve{getPoint(t,v=new T.Vector3()){const a=t*TAU*7;const r=.074-.012*t;return v.set(Math.cos(a)*r,t*.2,Math.sin(a)*r)}}
  add(new T.TubeGeometry(new Coil,260,.0128,10),steel,antenna)
  add(new T.CylinderGeometry(.034,.042,.2,32),black,antenna,0,.1)
  add(spin(rounded(0,.068,.196,.232,.01),64),steel,antenna)
  add(new T.CylinderGeometry(.027,.03,.12,32),steel,antenna,0,.27)
  add(spin([[0,.3],[.085,.302],[.1,.316],[.102,.336],[.094,.35],[0,.352]],64),black,antenna)
  const beacon=new T.MeshPhysicalMaterial({color:0xff4a00,roughness:.36,specularIntensity:.3,clearcoat:1,clearcoatRoughness:.03,emissive:0xff3a00,emissiveIntensity:.2,envMapIntensity:.9})
  add(new T.SphereGeometry(.186,64,48),beacon,antenna,0,.508)

  // ---- the foot ----
  add(spin([[.62,-1.09],[.6,-1.16],[.555,-1.2],[.52,-1.212],[.4,-1.215]]),rubber)
  add(spin([[.38,-1.2],[.5,-1.2],[.512,-1.212],[.512,-1.282],[.5,-1.294],[.38,-1.294]]),steel)
  add(spin([[.3,-1.28],[.435,-1.28],[.445,-1.295],[.44,-1.335],[.415,-1.352],[.3,-1.355]]),black)
  const lamp=new T.MeshBasicMaterial({color:0xff7a3c})
  const halo=add(new T.TorusGeometry(.33,.016,12,96),lamp,body,0,-1.352);halo.rotation.x=Math.PI/2;halo.castShadow=false
  add(spin([[0,-1.35],[.28,-1.35],[.3,-1.365],[.295,-1.395],[.26,-1.412],[0,-1.42]]),orange)

  // The LED panel follows the curve of the glass it sits behind.
  function screen(material,w=2.04,h=1.02,y=.02){
    const g=new T.PlaneGeometry(w,h,w*24,h*24),p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,frontZ(p.getX(i),p.getY(i)+y)-.029)
    const m=new T.Mesh(g,material);m.position.y=y
    body.add(m)
    return m
  }
  // surfaces: what snow can settle on.
  return {body,antenna,beacon,lamp,screen,lacquer,glass,surfaces:[lacquer,orange,rubber,black,steel,lathed,beacon]}
}
