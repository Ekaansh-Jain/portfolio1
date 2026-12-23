// Out of the river it is dripping wet, and somebody could do something about that. A towel
// comes down over its head and it asks. Take hold of the towel and rub: the cloth is a
// real one, a net of weights and threads that falls, folds and drags over the shell, and
// the water goes wherever it has been. See wet.js for the water itself.
import * as T from './vendor/three.module.min.js'
import {A,B,FRONT,BACK,N,M} from './model.js'
import {play,say} from './sound.js'
const WIDE=1.95,LONG=2.9,SKIN=.035,PILE=.052,H=1/120
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const ease=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)}

function weave(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=512,h=c.height=768
  g.fillStyle='#f3ebdc';g.fillRect(0,0,w,h)
  for(const end of [0,1]){
    g.save();if(end){g.translate(0,h);g.scale(1,-1)}
    g.fillStyle='#ece2d0';g.fillRect(0,h*.1,w,h*.1);g.fillRect(0,0,w,h*.018)
    g.fillStyle='#f2490f';g.fillRect(0,h*.128,w,h*.044)
    g.fillRect(0,h*.111,w,h*.0065);g.fillRect(0,h*.1825,w,h*.0065)
    g.restore()
  }
  // Its own face, stitched into one corner.
  g.save();g.translate(w*.77,h*.735);g.lineCap='round'
  g.fillStyle='#efe5d4';g.beginPath();g.ellipse(0,-8,64,66,0,0,7);g.fill()
  g.strokeStyle=g.fillStyle='#e8430c';g.lineWidth=6
  g.beginPath();g.roundRect(-42,-28,84,60,22);g.fill();g.beginPath();g.moveTo(0,-28);g.lineTo(0,-44);g.stroke();g.beginPath();g.arc(0,-50,8,0,7);g.fill()
  g.fillRect(-52,-9,8,24);g.fillRect(44,-9,8,24)
  g.fillStyle='#1a1614';g.beginPath();g.roundRect(-33,-19,66,42,15);g.fill()
  g.strokeStyle='#f7efe0';g.lineWidth=6.5;g.beginPath();g.moveTo(-14,-6);g.lineTo(-14,6);g.moveTo(14,-6);g.lineTo(14,6);g.stroke()
  g.lineWidth=3;g.beginPath();g.arc(0,8,5,.3,2.84);g.stroke()
  g.restore()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  return map
}

