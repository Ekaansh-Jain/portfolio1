'use strict'
// The links at the top are drawn to the pointer. Each one is on a spring: it comes
// towards the pointer while that is near, and swings back when it leaves.
{
  const still=matchMedia('(prefers-reduced-motion: reduce)'),mouse=matchMedia('(hover:hover) and (pointer:fine)')
  const bar=document.querySelector('body>header')
  const links=[...bar.querySelectorAll('a')].map(el=>{
    const word=document.createElement('span')
    word.textContent=el.textContent
    el.replaceChildren(word)
    return {el,word,x:0,y:0,vx:0,vy:0,gx:0,gy:0,cx:0,cy:0,w:0,h:0}
  })
  // How far around a link its pull can be felt, and how much of the way it comes.
  const REACH=46,PULL=.42
  let raf=0,last=0,px=-1e4,py=-1e4
  function measure(){
    for(const m of links){
      const r=m.el.getBoundingClientRect()
      Object.assign(m,{cx:r.left+r.width/2-m.x,cy:r.top+r.height/2-m.y+scrollY,w:r.width/2,h:r.height/2})
    }
  }
  function aim(){
    let best=null,near=1
    for(const m of links){
      m.gx=m.gy=0
      const dx=px-m.cx,dy=py+scrollY-m.cy
      // 0 on the link itself, 1 where it can no longer be felt.
      const off=Math.hypot(Math.max(0,Math.abs(dx)-m.w),Math.max(0,Math.abs(dy)-m.h))/REACH
      if(off<near){near=off;best=m}
    }
    if(!best)return
    const k=PULL*(1-near*near)
    // Never so far that it runs into its neighbour.
    best.gx=15*Math.tanh((px-best.cx)*k/15);best.gy=11*Math.tanh((py+scrollY-best.cy)*k/11)
  }
  function tick(now){
    const dt=Math.min(.03,(now-last)/1000)
    raf=0;last=now
    let busy=false
    for(const m of links){
      m.vx+=((m.gx-m.x)*210-m.vx*15)*dt;m.vy+=((m.gy-m.y)*210-m.vy*15)*dt
      m.x+=m.vx*dt;m.y+=m.vy*dt
      if(Math.abs(m.gx-m.x)+Math.abs(m.gy-m.y)+(Math.abs(m.vx)+Math.abs(m.vy))*.05>.08)busy=true
      else{m.x=m.gx;m.y=m.gy;m.vx=m.vy=0}
      m.el.style.transform=m.x||m.y?'translate3d('+m.x.toFixed(2)+'px,'+m.y.toFixed(2)+'px,0)':''
      // The word goes a little further than its link, which gives it some depth.
      m.word.style.transform=m.x||m.y?'translate3d('+(m.x*.35).toFixed(2)+'px,'+(m.y*.35).toFixed(2)+'px,0)':''
    }
    if(busy)raf=requestAnimationFrame(tick)
  }
  const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
  let close=false
  addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!mouse.matches||still.matches)return
    px=e.clientX;py=e.clientY
    const now=py+scrollY<(links[0].cy+links[0].h+REACH*1.5||160)
    if(!now&&!close)return
    if(now&&!close)measure()
    close=now
    aim();go()
  },{passive:true})
  document.documentElement.addEventListener('pointerleave',()=>{px=py=-1e4;aim();go()})
  addEventListener('scroll',()=>{if(close){aim();go()}},{passive:true})
  addEventListener('resize',()=>{close=false})
}
