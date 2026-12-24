// Snow in the air around the robot, once it has come off it. Every bit is worked out from
// where and when it left, so all of them together are one draw call. The big ones are
// lumps with a light and a shaded side, the small ones a powder that hangs a moment longer.
import * as T from './vendor/three.module.min.js'
const MAX=520,LIFE=1.9
const any=(a,b)=>a+Math.random()*(b-a)

export function createFlakes(scene){
  const shape=new T.BufferGeometry(),slot=()=>{const a=new T.BufferAttribute(new Float32Array(MAX*4),4);a.setUsage(T.DynamicDrawUsage);return a}
  const from=slot(),speed=slot()
  for(let i=0;i<MAX;i++)from.setW(i,-99)
  shape.setAttribute('position',new T.BufferAttribute(new Float32Array(MAX*3),3))
  shape.setAttribute('from',from);shape.setAttribute('speed',speed)
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{now:{value:0},high:{value:1}},
    vertexShader:`
      attribute vec4 from,speed;uniform float now,high;varying float a,lump,lot;
      void main(){
        float t=now-from.w,size=speed.w;lot=fract(from.x*71.3+speed.x*37.7+speed.y*13.1);
        if(t<0.||t>${LIFE.toFixed(2)}){gl_Position=vec4(2.,2.,2.,1.);return;}
        // The air stops the small ones almost at once, and then they only sink.
        float drag=1.1+.05/size,go=(1.-exp(-drag*t))/drag;
        vec3 p=from.xyz+speed.xyz*go;
        p.y-=8.2/drag*(t-go);
        p.xz+=vec2(sin(t*3.1+lot*6.3),cos(t*2.6+lot*9.))*.09*t*smoothstep(.05,.015,size);
        vec4 here=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*here;
        gl_PointSize=max(1.5,size*projectionMatrix[1][1]*high/-here.z);
        lump=smoothstep(.022,.05,size);
        a=smoothstep(${LIFE.toFixed(2)},${(LIFE*.5).toFixed(2)},t)*mix(.72,1.,lump)*smoothstep(0.,.05,t);
        // Away from the medals there is only so much canvas around it. None of it stops short.
        vec2 rim=abs(gl_Position.xy/gl_Position.w);a*=smoothstep(1.,.84,max(rim.x,rim.y));
      }`,
    fragmentShader:`
      varying float a,lump,lot;
      void main(){
        vec2 q=(gl_PointCoord-.5)*2.;q.y=-q.y;
        // No two the same shape.
        float w=atan(q.y,q.x),r=length(q)*(1.+lump*(.13*sin(w*3.+lot*6.3)+.08*sin(w*5.+lot*17.)));
        float k=smoothstep(1.,mix(.1,.78,lump),r);
        if(k<.01)discard;
        float up=q.y*.8-q.x*.3+.25*sin(q.x*5.+lot*9.)*sin(q.y*4.+lot*5.);
        vec3 c=mix(vec3(.58,.66,.79),vec3(.985,.99,1.),smoothstep(-.75,.35,up));
        c=mix(vec3(.83,.88,.95),c,lump);
        gl_FragColor=vec4(c,k*a);
      }`})
  const points=new T.Points(shape,material)
  points.frustumCulled=false;points.visible=false;points.renderOrder=6
  scene.add(points)
  let next=0,last=-9,fresh=false
  function add(now,x,y,z,vx,vy,vz,size){
    from.setXYZW(next,x,y,z,now);speed.setXYZW(next,vx,vy,vz,size)
    next=(next+1)%MAX;last=now;fresh=true
  }
  // Mostly powder, and a few lumps.
  const girth=()=>{const n=Math.random();return n<.62?any(.012,.03):n<.93?any(.032,.07):any(.075,.125)}
  return {
    get alive(){return points.visible},
    // Thrown off its head as that snaps forward. much: how much of it there was.
    burst(now,much,x=0,y=0){
      for(let n=Math.round(90+300*much);n--;){
        const u=any(-1.35,1.35),d=any(-.55,.6),size=girth()
        add(now+Math.random()*.05,x+u,y+any(1.02,1.26)-.14*Math.abs(u),d,u*any(.5,2.1)+any(-.9,.9),any(.6,4.3),any(.6,5.6),size)
      }
    },
    // A load of it coming down on its head, where it is lost in what is lying there already,
    // and the powder that flies up as it lands.
    drop(now,much,x=0){
      for(let n=Math.round(130+90*much);n--;){
        const u=any(-1,1)*any(.15,1),lump=n%6===0
        // The powder is held up by the air, so it sets off sooner and trails behind.
        add(now+Math.random()*(lump?.12:.2),x+u*1.1,any(1.85,2.25),any(-.5,.45),any(-.2,.2),lump?any(-2.3,-1.5):any(-4.2,-2.6),0,lump?any(.036,.066):any(.011,.03))
      }
    },
    dust(now,x,y){for(let n=70;n--;){const u=any(-1.2,1.2);add(now+Math.random()*.05,x+u,y+1.2-.14*Math.abs(u),any(-.3,.6),u*any(.4,1.4),any(.3,1.7),any(0,1.2),any(.012,.04))}},
    // Shaken off to one side. way: which one.
    fling(now,much,x,y,way){
      for(let n=Math.round(12+38*much);n--;){
        const u=any(-1.4,1.4)
        add(now+Math.random()*.05,x+u,y+any(.98,1.2)-.14*Math.abs(u),any(-.5,.6),way*any(.4,3.4)+u*.7,any(.5,2.9),any(-.2,2.6),girth()*.9)
      }
    },
    // The little there is on the ball.
    puff(now,x,y,way){for(let n=46;n--;)add(now,x+any(-.15,.15),y+any(-.02,.2),any(-.12,.16),way*any(.2,2.3)+any(-.7,.7),any(.1,2.2),any(-.4,1.3),girth()*.72)},
    update(now,high){
      points.visible=now-last<LIFE+.06
      if(!points.visible)return
      material.uniforms.now.value=now;material.uniforms.high.value=high
      if(fresh){from.needsUpdate=speed.needsUpdate=true;fresh=false}
    }
  }
}
