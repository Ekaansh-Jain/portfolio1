// The opening. It is dark, and nothing moves until everything is ready. Then two eyes
// open, look around, and wait for somebody to turn on the light. Everything here is a
// function of the time since.
import {play,say,unlock,announce,hearing} from './sound.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
const ramp=(s,a,b)=>soft((s-a)/(b-a))
const root=document.documentElement
const pause=ms=>new Promise(r=>setTimeout(r,ms))
// Everything that has asked to be waited for, but never longer than this.
const ready=most=>{
  // Something that was waited for can turn out to need something else.
  const all=async()=>{await null;for(let n=-1;n<window.waits.length;){n=window.waits.length;await Promise.allSettled([...window.waits])}}
  return Promise.race([all(),pause(most)])
}

export function createNight(bot){
  const cover=document.querySelector('.night'),visit=root.dataset.visit
  const verb=matchMedia('(hover:hover)').matches?'Click':'Tap'
  // Say that there is sound, and stop saying it once there is or once they have moved on.
  function offer(){
    if(hearing())return announce('Sound on',2400)
    try{if(localStorage.getItem('sound')==='off')return}catch{}
    if(!document.querySelector('#sound').hidden)announce(verb+' anywhere for sound')
    addEventListener('scroll',()=>{if(scrollY>innerHeight*.7&&!hearing())announce('')},{passive:true})
  }
  // Somebody it has met before.
  const greet=()=>{bot.show({face:'wow',ms:620},{face:'say',text:'YOU’RE',ms:620},{face:'say',text:'BACK!',color:'#ff7430',ms:1250},{face:'love',ms:1900});bot.gesture('hop');setTimeout(say,1250,'love')}
  addEventListener('soundon',()=>{if(!root.classList.contains('asleep'))announce('Sound on',2400)})
  const night={light:1,power:1,open:1,glow:1,beacon:0,look:null,busy:false,waiting:false,update(){}}
  root.dataset.robot='here'
  if(!root.classList.contains('asleep')){
    ready(2200).then(()=>{
      root.classList.replace('arriving','arrived')
      setTimeout(()=>root.classList.remove('arrived'),900)
      setTimeout(offer,900)
      settle();quality.start()
      if(scrollY>innerHeight*.5)return
      if(visit==='back')setTimeout(greet,500)
      // The light was on before it got here.
      else if('early' in root.dataset)setTimeout(()=>bot.show({face:'wow',ms:640},{face:'joy',ms:1600}),450)
    })
    return night
  }

  // zero: when the eyes start to open. Up to then the sleepy ones in the stylesheet are
  // what there is to see, and the robot takes over from them while they are shut.
  const known=visit==='back',SHUT=1500
  let auto=known?6000:7000
  let zero=0,woken=0,lit=false,glad=false,was=0
  Object.assign(night,{light:0,power:0,open:.05,glow:0,busy:true,waiting:true,look:{x:0,y:0}})
  bot.show({face:'eyes',ms:1e6})
  const spent=performance.now()
  Promise.all([ready(Math.max(300,3400-spent)),pause(Math.max(250,(visit==='first'?2000:1000)-spent))]).then(()=>{
    settle()
    if(woken)return
    cover.classList.add('shut')
    setTimeout(()=>{
      if(woken)return
      // Whoever has waited long enough already does not wait much longer.
      if(performance.now()>4500)auto=4700
      cover.classList.add('awake');night.waiting=false;zero=performance.now()-SHUT
    },160)
  })
  const events=['keydown','wheel','touchmove']
  const wake=e=>{
    if(woken)return
    // The first press turns on the light and does nothing else.
    if(e?.type==='keydown'&&[' ','ArrowDown','ArrowUp','PageDown','PageUp','End'].includes(e.key))e.preventDefault()
    woken=performance.now();was=night.open;night.waiting=false
    for(const type of events)removeEventListener(type,wake)
    cover.classList.add('stirring')
    if(hearing())play('wake')
    // The press that woke it is also what lets the page make a sound.
    else addEventListener('soundon',()=>{if(performance.now()-woken<350)play('wake')},{once:true})
  }
  cover.onclick=()=>{unlock();wake()}
  for(const type of events)addEventListener(type,wake,{passive:type!=='keydown'})
  night.update=t=>{
    if(!woken){
      const s=zero?t-zero:0
      night.power=zero?ramp(s,SHUT-60,SHUT+40):0
      night.open=.05+.95*ramp(s,1640,2300)
      // One slow blink. Then left, right, and at whoever is there.
      night.open*=1-.95*(ramp(s,2620,2700)*(1-ramp(s,2730,2860)))
      const side=known?0:-ramp(s,2950,3250)+2*ramp(s,3850,4300)-ramp(s,4900,5200)
      night.look=s>(known?2500:5200)?null:{x:side*.95,y:.06*Math.abs(side)}
      // By now the eyes have got used to the dark, and there is just enough to make it out.
      night.glow=.3*ramp(s,2500,4600)
      if(s>2500)cover.classList.add('ask')
      if(zero&&s>auto)wake()
      return
    }
    const s=t-woken
    night.look=null
    // The light is a surprise: eyes shut tight, then wide open.
    night.power=Math.max(night.power,ramp(s,0,90))
    night.open=s<110?was*(1-ramp(s,0,90))+.05:.05+.95*ramp(s,300,470)
    night.light=ramp(s,130,1150)
    night.beacon=1.5*(1-clamp((s-500)/900))*ramp(s,380,440)
    if(!lit&&s>130){
      lit=true
      cover.classList.add('dawn')
      root.classList.remove('asleep')
      document.querySelector('meta[name=theme-color]').content='#f5f4ef'
    }
    if(s>300&&!glad){
      glad=true
      // The light goes out through the dots as a wave.
      const b=document.querySelector('#stage').bot
      if(b)dispatchEvent(new CustomEvent('wave',{detail:{x:b.x,y:b.y,power:1.5,reach:Math.hypot(innerWidth,innerHeight)*.62,color:'#ff5316',life:2.4}}))
      if(known)greet()
      else bot.show({face:'wow',ms:640},{face:'joy',ms:1600})
    }
    if(s>960&&glad===true&&!known){glad='yes';bot.gesture('hop')}
    if(s>1500){
      night.busy=false;night.light=night.power=night.open=night.glow=1;night.beacon=0
      night.update=()=>{}
      cover.remove();quality.start()
      setTimeout(offer,known?2600:300)
    }
  }
  return night
}
