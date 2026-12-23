'use strict'
// The dot display on a project's page. It speaks the same language as the robot's
// face: a grid of LEDs, drawn as vectors, averaged down to one value per light,
// each light easing towards its new value. Three short scenes for every project.
{
  const COLS=96,ROWS=60,FINE=3,TAU=Math.PI*2
  const WARM='#fff1d0',DIM='#6d6455',ORANGE='#ff7430',RED='#ff4a3d',BLUE='#79ccff',GOLD='#ffc53a',GREEN='#8ef0a0'
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const small=document.createElement('canvas'),big=document.createElement('canvas')
  big.width=COLS*FINE;big.height=ROWS*FINE;small.width=COLS;small.height=ROWS
  const g=big.getContext('2d'),s=small.getContext('2d',{willReadFrequently:true})
  const level=new Float32Array(COLS*ROWS*3)

  // ---- drawing helpers, one unit is one light ----
  const sat=x=>Math.max(0,Math.min(1,x))
  const ease=x=>{x=sat(x);return x*x*(3-2*x)}
  const mix=(a,b,k)=>a+(b-a)*k
  const span=(t,a,b)=>ease((t-a)/(b-a))
  const line=(pts,c=WARM,w=1.5)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  const dot=(x,y,r,c=WARM)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.fillStyle=c;g.fill()}
  const ring=(x,y,r,c=WARM,w=1.4)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  const box=(x,y,w,h,r=2,c=WARM,lw=1.5)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.lineWidth=lw;g.strokeStyle=c;g.stroke()}
  const slab=(x,y,w,h,c=WARM,r=.6)=>{if(w<=0||h<=0)return;g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
  const faint=(a,fn)=>{g.save();g.globalAlpha*=sat(a);fn();g.restore()}
  const dashes=(pts,c=DIM)=>{g.save();g.setLineDash([1.2,3.4]);line(pts,c,1.2);g.restore()}
  const tick=(x,y,k,size=1,c=GREEN)=>{
    const p=ease(k),a=[x-9*size,y+.5*size],b=[x-2.5*size,y+7*size],e=[x+10*size,y-7*size]
    if(p<=0)return
    const m=p<.4?[mix(a[0],b[0],p/.4),mix(a[1],b[1],p/.4)]:b
    line(p<.4?[a,m]:[a,b,[mix(b[0],e[0],(p-.4)/.6),mix(b[1],e[1],(p-.4)/.6)]],c,2.6*size)
  }
  function drone(x,y,c,t){
    line([[x-4,y-3],[x+4,y+3]],c,1.3);line([[x-4,y+3],[x+4,y-3]],c,1.3)
    dot(x,y,1.7,c)
    const spin=1.5+.5*Math.sin(t*30)
    for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])ring(x+i*4.6,y+j*3.6,spin,c,1)
  }
  function page(x,y,w,h,c=WARM){
    line([[x+w-5,y],[x,y],[x,y+h],[x+w,y+h],[x+w,y+5],[x+w-5,y],[x+w-5,y+5],[x+w,y+5]],c,1.4)
  }
  function key(x,y,c){ring(x,y,3.4,c,1.8);line([[x+3.4,y],[x+13,y],[x+13,y+4]],c,1.8);line([[x+9.4,y],[x+9.4,y+3]],c,1.8)}
  function folder(x,y,c){line([[x,y],[x+5,y],[x+7,y+2.6],[x+15,y+2.6],[x+15,y+12],[x,y+12],[x,y]],c,1.5)}
  function face(x,y,w,c=WARM,eyes=c){
    const h=w*.7
    box(x-w/2,y-h/2,w,h,w*.24,c,1.5)
    slab(x-w*.24,y-h*.2,w*.12,h*.4,eyes,1);slab(x+w*.12,y-h*.2,w*.12,h*.4,eyes,1)
  }
  function house(x,y,c,lit){
    line([[x-11,y],[x,y-10],[x+11,y]],c,1.6);line([[x-8.500,y-1],[x-8.500,y+13],[x+8.500,y+13],[x+8.500,y-1]],c,1.6)
    slab(x-2.500,y+3,5,5,lit,.5)
  }
  // The same model file, as a small square of its own data.
  const cell=(i,j)=>(Math.sin(i*12.9+j*78.2)*43758.5453%1+1)%1>.46
  function model(x,y,c,a=1,seen=0,mark=GREEN){
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)if(cell(i,j))faint(a,()=>slab(x+i*3,y+j*3,2.200,2.200,j<seen?mark:c,.3))
    faint(a,()=>box(x-2.500,y-2.500,28.500,28.500,2,c,1))
  }
  const load=x=>Math.sin(x*.105)*7+Math.sin(x*.26+1)*4+(x>52?Math.sin((x-52)*.17)*-9:0)
  const guess=x=>Math.sin(x*.105)*7

  const scenes=[
    // ---- drones ----
    [
      {loop:4.4,hold:1.9,draw(t){
        const k=span(t,0,1.9),out=1-span(t,3.900,4.400)
        faint(out,()=>{
          dashes([[4,30],[92,30]]);dashes([[48,57],[48,3]])
          drone(mix(-6,36,k),30,WARM,t);drone(48,mix(66,43,k),ORANGE,t)
          const on=span(t,1.700,2)
          if(on)for(let i=0;i<2;i++)faint(on*(1-((t*.8+i*.5)%1)),()=>ring(48,30,2+((t*.8+i*.5)%1)*9,RED,1.6))
        })
      }},
      {loop:5,hold:4,draw(t){
        const out=1-span(t,4.600,5),pick=span(t,3,3.500)
        faint(out,()=>{
          drone(18,38,WARM,t);drone(78,38,ORANGE,t)
          // How far each of them could bend.
          const a=span(t,.3,1.100)*(5+Math.sin(t*3)*.7),b=span(t,.5,1.500)*(17+Math.sin(t*2.300)*.8)
          slab(15.500,28-a,5,a,WARM);slab(75.500,28-b,5,b,pick>.5?GREEN:ORANGE)
          for(let i=0;i<3;i++){
            const f=(t*.55+i/3)%1,d=t<3?1:1-pick
            faint(d*Math.sin(f*Math.PI),()=>{dot(mix(28,68,f),35,1.500,WARM);dot(mix(68,28,f),41,1.500,ORANGE)})
          }
          faint(pick,()=>line([[62,38],[36,38]],GREEN,1.500));tick(49,26,(t-3.200)/.6,.62)
        })
      }},
      {loop:5,hold:4.300,draw(t){
        const k=span(t,.1,3),out=1-span(t,4.600,5)
        const bend=y=>48+24*Math.exp(-(((y-30)/12)**2))
        const route=[];for(let y=60;y>=0;y-=2)route.push([bend(y),y])
        faint(out,()=>{
          dashes([[4,30],[92,30]]);dashes(route,'#8a4a2a')
          const y=mix(66,-8,k)
          drone(mix(-6,112,k),30,WARM,t);drone(bend(y),y,ORANGE,t)
          tick(48,30,(t-3)/.7,1.150)
        })
      }}
    ],
    // ---- trifectaguard ----
    [
      {loop:5,hold:3.200,draw(t){
        const out=1-span(t,4.600,5),slip=span(t,1.700,3),hit=span(t,2.900,3.200)
        faint(out,()=>{
          page(9,8,34,44)
          const rows=[[14,17,20],[14,23,24],[14,29,22],[14,41,23],[14,47,15]]
          rows.forEach(([x,y,w],i)=>slab(x,y,w*span(t,.1*i,.1*i+.5),1.700,DIM))
          const blink=t>1&&t<1.700?.45+.55*Math.abs(Math.sin(t*11)):1
          faint(blink*(1-hit),()=>slab(mix(14,60,slip),mix(35,30,slip),23*span(t,.3,.8)*(1-slip*.55),1.900,t>1?RED:DIM))
          face(74,30,25,hit>.5?RED:WARM,hit>.5?RED:WARM)
        })
      }},
      {loop:5.500,hold:4,draw(t){
        const out=1-span(t,5.100,5.500)
        faint(out,()=>{
          const items=[[12,0,ORANGE],[40,1,BLUE],[68,2,GOLD]]
          for(const [x,n,c] of items){
            const k=span(t,n*.55,n*.55+.6),tag=span(t,2+n*.45,2.400+n*.45),y=mix(66,18,k),col=tag>.5?c:WARM
            if(n===0){page(x,y,15,19,col);slab(x+3.500,y+8,8,1.300,col);slab(x+3.500,y+12,6,1.300,col)}
            if(n===1)folder(x,y+4,col)
            if(n===2)key(x+3,y+9,col)
            slab(x,44,16*tag,2.200,c)
          }
        })
      }},
      {loop:4.600,hold:1.700,draw(t){
        const go=span(t,0,1.300),back=span(t,1.500,2.800),x=mix(mix(-8,43,go),14,back)
        const hit=Math.max(0,1-Math.abs(t-1.500)/.6),out=1-span(t,4.200,4.600)
        faint(out,()=>{
          for(let y=6;y<56;y+=6)slab(62,y,2.600,4,hit>.05?RED:WARM,.4)
          faint(hit,()=>{ring(62,30,4+(1-hit)*12,RED,1.400)})
          faint(.5,()=>{for(let i=0;i<3;i++)dot(74+i*7,30,1.200,DIM)})
          key(x,29,GOLD)
          tick(30,46,(t-3)/.6,.500)
        })
      }}
    ],
    // ---- energy ----
    [
      {loop:5.500,hold:4.400,draw(t){
        const n=span(t,.1,3.200)*84,out=1-span(t,5.100,5.500),a=[],b=[]
        for(let x=0;x<=n;x+=2){a.push([6+x,30-load(x)]);b.push([6+x,30-guess(x)])}
        faint(out,()=>{
          slab(6,53,84,1,DIM)
          if(n>54)for(let x=56;x<=n;x+=5)faint(.55,()=>line([[6+x,30-guess(x)],[6+x,30-load(x)]],RED,1))
          if(b.length>1){line(b,ORANGE,1.500);line(a,WARM,2.200);dot(...a.at(-1),2.200)}
        })
      }},
      {loop:5.500,hold:4.400,draw(t){
        const open=span(t,.1,1.300),n=span(t,1.200,4)*84,out=1-span(t,5.100,5.500),a=[],top=[],low=[]
        const wide=x=>(4+x*.12)*open*1.050
        for(let x=0;x<=84;x+=2){top.push([6+x,30-guess(x)-wide(x)]);low.push([6+x,30-guess(x)+wide(x)+(x>50?(x-50)*.1*open:0)])}
        for(let x=0;x<=n;x+=2)a.push([6+x,30-load(x)*.86])
        faint(out,()=>{
          slab(6,55,84,1,DIM)
          g.beginPath();[...top,...low.slice().reverse()].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle='#1d3c55';g.fill()
          line(top,BLUE,1.200);line(low,BLUE,1.200)
          if(a.length>1){line(a,WARM,2.200);dot(...a.at(-1),2.200)}
        })
      }},
      {loop:7,hold:1.600,draw(t){
        const doubt=.5-.5*Math.cos(t/7*TAU),half=mix(4,25,doubt)
        house(20,36,WARM,GOLD);house(76,36,WARM,doubt>.6?DIM:GOLD)
        line([[48-half,10],[48+half,10]],BLUE,1.600);line([[48-half,6.500],[48-half,13.500]],BLUE,1.600);line([[48+half,6.500],[48+half,13.500]],BLUE,1.600)
        for(let i=0;i<8;i++){
          const f=(t*.34+i/8)%1,on=i%4===0?1:1-span(doubt,.25+(i%4)*.12,.42+(i%4)*.12)
          faint(on*Math.min(1,Math.sin(f*Math.PI)*3),()=>dot(mix(34,62,f),36-Math.sin(f*Math.PI)*9,1.900,GOLD))
        }
      }}
    ],
    // ---- disksage ----
    [
      {loop:4.600,hold:3,draw(t){
        const a=span(t,.1,.8),b=span(t,.9,1.600),out=1-span(t,4.200,4.600)
        faint(out,()=>{model(13,mix(-34,19,a),WARM);model(59,mix(-34,19,b),WARM)
          const n=span(t,2,2.400)*(.6+.4*Math.sin(t*6));faint(n,()=>{line([[44,28],[52,28]],ORANGE,1.800);line([[44,33],[52,33]],ORANGE,1.800)})})
      }},
      {loop:5,hold:4.200,draw(t){
        const row=span(t,.4,3.200)*8.200,out=1-span(t,4.600,5),y=19+row*3
        faint(out,()=>{
          model(13,19,WARM,1,Math.floor(row));model(59,19,WARM,1,Math.floor(row))
          if(row<8.100&&t>.4)slab(6,y-1,84,1.100,GREEN)
          tick(48,31,(t-3.300)/.6,.420)
        })
      }},
      {loop:5.200,hold:4,draw(t){
        const k=span(t,.5,1.700),out=1-span(t,4.800,5.200),w=span(t,1.900,2.700)
        faint(out,()=>{
          model(mix(13,36,k),mix(19,28,k),WARM);if(k<.98)model(mix(59,36,k),mix(19,28,k),WARM,1-k*.6)
          for(const x of [18,78]){
            faint(w,()=>{box(x-7,5,14,11,2.500,ORANGE,1.500)})
            if(w>0)line([[x,17],[x,mix(17,40,sat(w*2))],...(w>.5?[[mix(x,x<48?32:64,w*2-1),40]]:[])],ORANGE,1.300)
          }
        })
      }}
    ],
    // ---- grants ----
    [
      {loop:4,hold:.6,draw(t){
        face(80,30,22)
        for(let i=0;i<5;i++){
          const x=60-((i*17-span(t%2,1.200,2)*17)),a=x>58?1-(x-58)/12:x<2?0:1
          faint(a*(i===0?1:.75),()=>{page(x-9,21,13,18,WARM);slab(x-6,29,7,1.200,DIM);slab(x-6,33,5,1.200,DIM)})
        }
      }},
      {loop:5,hold:3.600,draw(t){
        const out=1-span(t,4.600,5)
        faint(out,()=>[[16,ORANGE,2.600],[48,BLUE,3.100],[80,GOLD,3.500]].forEach(([x,c,end],n)=>{
          const k=span(t,.2,end),done=t>end
          face(x,19,20,done?GREEN:WARM)
          box(x-11,38,22,5,2.200,DIM,1.100);slab(x-9.500,39.500,19*k,2,done?GREEN:c,.8)
        }))
      }},
      {loop:5,hold:4.200,draw(t){
        const out=1-span(t,4.600,5)
        faint(out,()=>{
          page(30,6,36,48)
          slab(35,14,16*span(t,.2,.6),2.400,ORANGE)
          ;[24,20,25,17].forEach((w,i)=>slab(35,21+i*5.200,w*span(t,.6+i*.4,1+i*.4),1.500,WARM))
          tick(48,46,(t-2.700)/.6,.560)
        })
      }}
    ]
  ]

  let canvas=null,pen=null,unlit=null,unit=1,project=0,scene=0,began=0,raf=0,seen=false,last=0,watch=null,sized=null
  function fit(){
    const w=canvas.clientWidth
    if(!w)return
    const dpr=Math.min(devicePixelRatio,2)
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(w*dpr*ROWS/COLS)
    unit=canvas.width/COLS
    unlit=document.createElement('canvas');unlit.width=canvas.width;unlit.height=canvas.height
    const u=unlit.getContext('2d')
    u.fillStyle='#1c1b1b';u.beginPath()
    for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const x=(i+.5)*unit,y=(j+.5)*unit;u.moveTo(x+unit*.19,y);u.arc(x,y,unit*.19,0,TAU)}
    u.fill()
    wake()
  }
  function tickOver(now){
    raf=0
    if(!seen||!canvas?.isConnected)return
    if(now-last<30&&!still.matches)return wake()
    const dt=Math.min(.1,(now-last)/1000);last=now
    const show=scenes[project][scene],t=still.matches?show.hold:((now-began)/1000)%show.loop
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,big.width,big.height);g.scale(FINE,FINE)
    g.lineCap=g.lineJoin='round'
    show.draw(t)
    s.globalCompositeOperation='copy';s.imageSmoothingQuality='high'
    s.drawImage(big,0,0,COLS,ROWS)
    const data=s.getImageData(0,0,COLS,ROWS).data,k=still.matches?1:1-Math.exp(-dt*20)
    pen.globalCompositeOperation='source-over'
    pen.clearRect(0,0,canvas.width,canvas.height)
    pen.drawImage(unlit,0,0)
    const out=s.createImageData(COLS,ROWS)
    for(let i=0;i<COLS*ROWS;i++){
      const a=data[i*4+3]/255
      let top=0
      for(let c=0;c<3;c++){
        const n=i*3+c
        level[n]+=(data[i*4+c]*a-level[n])*k
        out.data[i*4+c]=level[n];top=Math.max(top,level[n])
      }
      out.data[i*4+3]=255
      if(top<9)continue
      const x=(i%COLS+.5)*unit,y=(Math.floor(i/COLS)+.5)*unit,b=255/Math.max(top,150)
      pen.fillStyle='rgb('+(level[i*3]*b|0)+','+(level[i*3+1]*b|0)+','+(level[i*3+2]*b|0)+')'
      pen.beginPath();pen.arc(x,y,unit*mix(.2,.43,Math.min(1,top/210)),0,TAU);pen.fill()
    }
    // The light spilling onto the glass around it.
    s.putImageData(out,0,0)
    pen.globalCompositeOperation='lighter';pen.globalAlpha=.24;pen.imageSmoothingQuality='high'
    pen.drawImage(small,0,0,canvas.width,canvas.height)
    pen.globalAlpha=1
    if(!still.matches)wake()
  }
  const wake=()=>{raf||=requestAnimationFrame(tickOver)}
  window.explain={
    mount(el,i){
      watch?.disconnect();sized?.disconnect()
      canvas=el;pen=el.getContext('2d');project=i;scene=0;began=performance.now();level.fill(0)
      sized=new ResizeObserver(fit);sized.observe(el)
      watch=new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen)wake()});watch.observe(el)
    },
    step(n){if(n===scene)return;scene=n;began=performance.now();wake()}
  }
}
