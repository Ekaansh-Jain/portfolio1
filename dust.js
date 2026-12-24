'use strict'
// A sheet of fine dots behind the whole page, the same dots as the robot's screen.
// It folds slowly like silk and slides with depth as the page scrolls. The pointer and
// the robot push it aside as they pass, and what happens on the page runs through it as
// a wave. The graphics chip places every dot; only the pushing is worked out here, on a
// coarse net that the dots hang from, so there can be a great many of them.
//
// Anything can send a wave: dispatchEvent(new CustomEvent('wave',{detail:{x,y,power,reach,color}}))
{
  const canvas=document.querySelector('.dust'),stage=document.querySelector('#stage')
  const main=document.querySelector('main'),dialog=document.querySelector('dialog')
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true})
  quality.look(gl)
  if(gl&&!quality.none){
    const EDGE=90,DEPTH=.16,CELL=26,WAVES=5
    // The three slow waves of the sheet. Where they draw the dots together, a fold appears.
    const program=gl.createProgram()
    const compile=(kind,source)=>{
      const shader=gl.createShader(kind)
      gl.shaderSource(shader,'#version 300 es\n'+source);gl.compileShader(shader);gl.attachShader(program,shader)
    }
    compile(gl.VERTEX_SHADER,`precision highp float;precision highp int;precision highp sampler2D;
      const float EDGE=${EDGE}.;
      uniform vec2 view,cell;uniform ivec2 net;uniform int cols;uniform float ratio,t,off,gap,span,size,ink;
      uniform sampler2D field;uniform vec4 waves[${WAVES}];uniform vec4 hues[${WAVES}];uniform vec4 lamp;uniform vec3 tint;
      out float a;out vec3 c;
      float hash(int n){uint x=uint(n)*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return float((x>>22u)^x)/4294967295.;}
      vec4 node(int x,int y){return texelFetch(field,ivec2(clamp(x,0,net.x-1),(y+net.y)%net.y),0);}
      void main(){
        int i=gl_VertexID%cols,j=gl_VertexID/cols;
        float own=hash(gl_VertexID);
        vec2 h=vec2((float(i)+float(j&1)*.5)*gap-EDGE,float(j)*gap*.8660254);
        float x=h.x,y=mod(h.y-off,span)-EDGE,v=y+off;
        // How far the net has been pushed here.
        vec2 g=vec2((x+EDGE)/cell.x,h.y/cell.y),f=fract(g);ivec2 n=ivec2(floor(g));
        vec4 push=mix(mix(node(n.x,n.y),node(n.x+1,n.y),f.x),mix(node(n.x,n.y+1),node(n.x+1,n.y+1),f.x),f.y);
        float p=.0058*x+.0044*v+t*.15+.9*sin(v*.0021-t*.06);
        float q=-.0035*x+.0081*v-t*.115+1.25*sin(x*.0024+t*.05);
        float r=.0108*x-.0046*v+t*.19;
        float s=.0149*x+.0171*v-t*.23+.8*sin(x*.0051-t*.07);
        float A=cos(p)*46.,B=cos(q)*44.,C=cos(r)*19.,D=cos(s)*10.;
        float fold=sin(p)*.335+sin(q)*.388+sin(r)*.223+sin(s)*.227;
        vec2 at=vec2(x+A*.797-B*.397+C*.92+D*.657,y+A*.604+B*.918-C*.392+D*.754)+push.xy*(.95+own*.1);
        float lit=clamp((fold+.5)/1.3,0.,1.),k=lit*lit*(3.-2.*lit);
        float quick=min(1.,push.w),z=.42+k*1.85+own*.22+quick*.9;
        a=.1+k*.55+quick*.2;
        c=vec3(.4,.388,.368);
        // The dots around the television take on the colour of what is on.
        float near=lamp.w*smoothstep(1.,.25,length((at-lamp.xy)/lamp.z));
        c=mix(c,tint,near*.85);a+=near*.12;z+=near*.25;
        float warm=min(1.,push.z);
        c=mix(c,vec3(1.,.28,.04),warm*.9);a+=warm*.3;z+=warm*.7;
        for(int w=0;w<${WAVES};w++){
          vec4 o=waves[w];
          if(o.w<=0.)continue;
          vec2 d=at-o.xy;float far=length(d)+.001,b=exp(-pow((far-o.z)/(46.+o.z*.11),2.))*o.w;
          at+=d/far*b*30.;z+=b*2.1;a+=b*.55;c=mix(c,hues[w].rgb,min(1.,b*1.6)*hues[w].a);
        }
        gl_Position=vec4(at/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        gl_PointSize=z*size*ratio+1.;a*=ink;
      }`)
    compile(gl.FRAGMENT_SHADER,`precision mediump float;in float a;in vec3 c;out vec4 color;
      void main(){
        float k=min(1.,a)*smoothstep(1.,.6,length(gl_PointCoord-.5)*2.);
        color=vec4(c*k,k);
      }`)
    gl.linkProgram(program);gl.useProgram(program)
    const at=new Proxy({},{get:(o,n)=>o[n]??=gl.getUniformLocation(program,n)})
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value)

    // How far the page has been scrolled, leaving out where it was put right by itself.
    const rolled=()=>scrollY-(stage.slid||0)
    let W=0,H=0,ratio=1,count=0,cols=1,span=1,gap=0,coarse=quality.pick(1.3,1,1),raf=0,visible=true,last=0,skip=false,lost=false,again=false
    let nx=1,ny=1,cx=CELL,cy=CELL,nodes=0,net,vel,now_
    let mx=-9999,my=-9999,ox=-9999,oy=-9999,scroll=0,energy=0,flat=true,lamp=0
    const tone=[.4,.39,.37]
    const channel=(hex,i)=>parseInt(hex.slice(1+i*2,3+i*2),16)/255
    const body={x:0,y:0,on:false},waves=[],spots=new Float32Array(WAVES*4),hues=new Float32Array(WAVES*4)
    function fit(){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      // A phone's address bar only changes the height; the weave can stay as it is.
      const same=w===W&&h<=span-EDGE*2&&gap&&!again
      again=false
      W=w;H=h
      ratio=Math.min(devicePixelRatio||1,quality.pick(1.25,1.5,2))
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
      gl.viewport(0,0,canvas.width,canvas.height)
      if(!same)lay()
      wake()
    }
    function lay(){
      gap=Math.max(W<800?7.6:8.2,Math.sqrt((W+EDGE*2)*(H+EDGE*2.4)/(.866*62000)))*coarse
      const row=gap*.8660254,rows=2*Math.ceil((H+EDGE*2)/row/2)
      cols=Math.ceil((W+EDGE*2)/gap);span=rows*row;count=cols*rows
      nx=Math.ceil((W+EDGE*2)/CELL)+1;ny=Math.round(span/CELL);cx=(W+EDGE*2)/(nx-1);cy=span/ny
      nodes=nx*ny
      // For every knot of the net: pushed sideways, pushed down, how warm, how quick.
      net=new Float32Array(nodes*4);vel=new Float32Array(nodes*2);now_=new Float32Array(nodes*2)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,nx,ny,0,gl.RGBA,gl.FLOAT,net)
      flat=true
    }
    // Where the knots are on the screen just now.
    let placed=false
    function place(t){
      if(placed)return
      placed=true
      const off=scroll*DEPTH
      for(let j=0,m=0;j<ny;j++)for(let i=0;i<nx;i++,m++){
        const x=i*cx-EDGE,y=((j*cy-off)%span+span)%span-EDGE,v=y+off
        const a=Math.cos(.0058*x+.0044*v+t*.15+.9*Math.sin(v*.0021-t*.06))*46
        const b=Math.cos(-.0035*x+.0081*v-t*.115+1.25*Math.sin(x*.0024+t*.05))*44
        now_[m*2]=x+a*.797-b*.397+net[m*4];now_[m*2+1]=y+a*.604+b*.918+net[m*4+1]
      }
    }
    // Drag along whatever is within reach of a thing that moved from a to b.
    function stir(ax,ay,bx,by,reach,grip,dt,t,heat){
      const sx=bx-ax,sy=by-ay,len=sx*sx+sy*sy
      if(len<.04)return
      place(t)
      const root=Math.sqrt(len),cap=Math.min(1,1700*dt/root)*grip/dt,ux=sx*cap,uy=sy*cap
      const r2=reach*reach,limit=r2*4.5,ease=Math.min(1,dt*12),hot=heat*Math.min(1,root/dt/900)
      for(let m=0;m<nodes;m++){
        const x=now_[m*2]-ax,y=now_[m*2+1]-ay
        const k=Math.max(0,Math.min(1,(x*sx+y*sy)/len))
        const qx=x-sx*k,qy=y-sy*k,d2=qx*qx+qy*qy
        if(d2>limit)continue
        const g=Math.exp(-d2/r2),f=g*.95*ease
        // Forward with it, and parting to either side.
        const side=(sx*qy-sy*qx)/root/reach
        vel[m*2]+=(ux-uy*side*.75-vel[m*2])*f
        vel[m*2+1]+=(uy+ux*side*.75-vel[m*2+1])*f
        if(hot)net[m*4+2]=Math.max(net[m*4+2],g*hot)
      }
      energy=1
    }
    function step(dt,t){
      placed=false
      if(rolled()!==scroll){scroll=rolled();energy=1}
      if(ox>-9000)stir(ox,oy,mx,my,Math.max(60,Math.min(125,W*.08)),.27,dt,t,0)
      ox=mx;oy=my
      const b=stage.bot
      if(b&&b.w>1){
        if(body.on&&Math.hypot(b.x-body.x,b.y-body.y)<W*.5)stir(body.x,body.y,b.x,b.y,b.w*.38,.26,dt,t,1)
        body.x=b.x;body.y=b.y;body.on=true
      }
      if(energy>.004||!flat){
        const drag=Math.exp(-dt*2.3),pull=4.2*dt,cool=Math.exp(-dt*1.35)
        let most=0
        for(let m=0;m<nodes;m++){
          const n=m*4,u=m*2
          const vx=vel[u]=(vel[u]-net[n]*pull)*drag,vy=vel[u+1]=(vel[u+1]-net[n+1]*pull)*drag
          net[n]+=vx*dt;net[n+1]+=vy*dt;net[n+2]*=cool
          const quick=(Math.abs(vx)+Math.abs(vy))/170
          net[n+3]=quick
          most=Math.max(most,quick,Math.abs(net[n])*.05,Math.abs(net[n+1])*.05,net[n+2]*4)
        }
        flat=most<.01
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,nx,ny,gl.RGBA,gl.FLOAT,net)
      }
      energy*=Math.exp(-dt*.85)
      for(let i=waves.length;i--;){
        const w=waves[i]
        w.age+=dt
        if(w.age>w.life)waves.splice(i,1)
      }
      if(waves.length)energy=Math.max(energy,.2)
    }
    function draw(t){
      const off=scroll*DEPTH
      gl.uniform2f(at.view,W,H);gl.uniform2f(at.cell,cx,cy);gl.uniform2i(at.net,nx,ny);gl.uniform1i(at.cols,cols)
      gl.uniform1f(at.ratio,ratio);gl.uniform1f(at.t,t);gl.uniform1f(at.off,off);gl.uniform1f(at.gap,gap);gl.uniform1f(at.span,span)
      gl.uniform1f(at.size,W<800?.86:1);gl.uniform1f(at.ink,W<800?.74:1)
      spots.fill(0)
      waves.forEach((w,i)=>{
        const p=w.age/w.life,out=1-(1-p)**2.2
        spots.set([w.x,w.y-off,w.reach*out,w.power*Math.min(1,w.age*9)*(1-p)**1.6],i*4)
        hues.set(w.hue,i*4)
      })
      gl.uniform4fv(at['waves[0]'],spots);gl.uniform4fv(at['hues[0]'],hues)
      const set=stage.set
      lamp+=((set?set.on:0)-lamp)*.09
      if(set){
        for(let i=0;i<3;i++)tone[i]+=(channel(set.tint,i)-tone[i])*.07
        gl.uniform4f(at.lamp,set.x,set.y,set.r,lamp);gl.uniform3f(at.tint,...tone)
      }
      else gl.uniform4f(at.lamp,0,0,1,0)
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.POINTS,0,count)
    }
    function frame(now){
      raf=0
      if(!visible||document.hidden||dialog.open||lost)return
      if(still.matches){scroll=0;draw(20);return}
      wake()
      // Undisturbed, it moves so slowly that every other frame is plenty.
      if(energy<.05&&mx===ox&&my===oy&&rolled()===scroll&&(skip=!skip))return
      const since=now-last
      last=now
      const dt=Math.min(.034,Math.max(.004,since/1000))
      step(dt,now/1000);draw(now/1000)
    }
    function wake(){if(!raf&&visible)raf=requestAnimationFrame(frame)}
    quality.on(()=>{coarse=quality.pick(1.3,1,1);again=true;fit()})
    const resume=()=>{last=performance.now();scroll=rolled();wake()}
    addEventListener('wave',e=>{
      if(still.matches||!visible||document.hidden)return
      const {x,y,power=1,reach=420,color,life=1.5}=e.detail
      if(waves.length===WAVES)waves.shift()
      waves.push({x,y:y+rolled()*DEPTH,power,reach,life,age:0,hue:color?[channel(color,0),channel(color,1),channel(color,2),1]:[0,0,0,0]})
    })
    addEventListener('pointermove',e=>{
      if(ox<-9000||e.pointerType!=='mouse'&&!e.isPrimary){ox=e.clientX;oy=e.clientY}
      mx=e.clientX;my=e.clientY
    },{passive:true})
    // A finger starts somewhere new each time, so it must not drag a line across the page.
    addEventListener('pointerdown',e=>{
      mx=ox=e.clientX;my=oy=e.clientY
      dispatchEvent(new CustomEvent('wave',{detail:{x:mx,y:my,power:.75,reach:300,life:1.15}}))
    },{passive:true})
    document.documentElement.addEventListener('pointerleave',()=>{mx=ox=-9999})
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true})
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;resume()}).observe(main)
    new ResizeObserver(fit).observe(canvas)
    document.addEventListener('visibilitychange',resume)
    dialog.addEventListener('close',resume)
    still.addEventListener('change',resume)
  }
}
