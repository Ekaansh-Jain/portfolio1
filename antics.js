// Games you can fall into with it. Cover one of its eyes with the pointer and it plays
// peekaboo. Tap a key to a beat and it dances. Make it dizzy and it gets the hiccups,
// until they pass or you stroke it. All of them ask for their turn first (turns.js), and
// peekaboo gives way to anything else you do.
import {play,say} from './sound.js'
import {SONG,LENGTH,QUARTER} from './carol.js'
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const TAU=Math.PI*2
// How long the pointer has to rest on an eye, and how long it can wait to be found.
const REST=1.05,PATIENCE=6.6
const HICS=[0,1.3,2.35],HICKED=3.2

export function createAntics({host,bot,face,hands,tricks,reduced,game}){
  const {turns}=bot,dialog=document.querySelector('dialog'),lake=document.querySelector('.lake')
  const seconds=()=>performance.now()/1000
  let at={x:0,y:0,w:1,active:-1,near:0,floating:0}
  const quiet=()=>document.hidden||dialog.open||game.open||at.near>0||hands.held||hands.away||reduced.matches
  // Among the medals it is proud, and does not laugh.
  const glad=()=>at.active===6?'proud':'joy'

  // ---- peekaboo ----
  let px=0,py=0,over=false,restX=0,restY=0,since=0,hiding=null,spent=false,shy=0
  host.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return
    over=true;px=e.clientX;py=e.clientY
    // A hand is never quite still.
    if(e.buttons)since=Infinity
    else if(since===Infinity||Math.hypot(px-restX,py-restY)>Math.max(4,at.w*.03)){restX=px;restY=py;since=seconds()}
  })
  host.addEventListener('pointerleave',()=>{over=false;spent=false})
  host.addEventListener('pointerdown',()=>{since=Infinity;spent=true})
  function peekaboo(dt,t){
    const now=seconds()
    if(hiding){
      if(!turns.has('hide'))hiding=null
      else if(!over||quiet()||Math.hypot(px-hiding.x,py-hiding.y)>at.w*.09){
        const long=now-hiding.at;hiding=null
        if(quiet()||long<.35){turns.end('hide');bot.quiet()}
        else{
          bot.act('hide',{face:'found',ms:560},{face:at.active===6?'proud':'giggle',ms:1250})
          bot.gesture('hop');say('peekaboo');bot.mood.nudge(.25)
        }
      }else if(now-hiding.at>PATIENCE){hiding=null;spent=true;turns.end('hide');bot.quiet()}
    }else if(over&&now-since>REST&&!spent&&!quiet()){
      if(!turns.free||face.busy)since=Math.max(since,now-REST+.3)
      else if(tricks.eye(px,py)&&bot.act('hide',{face:'hide',ms:2700},{face:'peep',ms:1500},{face:'hide',ms:4000})){hiding={x:px,y:py,at:now};say('shy')}
      else since=now
    }
    shy+=((hiding?1:0)-shy)*(1-Math.exp(-dt*(hiding?7:12)))
    if(shy<.002)shy=0
    tricks.pitch+=.12*shy;tricks.y-=.05*shy;tricks.roll+=.045*Math.sin(t*3)*shy
  }

  // ---- hiccups ----
  let due=0,began=0,hicked=0,last=-9
  function hiccup(after=0){if(!reduced.matches)due=seconds()+after}
  function hiccups(t){
    const now=seconds()
    if(due&&now>due){
      if(quiet()||now-due>4)due=0
      else if(turns.free){
        due=0
        const steps=HICS.flatMap((h,i)=>[{face:'hic',ms:340},{face:'shy',ms:((HICS[i+1]??HICKED)-h)*1000-340}])
        if(bot.act('hiccup',...steps,{face:'whistle',ms:1500})){began=now;hicked=0}
      }
    }
    if(!began)return
    // Stroked, pressed or picked up: gone.
    if(!turns.has('hiccup')||quiet()){began=0;return}
    const q=now-began
    if(hicked<HICS.length&&q>=HICS[hicked]){
      last=now;hicked++;play('hic',hicked)
      tricks.kick+=(hicked%2?1:-1)*3.6
      if(at.floating===1)lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:at.x,y:at.y+at.w*.2,power:.8}}))
    }
    const h=now-last,up=Math.exp(-h*7.5)*Math.sin(Math.min(Math.PI,h*17))
    tricks.y+=.42*up;tricks.pitch-=.17*up;tricks.roll+=(hicked%2?.07:-.07)*up
    if(q>HICKED+1.5)began=0
  }

  // ---- a carol ----
  // Press its hat and it sings, with Santa on its screen for part of it. Every note is sent
  // off a moment early, so that it sounds exactly when it should.
  const LEAD=.42,AHEAD=.12
  let song=null
  function carol(){
    if(quiet()||song&&turns.has('sing'))return
    const live={mouth:()=>song?.open||0,phase:()=>song?.phase||0},q=n=>n*QUARTER*1000
    if(!bot.act('sing',{face:'carol',...live,ms:LEAD*1000+q(8)},{face:'santa',...live,ms:q(15.6)},{face:'carol',...live,ms:q(LENGTH-23.6)},{face:glad(),ms:1500}))return
    song={at:seconds()+LEAD,next:0,open:0,phase:0}
    bot.mood.nudge(.4)
  }
  function singing(dt){
    if(!song)return
    if(!turns.has('sing')||quiet()){song=null;if(turns.has('sing')){turns.end('sing');bot.quiet()}return}
    const t=seconds()-song.at
    while(song.next<SONG.length&&SONG[song.next].at<t+AHEAD){
      const {at,kind,arg}=SONG[song.next++]
      // Too late to be worth playing, after a hitch.
      if(at>t-.08)play(kind,arg,Math.max(0,at-t))
    }
    const note=SONG.find(n=>n.kind==='sing'&&t>=n.at-.02&&t<n.at+n.arg.d*.86)
    song.open+=((note?1:0)-song.open)*(1-Math.exp(-dt*(note?34:22)))
    song.phase=t/QUARTER/2
    if(t>LENGTH*QUARTER+.1){song=null;bot.gesture('hop')}
  }

  // ---- dancing ----
  // Four taps, more or less even, on one key or on two in turn. Nobody types a word like that.
  let taps=[],beat=0,phase=0,tapped=0,step=0,dancing=false
  addEventListener('keydown',e=>{
    if(e.key.length!==1||e.key===' '||e.metaKey||e.ctrlKey||e.altKey||e.repeat||quiet())return
    const now=e.timeStamp/1000,gap=now-tapped
    tapped=now
    if(dancing){
      // Keep to the beat as it is tapped now, and catch up gently.
      const near=[1,.5].find(k=>Math.abs(gap/beat/k-1)<.35)
      if(near)beat+=(gap/near-beat)*.35
      if(near!==.5)phase+=(Math.round(phase)-phase)*.6
      play('groove',step++%8)
      return
    }
    taps=gap>1.25?[]:taps;taps.push({now,key:e.key});if(taps.length>4)taps.shift()
    if(taps.length<4||new Set(taps.map(t=>t.key)).size>2)return
    const gaps=taps.slice(1).map((t,i)=>t.now-taps[i].now),mean=gaps.reduce((a,b)=>a+b)/3
    if(mean<.13||mean>1.05||gaps.some(g=>Math.abs(g/mean-1)>.3))return
    if(!turns.take('dance',500))return
    // Tapped very fast, it takes every other one.
    dancing=true;beat=mean<.29?mean*2:mean;phase=0;step=0;taps=[]
    bot.act('dance',{face:'groove',phase:()=>phase,ms:60000})
    play('groove',step++);bot.mood.nudge(.3)
  })
  let swing=0
  function dance(dt,t){
    if(dancing&&(!turns.has('dance')||quiet())){dancing=false;if(turns.has('dance')){turns.end('dance');bot.quiet()}}
    // Four more bars of nothing, and it takes a bow.
    if(dancing&&t-tapped>beat*4.4){dancing=false;bot.act('dance',{face:'wink',ms:1200});bot.gesture('nod');say('wink')}
    const on=dancing||song
    swing+=((on?1:0)-swing)*(1-Math.exp(-dt*(on?9:6)))
    if(swing<.002){swing=0;return}
    const was=Math.floor(phase)
    phase=song?song.phase:phase+dt/(beat||.54)
    if(on&&Math.floor(phase)>was)tricks.kick+=(was%2?-1:1)*1.5
    const down=Math.cos(phase*TAU),side=Math.cos(phase*Math.PI)
    tricks.y+=(-.1*down+.02)*swing;tricks.pitch+=.075*down*swing
    tricks.roll+=.17*side*swing;tricks.x+=-.07*side*swing;tricks.yaw+=.2*Math.sin(phase*Math.PI)*swing
  }
  return {
    hiccup,carol,
    update(dt,t,where){at=where;peekaboo(dt,t);hiccups(t);singing(dt);dance(dt,seconds())},
    get lively(){return shy>0||began>0||swing>0||!!song}
  }
}
