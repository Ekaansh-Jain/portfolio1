// Everything you can hear is made here, note by note; there are no recordings. The
// robot has a voice, and the things on the page sound like what they are. Sound is on
// unless it has been switched off, but a browser keeps quiet until the first click,
// tap or key, so the page says so beside the button.
import {splash,rising,shaking,drip} from './water.js'
// The robot shakes itself dry at this pace, for this long. bot.js moves it to match.
export const SHAKE={beat:7.6,length:.92}
const C=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,784,880,1046.5,1174.7,1318.5,1568,1760]

// A push button of moulded plastic in a hollow case, the kind that stays down. Each time
// something in it knocks against something else, the parts ring for a few milliseconds:
// pitch, how loud, and how long. Going down it touches, hits the bottom and catches.
const PARTS=[[196,.5,.03],[437,.8,.021],[1130,1,.0105],[1870,.62,.0066],[2960,.5,.0042],[4650,.26,.0026]],CATCH=[[3380,.5,.016],[5210,.34,.011]]
function button(rate,down){
  const out=new Float32Array(Math.round(rate*.16))
  const knock=(at,force,tune,parts,grit)=>{
    const from=Math.round(at*rate);let low=0
    for(let i=0;from+i<out.length;i++){
      const t=i/rate;let v=0
      for(const [f,a,d] of parts)v+=Math.sin(6.2832*f*tune*t)*a*Math.exp(-t/d)
      // The knock itself is a grain of noise, over before it can be heard as one.
      low+=((Math.random()*2-1)-low)*.55
      out[from+i]+=(v*.36*Math.min(1,t*2600)+low*grit*Math.exp(-t/.0011))*force
    }
  }
  if(down){knock(0,.34,1.22,PARTS,.9);knock(.019,1,1,PARTS,1.1);knock(.031,.17,1,CATCH,.3)}
  else{knock(0,.2,1.05,CATCH,.4);knock(.009,.62,1.27,PARTS,.9)}
  for(let i=1;i<=200;i++)out[out.length-i]*=i/200
  return out
}

