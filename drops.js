// Water in the air. Every drop is worked out from where and when it left, so they cost
// nothing but one draw call. They live in the robot's own scene, which puts them behind
// it and in front of it, and lets them fly right past the camera. Each is a small lens:
// it shows the painting behind it upside down, and wobbles until it has settled.
import * as T from './vendor/three.module.min.js'
const MAX=1500,LIFE=1.3,HANG=.8
export const FALL=9.5

export function createDrops(scene){
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3))
  shape.setIndex([0,1,2,0,2,3])
  shape.instanceCount=MAX
  const slot=n=>{const a=new T.InstancedBufferAttribute(new Float32Array(MAX*n),n);a.setUsage(T.DynamicDrawUsage);return a}
  const from=slot(4),speed=slot(4)
  shape.setAttribute('from',from);shape.setAttribute('speed',speed)
  for(let i=0;i<MAX;i++)from.setW(i,-99)
  // What they show: the river, small and soft.
  const behind=document.createElement('canvas');behind.width=behind.height=256
  behind.getContext('2d').fillStyle='#8791a4';behind.getContext('2d').fillRect(0,0,256,256)
  const map=new T.CanvasTexture(behind)
  const art=new Image()
  art.onload=()=>{behind.getContext('2d').drawImage(art,0,0,256,256);map.needsUpdate=true}
  calm.then(()=>{art.src='uploads/monet-morning-seine-graded-sm.webp'})
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{now:{value:0},behind:{value:map},part:{value:new T.Vector4(0,0,1,1)},paper:{value:0},floor_:{value:-1}},
    vertexShader:`
      attribute vec4 from,speed;uniform float now;uniform vec4 part;varying vec2 q,way,at;varying float a,quick,fine;
      void main(){
        float t=now-from.w,size=speed.w,lot=fract(from.x*71.3+speed.x*37.7+speed.y*13.1);
        if(t<-${HANG.toFixed(2)}||t>${LIFE.toFixed(2)}){gl_Position=vec4(2.,2.,2.,1.);return;}
        // It swells where it hangs before it lets go.
        float hang=min(0.,t),ripe=smoothstep(-${HANG.toFixed(2)},-.04,hang);t=max(0.,t);
        // Air slows them down, the small ones most.
        float drag=1.+.028/size,go=(1.-exp(-drag*t))/drag;
        vec3 here_=from.xyz+speed.xyz*go-vec3(0.,.5*${FALL.toFixed(1)}*t*t+size*ripe*.7,0.);
        vec3 v=speed.xyz*exp(-drag*t)-vec3(0.,${FALL.toFixed(1)}*t,0.);
        vec4 here=modelViewMatrix*vec4(here_,1.);
        way=(modelViewMatrix*vec4(v,0.)).xy;float fast=length(way);
        way=fast>.001?way/fast:vec2(0.,-1.);
        // Torn off long, then round again, swinging to and fro. The eye smears the fast ones.
        float swing=sin(t*(21.+lot*15.)+lot*6.3)*.2*exp(-t*2.6)*smoothstep(.012,.04,size),torn=exp(-t*13.)*step(.0001,t);
        float tall=(1.+swing+torn*1.3)*(1.+min(1.1,fast*.05*(1.+.012/size))),wide=(1.-swing*.6)/(1.+torn*.35);
        if(hang<0.){tall=1.+.35*ripe;wide=1.;}
        here.xy+=size*mix(.2,1.,ripe)*(position.x*wide*vec2(-way.y,way.x)+position.y*tall*way);
        q=position.xy;quick=min(1.,fast*.05);
        a=smoothstep(${LIFE.toFixed(2)},${(LIFE-.35).toFixed(2)},t)*mix(1.,.8,quick);
        gl_Position=projectionMatrix*here;
        at=part.xy+(gl_Position.xy/gl_Position.w*.5+.5)*part.zw;
        fine=torn;
      }`,
    fragmentShader:`
      uniform sampler2D behind;uniform float paper,floor_;varying vec2 q,way,at;varying float a,quick,fine;
      void main(){
        // Only while it is being torn off does it have a tail.
        float r=length(vec2(q.x/mix(1.,mix(.3,1.,smoothstep(-1.,.5,q.y)),fine),q.y));
        float aa=fwidth(r),k=1.-smoothstep(1.-aa*1.3,1.,r);
        if(k<=.003)discard;
        vec2 s=q.x*vec2(-way.y,way.x)+q.y*way;
        float bend=r*r;
        vec3 col=texture2D(behind,clamp(at-s*(.09+.2*bend),.01,.99),1.).rgb;
        col=mix(mix(col,vec3(dot(col,vec3(.3,.55,.15))),.2)*1.18+.05,vec3(.9,.905,.9)-.1*s.y,paper);
        // The sky comes in from above, is gathered, and leaves below.
        col*=mix(1.,.5,smoothstep(.62,.98,r)*(.62+.38*s.y));
        col+=vec3(1.,.95,.86)*smoothstep(.35,.86,r)*smoothstep(1.,.84,r)*smoothstep(-.05,-.85,s.y)*.5;
        // The window it is lit by, and that window again on the far side.
        vec2 w=abs(s-vec2(-.32,.42)-vec2(.12*s.y,-.1*s.x));
        float glint=smoothstep(.22,.12,w.x)*smoothstep(.17,.08,w.y);
        col+=vec3(1.05)*glint+smoothstep(.13,.02,length(s-vec2(.36,-.5)))*.45;
        // Too small to see into: a point of light.
        float tiny=smoothstep(.22,.6,aa);
        col=mix(col,vec3(.93,.93,.92),tiny*.62);
        k*=step(floor_,at.y);
        gl_FragColor=vec4(min(col,1.),k*a*mix(mix(.86,1.,smoothstep(.4,1.,r)),.8,tiny));
      }`
  })
  const mesh=new T.Mesh(shape,material)
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5
  scene.add(mesh)
  let next=0,last=-9,wild=-9,owed=0,fresh=false
  function add(now,x,y,z,vx,vy,vz,size){
    const i=next
    from.setXYZW(i,x,y,z,now);speed.setXYZW(i,vx,vy,vz,size)
    next=(next+1)%MAX;last=Math.max(last,now);fresh=true
    return i
  }
  const any=(a,b)=>a+Math.random()*(b-a)
  // Mostly spray, some drops, a few that are big enough to look into.
  const girth=()=>{const n=Math.random();return n<.55?any(.006,.015):n<.91?any(.016,.036):any(.04,.074)}
  return {
    get alive(){return mesh.visible},
    // Flying about, so that they need the whole window.
    get wild(){return mesh.visible&&wild>-9},
    // Off the head as it whips round. turn: how fast and which way.
    fling(now,dt,force,turn,x=0,y=0){
      owed+=dt*600*force;wild=now
      for(;owed>1;owed--){
        const a=any(0,Math.PI*2),side=Math.cos(a),up=Math.sin(a),front=any(-.5,1),out=any(2.6,7.6)*(.55+.45*force),size=girth()
        const vx=side*out*1.25+turn*any(.4,2.6),vy=up*out*.8+any(.9,3.4),vz=front*any(.2,4.2),px=x+side*1.42,py=y+up*.98+.05
        add(now,px,py,front*.7,vx,vy,vz,size)
        // A big one pulls a thread behind it, and the thread breaks up into beads.
        if(size>.024)for(let n=1;n<4;n++){const k=1-n*.055-Math.random()*.02;add(now,px,py,front*.7,vx*k,vy*k,vz*k,size*any(.16,.42))}
      }
    },
    // Running off underneath.
    drip(now,dt,rate,x=0,y=0){
      owed+=dt*rate;wild=now
      for(;owed>1;owed--)add(now,x+any(-1.2,1.2),y-any(.75,1.15),any(-.3,.7),any(-.2,.2),any(-.7,0),any(-.15,.2),Math.pow(Math.random(),1.6)*.04+.011)
    },
    // One that gathers at an edge and falls when it is heavy enough. move() keeps it there.
    hang(now,x,y,z,size){
      const i=add(now+HANG,x,y,z,0,0,0,size)
      return {falls:now+HANG,move(x,y,z){from.setXYZ(i,x,y,z);fresh=true}}
    },
    // part: which part of the window is being drawn, counted from the bottom left.
    // paper: over the page rather than the river. floor: where they come to an end.
    update(now,part,paper=0,floor=-1){
      const on=now-last<LIFE
      if(now-wild>LIFE)wild=-9
      material.uniforms.paper.value=paper;material.uniforms.floor_.value=floor
      mesh.visible=on
      if(!on)return
      material.uniforms.now.value=now
      if(part)material.uniforms.part.value.set(...part)
      if(fresh){from.needsUpdate=speed.needsUpdate=true;fresh=false}
    }
  }
}
