'use strict'
// Native document flow drives the text. This file works out where the robot
// belongs at every scroll position, and folds the project window away.
{
  const find=s=>document.querySelector(s)
  const stage=find('#stage'),hero=find('.hero'),machine=find('.machine')
  const list=find('.worklist'),poster=find('.poster')
  const pages=Array.from(document.querySelectorAll('.chapter'))
  const art=Array.from(document.querySelectorAll('.artspace'))
  const sun=find('.sun'),lake=find('.lake'),picture=find('.magpie img')
  const history=find('.history'),past=find('.past')
  const wins=find('.wins'),captions=Array.from(wins.querySelectorAll('.lead,.tales'))
  const painted=[find('.magpie'),find('.flurry')]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
  const sat=v=>Math.max(0,Math.min(1,v))
  const smooth=v=>sat(v)**2*(3-2*sat(v))
  const mix=(a,b,t)=>a+(b-a)*t
  const blend=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t)})
  const geometry=node=>{
    const b=node.getBoundingClientRect()
    return {x:b.left+b.width/2,y:b.top+b.height/2,w:b.width}
  }
  let scheduled=0
  const title=hero.querySelector('h1'),sides=hero.querySelectorAll('.intro,.role')
  // Leaving the painting: the words hang back and thin out, and so does the snow. The
  // medals stay where they are while the robot comes forward and covers them.
  function depart(boxes,H,still,mobile,stack){
    const l=still?0:sat((H-boxes[0].bottom)/H),gone=smooth((l-(mobile?.45:.3))/.62)
    if(history.gone!==l){
      history.gone=l
      past.style.opacity=gone?1-gone:''
      past.style.transform=l&&!mobile?'translateY('+(l*H*.11).toFixed(1)+'px)':''
      for(const node of painted)node.style.opacity=gone?.95*(1-gone):''
    }
    if(wins.passed!==stack){
      wins.passed=stack
      const out=smooth(stack/.42)
      for(const node of captions){node.style.opacity=out?1-out:'';node.style.translate=out?'0 '+(out*H*.035).toFixed(1)+'px':''}
      wins.style.visibility=stack>=1?'hidden':''
    }
    // The painting moves slower than the page, then draws closer as the chapters turn.
    if(!mobile){
      const near=still?1:sat((H-boxes[0].top)/H)
      picture.style.transform='translateY('+((near-1)*4.5).toFixed(3)+'%)'
      picture.style.scale=still?'':1+(+history.dataset.step||0)*.0275
    }else picture.style.transform=picture.style.scale=''
  }
  function compose(){
    scheduled=0
    const H=innerHeight,still=reduced.matches,mobile=narrow.matches
    const boxes=pages.map(node=>node.getBoundingClientRect())
    const slots=art.map(geometry)
    // Where those places are once their section has come to a stop. The robot heads for
    // that, so it crosses the window in one go while the pages change underneath it.
    const settled=[history,wins].map((node,i)=>({...slots[i],y:slots[i].y-node.getBoundingClientRect().top}))
    const stampAnchor=geometry(sun),frame=lake.getBoundingClientRect()
    const base=stage.getBoundingClientRect()
    const intro=still?Number(scrollY>hero.offsetHeight*.5):smooth(scrollY/hero.offsetHeight)
    const phase=(i,begin,end)=>{
      const y=boxes[i].top/H
      return still?Number(y<.5):smooth((begin-y)/(begin-end))
    }
    const enter=phase(0,1,mobile?.12:.05)
    let award=mobile?phase(1,.91,.09):phase(1,1,.05)
    const stack=phase(2,.97,.06),mail=phase(3,1,.02)
    // The names are up from when it has arrived until just before it has to go.
    const reading=stack>.985&&boxes[3].top>H*1.12
    depart(boxes,H,still,mobile,stack)
    title.style.opacity=1-smooth(intro/.67)
    title.style.translate='0 '+(still?0:scrollY*.66)+'px'
    for(const node of sides){
      node.style.opacity=1-smooth(intro/.46)
      node.style.translate='0 '+(still?0:scrollY*.1)+'px'
    }
    list.style.transform='translateY('+(1-intro)*70+'px)'
    list.style.opacity=smooth((intro-.18)/.8)*(1-smooth(enter/.66))
    poster.style.opacity=intro*(1-enter)
    stage.style.pointerEvents=enter>.4?'none':''
    let dock,index
    if(mobile){
      // On narrow screens each section keeps its own place for the robot.
      award=Number(slots[0].y < -slots[0].w*.5 || slots[1].y<H*.84)
      dock=slots[award]
    }else dock=blend(settled[0],settled[1],award)
    index=stack>.5?2:award>.5?1:0
    // The television arrives once and then simply leaves with the page. As it goes,
    // it switches itself off.
    const near=smooth((intro-.06)/.9)
    machine.style.scale=.94+near*.06
    machine.style.opacity=near
    const off=still?0:smooth((sat((H-base.bottom)/H)-.05)/.3)
    if(off!==stage.off){stage.off=off;stage.dispatchEvent(new Event('shown'))}
    art[0].style.setProperty('--ground',smooth((enter-.72)/.28)*(1-smooth(award/.35)))
    stage.choreography={intro,enter,award,stack,mail,reading,selected:index,dock,stampAnchor,frame}
  }
  function schedule(){if(!scheduled&&!stage.gliding())scheduled=requestAnimationFrame(compose)}
  addEventListener('glided',compose)
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',schedule)
  history.addEventListener('chapter',schedule)
  reduced.addEventListener('change',schedule)
  new ResizeObserver(schedule).observe(find('main'))
  compose()
}
