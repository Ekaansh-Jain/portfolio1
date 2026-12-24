'use strict'
// Snowfall in front of the Magpie. Every flake is a pure function of time, so
// thousands of them cost one draw call and nothing on the main thread. When a chapter
// turns, the wind picks up and carries them across, then drops again.
{
  const scene=document.querySelector('.history'),canvas=scene.querySelector('.flurry')
  const still=matchMedia('(prefers-reduced-motion: reduce)'),dialog=document.querySelector('dialog')
  const gl=!quality.none&&canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true})
  if(gl){
    const COUNT=innerWidth<800?2400:7000,BURST=170,DENSER=.28
    const noise=`
      vec2 wind(vec3 p,float t){return vec2(
        sin(p.y*3.1+t*.42+p.z*4.)*.5+sin(p.y*7.3-t*.61+p.x*3.)*.3+sin(t*.17+p.z*9.)*.55,
        cos(p.x*4.2+t*.5+p.z*6.)*.35);}`
    const fall=`
      attribute vec4 s;uniform vec2 view,blow;uniform float t,ratio;uniform vec4 hand;varying float a,soft;${noise}
      void main(){
        float z=s.z*s.z,near=mix(.32,1.,s.z);
        // Three depths: dust far off, flakes in the scene, a few large ones by the lens.
        vec2 p=vec2(s.x*1.3-.15,s.y);
        p.y=fract(p.y+t*mix(.018,.075,z)*(.75+s.w*.5));
        p+=wind(vec3(p,s.z),t)*vec2(.05,.022)*near*(1.+abs(blow.y)*1.2);
        p.x=fract((p.x+.15+t*.009*near+blow.x*near*(.7+s.w*.6))/1.3)*1.3-.15;
        p.y-=abs(blow.y)*.05*s.w*near;
        p.y=p.y*1.12-.06;
        vec2 q=p*view,d=q-hand.xy;
        float f=exp(-dot(d,d)/(view.y*view.y*.028))*near;
        q+=hand.zw*f*1.35+normalize(d+.01)*f*length(hand.zw)*.55;
        gl_Position=vec4(q/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        float lens=smoothstep(.965,1.,s.z);
        gl_PointSize=(mix(1.3,5.6,z)+lens*(9.+s.w*15.))*ratio*view.y/900.;
        soft=lens;
        a=mix(.45,.98,z)*mix(1.,.3,lens)*smoothstep(-.05,.05,p.y)*smoothstep(1.03,.9,p.y);
      }`
    const burst=`
      attribute vec4 s;uniform vec2 view;uniform float t,ratio;uniform vec4 hand;varying float a,soft;
      void main(){
        // hand.xy: where it was shaken off, hand.z: size of the robot, hand.w: from under
        // its feet instead, as it lands
        float turn=s.x*6.2832,k=1.-exp(-t*3.2);
        vec2 q=hand.xy+vec2(cos(turn)*.27,-.17+sin(turn)*.05)*hand.z;
        q+=vec2(cos(turn)*(.35+s.y),-.28-s.z*.55)*hand.z*k+vec2(sin(t*3.+s.w*20.)*5.,t*t*hand.z*(.34+s.w*.3));
        vec2 low=hand.xy+vec2(cos(turn)*.21,.27+sin(turn)*.035)*hand.z+vec2(cos(turn)*(.12+s.y*.34),-(.05+s.z*s.z*.2))*hand.z*k+vec2(0.,t*t*hand.z*(.1+s.w*.14));
        q=mix(q,low,hand.w);
        gl_Position=vec4(q/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=(2.+s.w*s.w*8.)*ratio*view.y/900.;soft=0.;
        a=smoothstep(1.9,.8,t)*step(0.,t)*mix(1.,.8,hand.w);
      }`
    const paint='precision mediump float;varying float a,soft;void main(){float d=length(gl_PointCoord-.5)*2.;float k=a*mix(smoothstep(1.,.35,d),smoothstep(1.,.55,d)*(.6+.4*smoothstep(.4,.95,d)),soft);gl_FragColor=vec4(vec3(.985,.99,1.)*k,k);}'
    const build=vertex=>{
      const program=gl.createProgram()
      for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,paint]]){
        const shader=gl.createShader(kind)
        gl.shaderSource(shader,source)
        gl.compileShader(shader);gl.attachShader(program,shader)
      }
      gl.bindAttribLocation(program,0,'s')
      gl.linkProgram(program)
      const at=Object.fromEntries(['view','t','ratio','hand','blow'].map(n=>[n,gl.getUniformLocation(program,n)]))
      return {program,at}
    }
    const flakes=build(fall),puff=build(burst)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:Math.ceil(COUNT*(1+DENSER*2))*4},Math.random),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    let W=1,H=1,ratio=1,raf=0,visible=false,last=0
    let x=-9999,y=0,vx=0,vy=0,px=0,py=0,shaken=null,broken=false
    // How far the wind has carried everything so far, and how hard it blows.
    let blown=0,gust=0,push=0,chapter=0,thick=1
    function fit(){
      ratio=Math.min(devicePixelRatio,quality.pick(1.25,1.5,2))
      W=canvas.clientWidth;H=canvas.clientHeight
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
      wake()
    }
    function use({program,at},time,hand){
      gl.useProgram(program)
      gl.uniform2f(at.view,W,H);gl.uniform1f(at.t,time);gl.uniform1f(at.ratio,ratio);gl.uniform4f(at.hand,...hand);gl.uniform2f(at.blow,blown,gust)
    }
    function frame(now){
      raf=0
      if(!visible||document.hidden||dialog.open||broken)return
      const dt=Math.min(.05,(now-last)/1000);last=now
      const drag=Math.exp(-dt*3.4)
      vx*=drag;vy*=drag
      gust+=(push-gust)*(1-Math.exp(-dt*5));push*=Math.exp(-dt*1.7)
      blown=(blown+gust*dt*.62)%1300
      // It snows harder with every chapter.
      thick+=(1+DENSER*chapter-thick)*(1-Math.exp(-dt*1.6))
      x+=(px-x)*(1-Math.exp(-dt*12));y+=(py-y)*(1-Math.exp(-dt*12))
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
      use(flakes,still.matches?40:now/1000%4000,[x,y,vx,vy])
      gl.drawArrays(gl.POINTS,0,Math.round(COUNT*thick*quality.pick(.45,.7,1)))
      if(shaken){
        const age=(now-shaken.at)/1000
        if(age>2)shaken=null
        else{use(puff,age,[shaken.x,shaken.y,shaken.w,shaken.low]);gl.drawArrays(gl.POINTS,0,BURST)}
      }
      if(!still.matches)wake()
    }
    function wake(){if(!raf&&visible)raf=requestAnimationFrame(frame)}
    scene.addEventListener('pointermove',e=>{
      const r=scene.getBoundingClientRect(),nx=e.clientX-r.left,ny=e.clientY-r.top
      if(px){vx=Math.max(-90,Math.min(90,vx+(nx-px)*.42));vy=Math.max(-90,Math.min(90,vy+(ny-py)*.42))}
      else{x=nx;y=ny}
      px=nx;py=ny
    },{passive:true})
    scene.addEventListener('chapter',e=>{
      if(!still.matches)push=e.detail<chapter?-1.25:1.25
      chapter=e.detail
    })
    scene.addEventListener('shake',e=>{
      if(still.matches)return
      const r=scene.getBoundingClientRect()
      shaken={x:e.detail.x-r.left,y:e.detail.y-r.top,w:e.detail.w,low:Number(!!e.detail.low),at:performance.now()}
    })
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true})
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=performance.now();wake()}).observe(canvas)
    new ResizeObserver(fit).observe(canvas)
    quality.on(fit)
    document.addEventListener('visibilitychange',wake)
    dialog.addEventListener('close',wake)
    still.addEventListener('change',wake)
  }
}
