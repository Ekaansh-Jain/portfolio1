// What a hand can do to the robot: stroke it, or pick it up and let it go again.
// It works in window pixels, as a distance from wherever the robot belongs just then.
import {play,say} from './sound.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// How long it goes on rubbing itself against a hand that has stopped, in ms.
const AGAIN=2200
// Stroking is this many changes of direction in so many ms, each after a stretch of this
// much of its width.
const TIMES=2,WITHIN=1150,LEG=.09

export function createHands({host,bot,reduced}){
  const lake=document.querySelector('.lake')
  let down=null,held=false,carried=false
  let x=0,y=0,vx=0,vy=0,goal={x:0,y:0},mode='',flight=null,hops=0
  let roll=0,rolling=0,squash=0,before=performance.now()
  let pat=0,side=0,above=0,more=0,rub=0,resting=false,patting=false,since=0,thanked=-1e4,strokeAt=0,beat=0
  let shakes=0,heading=0,far=0
  // through: on its way into the television, in it, or on its way out.
  let through='',gone=0,trip=null,over=null,staying=0
  let home={w:1,H:1,kind:'air',water:0,x:0,active:-1}
  const hands={
    enabled:true,x:0,y:0,roll:0,pitch:0,squash:0,pat:0,side:0,above:0,more:0,rub:0,tickle:0,
    get held(){return held},
    get away(){return !!through},
    scale:1,
    get lively(){return held||!!mode||!!through||pat>.01||hands.tickle>.01||Math.abs(roll)>.002||squash>.01},
    release:()=>let_go(),
    // Falling back into the river after a game.
    splash(){hops=1;touchdown(home.H*1.6)},
    step
  }
  // ---- picking it up ----
  host.addEventListener('pointerdown',e=>{
    if(e.button||!hands.enabled||reduced.matches)return
    carried=false
    down={x:e.clientX,y:e.clientY,ox:x,oy:y}
    host.setPointerCapture(e.pointerId)
  })
  host.addEventListener('pointermove',e=>{
    if(down){
      const dx=e.clientX-down.x,dy=e.clientY-down.y
      if(!held&&Math.hypot(dx,dy)>8)lift()
      if(held)goal={x:down.ox+dx,y:down.oy+dy}
    }else if(e.pointerType==='mouse'&&hands.enabled&&!reduced.matches&&!mode)stroke(e)
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,()=>{down=null;let_go()})
  // Putting it down again is not a press.
  host.addEventListener('click',e=>{if(carried&&e.detail){carried=false;e.stopImmediatePropagation()}},true)
  function lift(){
    held=carried=true;mode='';flight=null;shakes=0;heading=0;far=0
    host.classList.add('held')
    play('lift')
    bot.act('held',{face:'wow',ms:800},{face:'curious',ms:60000})
    if(home.kind==='water')lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:home.x+x,y:home.water,power:1.4}}))
  }
  function let_go(){
    if(!held)return
    held=false
    host.classList.remove('held')
    if(over&&stage.tube)return fall()
    const top=home.H*2.4
    vx=clamp(vx,-top,top);vy=clamp(vy,-top,top)
    if(home.kind==='air')mode='spring'
    else{
      // Thrown so that it comes down exactly where it was standing.
      const g=home.H*5.2,T=y<-home.H*.05?Math.sqrt(-2*y/g)*1.04:clamp(.4+Math.abs(y)/home.H*.4,.4,.7)
      flight={x,y,vx:clamp(vx,-home.H,home.H),v:-(y+g*T*T/2)/T,g,T,at:0}
      mode='fly';hops=0
    }
    if(far<home.H*.05)settle()
  }
  // ---- into the television and out again ----
  const stage=document.querySelector('#stage'),STAY=17
  function fall(){
    through='in';gone=0;trip={x,y,roll,...over};far=0;mode='';squash=0
    play('into')
    bot.act('held',{face:'wow',ms:60000})
  }
  function climb(){
    if(through!=='there'||!stage.tube)return
    const at=stage.tube.give(),r=home.glass
    through='out';gone=0
    trip=r?{x:r.left+r.width*at.u-home.x,y:r.top+r.height*at.v-home.y}:{x:0,y:0}
    play('outof')
    bot.act('held',{face:'stars',ms:1500},{face:'joy',ms:1300})
  }
  // A press on the screen brings it back, and does not open the project.
  document.querySelector('.machine').addEventListener('click',e=>{if(through&&e.target.closest('.screen')){e.preventDefault();e.stopPropagation();climb()}},true)
  addEventListener('keydown',e=>{if(e.key==='Escape')climb()})
  function pass(dt){
    const r=home.glass
    if(through==='in'){
      gone=Math.min(1,gone+dt/.52)
      const k=gone,go=k*k*(3-2*k)
      if(r){x=trip.x+(r.left+r.width*trip.u-home.x-trip.x)*go;y=trip.y+(r.top+r.height*trip.v-home.y-trip.y)*go-Math.sin(k*Math.PI)*home.w*.1}
      hands.scale=1-.86*k*k*k
      roll=trip.roll*(1-go)+k*k*5.2
      if(k===1){through='there';staying=0;stage.tube?.hover(null);stage.tube?.take(trip.u,trip.v);roll=rolling=0}
    }else if(through==='there'){
      staying+=dt
      const at=stage.tube?.at
      if(r&&at){x=r.left+r.width*at.u-home.x;y=r.top+r.height*at.v-home.y}
      if(!r||!at||staying>STAY||document.querySelector('dialog').open)climb()
    }else{
      gone=Math.min(1,gone+dt/.78)
      const k=gone,go=1-(1-k)**2.4
      x=trip.x*(1-go);y=trip.y*(1-go)-Math.sin(Math.min(1,k*1.02)*Math.PI)*home.H*.12
      hands.scale=.14+.86*(1-(1-k)**2.2)
      roll=-(1-go)*6.283
      if(k===1){through='';hands.scale=1;x=y=vx=vy=roll=rolling=0;squash=.8;play('land',.45);wave(.6)}
    }
  }
  // How it feels about what just happened.
  function settle(){
    const wins=home.active===6
    if(shakes>4){bot.feel('dizzy',2300,'held');bot.hiccup(2.4);say('dizzy');bot.mood.nudge(-.15)}
    else if(far>home.H*.34){bot.act('held',{face:'ouch',ms:650},{face:wins?'proud':'joy',ms:1500});say('ouch')}
    else{bot.feel(wins?'proud':'joy',1500,'held');say(wins?'proud':'joy');bot.mood.nudge(.15)}
  }
  // The dots behind the page feel it land.
  const wave=k=>dispatchEvent(new CustomEvent('wave',{detail:{x:home.x,y:home.y+home.w*.3,power:.5+k*.7,reach:home.w*1.1+home.H*.35*k,color:'#ff5316',life:1.5}}))
  function touchdown(speed){
    const k=clamp(speed/(home.H*2.2),.25,1)
    squash=Math.max(squash,k)
    if(home.kind==='water'){
      lake.dispatchEvent(new CustomEvent(k>.45?'plunge':'ripple',{detail:{x:home.x,y:home.water,w:home.w,power:1.6}}))
      play(k>.45?'splash':'ripple')
      mode='spring';x=y=0;vx=0;vy=home.w*1.5*k
    }else{play('land',k);wave(k)}
    if(!hops)settle()
  }
  // ---- stroking it ----
  // Passing over it is not stroking, and neither is resting on it. There, back and there
  // again is, along either axis.
  let gap=0,ended=-1e4,kind='rub',chin=0,legs=null
  const axis=()=>({from:null,far:0,way:0,back:[]})
  function along(a,p,now){
    const leg=home.w*LEG
    if(a.from===null){a.from=a.far=p;return}
    if(!a.way){if(Math.abs(p-a.from)>leg){a.way=Math.sign(p-a.from);a.far=p}return}
    if((p-a.far)*a.way>0)a.far=p
    else if((a.far-p)*a.way>leg){a.way=-a.way;a.far=p;a.back.push(now)}
  }
  function stroke(e){
    const now=performance.now()
    gap=now-strokeAt;strokeAt=now;resting=true
    if(!legs||gap>320&&!patting)legs=[axis(),axis()]
    along(legs[0],e.clientX,now);along(legs[1],e.clientY,now)
    side=clamp((e.clientX-home.x-x)/(home.w*.36),-1,1)
    above=clamp((e.clientY-home.y-y)/(home.w*.3),-1,1)
  }
  host.addEventListener('pointerleave',()=>{resting=false;legs=null})
  // Among the medals it does not laugh, so there it is only ever stroked.
  const ticklish=()=>above>.6&&home.active!==6
  function begin(what){
    kind=what;chin=0
    if(what==='tickle'){bot.act('tickle',{face:'giggle',ms:60000});beat=0}
    else bot.act('rub',{face:'bliss',ms:60000})
    since=performance.now()
  }
  function enjoy(now,dt){
    const {turns}=bot,on=resting&&hands.enabled&&!held
    if(!patting){
      const times=legs?Math.max(...legs.map(a=>a.back.filter(t=>now-t<WITHIN).length)):0
      const what=ticklish()?'tickle':'rub'
      if(on&&times>=TIMES&&now-ended>800&&turns.take(what,500)){patting=true;begin(what)}
    }else if(!turns.has(kind)||!on||now-strokeAt>(kind==='rub'?AGAIN:420)){
      patting=false;ended=now;legs=null
      if(turns.has(kind)){turns.end(kind);bot.quiet()}
    }else{
      // From its cheek to its chin and back.
      chin=(kind==='rub'?ticklish():above<.3)?chin+dt:0
      if(chin>.28){turns.end(kind);begin(kind==='rub'?'tickle':'rub')}
    }
    const rubbing=patting&&kind==='rub',laughing=patting&&kind==='tickle'
    pat+=((rubbing?1:0)-pat)*(1-Math.exp(-dt*(rubbing?5:4)))
    if(pat<.002&&!rubbing)pat=0
    hands.tickle+=((laughing?1:0)-hands.tickle)*(1-Math.exp(-dt*8))
    if(hands.tickle<.002&&!laughing)hands.tickle=0
    // The hand has stopped but it is still there: go on, then.
    const alone=rubbing&&now-strokeAt>260
    more+=(Number(alone)-more)*(1-Math.exp(-dt*5))
    if(pat)rub+=dt*(alone?6.6:5)
    if(laughing){if(now>beat){beat=now+860;say('giggle');bot.mood.nudge(.1)}return}
    if(!rubbing)return
    if(now>beat&&(now-strokeAt<120||alone)){beat=now+(alone?190:128);play('purr',Math.floor(Math.random()*3))}
    if(now-since>1100&&now-thanked>5200){thanked=now;bot.mood.nudge(.5);bot.hearts(true);say('love')}
  }
  // ---- once a frame ----
  function step(where){
    home=where
    const now=performance.now(),dt=clamp((now-before)/1000,.001,.04)
    before=now
    if(held&&where.near>.02){over=null;let_go()}
    // Held in front of the picture, it could go through.
    const r=where.glass
    if(held&&r){
      const u=(where.x+x-r.left)/r.width,v=(where.y+y-r.top)/r.height,near=u>.05&&u<.95&&v>.04&&v<.96
      if(near){if(!over)bot.act('held',{face:'curious',ms:60000});over={u,v}}else over=null
      stage.tube?.hover(over)
    }else if(over&&!through){over=null;stage.tube?.hover(null)}
    if(through)pass(dt)
    const wasX=x,wasY=y
    if(held){
      const k=1-Math.exp(-dt*24)
      x+=(goal.x-x)*k;y+=(goal.y-y)*k
      vx+=((x-wasX)/dt-vx)*.35;vy+=((y-wasY)/dt-vy)*.35
      far=Math.max(far,Math.hypot(x,y))
      const s=Math.abs(vx)>home.w*1.6?Math.sign(vx):0
      if(s&&s!==heading){heading=s;if(++shakes===5){bot.act('held',{face:'dizzy',ms:60000});play('say','wow')}}
    }else if(through){vx=vy=0}
    else if(mode==='fly'){
      const f=flight
      f.at+=dt
      const u=Math.min(1,f.at/f.T),t=f.at
      // Sideways it glides home, up and down it simply falls.
      x=f.x*(1+2*u)*(1-u)*(1-u)+f.vx*f.T*u*(1-u)*(1-u)
      y=f.y+f.v*t+f.g*t*t/2
      if(u>=1){
        const hit=f.v+f.g*f.T
        x=y=0;vx=0;touchdown(hit)
        if(mode==='fly'){
          // One small bounce, and it stands.
          if(!hops&&hit>home.H*.7){hops=1;const v=-Math.min(hit*.22,home.H*.42);flight={x:0,y:0,vx:0,v,g:f.g,T:-2*v/f.g,at:0}}
          else mode=''
        }
      }
    }else if(mode==='spring'){
      const w=home.kind==='water'?7.5:9.5,z=home.kind==='water'?.3:.46
      vx+=(-w*w*x-2*z*w*vx)*dt;vy+=(-w*w*y-2*z*w*vy)*dt
      x+=vx*dt;y+=vy*dt
      if(far){far=0;settle()}
      if(Math.hypot(x,y)<.4&&Math.hypot(vx,vy)<8){x=y=vx=vy=0;mode=''}
    }
    // It hangs from the hand and swings behind it.
    const pull=held||mode?clamp(-(held?vx:(x-wasX)/dt)/home.w*.11,-.62,.62):0
    if(!through){rolling+=((pull-roll)*130-rolling*(held?7:10))*dt;roll+=rolling*dt}
    if(!held&&!mode&&!through&&Math.abs(roll)+Math.abs(rolling)<.004)roll=rolling=0
    squash*=Math.exp(-dt*8.5)
    enjoy(now,dt)
    const free=1-clamp(where.near*2)
    hands.hidden=through==='there'
    hands.x=x*free;hands.y=y*free;hands.roll=roll*free
    hands.pitch=held||mode?clamp(vy/home.w*.03,-.22,.22)*free:0
    hands.squash=squash;hands.pat=pat;hands.rub=rub;hands.more=more;hands.above+=(above-hands.above)*(1-Math.exp(-dt*9));hands.side+=(side-hands.side)*(1-Math.exp(-dt*9))
    return hands
  }
  return hands
}