export function instrument(ctx,out){
  // A small room, so nothing sounds as if it came out of a calculator.
  const bus=ctx.createGain(),wet=ctx.createGain(),room=ctx.createConvolver(),soft=ctx.createDynamicsCompressor()
  const n=Math.round(ctx.sampleRate*.85),air=ctx.createBuffer(2,n,ctx.sampleRate)
  for(let c=0;c<2;c++){
    const d=air.getChannelData(c);let low=0
    for(let i=0;i<n;i++){const k=i/n;low+=((Math.random()*2-1)-low)*(.62-.5*k);d[i]=low*Math.pow(1-k,3.1)}
  }
  room.buffer=air;wet.gain.value=.2
  Object.assign(soft.threshold,{value:-16});soft.ratio.value=5;soft.attack.value=.003;soft.release.value=.16
  bus.connect(soft);bus.connect(room);room.connect(wet);wet.connect(soft);soft.connect(out)
  const hiss=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  {const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  let now=0
  const env=(g,t,peak,rise,hold,fall)=>{
    g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(peak,t+rise)
    if(hold)g.setValueAtTime(peak,t+rise+hold)
    g.exponentialRampToValueAtTime(.0001,t+rise+hold+fall)
  }
  // One syllable: a pitch that slides, with a second voice an octave up.
  function chirp(at,from,to,d,{g=.1,wob=0,rate=8,type='sine',over=.16,rise=.012,bend=.8,loose=.035}={}){
    const t=now+at,k=1+(Math.random()-.5)*loose
    for(const [m,level,shape] of [[1,1,type],[2.003,over,'triangle']]){
      if(!level)continue
      const o=ctx.createOscillator(),v=ctx.createGain()
      o.type=shape
      o.frequency.setValueAtTime(from*m*k,t);o.frequency.exponentialRampToValueAtTime(to*m*k,t+d*bend)
      if(wob){const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=rate;lg.gain.value=wob;l.connect(lg).connect(o.detune);l.start(t);l.stop(t+d+.05)}
      env(v.gain,t,g*level,rise,d*.35,d*.65)
      o.connect(v).connect(bus);o.start(t);o.stop(t+d+rise+.05)
    }
  }
  const tone=(at,f,d,g=.09,type='sine')=>{
    const t=now+at,o=ctx.createOscillator(),v=ctx.createGain()
    o.type=type;o.frequency.value=f;env(v.gain,t,g,.005,0,d)
    o.connect(v).connect(bus);o.start(t);o.stop(t+d+.05)
  }
  // Air, snow, water and switches are all noise through a filter that moves.
  function noise(at,d,{from=1200,to=from,q=1,g=.1,type='bandpass',rise=.006}={}){
    const t=now+at,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain()
    s.buffer=hiss;s.loop=true;f.type=type;f.Q.value=q
    f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+d)
    env(v.gain,t,g,rise,0,d)
    s.connect(f).connect(v).connect(bus);s.start(t,Math.random()*.6);s.stop(t+d+rise+.05)
  }
  const bell=(at,f,g=.07,d=1.1)=>{for(const [m,l,s] of [[1,1,1],[2.76,.42,.55],[5.4,.2,.3],[8.93,.09,.16]])tone(at,f*m,d*s,g*l)}
  const run=(steps,speed=.07,g=.075,d=.24,type='sine')=>steps.forEach((k,i)=>tone(i*speed,C[k],d,g,type))

  // Water takes a few milliseconds to work out, so each kind is made once and kept.
  const makers={drip,splash,rising,shaking:rate=>shaking(rate,SHAKE.beat,SHAKE.length)},made={}
  function keep(name,l,r){
    const b=ctx.createBuffer(2,l.length,ctx.sampleRate)
    b.copyToChannel(l,0);b.copyToChannel(r,1)
    return made[name]=b
  }
  const pour=name=>made[name]||keep(name,...makers[name](ctx.sampleRate))
  function water(name,g){
    const s=ctx.createBufferSource(),v=ctx.createGain()
    s.buffer=pour(name);v.gain.value=g
    // Never quite the same twice.
    s.playbackRate.value=name==='shaking'?1:.94+Math.random()*.13
    s.connect(v).connect(bus);s.start(now)
  }
  const buttons=[true,false].map(down=>{const d=button(ctx.sampleRate,down),b=ctx.createBuffer(1,d.length,ctx.sampleRate);b.copyToChannel(d,0);return b})
  function push(down,at,i,g){
    const s=ctx.createBufferSource(),v=ctx.createGain()
    // No two buttons are quite the same, and none is pressed the same way twice.
    s.buffer=buttons[down?0:1];s.playbackRate.value=(.95+i*.028)*(1+(Math.random()-.5)*.024)
    v.gain.value=g*(.94+Math.random()*.12);s.connect(v).connect(bus);s.start(now+at)
  }
  const voices={
    calm:()=>chirp(0,620,700,.08,{g:.07}),
    joy:()=>{chirp(0,740,1090,.09);chirp(.11,1040,1480,.15)},
    stars:()=>{chirp(0,780,1180,.08);[10,12,13,14].forEach((k,i)=>tone(.1+i*.055,C[k]*2,.3,.035))},
    love:()=>{chirp(0,690,770,.16,{wob:28,g:.085});chirp(.19,820,1010,.3,{wob:42,rate:7,g:.085})},
    wink:()=>{chirp(0,1250,1250,.035,{g:.07});chirp(.08,980,1620,.09,{g:.08})},
    cool:()=>{chirp(0,430,540,.13);chirp(.17,520,390,.24,{wob:16})},
    proud:()=>{chirp(0,523,523,.06);chirp(.085,659,659,.06);chirp(.17,784,820,.24,{wob:22,rate:6})},
    whistle:()=>{for(const [a,f,t,d] of [[0,1180,1190,.1],[.13,1480,1500,.1],[.26,1320,1770,.26]])chirp(a,f,t,d,{g:.055,over:0,wob:16,rate:6})},
    wow:()=>chirp(0,470,1240,.24,{g:.1}),
    dizzy:()=>chirp(0,900,430,.72,{wob:330,rate:8.5,g:.075}),
    cold:()=>{for(let i=0;i<7;i++)chirp(i*.055,820+(i%2)*90,800+(i%2)*90,.028,{g:.055})},
    sleepy:()=>chirp(0,460,290,.55,{g:.06,wob:14,rate:4}),
    sad:()=>chirp(0,620,370,.46,{wob:26,rate:5,g:.08}),
    grumpy:()=>{chirp(0,205,165,.13,{type:'triangle',g:.13});chirp(.17,190,135,.2,{type:'triangle',g:.13})},
    shy:()=>{chirp(0,880,960,.08,{g:.055});chirp(.12,960,850,.13,{g:.05,wob:20})},
    curious:()=>{chirp(0,520,545,.08);chirp(.12,610,960,.17)},
    think:()=>[0,1,2].forEach(i=>chirp(i*.13,560+i*40,560+i*40,.045,{g:.055})),
    ouch:()=>chirp(0,1500,640,.13,{g:.1}),
    giggle:()=>[0,1,2,3].forEach(i=>chirp(i*.098,1010+(i%2)*170,1330+(i%2)*150,.055,{g:.07})),
    peekaboo:()=>{chirp(0,560,600,.09,{g:.08});chirp(.13,760,1420,.2,{g:.095,wob:18})},
    called:()=>{chirp(0,520,1180,.16,{g:.09});[9,12,14].forEach((k,i)=>tone(.42+i*.07,C[k]*2,.3,.03));chirp(.46,880,1380,.2,{g:.08,wob:20})},
    missed:()=>{chirp(0,430,1180,.2,{g:.09});chirp(.42,740,1090,.1);chirp(.55,1040,1560,.2,{wob:24})},
    yawn:()=>{chirp(0,330,560,.5,{g:.05,wob:10,rate:3,bend:.9,rise:.12});chirp(.55,560,250,.75,{g:.055,wob:18,rate:4,rise:.05})},
    tears:()=>{for(let i=0;i<5;i++)chirp(i*.092,1130-i*52,840-i*42,.058,{g:.085})}
  }
  const sounds={
    // ---- the robot ----
    say:name=>(voices[name]||voices.calm)(),
    wake:()=>{noise(0,.05,{from:3200,g:.05,q:2});tone(.02,98,.3,.08,'triangle');chirp(.2,330,350,.12,{g:.06});chirp(.44,520,1050,.19);chirp(.68,1040,1400,.16);tone(.86,C[10],.6,.04);tone(.92,C[12],.6,.035)},
    purr:k=>chirp(0,250+k*42,262+k*46,.1,{g:.07,wob:60,rate:26,type:'triangle',over:.05}),
    lift:()=>{noise(0,.16,{from:500,to:1900,g:.03,q:.8});chirp(0,420,1120,.2,{g:.09})},
    into:()=>{chirp(0,1320,250,.46,{g:.085,wob:120,rate:13});[13,10,8,5].forEach((k,i)=>tone(.12+i*.075,C[k]*2,.2,.022))},
    outof:()=>{chirp(0,300,1380,.36,{g:.085,wob:90,rate:13});[5,8,10,13].forEach((k,i)=>tone(.06+i*.07,C[k]*2,.24,.022))},
    land:(k=1)=>{tone(0,96,.16,.16*k,'triangle');tone(0,58,.2,.16*k);noise(0,.06,{from:700,to:260,g:.05*k});chirp(.03,310,500,.13,{g:.05*k,wob:120,rate:20})},
    // A knuckle on glass, and the answer from the inside.
    tok:back=>{const f=back?610:980;tone(0,f,.055,back?.1:.075,'triangle');tone(0,f*2.32,.028,.03);noise(0,.018,{from:back?1500:2900,g:.05,q:1.6})},
    // The ball on its spring, a note higher each time.
    ping:i=>bell(0,C[[7,9,10,12,14,15][Math.min(5,i)]]*2,.036,1.25),
    hitch:i=>{chirp(0,430+i*120,560+i*190,.13,{g:.06});noise(0,.14,{from:1500+i*300,to:3000,g:.012,q:.9,rise:.08})},
    sneeze:()=>{noise(0,.3,{from:4200,to:520,g:.085,q:.6,rise:.006});chirp(0,1650,430,.2,{g:.095});chirp(.015,300,150,.2,{type:'triangle',g:.1,over:0})},
    sniff:()=>noise(0,.13,{from:1300,to:3600,g:.022,q:1.1,rise:.09}),
    hic:i=>{chirp(0,360+i*30,1050+i*70,.075,{g:.095,rise:.005,bend:.95});tone(.078,240,.03,.03,'triangle')},
    // One soft wooden note for each tap.
    groove:i=>{const f=C[[0,4,2,5,3,7,4,2][i]]*2;tone(0,f,.26,.05);tone(0,f*3.93,.06,.014)},
    // A note of a song, in the same voice it talks in: it slides up to the note, and a long
    // one trembles a little.
    sing:({f,d})=>{chirp(0,f*.9,f,d*1.12,{g:.105,over:.2,bend:.13,rise:.014,loose:0,wob:d>.4?24:7,rate:5.6});chirp(0,f*3.6,f*3,d*.5,{g:.008,over:0,bend:.2,loose:0})},
    // Sleigh bells, and the low note they walk along with.
    jingle:(k=.5)=>{for(const [f,g] of [[3136,.011],[4190,.012],[5274,.009],[6645,.006]]){tone(0,f*(.99+Math.random()*.02),.13,g*k);tone(.055,f*(.99+Math.random()*.02),.09,g*k*.55)}},
    bass:f=>{tone(0,f,.24,.045,'triangle');tone(0,f*2,.12,.014)},
    // ---- things on the page ----
    // The buttons of the television. Only one can be down, so another one jumps up.
    press:({i,was})=>{push(true,0,i,.3);if(was>=0&&was!==i)push(false,.047,was,.13)},
    release:i=>push(false,0,i,.2),
    tick:()=>tone(0,2350,.03,.012),
    show:i=>[[0,4,7],[2,5,9],[4,7,10],[5,7,12],[2,7,11]][i].forEach((k,j)=>tone(j*.075,C[k]*2,.3,.026)),
    open:()=>{noise(0,.34,{from:420,to:2400,g:.042,q:.7,rise:.09});tone(.12,C[5],.3,.05);tone(.2,C[8],.42,.05)},
    close:()=>{noise(0,.3,{from:2200,to:380,g:.038,q:.7,rise:.05});tone(.06,C[8],.24,.045);tone(.15,C[5],.34,.045)},
    page:i=>tone(0,C[4+i*2],.3,.045),
    snow:()=>{for(let i=0;i<5;i++)noise(i*.034+Math.random()*.012,.045,{from:2100+Math.random()*1500,to:900,g:.045,q:.9})},
    // Shaken off its head: one soft rush for each swing.
    shed:()=>{for(let i=0;i<8;i++)noise(i*.115,.085,{from:2500-i*90,to:950,g:.05*(1-i*.085),q:.7,rise:.02})},
    // A flake that lands. The dial going past a channel.
    flake:()=>{tone(0,C[12]*2,.5,.013);tone(.07,C[14]*2,.7,.011)},
    notch:()=>{noise(0,.014,{from:3400,g:.05,q:2.2});tone(0,190,.03,.055,'triangle')},
    medal:i=>bell(0,[880,988,1174,784][i]||880,.062,1.3),
    lights:()=>{for(let i=0;i<15;i++)tone(i*.062,C[[0,2,4,5,7,9,10,12][i%8]]*(i>7?4:2),.18,.022+.01*Math.random())},
    key:i=>{tone(0,C[i%10+2],.34,.06);tone(0,C[i%10+2]*2,.12,.02,'triangle')},
    ripple:()=>water('drip',.13),
    splash:()=>water('splash',.42),
    rising:()=>water('rising',.26),
    shaking:()=>water('shaking',.27),
    // A very small printer: one soft tick for each line, and a bell when it is done.
    print:(lines=13)=>{for(let i=0;i<lines;i++){chirp(i*.12,1150+(i%3)*90,1500+(i%3)*90,.05,{g:.02});chirp(i*.12+.05,1500,1180,.035,{g:.012})}tone(lines*.12+.05,C[9]*2,.5,.04);tone(lines*.12+.05,C[9]*3,.3,.014)},
    copied:()=>{tone(0,C[7],.12,.06);tone(.08,C[10],.34,.06)},
    // ---- the game ----
    ready:()=>run([5,7,9,12],.085,.06,.2,'triangle'),
    catch:k=>{const f=C[5]*Math.pow(2,[0,2,4,7,9,12,14,16,19,21][Math.min(9,k)]/12);chirp(0,f,f*1.06,.07,{g:.085,rise:.004});tone(.03,f*2,.14,.03)},
    star:()=>[7,9,10,12,14].forEach((k,i)=>tone(i*.045,C[k]*1.5,.26,.045)),
    zap:()=>{noise(0,.16,{from:2800,to:300,g:.09,q:.7});chirp(0,420,110,.26,{type:'sawtooth',g:.045,over:0,wob:240,rate:31})},
    over:()=>[9,7,5,2].forEach((k,i)=>chirp(i*.15,C[k],C[k]*(i===3?.72:.98),i===3?.5:.12,{g:.075,wob:i===3?34:0,rate:6})),
    best:()=>{[5,7,9,10].forEach((k,i)=>tone(i*.09,C[k],.2,.06,'triangle'));[10,12,13].forEach(k=>tone(.4,C[k],.7,.045,'triangle'))}
  }
  return {keep,waters:Object.keys(makers),names:Object.keys(sounds),voices:Object.keys(voices),play(name,arg,when=ctx.currentTime){now=when+.004;sounds[name]?.(arg)}}
}

