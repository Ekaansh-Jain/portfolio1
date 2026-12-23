'use strict'
// The painting at the end of the page, as something you can fall into. The river
// in it moves; when the robot dives in, a ring runs out through the whole picture.
{
  const lake=document.querySelector('.lake'),canvas=lake.querySelector('.water')
  const still=matchMedia('(prefers-reduced-motion: reduce)'),dialog=document.querySelector('dialog')
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true})
  // Where the far bank meets the water, as a share of the painting's height.
  const BANK=.543,RINGS=8
  const picture={w:1800,h:1582}
  let wake=()=>{}
  let W=1,H=1,ratio=1,crop=.5,raf=0,visible=false,ready=false,broken=false,last=0
  const rings=[],drops={at:-9,x:0,y:0,size:1}
  // Same crop as background-size:cover, so nothing shifts when this takes over.
  const horizon=()=>{const s=Math.max(W/picture.w,H/picture.h)*picture.h;return (H-s)/2+BANK*s}
  lake.horizon=()=>horizon()/H
  const seconds=()=>performance.now()/1000
  function ring(x,y,power,round=0){
    if(still.matches)return
    rings.push({x,y,power,round,at:seconds()})
    if(rings.length>RINGS)rings.shift()
    wake()
  }
  const local=e=>{const r=lake.getBoundingClientRect();return [e.x-r.left,e.y-r.top]}
  lake.addEventListener('pointerdown',e=>{const [x,y]=local({x:e.clientX,y:e.clientY});ring(x,y,y>horizon()?1:.55,y>horizon()?0:1)})
  lake.addEventListener('ripple',e=>{const [x,y]=local(e.detail);ring(x,y,e.detail.power||1)})
  lake.addEventListener('plunge',e=>{
    const [x,y]=local(e.detail)
    ring(x,y,3.1,1);ring(x,y,1.7)
    setTimeout(()=>ring(x,y,1.1),190);setTimeout(()=>ring(x,y,.7),420)
    Object.assign(drops,{at:seconds(),x,y,size:e.detail.w})
  })

  if(gl)start()
  function start(){
    const make=(vertex,fragment,names)=>{
      const program=gl.createProgram()
      for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s)
      }
      gl.bindAttribLocation(program,0,'s');gl.linkProgram(program)
      return {program,at:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(program,n)]))}
    }
    const surface=make('attribute vec4 s;void main(){gl_Position=vec4(s.xy,0.,1.);}',`
      precision highp float;
      uniform sampler2D art;uniform vec2 view,size;uniform float t,ratio,bank,crop;
      uniform vec4 ring[${RINGS}];uniform float round_[${RINGS}];uniform vec4 bot;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec2 p=vec2(gl_FragCoord.x,view.y*ratio-gl_FragCoord.y)/ratio;
        float unit=view.y/800.,z=clamp((p.y-bank)/(view.y-bank),0.,1.),wet=smoothstep(0.,.05,z);
        vec2 off=vec2(0.);float light=0.;
        // The river: long swells, closer together towards the far bank.
        float far=log(z*9.+1.);
        off.x+=wet*(sin(far*34.-t*1.5+p.x*.006/unit)*2.6+sin(far*13.+t*.8-p.x*.003/unit)*4.8)*(.25+z)*unit;
        off.y+=wet*sin(p.x*.011/unit+far*21.+t*1.1)*1.7*(.2+z)*unit;
        for(int i=0;i<${RINGS};i++){
          vec4 r=ring[i];
          if(r.w<=0.)continue;
          float up=round_[i];
          vec2 d=p-r.xy;d.y*=mix(3.1,1.,up);
          float far_=length(d)+.001,front=r.z*mix(300.,760.,up)*unit,wide=mix(46.,150.,up)*unit*(1.+r.z*.7);
          float x=(far_-front)/wide,hill=exp(-x*x)*smoothstep(0.,.12,r.z);
          float amp=r.w*exp(-r.z*mix(1.9,1.25,up))*hill*mix(max(wet,.0),1.,up);
          float wave=sin(x*mix(7.5,5.2,up));
          off+=normalize(d)*wave*amp*mix(5.,11.,up)*unit;
          light+=cos(x*mix(7.5,5.2,up))*amp*mix(.1,.075,up);
        }
        // Water gives way around whatever floats in it.
        if(bot.w>0.){
          vec2 d=(p-bot.xy)/(bot.z*vec2(.36,.085));
          float r=length(d);
          float rippling=sin(r*6.2-t*3.1)*exp(-max(0.,r-.9)*1.05)*smoothstep(.7,1.1,r)*bot.w*wet;
          off.y+=rippling*bot.z*.016;light+=rippling*.12-exp(-pow((r-.92)*3.4,2.))*.2*bot.w*step(bot.y-bot.z*.02,p.y+bot.z*.03);
        }
        float s=max(view.x/size.x,view.y/size.y);
        vec2 shown=size*s,uv=(p+off-(view-shown)*vec2(crop,.5))/shown;
        vec3 col=texture2D(art,uv).rgb;
        float lum=dot(col,vec3(.3,.5,.2));
        // Light catching the tops of the swells, only where the sky already falls on them.
        float glint=noise(vec2(p.x*.022/unit+t*.12,far*62.-t*.55))*noise(vec2(p.x*.05/unit-t*.2,far*95.+t*.4));
        col+=vec3(1.,.9,.76)*smoothstep(.5,.78,glint)*wet*smoothstep(.36,.72,lum)*.42;
        col*=1.+light;col+=max(0.,light)*.09;
        gl_FragColor=vec4(col,1.);
      }`,['art','view','size','t','ratio','bank','crop','ring','round_','bot'])
    // What is thrown up when something falls in.
    const spray=make(`
      attribute vec4 s;uniform vec2 view;uniform float t,ratio;uniform vec3 from;varying float a;varying vec3 c;
      void main(){
        float turn=(s.x-.5)*2.5,k=.45+s.y;
        vec2 v=vec2(sin(turn)*1.9,-cos(turn)*3.1)*k*from.z;
        vec2 p=from.xy+vec2((s.z-.5)*.5*from.z,0.)+v*t+vec2(0.,4.6*from.z*t*t);
        gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=(1.6+s.w*s.w*.052*from.z)*ratio*(1.-t*.35);
        a=step(p.y,from.y+2.)*step(.001,t)*smoothstep(1.5,1.1,t);
        c=mix(mix(vec3(.55,.62,.78),vec3(.93,.86,.86),s.z),vec3(.98,.97,.95),step(.62,s.w));
      }`,'precision mediump float;varying float a;varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;float k=smoothstep(.5,.4,length(q))*a;gl_FragColor=vec4(c*(1.+.3*smoothstep(.3,.0,length(q+.14)))*k,k);}',['view','t','ratio','from'])
    const quad=gl.createBuffer(),beads=gl.createBuffer(),COUNT=150
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,0,3,-1,0,0,-1,3,0,0]),gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER,beads);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:COUNT*4},Math.random),gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    const art=gl.createTexture(),img=new Image()
    img.onload=()=>{
      picture.w=img.naturalWidth;picture.h=img.naturalHeight
      gl.bindTexture(gl.TEXTURE_2D,art)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)
      ready=true;fit()
    }
    img.src='uploads/monet-morning-seine-graded.jpg'
    function fit(){
      ratio=Math.min(devicePixelRatio,1.5)
      W=canvas.clientWidth;H=canvas.clientHeight
      if(!W||!H)return
      crop=parseFloat(getComputedStyle(lake).backgroundPositionX)/100
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
      wake()
    }
    function frame(now){
      raf=0
      if(!visible||!ready||broken||document.hidden||dialog.open)return
      const t=now/1000,lively=rings.length||t-drops.at<1.6||lake.swimmer
      // Left alone, half the frames are plenty.
      if(!lively&&now-last<31&&!still.matches)return wake()
      last=now
      while(rings.length&&t-rings[0].at>4)rings.shift()
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.useProgram(surface.program)
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
      const a=surface.at,data=new Float32Array(RINGS*4),kind=new Float32Array(RINGS)
      rings.forEach((r,i)=>{data.set([r.x,r.y,t-r.at,r.power],i*4);kind[i]=r.round})
      gl.uniform2f(a.view,W,H);gl.uniform2f(a.size,picture.w,picture.h);gl.uniform1f(a.t,still.matches?3:t%4000);gl.uniform1f(a.ratio,ratio);gl.uniform1f(a.bank,horizon());gl.uniform1f(a.crop,crop)
      gl.uniform4fv(a.ring,data);gl.uniform1fv(a.round_,kind)
      const s=lake.swimmer
      if(s){const [x,y]=local(s);gl.uniform4f(a.bot,x,y,s.w,s.on)}else gl.uniform4f(a.bot,0,0,1,0)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(t-drops.at<1.5){
        gl.useProgram(spray.program)
        gl.bindBuffer(gl.ARRAY_BUFFER,beads);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
        gl.uniform2f(spray.at.view,W,H);gl.uniform1f(spray.at.t,t-drops.at);gl.uniform1f(spray.at.ratio,ratio);gl.uniform3f(spray.at.from,drops.x,drops.y,drops.size)
        gl.drawArrays(gl.POINTS,0,COUNT)
      }
      if(!still.matches)wake()
    }
    wake=()=>{if(!raf&&visible)raf=requestAnimationFrame(frame)}
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;canvas.style.display='none'})
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(lake)
    new ResizeObserver(fit).observe(canvas)
    document.addEventListener('visibilitychange',()=>wake())
    dialog.addEventListener('close',()=>wake())
    still.addEventListener('change',()=>wake())
  }
  if(!gl)new ResizeObserver(()=>{W=lake.clientWidth;H=lake.clientHeight}).observe(lake)
}
