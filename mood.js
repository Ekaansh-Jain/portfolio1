// How the robot feels, and why. Three slow values (happy, tired, cold) colour its
// resting face at all times, and what happens to it moves them: being stroked or
// poked, hit by a tool, snowed on, whisked across the page, or left alone.
const TAU=Math.PI*2
const hour=new Date().getHours(),late=hour>=23||hour<6
// Where its spirits settle in each section.
const natural={'-1':.2,0:.15,1:.05,2:.25,3:.15,4:.2,5:-.1,6:.85,7:.4,8:.7}
const pastimes={'-1':['curious','whistle'],5:['curious'],6:['proud','cool'],7:['whistle','think'],8:['pad','pad','wink']}

export function temperament({host,bot,face,reduced}){
  const s={joy:.2,tired:0,cold:0,rushing:false}
  const now=()=>performance.now()
  let touched=now(),next=touched+9000,asleep=false,turn=0
  let pokes=0,poked=-1e4,lingering=0,busyUntil=0
  let speed=0,top=scrollY,travelled=0,burst=0,dizzy=false
  let px=-999,py=-999,moved=0,angle=null,circled=0
  let at={x:0,y:0,w:1,active:-1}
  const nudge=v=>{s.joy=Math.max(-1,Math.min(1,s.joy+v))}
  // Small reactions keep out of each other's way.
  function react(name,ms,rest){
    if(reduced.matches||face.busy||now()<busyUntil||document.hidden)return false
    busyUntil=now()+rest
    bot.feel(name,ms)
    return true
  }
  function stirred(){
    const idle=now()-touched
    touched=now();next=touched+7500+Math.random()*3500
    if(!asleep)return
    asleep=false
    // Startled awake, then either pleased to see you or a little embarrassed.
    if(face.name==='sleepy')bot.show({face:'wow',ms:620},{face:idle>60000?'joy':'shy',ms:1300})
  }
  addEventListener('scroll',stirred,{passive:true})
  addEventListener('keydown',stirred)
  addEventListener('pointerdown',stirred,{passive:true})
  addEventListener('pointermove',e=>{
    stirred()
    const t=now(),gap=Math.max(1,t-moved),dx=e.clientX-px,dy=e.clientY-py
    moved=t
    const ax=at.x-px,ay=at.y-py,before=Math.hypot(ax,ay)
    px=e.clientX;py=e.clientY
    if(gap>160||e.buttons)return void(angle=null)
    const cx=px-at.x,cy=py-at.y,d=Math.hypot(cx,cy),pace=Math.hypot(dx,dy)/gap
    // Something rushing straight at its face.
    if(before>at.w*.62&&d<at.w*.62&&pace>2.6&&(dx*ax+dy*ay)/(before*Math.hypot(dx,dy)+1)>.8&&react('wow',760,9000))bot.gesture('back')
    // Going round and round it.
    if(d>at.w*.25&&d<at.w*1.5){
      const a=Math.atan2(cy,cx)
      if(angle!==null){
        let step=a-angle
        step-=Math.round(step/TAU)*TAU
        circled=Math.sign(step)===Math.sign(circled)||!circled?circled+step:step
      }
      angle=a
      if(Math.abs(circled)>TAU*2.6){circled=0;react('dizzy',2200,6000)}
    }else{angle=null;circled=0}
  },{passive:true})
  host.addEventListener('pointerenter',()=>{lingering=now()})
  host.addEventListener('pointerleave',()=>{lingering=0})
  host.addEventListener('click',()=>{
    pokes=now()-poked<1700?pokes+1:1
    poked=now();lingering=0
    if(pokes>4)nudge(-.4)
  })
  let away=0
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)away=now()
    else if(away&&now()-away>8000)setTimeout(()=>{busyUntil=0;react(at?.active===6?'proud':'joy',1700,4000)},350)
  })
  for(const [where,name] of [['.address a','stars'],['.signature a[aria-label]','wink'],['.detail a','proud']])
    for(const el of document.querySelectorAll(where))el.addEventListener('pointerenter',()=>react(name,1300,5000))

  s.nudge=nudge
  // Poke it once and it is pleased. Keep going and it stops being funny, until it is again.
  s.poked=()=>{
    // Among the medals it is proud of itself, and does not laugh.
    const wins=at?.active===6
    if(pokes>8)return wins?'dizzy':'tears'
    if(pokes>6)return 'dizzy'
    if(pokes>4)return 'grumpy'
    if(pokes===4)return 'ouch'
    if(pokes===1&&s.joy<-.3)return 'shy'
    return (wins?['proud','wink','cool','whistle']:['joy','wink','cool','love','whistle','stars'])[turn++%(wins?4:6)]
  }
  // After a long rush across the page it needs a moment before it can greet anyone.
  s.recover=()=>{const was=dizzy||travelled>4.2&&burst<2.6;dizzy=false;travelled=burst=0;return was?[{face:'dizzy',ms:1050}]:[]}
  s.update=(dt,where,frost)=>{
    at=where
    const t=now(),H=innerHeight
    const y=scrollY-(document.querySelector('#stage').slid||0),v=Math.abs(y-top)/H/dt
    top=y
    speed+=(v-speed)*Math.min(1,dt*9)
    if(speed>1.6){burst+=dt;travelled+=v*dt}
    else if(speed<.5){
      if(travelled>4.2&&burst<2.6)dizzy=true
      travelled=burst=0
    }
    s.rushing=speed>1.7
    if(dizzy&&!s.rushing&&!face.busy&&where.active===s.greeted){dizzy=false;react('dizzy',1300,6000)}

    s.joy+=((natural[where.active]??.2)-s.joy)*(1-Math.exp(-dt*.16))
    s.cold+=(frost-s.cold)*Math.min(1,dt*2)
    // In the snow it is too cold to fall asleep, and up in the air it would rather play.
    const idle=where.active===5||s.playful?0:(t-touched)/1000,bed=late?17:26
    s.tired+=(Math.max(0,Math.min(1,(idle-bed*.5)/(bed*.5)))-s.tired)*Math.min(1,dt*(idle<1?5:1.2))
    if(document.hidden)return
    if(asleep){if(face.name!=='sleepy')asleep=false;return}
    if(idle>bed&&!face.busy){asleep=true;bot.show({face:'sleepy'});return}
    // Resting the pointer on it for a while makes it bashful.
    if(lingering&&t-lingering>1500&&t-poked>2500&&t-moved>260){lingering=t+15000;react('shy',1700,8000)}
    // Under a towel it has something better to do.
    if(t<next||face.busy||s.minding)return
    next=t+(where.active===8?4200:7500)+Math.random()*(where.active===8?1800:4000)
    const list=pastimes[where.active]
    if(where.active===5&&frost>.75)bot.feel(turn++%3===1?'brr':'cold',2500)
    else if(s.joy<-.35)bot.feel(turn++%2?'sad':'grumpy',2100)
    else if(late&&where.active!==5&&turn++%2)bot.feel('sleepy',2300)
    else if(list){const face=list[turn++%list.length];bot.feel(face,face==='pad'?3000:2500)}
  }
  return s
}