export function createTowel({body,host,bot,wet,reduced}){
  const small=innerWidth<800,cols=small?17:23,rows=small?25:34,n=cols*rows,du=WIDE/(cols-1),dv=LONG/(rows-1)
  const p=new Float32Array(n*3),q=new Float32Array(n*3),was=new Float32Array(n*3),soak=new Float32Array(n),grab=new Float32Array(n),touch=new Uint8Array(n)
  // ---- threads ---- along, across, and longer ones that keep it from creasing like paper
  const ends=[],rest=[],pull=[]
  const tie=(i,j,k,l,s)=>{if(k<0||k>=cols||l>=rows)return;ends.push(j*cols+i,l*cols+k);rest.push(Math.hypot((k-i)*du,(l-j)*dv));pull.push(s)}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){tie(i,j,i+1,j,1);tie(i,j,i,j+1,1);tie(i,j,i+1,j+1,.45);tie(i,j,i-1,j+1,.45);tie(i,j,i+2,j,.22);tie(i,j,i,j+2,.22);tie(i,j,i+4,j,.05);tie(i,j,i,j+4,.05)}
  const E=Uint16Array.from(ends),R=Float32Array.from(rest),S=Float32Array.from(pull)
  const gravity=new T.Vector3(),turnBack=new T.Quaternion(),v3=new T.Vector3(),into=new T.Matrix4()
  let grip=1,landed=0

  // The front of the robot at a place, and a little beyond its outline.
  const reach=(x,y)=>Math.pow(Math.pow(Math.abs(x)/A,N)+Math.pow(Math.abs(y)/B,N),1/N)
  const faceZ=(x,y)=>{
    const r=reach(x,y),z=r<1?FRONT*Math.pow(1-Math.pow(r,M),1/M):0
    return Math.max(.3,z,Math.abs(x)>1.05&&Math.abs(x)<1.95&&Math.abs(y)<.62?Math.sqrt(.385-y*y):0)
  }
  // Keep a weight out of the shell, the ears and the antenna, and let it cling to them.
  function collide(k){
    let x=p[k],y=p[k+1],z=p[k+2],nx=0,ny=0,nz=0,hit=false
    const ax=Math.abs(x),ay=Math.abs(y)
    if(ax<A+SKIN&&ay<B+SKIN&&z<FRONT+SKIN&&z>-BACK-SKIN){
      const c=(z>0?FRONT:BACK)+SKIN,ex=ax/(A+SKIN),ey=ay/(B+SKIN),ez=Math.abs(z)/c
      const xn=Math.pow(ex,N-1),yn=Math.pow(ey,N-1),r=Math.pow(xn*ex+yn*ey,1/N),zm=Math.pow(ez,M-1),rm=Math.pow(r,M-1),f=Math.pow(rm*r+zm*ez,1/M)
      if(f<1&&f>.05){
        const k1=Math.pow(f,1-M),k2=r>1e-4?k1*rm*Math.pow(r,1-N):0
        nx=k2*xn/(A+SKIN)*Math.sign(x);ny=k2*yn/(B+SKIN)*Math.sign(y);nz=k1*zm/c*Math.sign(z)
        const l=Math.hypot(nx,ny,nz)||1,d=(1-f)/l
        nx/=l;ny/=l;nz/=l;x+=nx*d;y+=ny*d;z+=nz*d;hit=true
      }
    }
    const er=Math.hypot(y,z),ex=Math.abs(x)
    if(ex>1.2&&ex<1.88+SKIN&&er<.61+SKIN){
      const side=.61+SKIN-er,out=1.88+SKIN-ex
      if(side<out){const l=er||1;nx=0;ny=y/l;nz=z/l;y+=ny*side;z+=nz*side}else{nx=Math.sign(x);ny=nz=0;x+=nx*out}
      hit=true
    }
    if(y>1.1&&y<2.1&&ex<.3){
      const top=1.8,cy=Math.min(y,top),ball=y>1.6,r=(ball?.2:.1)+SKIN,dx=x,dy=ball?y-top:y-cy,dz=z,l=Math.hypot(dx,dy,dz)
      if(l<r&&l>1e-4){nx=dx/l;ny=dy/l;nz=dz/l;x+=nx*(r-l);y+=ny*(r-l);z+=nz*(r-l);hit=true}
    }
    if(!hit)return false
    const tx=x-q[k],ty=y-q[k+1],tz=z-q[k+2],along=tx*nx+ty*ny+tz*nz,sx=tx-nx*along,sy=ty-ny*along,sz=tz-nz*along,go=Math.hypot(sx,sy,sz)
    const held=go<.0055*grip?1:.42*grip
    p[k]=x-sx*held;p[k+1]=y-sy*held;p[k+2]=z-sz*held
    return true
  }

  // ---- the hand ---- flat on the cloth, which is flat on the robot
  const palm={x:0,y:0,tx:0,ty:0,ax:1,ay:0,flip:1,vx:0,vy:0}
  const target=new Float32Array(n*2)
  function take(at){
    const ci=at%cols,cj=Math.floor(at/cols),l=at*3,a=(cj*cols+Math.max(0,ci-1))*3,b=(cj*cols+Math.min(cols-1,ci+1))*3
    let ax=p[b]-p[a],ay=p[b+1]-p[a+1],m=Math.hypot(ax,ay)
    if(m<du*.7){ax=1;ay=0;m=1}
    palm.ax=ax/m;palm.ay=ay/m
    const c=Math.max(0,cj-1)*cols+ci,d=Math.min(rows-1,cj+1)*cols+ci,vx=p[d*3]-p[c*3],vy=p[d*3+1]-p[c*3+1]
    palm.flip=-palm.ay*vx+palm.ax*vy<0?-1:1
    palm.x=palm.tx=p[l];palm.y=palm.ty=p[l+1]
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i-ci)*du,y=(j-cj)*dv,k=j*cols+i;grab[k]=1-ease(.26,.56,Math.hypot(x,y));target[k*2]=x;target[k*2+1]=y}
  }
  const free=()=>grab.fill(0)
  function press(){
    for(let k=0;k<n;k++){
      const w=grab[k]
      if(w<=0)continue
      const x=palm.x+target[k*2]*palm.ax-target[k*2+1]*palm.ay*palm.flip,y=palm.y+target[k*2]*palm.ay+target[k*2+1]*palm.ax*palm.flip,z=faceZ(x,y)+SKIN,s=w*w*.6,i=k*3
      p[i]+=(x-p[i])*s;p[i+1]+=(y-p[i+1])*s;p[i+2]+=(z-p[i+2])*s
    }
  }
  function step(ax,ay){
    const gx=(gravity.x+ax)*H*H,gy=(gravity.y+ay)*H*H,gz=gravity.z*H*H
    for(let i=0;i<n*3;i+=3){
      const vx=(p[i]-q[i])*.988,vy=(p[i+1]-q[i+1])*.988,vz=(p[i+2]-q[i+2])*.988
      q[i]=p[i];q[i+1]=p[i+1];q[i+2]=p[i+2]
      p[i]+=vx+gx;p[i+1]+=vy+gy;p[i+2]+=vz+gz
    }
    const lifted=state==='held'||state==='auto'
    for(let it=0;it<6;it++){
      for(let c=0,m=R.length;c<m;c++){
        const a=E[c*2]*3,b=E[c*2+1]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,k=(d-R[c])/d*.5*S[c]
        p[a]+=x*k;p[a+1]+=y*k;p[a+2]+=z*k;p[b]-=x*k;p[b+1]-=y*k;p[b+2]-=z*k
      }
      if(lifted)press()
      if(it%2)for(let i=0;i<n;i++){const hit=collide(i*3);if(it===5){touch[i]=hit?1:0;if(hit)landed++}}
    }
  }

  // ---- what is drawn ---- the same net, twice as fine and without its corners
  const C=cols*2-1,L=rows*2-1,V=C*L,half=new Float32Array(C*rows*3)
  const position=new T.BufferAttribute(new Float32Array(V*3),3),normal=new T.BufferAttribute(new Float32Array(V*3),3),damp=new T.BufferAttribute(new Float32Array(V),1),uv=new T.BufferAttribute(new Float32Array(V*2),2)
  for(const a of [position,normal,damp])a.setUsage(T.DynamicDrawUsage)
  const index=[]
  for(let j=0;j<L;j++)for(let i=0;i<C;i++){const k=j*C+i;uv.setXY(k,i/(C-1),j/(L-1));if(j<L-1&&i<C-1)index.push(k,k+1,k+C,k+1,k+C+1,k+C)}
  function fine(from,to,count,stride,jump,out){
    // A curve through a row of points; the ends stay where they are.
    for(let c=0;c<3;c++){
      const at=i=>i<0?2*from[jump+c]-from[jump+stride+c]:i>=count?2*from[jump+(count-1)*stride+c]-from[jump+(count-2)*stride+c]:from[jump+i*stride+c]
      let a=at(-1),b=at(0),d=at(1),e=at(2)
      for(let i=0;i<count;i++){
        to[out.jump+i*2*out.stride+c]=(a+4*b+d)/6
        if(i<count-1)to[out.jump+(i*2+1)*out.stride+c]=(a+23*b+23*d+e)/48
        a=b;b=d;d=e;e=at(i+3)
      }
    }
  }
  function shape(){
    const P=position.array,O=normal.array
    for(let j=0;j<rows;j++)fine(p,half,cols,3,j*cols*3,{jump:j*C*3,stride:3})
    for(let i=0;i<C;i++)fine(half,P,rows,C*3,i*3,{jump:i*3,stride:C*3})
    for(let j=0;j<L;j++)for(let i=0;i<C;i++){
      const k=(j*C+i)*3,a=(j*C+Math.max(0,i-1))*3,b=(j*C+Math.min(C-1,i+1))*3,c=(Math.max(0,j-1)*C+i)*3,d=(Math.min(L-1,j+1)*C+i)*3
      const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[c],vy=P[d+1]-P[c+1],vz=P[d+2]-P[c+2]
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1
      O[k]=x/l;O[k+1]=y/l;O[k+2]=z/l
      damp.array[j*C+i]=(soak[(j>>1)*cols+(i>>1)]+soak[((j+1)>>1)*cols+((i+1)>>1)])/2
    }
    position.needsUpdate=normal.needsUpdate=damp.needsUpdate=true
  }
  const cloth=new T.BufferGeometry(),pile=new T.InstancedBufferGeometry(),LAYERS=small?4:7
  for(const g of [cloth,pile]){g.setIndex(index);g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('uv',uv);g.setAttribute('soak',damp)}
  // The loops, outermost first, on both sides.
  const depth=[];for(let i=LAYERS;i>0;i--)depth.push(i/LAYERS,-i/LAYERS)
  pile.setAttribute('layer',new T.InstancedBufferAttribute(Float32Array.from(depth),1));pile.instanceCount=depth.length
  const map=weave()
  const terry=loops=>{
    const m=new T.MeshStandardMaterial({map,roughness:1,metalness:0,side:T.DoubleSide,envMapIntensity:.92})
    m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float soak;varying float vSoak;varying vec2 vWeave;varying float vHigh;'+(loops?'attribute float layer;':''))
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vSoak=soak;vWeave=uv*vec2(${WIDE.toFixed(2)},${LONG.toFixed(2)});vHigh=${loops?'abs(layer)':'0.'};
          ${loops?`transformed+=normal*layer*${PILE}*(1.-.5*soak);`:''}`)
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSoak;varying vec2 vWeave;varying float vHigh;\nfloat lot(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}')
        .replace('#include <map_fragment>',`
          float v=min(vWeave.y,${LONG.toFixed(2)}-vWeave.y),band=smoothstep(.285,.297,v)*smoothstep(.585,.573,v)+smoothstep(.06,.05,v)+smoothstep(.045,.035,min(vWeave.x,${WIDE.toFixed(2)}-vWeave.x));
          band=max(min(band,1.),smoothstep(1.02,.94,length((vWeave-vec2(${(.77*WIDE).toFixed(3)},${((1-.735+8/768)*LONG).toFixed(3)}))/vec2(${(64/512*WIDE).toFixed(3)},${(66/768*LONG).toFixed(3)}))));
          vec2 c=vWeave*27.;c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),f=fract(c)-.5;float one=lot(id),two=lot(id+17.3),far=clamp(max(fwidth(vWeave.x),fwidth(vWeave.y))*27.*1.6-.5,0.,1.);
          ${loops?`if(band>.5)discard;
            // Every loop leans its own way, and the wet ones lie down in clumps.
            f+=(vec2(one,two)-.5)*vHigh*(.75+.5*vSoak);
            float wide=mix(.62,.2,vHigh)*(.72+.56*lot(id+5.1));
            if(length(f)>mix(wide,.62,far*.7))discard;`:''}
          #include <map_fragment>
          float shade=mix(.6,1.05,vHigh)*(.9+.2*two);
          ${loops?'':'shade=mix(shade,.93+.09*sin(vWeave.y*330.)+.05*sin(vWeave.x*260.),band);'}
          diffuseColor.rgb*=shade*mix(vec3(1.),vec3(.66,.67,.69),vSoak);`)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,.62,vSoak*.8);')
    }
    m.customProgramCacheKey=()=>'terry'+loops
    return m
  }
  const sheet=new T.Mesh(cloth,terry(false)),fluff=new T.Mesh(pile,terry(true)),group=new T.Group()
  sheet.castShadow=sheet.receiveShadow=fluff.receiveShadow=true
  for(const m of [sheet,fluff]){m.frustumCulled=false;group.add(m)}
  group.visible=false;body.add(group)

  // ---- where it is on the page ----
  const handle=document.createElement('button')
  handle.className='towel';handle.hidden=true;handle.setAttribute('aria-label','Dry the robot with the towel')
  host.after(handle)
  let place={cx:0,cy:0,w:1}
  const toPage=k=>{
    v3.set(p[k],p[k+1],p[k+2]).applyMatrix4(body.matrixWorld)
    const s=8/(9-v3.z)*place.w/4.588
    return [place.cx+v3.x*s,place.cy-v3.y*s]
  }
  // The place on the robot, or beside it, that is under the pointer.
  function toRobot(x,y){
    let z=1
    for(let i=0;i<3;i++){
      const s=(9-z)/8*4.588/place.w
      v3.set((x-place.cx)*s,(place.cy-y)*s,z).applyMatrix4(into)
      const front=faceZ(v3.x,v3.y)
      z=v3.set(v3.x,v3.y,front).applyMatrix4(body.matrixWorld).z
    }
    return [clamp(v3.set((x-place.cx)*(9-z)/8*4.588/place.w,(place.cy-y)*(9-z)/8*4.588/place.w,z).applyMatrix4(into).x,-9,9),clamp(v3.y,-6,6)]
  }
  function nearest(x,y){
    let best=1e9,at=0
    for(let k=0;k<n;k++){const [a,b]=toPage(k*3),d=Math.hypot(a-x,b-y)-p[k*3+2]*place.w*.02;if(d<best){best=d;at=k}}
    return {at,near:best<place.w*.075}
  }

  // ---- what happens ----
  let state='none',since=0,progress=0,done=0,asked=0,bound=0,beat=0,refused=0,again=0,lead={x:0,y:0,vx:0,vy:0}
  const go=(s,t)=>{state=s;since=t}
  let clock=0
  const towel={
    up:false,sway:{x:0,vx:0,press:0},
    // Here, or about to be: the robot needs a canvas as large as the window.
    get near(){return state!=='none'},
    get shown(){return group.visible},
    get touching(){return state==='held'||state==='auto'},
    get drying(){return towel.up?done?1:progress:null},
    get waiting(){return state==='offered'},
    offer(){if(state!=='none'||reduced.matches||refused>2||clock<again)return false;go('coming',clock);return true},
    // Off with it, because something else is going on.
    drop(){if(state==='none')return;if(towel.touching||state==='offered')bot.show({face:'calm',ms:1});if(!group.visible||state==='coming'){finish();return}free();grip=0;handle.hidden=true;towel.up=false;go('gone',clock)},
    fresh(){refused=0;again=0},
    update
  }
  function finish(){group.visible=false;handle.hidden=true;handle.classList.remove('held');free();towel.up=false;go('none',clock)}
  function spread(){
    // Thrown over from above, held by nobody.
    const top=Math.min(9,Math.max(4.2,place.cy/place.w*4.588+1.2))
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=(j*cols+i)*3,x=-1.06+(i/(cols-1)-.5)*WIDE,z=.26+(.5-j/(rows-1))*LONG
      p[k]=x;p[k+1]=top+.22*Math.sin(z*1.7+x)+.1*Math.sin(x*3.1)-z*.12;p[k+2]=z
      q[k]=p[k]+.0006;q[k+1]=p[k+1]+.03;q[k+2]=p[k+2]
    }
    soak.fill(0);grip=1;landed=0;progress=0;done=0;group.visible=true
  }
  function hold(x,y,byHand){
    const {at,near}=nearest(x,y)
    if(byHand&&!near)return false
    take(at);grip=.35;towel.up=true;done=0;progress=0
    wet.pour()
    go(byHand?'held':'auto',clock)
    bot.show({face:'wow',ms:520},{face:'bliss',ms:60000})
    return true
  }
  function dry(){
    done=clock;bot.mood.nudge(.8)
    play('squeak');setTimeout(say,240,'stars')
    bot.show({face:'stars',ms:1500},{face:'love',ms:2300},{face:'pad',ms:3200});bot.gesture('hop')
    setTimeout(()=>{if(!document.hidden)bot.hearts(true)},650)
  }
  function let_go(){
    if(!towel.touching)return
    handle.classList.remove('held');handle.hidden=true
    free();grip=0
    if(!done){refused++;again=clock+9;bot.show({face:'sad',ms:1500})}
    go('gone',clock)
  }
  // The corner lifts a little when the pointer comes near.
  handle.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse'||state!=='offered')return
    const at=nearest(e.clientX,e.clientY).at,ci=at%cols,cj=Math.floor(at/cols)
    for(let k=0;k<n;k++){const w=1-ease(.1,.75,Math.hypot((k%cols-ci)*du,(Math.floor(k/cols)-cj)*dv));q[k*3+1]-=.024*w;q[k*3+2]-=.034*w}
  })
  let down=null
  handle.addEventListener('pointerdown',e=>{
    if(e.button||state!=='offered')return
    if(!hold(e.clientX,e.clientY,true)){down={miss:true};return}
    down={x:e.clientX,y:e.clientY,at:performance.now(),far:0}
    handle.setPointerCapture(e.pointerId);handle.classList.add('held')
  })
  handle.addEventListener('pointermove',e=>{
    if(!down||down.miss||state!=='held')return
    // Let go of outside the window.
    if(e.pointerType==='mouse'&&!e.buttons){down=null;let_go();return}
    down.far=Math.max(down.far,Math.hypot(e.clientX-down.x,e.clientY-down.y));down.px=e.clientX;down.py=e.clientY
  })
  for(const type of ['pointerup','pointercancel'])handle.addEventListener(type,()=>{
    if(!down||down.miss)return
    // Just a press: then it is done for them.
    if(down.far<9&&state==='held'){go('auto',clock);down=null;handle.classList.remove('held');return}
    down=null;let_go()
  })
  handle.addEventListener('click',e=>{
    const miss=down?.miss
    if(miss)down=null
    // Beside the towel, or below it, is the robot.
    if(miss){host.click();return}
    if(!e.detail&&state==='offered')hold(place.cx,place.cy,false)
  })

  function wipe(dt){
    let count=0
    for(let k=0;k<n;k++){
      const i=k*3,d=Math.min(.4,Math.hypot(p[i]-was[i],p[i+1]-was[i+1],p[i+2]-was[i+2]))
      was[i]=p[i];was[i+1]=p[i+1];was[i+2]=p[i+2]
      if(p[i+2]<-.15||!touch[k]&&grab[k]<.3)continue
      const w=Math.max(grab[k],.22),took=wet.wipe(p[i],p[i+1],1-Math.exp(-d*w*8.5))
      soak[k]=Math.min(.95,soak[k]+took*.16+dt*.012*(1-progress));count++
    }
    // It is one piece of cloth: the wet spreads.
    for(let k=cols;k<n-cols;k++)if(k%cols&&k%cols<cols-1)soak[k]+=((soak[k-1]+soak[k+1]+soak[k-cols]+soak[k+cols])/4-soak[k])*Math.min(1,dt*1.5)
    return count
  }
  // Once a frame, after the robot has been put in its place.
  function update(dt,t,at){
    clock=t
    const lastX=place.cx,lastY=place.cy
    place={cx:at.cx,cy:at.cy,w:at.width}
    const s=towel.sway,ease_=1-Math.exp(-dt*9)
    if(state==='none'){s.x+=-s.x*ease_;s.vx+=-s.vx*ease_;s.press+=-s.press*ease_;return}
    if(state==='coming'){if(at.ready||t-since>4){spread();go('falling',t)}else return}
    into.copy(body.matrixWorld).invert()
    gravity.set(0,-9.5,0).applyQuaternion(turnBack.setFromRotationMatrix(into))
    // It lags behind when the robot is moved.
    const unit=at.width/4.588,vx=(place.cx-lastX)/unit/dt,vy=-(place.cy-lastY)/unit/dt
    const ax=clamp(-(vx-lead.vx)/dt,-26,26)*.55,ay=clamp(-(vy-lead.vy)/dt,-26,26)*.55
    lead.vx=vx;lead.vy=vy
    if(towel.touching){
      if(state==='held'){if(down?.px!==undefined)[palm.tx,palm.ty]=toRobot(down.px,down.py)}
      else{
        // By itself: long strokes, from one side to the other and down.
        const k=t-since
        palm.tx=Math.sin(k*5.4-.9)*1.18;palm.ty=.34+.62*Math.sin(k*1.55+1.2)
        if(done?t-done>.35:k>5.5){if(!done)dry();let_go()}
      }
    }
    const steps=Math.max(1,Math.min(4,Math.round(dt/H))),px=palm.x,py=palm.y
    landed=0
    for(let i=0;i<steps;i++){
      const k=1-Math.exp(-H*(towel.touching?19:1))
      palm.x+=clamp((palm.tx-palm.x)*k,-.13,.13);palm.y+=clamp((palm.ty-palm.y)*k,-.13,.13)
      step(i?0:ax/steps*2,i?0:ay/steps*2)
    }
    if(state==='falling'){
      if(landed&&!asked){asked=t;play('land',.32);bot.show({face:'wow',ms:900});bot.gesture('tilt')}
      if(asked&&t-asked>1.5){asked=0;go('offered',t);beat=0;handle.hidden=false;bound=0}
      else if(!asked&&t-since>4){finish();return}
    }
    if(state==='offered'){
      if(t>beat&&!bot.busy){beat=t+4.6;bot.show({face:'say',text:'DRY ME?',ms:2100});if(!asked){asked=1;say('curious')}}
      if(t>bound){
        bound=t+.18
        let l=1e9,r=-1e9,o=1e9,u=-1e9
        for(let k=0;k<n;k+=2){const [x,y]=toPage(k*3);if(p[k*3+2]<-.4)continue;l=Math.min(l,x);r=Math.max(r,x);o=Math.min(o,y);u=Math.max(u,y)}
        const m=at.width*.03
        handle.style.cssText='left:'+(l-m).toFixed(0)+'px;top:'+(o-m).toFixed(0)+'px;width:'+(r-l+2*m).toFixed(0)+'px;height:'+(u-o+2*m).toFixed(0)+'px'
      }
      wipe(dt)
    }else asked=state==='falling'?asked:0
    if(towel.touching){
      wipe(dt)
      progress=wet.dried()
      if(!done&&progress>.7)dry()
      const pace=Math.hypot(palm.x-px,palm.y-py)/dt
      if(pace>1.6&&!done&&t>beat){beat=t+.15;play('purr',Math.floor(Math.random()*3))}
      const on=reach(palm.x,palm.y)<1.15?1:0
      s.x+=(clamp(palm.x/1.4,-1,1)-s.x)*ease_;s.vx+=(clamp((palm.x-px)/dt/9,-1,1)-s.vx)*ease_;s.press+=(on-s.press)*ease_
    }else{
      s.x+=-s.x*ease_;s.vx+=-s.vx*ease_;s.press+=-s.press*ease_
      if(state==='gone'){
        let high=-1e9;for(let k=1;k<n*3;k+=3)high=Math.max(high,p[k])
        // Down and out of the window, while the robot enjoys being dry for a little.
        if(group.visible&&(high*-unit>innerHeight-at.cy+20||t-since>2.6))group.visible=false
        // Once dry it stays up by itself, see journey.js.
        if(towel.up&&t-since>1)towel.up=false
        if(!group.visible&&!towel.up){if(done)refused=3;finish();return}
      }
    }
    if(group.visible)shape()
  }
  return towel
}
