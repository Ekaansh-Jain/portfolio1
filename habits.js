// What it does without being touched. It follows a snowflake until that sits on its
// antenna, looks for you when you leave the window, and rocks when you make waves next to
// it. Each asks for its turn first (turns.js), and lets go when something else comes up.
import {play,say} from './sound.js'
const clamp=(v,a=-1,b=1)=>Math.max(a,Math.min(b,v))
const mix=(a,b,k)=>a+(b-a)*k
const any=(a,b)=>a+Math.random()*(b-a)
const FALLS=3.8,SEARCH=5.2

export function createHabits({bot,face,hands,tricks,reduced,game}){
  const {turns}=bot,root=document.documentElement,lake=document.querySelector('.lake'),dialog=document.querySelector('dialog')
  const seconds=()=>performance.now()/1000
  let at={x:0,y:0,w:1,active:-1,near:0,floating:0}
  const quiet=()=>document.hidden||dialog.open||game.open||at.near>0||hands.held||hands.away||reduced.matches
  const idle=()=>turns.free&&!face.busy&&!quiet()

  // ---- a snowflake ----
  let flake=null,due=0,crystal=null
  function cut(){
    const c=document.createElement('canvas'),g=c.getContext('2d'),S=128
    c.width=c.height=S;c.className='crystal';c.setAttribute('aria-hidden','true')
    g.translate(S/2,S/2);g.lineCap='round'
    const arms=()=>{for(let i=0;i<6;i++){
      g.save();g.rotate(i*Math.PI/3);g.beginPath()
      g.moveTo(0,0);g.lineTo(0,-54)
      for(const [y,n] of [[-17,9],[-29,15],[-42,10]]){g.moveTo(0,y);g.lineTo(-n*.87,y-n*.5);g.moveTo(0,y);g.lineTo(n*.87,y-n*.5)}
      g.stroke();g.restore()
    }}
    // A blue edge, so that it can be seen against the snow.
    g.strokeStyle='#5c78a8';g.globalAlpha=.55;g.lineWidth=8.5;arms()
    g.strokeStyle='#fff';g.globalAlpha=1;g.lineWidth=4.6;arms()
    document.body.append(c)
    return c
  }
  function snowflake(dt,t){
    const out=at.active===5&&!quiet()
    if(!flake){
      if(!out){due=Math.max(due,t+5);return}
      if(t<due||!idle())return
      if(!bot.act('flake',{face:'follow',ms:FALLS*1000+300}))return
      crystal||=cut()
      flake={at:t,side:Math.random()<.5?-1:1,landed:0,lost:0,hx:0,hy:0,x:0,y:0,turn:any(0,6)}
    }
    const f=flake,tip=tricks.tip(),r=at.w*.05,p=Math.min(1,(t-f.at)/FALLS)
    if(!f.landed&&!f.lost&&!turns.has('flake'))f.lost=t
    if(f.lost){f.y+=dt*innerHeight*.13;f.x+=f.side*dt*14}
    else{
      const high=Math.max(-r,tip.y-innerHeight*.46)
      f.x=tip.x+(1-p)*f.side*at.w*.42+Math.sin(p*10)*at.w*.075*(1-p)
      f.y=mix(high,tip.y-at.w*.03,p)
    }
    if(p===1&&!f.landed&&!f.lost){
      f.landed=t;tricks.kick+=f.side*1.1;play('flake')
      bot.act('flake',{face:'cross',ms:1700},{face:'joy',ms:1200})
    }
    const melted=f.landed?clamp((t-f.landed-.9)/.7,0,1):0,faded=f.lost?clamp((t-f.lost)/.8,0,1):0
    if(!out||melted===1||faded===1){flake=null;due=t+any(22,38);crystal.style.opacity=0;return}
    // Its head goes with its eyes, a little behind them.
    const on=!f.landed&&!f.lost,wx=clamp((f.x-at.x)/(at.w*.36)),wy=clamp((f.y-at.y)/(at.w*.5),-1.1,1)
    if(on)tricks.look={x:wx,y:wy}
    f.hx+=((on?wx:0)-f.hx)*(1-Math.exp(-dt*4));f.hy+=((on||f.landed?wy:0)-f.hy)*(1-Math.exp(-dt*4))
    tricks.yaw+=f.hx*.34;tricks.pitch+=f.hy*.15*(1-melted);tricks.roll-=f.hx*.07
    if(!f.landed)f.turn+=dt*1.1*f.side
    crystal.style.opacity=Math.min(1,(t-f.at)/.5)*(1-faded)*(1-melted*.6)
    crystal.style.transform='translate('+f.x+'px,'+f.y+'px) scale('+r*2/108*(1-melted)+') rotate('+f.turn+'rad)'
  }

  // ---- where did you go? ----
  let gone=null,lean=0,wayX=0,wayY=0,rested=0
  root.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')gone={x:e.clientX,y:e.clientY,at:seconds(),on:0,over:false}})
  root.addEventListener('pointerenter',()=>{
    const was=gone;gone=null
    if(!was?.on||quiet()||seconds()-was.on<.5||!(turns.free||turns.has('lost')))return
    const wins=at.active===6
    bot.act('lost',{face:'wow',ms:420},{face:wins?'proud':'joy',ms:1300})
    bot.gesture('hop');setTimeout(say,300,wins?'proud':'joy')
  })
  function search(dt,t){
    if(gone&&!gone.on&&t-gone.at>.8&&t>rested&&idle()&&bot.act('lost',{face:'follow',ms:SEARCH*1000})){
      gone.on=t;rested=t+16
      wayX=clamp((gone.x-at.x)/(innerWidth*.4));wayY=clamp((gone.y-at.y)/(innerHeight*.45))
    }
    if(gone?.on&&!gone.over&&t-gone.on>SEARCH){
      gone.over=true
      if(turns.free)bot.act('lost',{face:'sad',ms:1700})
    }
    const on=gone?.on&&!gone.over&&turns.has('lost')&&!quiet()?1:0
    lean+=(on-lean)*(1-Math.exp(-dt*(on?3.2:5)))
    if(lean<.002){lean=0;return}
    // It leans out after you, and looks a little further every now and then.
    const k=lean*(1+.22*Math.sin(t*1.7))
    tricks.yaw+=wayX*.52*k;tricks.roll-=wayX*.24*k;tricks.pitch+=wayY*.2*k
    tricks.x+=wayX*.25*k;tricks.y-=wayY*.1*k
    if(on)tricks.look={x:wayX*1.1,y:wayY}
  }

  // ---- waves ----
  let waves=[],tip=0,tipping=0,seen=null,many=0,lastWave=-9
  lake.addEventListener('click',e=>{
    if(quiet()||at.floating<1||e.target.closest('a,button'))return
    const r=lake.getBoundingClientRect(),bank=r.top+r.height*(lake.horizon?.()??.55)
    if(e.clientY<bank)return
    const t=seconds(),dx=at.x-e.clientX,far=Math.hypot(dx,(at.y+at.w*.2-e.clientY)*3.1)
    // The ring in river.js runs at this speed.
    const wait=Math.max(0,far-at.w*.34)/(300*r.height/800)
    if(wait>2.6)return
    many=t-lastWave<2.4?many+1:1;lastWave=t
    if(!turns.take('boat',wait*1000+500))return
    seen={x:e.clientX,y:e.clientY,until:t+wait+1.5}
    waves.push({at:t+wait,way:Math.sign(dx)||1,much:clamp(1.15*Math.exp(-far/(r.width*.42)),.3,1),many})
  })
  function boat(dt,t){
    waves=waves.filter(w=>{
      if(t<w.at)return true
      if(at.floating<1)return false
      tipping+=w.way*w.much*2.5
      if(turns.has('boat')){
        if(w.many>3){if(bot.act('boat',{face:'dizzy',ms:1900})){say('dizzy');bot.hiccup(2)}}
        else{bot.act('boat',{face:'wow',ms:480},{face:'curious',ms:1300});if(w.many===1)setTimeout(say,460,'curious')}
      }
      return false
    })
    if(Math.abs(tip)+Math.abs(tipping)>.001){
      tipping+=(-tip*27-tipping*1.7)*dt;tip+=tipping*dt
      tricks.roll-=tip;tricks.x+=tip*.16;tricks.y+=Math.abs(tip)*.16
    }
    if(seen&&t<seen.until&&turns.has('boat'))tricks.look={x:clamp((seen.x-at.x)/(at.w*.7)),y:clamp((seen.y-at.y)/(at.w*.5))}
  }
  return {update(dt,t,where){at=where;snowflake(dt,t);search(dt,t);boat(dt,t)},get lively(){return !!flake||lean>0||waves.length>0||Math.abs(tip)>.002}}
}
