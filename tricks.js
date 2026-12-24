// Small things it answers to. Knock on its glass and it looks at the spot and knocks back,
// in your rhythm. Flick the ball on its antenna and that rings. And if it comes to the
// medals with snow on its head, it has to sneeze.
import * as T from './vendor/three.module.min.js'
import {VISOR} from './model.js'
import {createFlakes} from './flakes.js'
import {play,say} from './sound.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
const TAU=Math.PI*2
const bell=x=>x>0&&x<1?Math.sin(x*Math.PI):0
// When it breathes in, in seconds, and when it can hold it no longer.
const BREATHS=[.12,.6,1.02],OUT=1.62,DONE=3
// How long to wait for a second knock before a press is only a press.
const TWICE=290,ANSWER=.62

export function createTricks({host,bot,face,body,antenna,hands,reduced,scene,cap}){
  const flakes=createFlakes(scene),wins=document.querySelector('.wins'),HALF=Math.tan(Math.PI*16/180)
  const v=new T.Vector3(),a={x:0,y:0},b={x:0,y:0},c={x:0,y:0}
  const s={pitch:0,roll:0,yaw:0,x:0,y:0,z:0,ring:0,kick:0,bare:0,look:null,shed:false,left:0,pace:7,flakes,ping,sneeze,plop,shakeOff,tip:()=>spotOf(),eye,update,get lively(){return now()<until},get airborne(){return airborne&&flakes.alive},get chilly(){return now()-caught<15000}}
  const now=()=>performance.now()
  let at={x:0,y:0,w:1,active:-1,near:0,frost:0},until=0,airborne=false
  const stir=ms=>{until=Math.max(until,now()+ms)}
  // Where a place on the robot is in the window.
  function spot(out,x,y,z,on=body){
    on.localToWorld(v.set(x,y,z))
    const k=at.w/2/HALF/(9-v.z)
    out.x=at.x+v.x*k;out.y=at.y-v.y*k
    return k
  }
  // What is under the pointer: the ball, its hat at Christmas, the glass, or none of them.
  function under(x,y,room=1){
    const k=spot(a,0,.508,0,antenna),reach=Math.max(13,.186*k*1.35)*room
    if(Math.hypot(x-a.x,y-a.y)<reach)return {what:'ball',x:a.x,r:reach}
    if(cap){
      const k=spot(b,.12,.33,0,cap.hat)
      if(((x-b.x)/(.62*k*room))**2+((y-b.y)/(.5*k*room))**2<1)return {what:'cap',x:b.x}
    }
    spot(a,0,0,.95);spot(b,VISOR.a,0,.86);spot(c,0,VISOR.b,.9)
    const rx=b.x-a.x,ry=b.y-a.y,ux=c.x-a.x,uy=c.y-a.y,dx=x-a.x,dy=y-a.y,d=rx*uy-ry*ux
    const p=(dx*uy-dy*ux)/d,q=(rx*dy-ry*dx)/d
    return rx>at.w*.08&&Math.abs(p)**VISOR.n+Math.abs(q)**VISOR.n<1?{what:'glass',p,q}:null
  }

  // Is one of its eyes there? Wherever its head has turned to.
  function eye(x,y){
    return [-.51,.51].some(e=>{const k=spot(a,e,.05,.97);return Math.abs(x-a.x)<.27*k&&Math.abs(y-a.y)<.4*k})
  }

  // ---- the ball ----
  let rung=0,rungAt=-1e4,brushed=-1e4
  function ping(way,hard=1){
    const t=now()
    rung=t-rungAt<1700?rung+1:0;rungAt=t
    s.kick+=way*8.6*hard;s.ring=1
    play('ping',rung)
    if(at.frost>.25&&s.bare<.3){
      antenna.localToWorld(v.set(0,.6,0))
      flakes.puff(t*.001,v.x,v.y,way);play('snow')
    }
    if(at.frost>.1)s.bare=1
    stir(2200)
    const {x,y}=spotOf()
    dispatchEvent(new CustomEvent('wave',{detail:{x,y,power:.55,reach:at.w*.55,color:'#ff5316',life:1.1}}))
    // Again and again, and it starts to whistle along.
    if(rung===3)bot.feel('whistle',1900,'press')
    bot.mood.nudge(.08)
  }
  const spotOf=()=>{spot(a,0,.508,0,antenna);return a}
  // Brushing past it quickly is enough.
  let px=0,py=0,pt=0
  addEventListener('pointermove',e=>{
    const x=px,y=py,gap=now()-pt
    px=e.clientX;py=e.clientY;pt=now()
    if(e.pointerType!=='mouse'||reduced.matches||!hands.enabled||hands.held||at.near)return host.classList.remove('ball')
    if(Math.abs(px-at.x)>at.w*.4||Math.abs(py-at.y)>at.w*.5)return host.classList.remove('ball')
    const on=['ball','cap'].includes(under(px,py)?.what)
    host.classList.toggle('ball',on)
    if(e.buttons||gap>90)return
    const dx=px-x,dy=py-y,long=Math.hypot(dx,dy)
    if(long<gap*.55+3||now()-brushed<900)return
    const {x:bx,y:by}=spotOf(),k=clamp(((bx-x)*dx+(by-y)*dy)/(long*long)),near=Math.hypot(x+dx*k-bx,y+dy*k-by)
    if(near<at.w*.05&&bot.turns.take('ball',900)){brushed=now();ping(-Math.sign(dx||1),clamp(long/gap/2.4,.45,1))}
  },{passive:true})

  // ---- knocking ----
  let taps=[],timer=0,point={u:0,v:0},replay=false,answers=[],asked=-1e4,jolt=0,joltV=0,tired=false
  host.addEventListener('click',e=>{
    if(replay||!e.detail||reduced.matches||!hands.enabled)return
    const on=under(e.clientX,e.clientY)
    if(on?.what==='cap'&&!taps.length){e.stopImmediatePropagation();cap.flick(e.clientX<=on.x?1:-1);play('jingle',1);stir(1500);return bot.carol()}
    // With snow on its head any press is to get that off, and there is nothing to wait for.
    if(bot.snowy&&on?.what!=='ball'&&!taps.length)return
    if(on?.what==='ball'){e.stopImmediatePropagation();return ping(e.clientX<=on.x?-1:1)}
    if(on?.what!=='glass'&&!taps.length)return
    e.stopImmediatePropagation()
    if(on?.what==='glass')point={u:on.p,v:on.q}
    knock()
  },true)
  function press(){taps=[];replay=true;host.click();replay=false}
  function knock(){
    const t=now()
    // Already answering: that is the next conversation.
    if(answers.length&&t>asked+ANSWER*1000){taps=[];answers=[]}
    clearTimeout(timer)
    taps.push(t)
    play('tok',0);joltV-=5;stir(1200)
    if(taps.length===1){timer=setTimeout(press,TWICE);return}
    if(taps.length>6){
      if(!tired){tired=true;answers=[];bot.feel('grumpy',1900,'knock');say('grumpy');bot.mood.nudge(-.3)}
      timer=setTimeout(()=>{taps=[];tired=false},700)
      return
    }
    asked=t
    const first=taps[0]
    answers=taps.map(x=>ANSWER+(x-first)/1000)
    const over=answers[answers.length-1]+.34
    if(!bot.act('knock',{face:'knock',...point,back:answers,ms:over*1000},{face:'wink',ms:1250})){answers=[];return}
    timer=setTimeout(()=>{taps=[]},ANSWER*1000)
    stir(over*1000+900)
  }

  // ---- a load of snow ----
  // It comes down on its head: it looks up, ducks under it, and the ball swings.
  let landing=0
  function plop(t,much){
    if(reduced.matches||hands.held||shaking)return
    landing=t+.38
    flakes.drop(t,much,body.position.x);stir(1700)
  }
  function heavy(t){
    if(!landing)return
    const q=t-landing
    if(q>-.3&&q<.12)s.look={x:0,y:-1.15}
    if(q<0)return
    if(!hit){hit=true;s.kick+=(Math.random()<.5?-1:1)*3.4;flakes.dust(t,body.position.x,body.position.y)}
    s.y-=.13*Math.exp(-q*5)*Math.sin(q*13);s.pitch+=.15*Math.exp(-q*5.5)*Math.sin(Math.min(q*15,Math.PI))
    if(q>1){landing=0;hit=false}
  }
  let hit=false

  // ---- shaking it off ----
  // Anywhere on the page: with snow on its head, one press and it shakes itself, from the
  // shoulders it does not have. The snow leaves on the swing.
  const SWINGS=5,OFF=.98
  let shaking=0,swung=0
  function shakeOff(){
    if(shaking||!bot.act('shed',{face:'soaked',ms:OFF*1000},{face:at.active===6?'proud':'joy',ms:1500}))return
    shaking=now()/1000;swung=0;much=at.frost;began=due=0;s.left=0;s.pace=1.15/OFF
    play('shed');stir(3400);bot.mood.nudge(.25)
  }
  function shake(t){
    if(!shaking)return
    const q=(t-shaking)/OFF
    if(q>=1){s.shed=false;s.bare=1;if(q>2.6){shaking=0;airborne=false}return}
    const beat=q*TAU*SWINGS,k=clamp(q/.1)*clamp((1-q)/.32),n=Math.floor(q*SWINGS*2)
    s.yaw+=Math.sin(beat)*.52*k;s.roll+=Math.sin(beat+.8)*.15*k;s.pitch+=.11*k;s.y-=.05*k;s.x+=Math.sin(beat)*.05*k
    s.shed=q>.08;airborne=true
    if(n>swung||!n&&!swung){
      swung=n||.5
      flakes.fling(t,much*(1-q*.7),body.position.x,body.position.y,n%2?-1:1)
      if(n===1&&at.active===6)wins.dispatchEvent(new CustomEvent('gust',{detail:{x:at.x,y:at.y,w:at.w}}))
      if(n===1)dispatchEvent(new CustomEvent('wave',{detail:{x:at.x,y:at.y,power:.9,reach:at.w*1.7,color:'#7f9cc4',life:1.5}}))
    }
  }

  // ---- a cold ----
  let due=0,began=0,breath=0,blown=false,much=0,caught=-1e6
  function sneeze(after=0){due=now()/1000+after}
  function cold(t){
    if(due&&t>due){
      if(at.active!==6||at.near||at.frost<.1)due=0
      else if(hands.held||bot.busy&&!['wow','proud'].includes(face.name)||bot.mood.rushing||!bot.turns.free&&!bot.turns.has('page'))due=t+1.6
      else{
        due=0;began=t;breath=0;blown=false;much=at.frost
        bot.act('sneeze',{face:'sniff',ms:OUT*1000},{face:'achoo',ms:620},{face:'sniffle',ms:3600})
        stir(DONE*1000+2400)
      }
    }
    if(!began)return
    const q=t-began
    // Something else came up. The tickle comes back a little later.
    if(!blown&&(face.name!=='sniff'&&q<OUT-.05||hands.held||at.active!==6)){began=0;due=at.active===6?t+4.5:0;return}
    if(breath<BREATHS.length&&q>BREATHS[breath])play('hitch',breath++)
    if(q<OUT){
      // In, a little more each time, and never quite out again.
      const full=BREATHS.reduce((sum,b,i)=>sum+soft((q-b)/.2)*[.1,.1,.17][i]-(i<2?.03*soft((q-b-.22)/.2):0),0)
      s.pitch-=full;s.y+=full*.22
    }else{
      if(!blown){
        blown=true;airborne=true;caught=now()
        play('sneeze')
        flakes.burst(t,much,body.position.x,body.position.y)
        s.shed=true;s.pace=7;s.left=much*.3;s.bare=1
        wins.dispatchEvent(new CustomEvent('gust',{detail:{x:at.x,y:at.y,w:at.w}}))
        dispatchEvent(new CustomEvent('wave',{detail:{x:at.x,y:at.y+at.w*.2,power:1.1,reach:at.w*2.3,color:'#7f9cc4',life:1.7}}))
        setTimeout(play,1250,'sniff')
      }
      const o=q-OUT,k=Math.min(1,o/.075),after=o>.075?Math.exp(-(o-.075)*4.6)*Math.cos((o-.075)*8.2):1
      s.pitch+=k<1?-.31+.81*k:.5*after
      s.z+=.55*k*Math.max(0,after);s.y-=.16*k*after
      if(o>.4)s.shed=false
      if(q>DONE){began=0;airborne=false}
    }
  }

  // ---- once a frame ----
  function update(dt,t,where){
    at=where
    s.pitch=s.roll=s.yaw=s.x=s.y=s.z=0
    s.ring*=Math.exp(-dt*1.15)
    // The ball is snowed on again only out there.
    s.bare=Math.max(0,s.bare-dt/14)
    // Its eyes go with the ball for a moment.
    s.look=now()-rungAt<950&&rung<3?{x:clamp((spotOf().x-at.x)/(at.w*.09),-1,1),y:-1.25}:null
    joltV+=(-jolt*420-joltV*21)*dt;jolt+=joltV*dt
    s.pitch+=jolt*.9;s.roll-=jolt*point.u*.5;s.z+=jolt*1.4
    if(answers.length){
      const q=(now()-asked)/1000
      for(const x of answers){
        const k=bell((q-x+.07)/.2)
        s.z+=.5*k;s.pitch+=.13*k
        if(q>=x&&!said.has(x)){said.add(x);play('tok',1);dispatchEvent(new CustomEvent('wave',{detail:{x:at.x,y:at.y,power:.4,reach:at.w*.8,life:.9}}))}
      }
      if(q>answers[answers.length-1]+.4){answers=[];said.clear()}
    }
    heavy(t);cold(t);shake(t)
  }
  const said=new Set
  return s
}
