'use strict'
// The painting at the end of the page, as something you can fall into. The river
// in it moves; when the robot dives in, a ring runs out through the whole picture.
{
  const lake=document.querySelector('.lake'),canvas=lake.querySelector('.water')
  const still=matchMedia('(prefers-reduced-motion: reduce)'),dialog=document.querySelector('dialog')
  const gl=!quality.none&&canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true})
  // Where the far bank meets the water, as a share of the painting's height.
  const BANK=.543,RINGS=14
  const picture={w:1800,h:1582},PICTURE='uploads/monet-morning-seine-graded'+(innerWidth<800?'-sm':'')+'.webp'
  calm.then(()=>{lake.style.backgroundImage='url('+PICTURE+')'})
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
  // round: 1 runs through the whole picture, 0 lies on the water, -1 is what a drop makes.
  lake.addEventListener('ripple',e=>{const [x,y]=local(e.detail);ring(x,y,e.detail.power||1,e.detail.small?-1:0)})
  lake.addEventListener('plunge',e=>{
    const [x,y]=local(e.detail)
    ring(x,y,3.1,1);ring(x,y,1.7)
    setTimeout(()=>ring(x,y,1.1),190);setTimeout(()=>ring(x,y,.7),420)
    Object.assign(drops,{at:seconds(),x,y,size:e.detail.w})
    // Some of what went up comes down around it, and a last few bubbles come up.
    for(let i=0;i<9;i++)setTimeout(()=>ring(x+(Math.random()-.5)*e.detail.w*2.7,y+(Math.random()-.35)*e.detail.w*.5,.5+Math.random()*.6,-1),520+i*75+Math.random()*60)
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
      uniform vec4 ring[${RINGS}];uniform float round_[${RINGS}];uniform vec4 bot,crown;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      // One side of the curtain a splash throws up. side: -1 behind, 1 in front. Gives how
      // much water there is, how close to its torn edge, and which way it leans.
      vec4 curtain(vec2 p,float side){
        float t=crown.w,w=crown.z,foot=w*(.3+.5*(1.-exp(-t*4.2))),flare=1.+.26*min(1.,t*4.);
        vec2 d=p-crown.xy;
        float u=d.x/(foot*flare);
        if(abs(u)>=1.)return vec4(0.);
        float turn=asin(u)*side+(side>0.?0.:3.14159),deep=sqrt(1.-u*u);
        float base=side*deep*foot*.23,rise=w*max(0.,2.05*t-3.1*t*t);
        // Torn into fingers that get longer as it thins out.
        float torn=noise(vec2(turn*3.4,3.+t*1.3))*(.72+.28*(1.-deep))+noise(vec2(turn*9.,8.+t*2.))*.28*deep;
        float tall=rise*(.42+.95*pow(torn,1.+t*4.));
        float up=(base-d.y)/max(tall,.5);
        float k=smoothstep(1.02,.93,up)*smoothstep(-.03,.03,up)*smoothstep(1.,.965,abs(u));
        float holes=smoothstep(t*1.35-.28,t*1.35+.02,noise(vec2(turn*9.,up*3.+t*2.))+.42*(1.-up));
        float veins=noise(vec2(turn*21.+up*2.,up*2.6-t*9.));
        return vec4(k*holes*smoothstep(.66,.4,t)*(.55+.45*smoothstep(0.,.8,up)),smoothstep(.62,.98,up),veins-.5,up);
      }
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
          float up=max(0.,round_[i]),tiny=step(round_[i],-.5);
          vec2 d=p-r.xy;d.y*=mix(3.1,1.,up);
          float far_=length(d)+.001,front=r.z*mix(mix(300.,760.,up),62.,tiny)*unit,wide=mix(mix(46.,150.,up),10.5,tiny)*unit*(1.+r.z*.7);
          float x=(far_-front)/wide,hill=exp(-x*x)*smoothstep(0.,mix(.12,.04,tiny),r.z);
          float amp=r.w*exp(-r.z*mix(mix(1.9,1.25,up),2.7,tiny))*hill*mix(max(wet,.0),1.,up);
          float wave=sin(x*mix(7.5,5.2,up));
          off+=normalize(d)*wave*amp*mix(mix(5.,11.,up),1.5,tiny)*unit;
          light+=cos(x*mix(7.5,5.2,up))*amp*mix(mix(.1,.075,up),.3,tiny);
        }
        // Water gives way around whatever floats in it.
        if(bot.w>0.){
          vec2 d=(p-bot.xy)/(bot.z*vec2(.36,.085));
          float r=length(d);
          float rippling=sin(r*6.2-t*3.1)*exp(-max(0.,r-.9)*1.05)*smoothstep(.7,1.1,r)*bot.w*wet;
          off.y+=rippling*bot.z*.016;light+=rippling*.12-exp(-pow((r-.92)*3.4,2.))*.2*bot.w*smoothstep(-.075,.03,(p.y-bot.y)/bot.z);
        }
        float s=max(view.x/size.x,view.y/size.y);
        vec2 shown=size*s,uv=(p+off-(view-shown)*vec2(crop,.5))/shown;
        vec3 col=texture2D(art,uv).rgb;
        if(crown.w>0.&&crown.w<.67)for(int i=0;i<2;i++){
          vec4 c=curtain(p,i==0?-1.:1.);
          if(c.x<=.003)continue;
          vec3 through=texture2D(art,uv+vec2(c.z*.09,-.05-.05*c.w)).rgb;
          through=through*(1.02+c.z*.5)+vec3(.05,.055,.06);
          through+=vec3(1.,.97,.92)*(c.y*.34+smoothstep(.22,.42,c.z)*.3);
          col=mix(col,through,c.x*(i==0?.6:.82));
        }
        float lum=dot(col,vec3(.3,.5,.2));
        // Light catching the tops of the swells, only where the sky already falls on them.
        float glint=noise(vec2(p.x*.022/unit+t*.12,far*62.-t*.55))*noise(vec2(p.x*.05/unit-t*.2,far*95.+t*.4));
        col+=vec3(1.,.9,.76)*smoothstep(.5,.78,glint)*wet*smoothstep(.36,.72,lum)*.42;
        col*=1.+light;col+=max(0.,light)*.09;
        gl_FragColor=vec4(col,1.);
      }`,['art','view','size','t','ratio','bank','crop','ring','round_','bot','crown'])
    // What is thrown up when something falls in: a crown that leaves in a ring, then a
    // jet from the middle where the water closes again, and spray around both.
    const spray=make(`
      attribute vec4 s;uniform vec2 view;uniform float t,ratio;uniform vec3 from;varying float a,tall;varying vec2 way,at;
      void main(){
        float jet=step(s.w,.11),late=jet*.24,k=t-late-s.y*.05,turn=s.x*6.2832,big=pow(s.z,17.);
        float out_=1.35+s.w*1.5;
        vec2 v=mix(vec2(cos(turn)*out_,sin(turn)*out_*.23-(1.25+s.y*s.y*2.3)),vec2((s.x-.5)*.42,-(1.7+s.y*2.2)),jet)*from.z;
        vec2 start=mix(vec2(cos(turn)*.36,sin(turn)*.083-.06),vec2((s.x-.5)*.08,.0),jet)*from.z;
        float drag=.55+.5*(1.-big),go=(1.-exp(-drag*k))/drag;
        vec2 p=from.xy+start+v*go+vec2(0.,2.7*from.z*k*k),now=v*exp(-drag*k)+vec2(0.,5.4*from.z*k);
        gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
        float fast=length(now);way=now/max(fast,.001);
        tall=1.+min(1.6,fast/from.z*.34)*(1.-big*.6);
        gl_PointSize=(1.1+s.z*s.z*2.1+big*.062*from.z)*ratio*tall;
        at=vec2(p.x,p.y);
        a=step(p.y,from.y+start.y+(1.-jet)*sin(turn)*out_*.23*from.z*go+3.)*step(.001,k)*smoothstep(1.7,1.35,t);
      }`,`precision highp float;
      uniform sampler2D art;uniform vec2 view,size;uniform float crop,ratio;
      varying float a,tall;varying vec2 way,at;
      void main(){
        vec2 g=(gl_PointCoord-.5)*2.;
        vec2 q=vec2(dot(g,vec2(-way.y,way.x))*tall,dot(g,way));
        float r=length(q),soft=.16;
        float k=smoothstep(1.,1.-soft,r)*a;
        if(k<=0.)discard;
        // Each one shows the river upside down.
        float s=max(view.x/size.x,view.y/size.y);vec2 whole=size*s,up=vec2(g.x,-g.y);
        vec2 uv=(at-vec2(g.x,g.y)*(26.+60.*r*r)-(view-whole)*vec2(crop,.5))/whole;
        vec3 col=texture2D(art,uv).rgb*1.12+.06;
        col*=mix(1.,.55,smoothstep(.6,1.,r)*(.6+.4*up.y));
        col+=vec3(1.,.95,.86)*smoothstep(.3,.85,r)*smoothstep(0.,-.8,up.y)*.42;
        col+=smoothstep(.34,.12,length(up-vec2(-.28,.4)));
        gl_FragColor=vec4(min(col,1.)*k,k);
      }`,['view','t','ratio','from','size','crop'])
    const quad=gl.createBuffer(),beads=gl.createBuffer(),COUNT=1100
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
    calm.then(()=>{img.src=PICTURE})
    function fit(){
      ratio=Math.min(devicePixelRatio,quality.pick(.8,1.1,1.5))
      W=canvas.clientWidth;H=canvas.clientHeight
      if(!W||!H)return
      crop=parseFloat(getComputedStyle(lake).backgroundPositionX)/100
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
      wake()
    }
    function frame(now){
      raf=0
      if(!visible||!ready||broken||document.hidden||dialog.open)return
      const t=now/1000,lively=rings.length||t-drops.at<1.8||lake.swimmer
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
      const age=t-drops.at;gl.uniform4f(a.crown,drops.x,drops.y,drops.size,age<.67?Math.max(.001,age):0)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(t-drops.at<1.7){
        gl.useProgram(spray.program)
        gl.bindBuffer(gl.ARRAY_BUFFER,beads);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
        gl.uniform2f(spray.at.view,W,H);gl.uniform1f(spray.at.t,t-drops.at);gl.uniform1f(spray.at.ratio,ratio);gl.uniform3f(spray.at.from,drops.x,drops.y,drops.size)
        gl.uniform2f(spray.at.size,picture.w,picture.h);gl.uniform1f(spray.at.crop,crop)
        gl.drawArrays(gl.POINTS,0,COUNT)
      }
      if(!still.matches)wake()
    }
    wake=()=>{if(!raf&&visible)raf=requestAnimationFrame(frame)}
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;canvas.style.display='none'})
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(lake)
    new ResizeObserver(fit).observe(canvas)
    quality.on(()=>ready&&fit())
    document.addEventListener('visibilitychange',()=>wake())
    dialog.addEventListener('close',()=>wake())
    still.addEventListener('change',()=>wake())
  }
  if(!gl)new ResizeObserver(()=>{W=lake.clientWidth;H=lake.clientHeight}).observe(lake)
}
