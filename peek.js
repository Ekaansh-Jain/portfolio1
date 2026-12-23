// While somebody reads about a project for a long time, the robot comes to see what is so
// interesting. It rises behind the picture or the display, antenna first, reads a few
// lines along with them, looks up, and is gone again. It never comes up over any text.
import {play,say} from './sound.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
const back=x=>{x=clamp(x)-1;return 1+2.4*x*x*x+1.4*x*x}
// Seconds of reading before the first time, and in between.
const FIRST=16,AGAIN=[30,48]

export function createPeek({bot,paint,redraw,reduced}){
  const dialog=document.querySelector('dialog'),host=document.createElement('div'),canvas=document.createElement('canvas'),pen=canvas.getContext('2d')
  host.className='peek';host.setAttribute('aria-hidden','true');host.append(canvas)
  let read=0,due=FIRST,scrolled=0,up=null,raf=0,last=0,used=false,turn=0,px=0,py=0
  addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY},{passive:true})
  dialog.addEventListener('scroll',()=>{scrolled=performance.now()},{passive:true})
  // Somewhere along the top of something, with nothing written where it would be.
  function place(){
    const W=innerWidth,H=innerHeight,size=Math.min(W<800?W*.34:W*.15,H*.27),need=size*.66
    const taken=[...dialog.querySelectorAll('h2,h3,p,a,form button,#next')].map(el=>el.getBoundingClientRect()).filter(r=>r.bottom>0&&r.top<H)
    for(const name of ['.visor','figure']){
      const on=dialog.querySelector(name),r=on?.getBoundingClientRect()
      if(!r||r.top<need+4||r.top>H*.86||r.height<need)continue
      // Behind the display the picture could still be in the way.
      const above=name==='.visor'?[...taken,dialog.querySelector('figure').getBoundingClientRect()]:taken
      // As close as possible to one side, and the next time to the other.
      const best=turn%2?.26:.72
      for(const u of Array.from({length:81},(_,i)=>.1+i*.01).sort((a,b)=>Math.abs(a-best)-Math.abs(b-best))){
        const x=r.left+r.width*u,l=x-size*.4,q=x+size*.4,t=r.top-need
        if(l<r.left+size*.1||q>r.right-size*.1)continue
        if(above.every(o=>o.right<l-6||o.left>q+6||o.bottom<t||o.top>r.top))return {on,u,size}
      }
    }
  }
  function come(){
    const at=place()
    if(!at)return false
    turn++
    const S=Math.round(Math.min(at.size*Math.min(devicePixelRatio,2),720))
    canvas.width=canvas.height=S
    host.style.cssText='left:'+at.u*100+'%;width:'+at.size+'px;height:'+at.size+'px;margin-left:'+-at.size/2+'px'
    at.on.append(host)
    up={t:0,S,side:at.u>.5?-1:1,pressed:0,gone:0,said:false,yaw:0,pitch:0,blink:1.9}
    last=performance.now();used=true
    raf||=requestAnimationFrame(frame)
    return true
  }
  function leave(){if(!up)return;host.remove();up=null;read=0;due=AGAIN[0]+Math.random()*(AGAIN[1]-AGAIN[0])}
  function frame(now){
    raf=0
    if(!up)return
    const dt=Math.min(.05,(now-last)/1000);last=now
    if(document.hidden||!dialog.open||dialog.classList.contains('leaving'))return leave()
    const p=up;p.t+=dt
    const t=p.t,r=host.getBoundingClientRect()
    if(r.bottom<0||r.top>innerHeight)return leave()
    // The antenna, then the eyes. Someone scrolling on, or a press, ends it early.
    const stay=p.pressed?p.pressed+1.9:6.6
    if(!p.gone&&t>stay)p.gone=t
    const peep=.34*back(t/.42),rise=.66*back((t-.95)/.6),down=p.gone?soft((t-p.gone)/.42):0
    if(down===1)return leave()
    if(t>1.05&&!p.said){p.said=true;say('curious')}
    // Two lines of whatever it is looking at, then you.
    const s=t-1.75,line=s/.95,reading=s>0&&line<2.6&&!p.pressed,k=line%1
    const over=!reading&&Math.hypot(px-r.left-r.width/2,py-r.top-r.height/2)<innerWidth*.5&&matchMedia('(hover:hover)').matches
    const look=reading?{x:p.side*.25+(k<.86?-.55+1.1*k/.86:.55-1.1*(k-.86)/.14),y:.5+.18*Math.floor(line)}
      :over?{x:Math.max(-1,Math.min(1,(px-r.left-r.width/2)/(innerWidth*.3))),y:Math.max(-1,Math.min(1,(py-r.top-r.height/2)/(innerHeight*.4)))}:{x:0,y:t<1.75?.2:0}
    const ease=1-Math.exp(-dt*7)
    p.yaw+=(look.x*.34+p.side*(reading?.2:.06)-p.yaw)*ease;p.pitch+=(look.y*.24-p.pitch)*ease
    p.blink-=dt;if(p.blink<-.12)p.blink=1.4+Math.random()*2.2
    const hop=p.pressed?Math.abs(Math.sin((t-p.pressed)*7.2))*.22*Math.exp(-(t-p.pressed)*1.9):0
    paint(pen,p.S,{
      // From out of sight to where the edge comes just under its smile.
      y:-3.75+2.34*(peep+rise)*(1-down)+hop+Math.sin(t*1.9)*.018,
      yaw:p.yaw,pitch:p.pitch+.06,roll:-p.side*.13*soft((t-.95)/.7)+Math.sin(t*1.3)*.02,look,open:p.blink<0?.06:1
    },dt)
    raf=requestAnimationFrame(frame)
  }
  host.addEventListener('click',e=>{
    e.stopPropagation()
    if(!up||up.gone||up.pressed||up.t<1.2)return
    up.pressed=up.t
    bot.feel('joy',1500);say('joy')
  })
  setInterval(()=>{
    if(reduced.matches||document.hidden||!dialog.open||up)return
    read+=.5
    if(read>=due&&performance.now()-scrolled>1100&&!come())due=read+2.5
  },500)
  dialog.addEventListener('caseopen',()=>{leave();read=0;due=FIRST})
  // What is on the canvas now is the peeping robot. Put the real one back before the page opens up.
  dialog.addEventListener('caseclose',()=>{leave();if(used){used=false;redraw()}})
  return {come,get up(){return !!up}}
}
