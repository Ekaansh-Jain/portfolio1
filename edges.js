'use strict'
// The soft edges of the painting behind Experience and of the colour behind the
// television, worked out once. As CSS masks they were worked out again on every frame in
// which the page moved, in Firefox without any help from the graphics chip, and that
// was what made the way from one chapter to the next stutter. The masks in the
// stylesheet stay until this is done, and look the same.
{
  const narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
  const fade=(g,W,H,line,stops)=>{
    const c=g.createLinearGradient(...line)
    for(const [at,a] of stops)c.addColorStop(at,'rgba(0,0,0,'+a+')')
    g.globalCompositeOperation='destination-in';g.fillStyle=c;g.fillRect(0,0,W,H)
  }
  // Once the window has stopped changing.
  const watch=(el,fn)=>{
    let later=0,w=0,h=0
    new ResizeObserver(()=>{
      if(w===el.clientWidth&&h===el.clientHeight)return
      w=el.clientWidth;h=el.clientHeight
      clearTimeout(later);later=setTimeout(fn,later?220:0)
    }).observe(el)
  }

  // ---- the painting ----
  const magpie=document.querySelector('.magpie'),drift=magpie.firstElementChild,img=drift.querySelector('img')
  const canvas=document.createElement('canvas')
  let busy=false,again=false
  async function bake(){
    if(busy){again=true;return}
    busy=true
    try{
      await img.decode()
      const W=magpie.clientWidth,H=magpie.clientHeight,nw=img.naturalWidth,nh=img.naturalHeight
      if(W&&H&&nw){
        // The same place in the frame as object-fit gives it, and no finer than the picture is.
        const l=img.offsetLeft,t=img.offsetTop,w=img.offsetWidth,h=img.offsetHeight,s=Math.max(w/nw,h/nh)
        const [px,py]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100)
        const k=Math.min(devicePixelRatio,2,Math.max(1,1.2/s)),g=canvas.getContext('2d')
        canvas.width=Math.round(W*k);canvas.height=Math.round(H*k)
        g.scale(k,k);g.imageSmoothingQuality='high'
        g.save();g.beginPath();g.rect(l,t,w,h);g.clip()
        g.drawImage(img,l+(w-nw*s)*px,t+(h-nh*s)*py,nw*s,nh*s);g.restore()
        if(narrow.matches)fade(g,W,H,[0,0,0,H],[[0,0],[.14,1],[.72,1],[1,0]])
        else{
          fade(g,W,H,[0,0,W,0],[[0,0],[.21,0],[.35,.133],[.49,.533],[.66,1],[1,1]])
          fade(g,W,H,[0,0,0,H],[[0,0],[.15,1],[.84,1],[1,0]])
        }
        if(!canvas.isConnected)drift.append(canvas)
        magpie.classList.add('baked')
      }
    }catch{}
    busy=false
    if(again){again=false;bake()}
  }
  const start=()=>{
    // Before anyone gets there, and not while they are on their way.
    img.loading='eager'
    watch(magpie,()=>(window.requestIdleCallback||setTimeout)(bake,{timeout:900}))
    img.addEventListener('load',bake)
  }
  if(document.readyState==='complete')start();else addEventListener('load',start,{once:true})

  // ---- the colour behind the television ----
  const poster=document.querySelector('.poster'),glow=document.createElement('canvas'),shape=document.createElement('canvas'),g=glow.getContext('2d')
  // It has nothing but wide gradients in it, so it does not have to be large.
  function cut(){
    const W=640,H=Math.max(1,Math.round(W*poster.clientHeight/Math.max(1,poster.clientWidth))),m=shape.getContext('2d')
    shape.width=glow.width=W;shape.height=glow.height=H
    const [rx,ry,cx,cy,full,none]=narrow.matches?[.86,.55,.5,.47,.32,1]:[.79,.72,.78,.5,.38,.99]
    m.save();m.translate(W*cx,H*cy);m.scale(W*rx,H*ry)
    const c=m.createRadialGradient(0,0,0,0,0,1)
    for(const [at,a] of [[0,1],[full,1],[none,0],[1,0]])c.addColorStop(at,'rgba(0,0,0,'+a+')')
    m.fillStyle=c;m.fillRect(-3,-3,6,6);m.restore()
    if(!narrow.matches)fade(m,W,H,[0,0,0,H],[[0,0],[.18,1],[.8,1],[1,0]])
    tint()
  }
  function tint(){
    g.globalCompositeOperation='copy';g.drawImage(shape,0,0)
    g.globalCompositeOperation='source-in';g.fillStyle=getComputedStyle(poster).color;g.fillRect(0,0,glow.width,glow.height)
  }
  // The colour goes over from one project to the next by itself, and this follows it.
  let until=0,raf=0
  const follow=()=>{raf=0;tint();if(performance.now()<until)raf=requestAnimationFrame(follow)}
  poster.addEventListener('transitionrun',()=>{until=performance.now()+700;raf||=requestAnimationFrame(follow)})
  poster.append(glow)
  cut();watch(poster,cut)
  poster.classList.add('baked')
}
