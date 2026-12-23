// Water thrown off the robot. Every drop is worked out from where and when it left, so
// they cost nothing but one draw call. They live in the robot's own scene, which puts
// them behind it and in front of it, and lets them fly right past the camera.
import * as T from './vendor/three.module.min.js'
const MAX=420,LIFE=1.25,FALL=9.5

export function createDrops(scene){
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3))
  shape.setIndex([0,1,2,0,2,3])
  shape.instanceCount=MAX
  const slot=n=>{const a=new T.InstancedBufferAttribute(new Float32Array(MAX*n),n);a.setUsage(T.DynamicDrawUsage);return a}
  const from=slot(4),speed=slot(4)
  shape.setAttribute('from',from);shape.setAttribute('speed',speed)
  for(let i=0;i<MAX;i++)from.setW(i,-99)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{now:{value:0}},
    vertexShader:`
      attribute vec4 from,speed;uniform float now;varying vec2 q;varying float a;
      void main(){
        float t=now-from.w,size=speed.w;
        if(t<0.||t>${LIFE.toFixed(2)}){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Air slows them down, the small ones most.
        float drag=1.6+.05/size,go=(1.-exp(-drag*t))/drag;
        vec3 at=from.xyz+speed.xyz*go-vec3(0.,.5*${FALL.toFixed(1)}*t*t,0.);
        vec3 v=speed.xyz*exp(-drag*t)-vec3(0.,${FALL.toFixed(1)}*t,0.);
        vec4 here=modelViewMatrix*vec4(at,1.);
        vec2 way=(modelViewMatrix*vec4(v,0.)).xy;float fast=length(way);
        way=fast>.001?way/fast:vec2(0.,-1.);
        // Drawn out along the way it is going.
        here.xy+=size*(position.x*vec2(-way.y,way.x)+position.y*way*(1.+min(2.4,fast*.2)));
        q=vec2(position.x,position.y);
        a=smoothstep(0.,.03,t)*smoothstep(${LIFE.toFixed(2)},${(LIFE-.3).toFixed(2)},t);
        gl_Position=projectionMatrix*here;
      }`,
    fragmentShader:`
      varying vec2 q;varying float a;
      void main(){
        // Blunt in front, thin behind.
        float wide=mix(.42,1.,smoothstep(-1.,.45,q.y)),r=length(vec2(q.x/wide,q.y));
        float aa=fwidth(r)*1.2,k=1.-smoothstep(1.-aa,1.,r);
        if(k<=0.)discard;
        // A drop turns what is behind it upside down: light below, dark on top.
        vec3 col=mix(vec3(.93,.96,.98),vec3(.35,.46,.58),smoothstep(-.7,.9,q.y));
        col=mix(col,vec3(.16,.23,.33),smoothstep(.62,1.,r)*.7);
        col+=smoothstep(.34,.1,length(q-vec2(-.26,.3)));
        gl_FragColor=vec4(min(col,1.),k*a*mix(.78,.95,smoothstep(.5,1.,r)));
      }`
  })
  const mesh=new T.Mesh(shape,material)
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5
  scene.add(mesh)
  let next=0,last=-9,owed=0
  function add(now,x,y,z,vx,vy,vz,size){
    from.setXYZW(next,x,y,z,now);speed.setXYZW(next,vx,vy,vz,size)
    next=(next+1)%MAX;last=now
  }
  const any=(a,b)=>a+Math.random()*(b-a)
  return {
    get alive(){return mesh.visible},
    // Off the head as it whips round. turn: how fast and which way.
    fling(now,dt,force,turn,x=0,y=0){
      owed+=dt*330*force
      for(;owed>1;owed--){
        const a=any(0,Math.PI*2),side=Math.cos(a),up=Math.sin(a),front=any(-.5,1)
        const out=any(2.6,7.6)*(.55+.45*force)
        add(now,x+side*1.42,y+up*.98+.05,front*.7,side*out*1.25+turn*any(.4,2.6),up*out*.8+any(.9,3.4),front*any(.2,4.2),Math.pow(Math.random(),2.4)*.062+.016)
      }
    },
    // Running off underneath.
    drip(now,dt,rate,x=0,y=0){
      owed+=dt*rate
      for(;owed>1;owed--)add(now,x+any(-1.2,1.2),y-any(.75,1.15),any(-.3,.7),any(-.35,.35),any(-.9,.2),any(-.2,.3),Math.pow(Math.random(),2)*.05+.018)
    },
    update(now){
      const on=now-last<LIFE
      mesh.visible=on
      if(!on)return
      material.uniforms.now.value=now
      from.needsUpdate=speed.needsUpdate=true
    }
  }
}