const control=document.querySelector('#sound'),label=control?.querySelector('span')
const stored=()=>{try{return localStorage.getItem('sound')}catch{return null}}
let context,master,voice,on=stored()!=='off',live=false
const last={}
// The least time between two of the same, so that nothing can rattle.
const rest={say:.42,tick:.09,ripple:.12,snow:.3,medal:.12,land:.14,key:.05,sing:0,jingle:0,bass:0}
// late: how many seconds from now, for something that has to keep time.
export function play(name,arg,late=0){
  if(!on||!live||document.hidden)return
  const t=context.currentTime
  if(t-(last[name]??-9)<(rest[name]??.03))return
  last[name]=t
  voice.play(name,arg,t+late)
}
// Something the robot says, unless it is already saying something.
export const say=name=>play('say',name)
export const hearing=()=>on&&live

function show(){
  control.setAttribute('aria-pressed',on&&live)
  control.title=on&&live?'Turn sound off':'Turn sound on'
}
let hiding
export function announce(text,ms){
  if(!label)return
  clearTimeout(hiding)
  if(text)label.textContent=text
  control.classList.toggle('telling',!!text)
  if(ms)hiding=setTimeout(()=>control.classList.remove('telling'),ms)
}
// Building it takes a moment, so that is done ahead of the first press.
function prepare(){
  if(context)return
  context=new AudioContext()
  master=context.createGain();master.gain.value=on?1.25:0
  master.connect(context.destination)
  voice=instrument(context,master)
  try{
    const well=new Worker(new URL('./water.js',import.meta.url),{type:'module'})
    let left=voice.waters.length
    well.onmessage=({data:{name,l,r}})=>{voice.keep(name,l,r);if(!--left)well.terminate()}
    for(const name of voice.waters)well.postMessage({name,rate:context.sampleRate,...SHAKE})
  }catch{}
}
export function unlock(){
  if(live)return true
  prepare()
  // Safari and Chrome only allow this from inside a real click, tap or key press.
  context.resume()
  const begin=()=>{
    if(live||context.state!=='running')return
    live=true;show()
    for(const type of gestures)removeEventListener(type,first,true)
    dispatchEvent(new Event('soundon'))
  }
  context.onstatechange=begin
  begin()
  return live
}
const gestures=['pointerdown','pointerup','touchend','keydown','click']
function first(e){
  // The button itself decides what a press on it means.
  if(!on||control.contains(e.target)||e.key==='Escape')return
  unlock()
}
if(!window.AudioContext)control.hidden=true
else{
  for(const type of gestures)addEventListener(type,first,true)
  // In the dark is the best time for it.
  if(on)setTimeout(prepare,document.documentElement.classList.contains('asleep')?0:650)
  control.onclick=()=>{
    if(!live){on=true;unlock()}
    else{
      on=!on
      master.gain.setTargetAtTime(on?1.25:0,context.currentTime,.02)
    }
    try{localStorage.setItem('sound',on?'on':'off')}catch{}
    show()
    announce(on?'Sound on':'Sound off',1600)
    if(on)setTimeout(play,40,'copied')
  }
  // A phone call or another tab can pause it.
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&live&&context.state!=='running')context.resume()})
  // The faintest tick when the mouse comes onto something you can press.
  if(matchMedia('(hover:hover)').matches)document.addEventListener('pointerover',e=>{
    const el=e.pointerType==='mouse'&&e.target.closest?.('a,button')
    if(!el||el.contains(e.relatedTarget)||el.matches('.bot,.screen,.night,#tools button'))return
    if(el.matches('.prize'))play('medal',[...document.querySelectorAll('.prize')].indexOf(el))
    else play('tick')
  },{passive:true})
}
show()
