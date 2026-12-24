import {play,say,SHAKE} from './sound.js'
const get=s=>document.querySelector(s)
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
const hero=get('.home'),stage=get('#stage'),screen=get('.machine')
const shade=get('.shadow'),projects=get('#projects'),sun=get('.sun')
const past=get('.history'),wins=get('.wins'),lake=get('.lake')
const keyboard=get('#tools')
// What the robot shows once it has read each project, then how it feels about it.
const readings=[
  [{face:'draw',d:'M3 20 20 3M10 3h10v10M21 21l-6-6M3 3l6 6',ms:1100},{face:'joy',ms:1500}],
  [{face:'draw',d:'M12 2 3 5.5v6c0 5.4 3.8 8.8 9 10.500 5.200-1.700 9-5.100 9-10.500v-6zM8 12l3 3 5.500-6',ms:1300},{face:'grumpy',ms:1500}],
  [{face:'draw',d:'M13.500 2 5 13.500h6L9.500 22 19 10h-6.500z',solid:true,color:'#ffc53a',ms:1100},{face:'stars',ms:1500}],
  [{face:'say',text:'2 → 1',ms:1200},{face:'proud',ms:1500}],
  [{face:'draw',d:'M2 13l6 6L22 4',weight:2.800,color:'#8ef0a0',ms:1000},{face:'wink',ms:1500}]
]
const chapters=[
  [{face:'say',count:87,unit:'%',ms:2700}],
  [{face:'draw',d:'M6 8.500v7M6 8.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm12-4.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6zc0 5-6 3.500-10 5.500',ms:1500}],
  [{face:'draw',d:'M12 4 1 9.500 12 15l11-5.500zM5.500 12v5c3 2.700 10 2.700 13 0v-5M21.500 10.500V17',ms:1500}]
]
// Each medal gets its placing, then a face to go with it. Pleased, never laughing.
const CUP='M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 15v4M8 21h8'
// Shown the back of a medal, it sees itself in it, and likes what it sees.
const ADMIRE=5.4
const prizes=[
  [{face:'say',text:'1st',color:'#ffc53a',ms:1100},{face:'proud',ms:1900}],
  [{face:'draw',d:CUP,color:'#ffc53a',size:23,ms:1200},{face:'cool',ms:2700}],
  [{face:'say',text:'2nd',color:'#dfe8f5',ms:1100},{face:'wink',ms:1700}],
  [{face:'say',text:'3rd',color:'#ff9a5c',ms:1100},{face:'whistle',ms:2300}]
]
function centre(el){
  const r=el.getBoundingClientRect()
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}
}
const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
// How much snow lies on it by the time each part of the experience is on the page.
const DEEP=[.32,.66,1]
// How much of the robot sits above the water when it floats.
const AFLOAT=.215,SWIM=3.1
// How wide it has to be for its glass to fill the window, with the rim just showing.
export const closeUp=(W,H)=>Math.max(W*1.045/.542,H*1.08/.38)
// Coming up for a game, in seconds: out of the river, shaking itself dry, then up to you.
const LEAP=.44,DRY=LEAP*.82,ZOOM=1
// The envelope it shows when you take the address, and a wink.
const ENVELOPE=[{face:'draw',d:'M2 5h20v14H2zM2 6l10 8L22 6',ms:1300},{face:'wink',ms:1400}]
export function journey(host,bot,hands,game){
  // What it thinks of that depends on how long it has been standing in the snow.
  const frozen=()=>bot.mood.cold>.7
  // By the last one there is so much snow on it that it feels it in any case.
  const chapter=i=>[...chapters[i],...(i===2?[{face:'brr',ms:1700},{face:'cold',ms:2600}]:i===1||frozen()||narrow.matches?[{face:'cold',ms:i?1700:2600}]:[{face:'proud',ms:1700}])]
  // clock: how long since it was asked to play, or since it was told to stop.
  let g=0,clock=0,wasT=0,wet=true,out=0,mid=0,far=0,leaving=null,shook=false,wanted=false
  let peek=-9,inside=false,entered=-99,left=-99,plunged=true,surfaced=true,was=null
  let mirrored=null,vain=0,tilt=0,toX=0,toY=0
  let active=-1,lastActive=-2,greet=null,landed=false,lean=0,impact=0,hover=0
  const quiet=()=>document.hidden||get('dialog').open
  stage.addEventListener('land',e=>{
    if(quiet())return
    // Scrolling from one to the next is silent. Only a press gets an answer.
    if(e.detail.asked)play('show',e.detail.project)
    peek=performance.now()/1000
    bot.show(...readings[e.detail.project])
    impact=performance.now()
  })
  past.addEventListener('chapter',e=>{
    if(quiet()||active!==5||greet!==null)return
    // The snow comes down on its head a moment after the page has turned.
    setTimeout(play,360,'snow');setTimeout(say,frozen()||e.detail===2?chapters[e.detail][0].ms:150,frozen()||e.detail===2?'cold':['proud','curious'][e.detail])
    bot.show(...chapter(e.detail))
  })
  wins.addEventListener('award',e=>{
    if(quiet())return
    const i=e.detail
    play('medal',i);setTimeout(say,260,['proud','cool','wink','whistle'][i])
    // By the end of this the medal knows which side it is showing.
    queueMicrotask(()=>{
      if(stage.flipped===i&&active===6){mirrored={i,at:wasT};bot.show({face:'curious',ms:1250},{...prizes[i][1],ms:2700})}
      else bot.show(...prizes[i])
    })
    impact=performance.now()
  })
  // Up close, the name being pointed at lights up on its screen.
  keyboard.addEventListener('techpress',e=>{
    bot.pick(e.detail.name)
    if(e.detail.asked&&!quiet())play('key',e.detail.index)
  })
  get('.collection').addEventListener('lit',e=>{if(e.detail&&!quiet())play('lights')})
  const reader=get('dialog')
  for(const type of ['open','close','page'])reader.addEventListener('case'+type,e=>play(type,e.detail))
  // The résumé comes out of the top of it, and the water trembles.
  lake.addEventListener('print',e=>{
    bot.show({face:'print',ms:e.detail*1000+120},{face:'proud',ms:2200})
    for(let i=0;i<4;i++)setTimeout(()=>lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:swimming.x,y:swimming.water,power:.32}})),i*400)
  })
  lake.addEventListener('taken',()=>bot.show({face:'love',ms:2200}))
  get('#copy').addEventListener('click',()=>{play('copied');bot.show(...ENVELOPE);setTimeout(say,1250,'wink');impact=performance.now()})
  // Copied by hand, it notices that as well.
  document.addEventListener('copy',()=>{
    const text=String(getSelection())
    if(text.trim().length<3||quiet()||game.open)return
    const steps=text.includes('@')?ENVELOPE:[{face:'curious',ms:650},{face:'wink',ms:1300}]
    if(bot.act('press',...steps))setTimeout(say,steps[0].ms-50,'wink')
  })
  host.onpointerenter=()=>{hover=1;if(active===8&&!game.open&&!g&&surfaced&&bot.turns.free)bot.feel('pad',2600,'idle')}
  // Or type the word, wherever you are on the page. It also answers when you say hello.
  let typed='',typedAt=0
  addEventListener('keydown',e=>{
    if(e.key.length>1||e.metaKey||e.ctrlKey||e.altKey||quiet()||game.open)return
    if(e.timeStamp-typedAt>1500)typed=''
    typedAt=e.timeStamp
    typed=(typed+e.key.toLowerCase()).slice(-5)
    if(typed.endsWith('pico')&&active!==7){typed='';return called()}
    if(/^(hi|hey|hello)$/.test(typed)&&active!==7)return hello()
    if(!typed.endsWith('play'))return
    typed='';wanted=true
    if(active!==8)stage.glideTo(document.documentElement.scrollHeight)
  })
  host.onpointerleave=()=>{hover=0}
  function hello(){
    const wins=active===6
    if(!bot.act('hi',{face:'say',text:'HI!',color:'#ff7430',ms:1050},{face:'say',text:"I’M",ms:620},{face:'say',text:'PICO',color:'#ff7430',ms:1350},{face:wins?'proud':'joy',ms:1500}))return
    bot.gesture('hop');say(wins?'proud':'joy')
  }
  // Somebody knows its name.
  function called(){
    const wins=active===6
    if(!bot.act('hi',{face:'wow',ms:480},{face:'say',text:'PICO!',color:'#ff7430',ms:1500},{face:wins?'proud':'stars',ms:1700}))return
    say('called')
    // His name first, where it can be read. Then he is beside himself.
    setTimeout(()=>{if(bot.turns.has('hi'))bot.gesture('hop')},480)
    setTimeout(()=>{if(bot.turns.has('hi'))bot.spin()},2000)
  }
  host.onclick=()=>{
    if(active===7)keyboard.dispatchEvent(new Event('advance'))
    else if(bot.snowy&&active!==8){
      if(active===5)past.dispatchEvent(new CustomEvent('shake',{detail:centre(host)}))
      bot.shakeOff()
    }
    else if(active>=0&&active<=4)stage.replay(true)
    else if(active===5){play('snow');bot.spin();bot.feel('joy',2000,'press');bot.mood.nudge(.3);past.dispatchEvent(new CustomEvent('shake',{detail:centre(host)}))}
    else if(active===6){bot.gesture('hop');wins.dispatchEvent(new Event('advance'))}
    else if(active===8){if(game.open)game.press();else enterGame()}
    else bot.next()
  }
  function enterGame(){
    if(game.open||!inside||!surfaced||g>0)return
    // Someone who asked for less movement gets hearts instead.
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return bot.hearts()
    game.enter();hands.release();clock=0;shook=false;leaving=null
    play('rising')
    bot.show({face:'wow',ms:DRY*1000-40},{face:'soaked',ms:SHAKE.length*1000+60},{face:'joy',ms:1500})
    lake.dispatchEvent(new CustomEvent('plunge',{detail:{x:swimming.x,y:swimming.water,w:swimming.w*.72}}))
  }
  // Its way from the river to you and back. out: clear of the water, mid: a little
  // nearer while it shakes, far: all the way.
  function perform(dt){
    clock+=dt
    let shake=0
    if(game.open){
      const s=(clock-DRY)/SHAKE.length
      out=1-(1-clamp(clock/LEAP))**2
      mid=soft((clock-.12)/.62)
      far=soft((clock-DRY-SHAKE.length*.93)/ZOOM)
      if(s>=0&&s<1){
        shake=clamp(s/.11)*clamp((1-s)/.3)
        if(!shook){
          shook=true;play('shaking')
          // Some of it comes down in the river again.
          for(let i=0;i<6;i++)setTimeout(()=>{if(game.open)lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:swimming.x+(Math.random()-.5)*swimming.w*2.6,y:swimming.water+Math.random()*swimming.w*.42,power:.3+Math.random()*.25}}))},260+i*130)
        }
      }
    }else{
      if(!leaving){leaving={out,mid,far};clock=far<.02?.5:0}
      far=leaving.far*(1-soft(clock/.72))
      mid=leaving.mid*(1-soft((clock-.4)/.45))
      out=leaving.out*(1-clamp((clock-.5)/.38)**2)
    }
    g=Math.max(out,far)
    return shake
  }
  host.addEventListener('playgame',enterGame)
  // Into the painting: a hop off its top edge, down through the river, and up again
  // far off by the other bank, from where it swims back towards you.
  const swimming={x:0,water:0,w:1}
  function enter(t,edge,rest,frame,H,W){
    const k=clamp((t-entered-.4)/SWIM),bank=frame.top+frame.height*(lake.horizon?.()??.55)
    const goal={x:rest.x,w:rest.w,water:rest.y+rest.w*AFLOAT}
    const hole={x:mix(edge.x,rest.x,.7)-W*.012,w:edge.w*1.04,water:mix(bank,goal.water,.62)}
    const away={x:rest.x-W*.085,w:rest.w*.27,water:bank+frame.height*.035}
    if(k<.34){
      // Up, over, and head first.
      const q=k/.34,s=Math.max(0,(q-.14)/.86)
      const from=edge.y,to=hole.water+hole.w*.52,rise=Math.max(H*.03,Math.min(H*.115,edge.y-edge.w*.3))
      // A thrown arc through three known heights.
      const peak=from-rise,a=Math.sqrt(from-peak),b=Math.sqrt(to-peak),y=peak+Math.pow((a+b)*s-a,2)
      return {x:mix(edge.x,hole.x,s),y,w:mix(edge.w,hole.w,s),water:s>.45?hole.water:null,pitch:soft((s-.18)/.6)*1.25,roll:soft(s/.5)*.16,squash:q<.14?Math.sin(q/.14*Math.PI):0,hole}
    }
    const u=clamp((k-.47)/.53)
    if(!u)return {x:hole.x,y:hole.water+hole.w*2,w:hole.w,water:hole.water,pitch:0,roll:0,hole,under:true}
    const up=soft(u/.2),near=soft((u-.16)/.84),stroke=(1-near)*soft(u/.3)
    const w=mix(away.w,goal.w,near*near*.35+near*.65),water=mix(away.water,goal.water,near*near*.45+near*.55)
    return {x:mix(away.x,goal.x,near)+Math.sin(u*11)*W*.012*stroke,y:water-w*AFLOAT+(1-up)*w*.72,w,water,pitch:-(1-up)*.5,roll:Math.sin(u*17)*.2*stroke,hole,away,floating:up}
  }
  return (still,t)=>{
    const W=innerWidth,H=innerHeight,mobile=narrow.matches
    const r=projects.getBoundingClientRect(),h=stage.offsetHeight
    const m=screen.getBoundingClientRect()
    const pose=stage.pose||{dock:.14,lift:0,dip:1,index:0}
    const size=Math.min(m.width*(mobile?.3:.198),h*.235)
    const shelf=stage.perch?.(pose.dock)||{x:m.left+pose.dock*m.width,y:m.top}
    const landing={x:shelf.x,y:shelf.y-size*.3-pose.lift*h*.078,w:size*(1+pose.lift*.13)}
    const start=centre(hero)
    const p=stage.choreography||{enter:0,award:0,stack:0,mail:0,intro:0}
    const held=r.top<=0&&p.enter===0
    const dock=p.dock||landing
    const rest=p.stampAnchor||centre(sun),frame=p.frame||lake.getBoundingClientRect()
    // It first comes to stand on the top edge of the painting.
    const small=Math.min(W*(mobile?.34:.17),H*.2),edge={x:rest.x-W*(mobile?0:.02),y:frame.top-small*.3,w:small}
    const stops=[start,landing,dock,edge]
    const phases=[p.intro,p.enter,p.mail]
    const ids=[-1,pose.index,5+(p.selected||0),8]
    const n=p.mail>0?2:p.enter>0?1:0
    let a=stops[n]
    const b=stops[n+1],f=phases[n]
    // The television carries it up, but not out of the window: it jumps off in time.
    if(n===1&&!mobile&&!still){const gone=Math.max(0,H-r.bottom),most=H*.055;a={...a,y:a.y+gone-most*(1-Math.exp(-gone/most))}}
    let flight=still?0:held?pose.lift:Math.sin(f*Math.PI)
    active=ids[f<.5?n:n+1]
    let x=mix(a.x,b.x,f),cy=mix(a.y,b.y,f),width=mix(a.w,b.w,f)
    if(!held&&!still){
      x+=flight*W*[.05,.035,.04][n]
      cy+=flight*H*[.06,-.055,-.04][n]
    }
    // From the medals it comes straight at you until its screen is all there is, and
    // from there it backs away to the edge of the painting.
    let near=0
    if(p.stack>0){
      near=n===2?1-soft(f/.8):p.stack
      const from=n===2?edge:dock,full=closeUp(W,H)
      width=from.w*Math.pow(full/from.w,near)
      x=mix(from.x,W/2,near);cy=mix(from.y,H/2,near)
      flight=n===2?Math.sin(f*Math.PI)*(1-near)*.8:0
    }
    // Close enough: in it goes. Scrolling back up fetches it out again.
    if(!inside&&p.mail>.93){inside=true;entered=still?-99:t;plunged=surfaced=still}
    else if(inside&&p.mail<.66){inside=false;left=still?-99:t;if(was&&!still)lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:was.x,y:was.water,power:1.3}}))}
    let act=null,shake=0
    if(inside){
      act=enter(still?1e4:t,edge,rest,frame,H,W)
      if(!plunged&&act.water&&act.y+act.w*.2>act.water){plunged=true;lake.dispatchEvent(new CustomEvent('plunge',{detail:{x:act.hole.x,y:act.hole.water,w:act.hole.w}}));if(!quiet())play('splash')}
      if(!surfaced&&act.away){surfaced=true;lake.dispatchEvent(new CustomEvent('ripple',{detail:{x:act.away.x,y:act.away.water,power:.8}}));if(!quiet())play('ripple');if(!quiet())setTimeout(say,260,'love');if(!quiet())bot.show({face:'wow',ms:900},{face:'love',ms:1900},{face:'pad',ms:3200})}
      x=act.x;cy=act.y;width=act.w;flight=0
      // For a game it jumps out of the river and comes up close. Afterwards it falls back in.
      const dt=clamp((t-wasT)*20)/20
      if(game.open||g>0){
        shake=perform(dt)
        const base=act.w*(1+.3*mid),full=Math.min(W*(mobile?1.42:1.28),H*1.24)
        width=base*Math.pow(full/base,far)
        cy=mix(mix(act.y,act.y-act.w*.66,out),H*.47,far);x=mix(mix(act.x,W/2,mid*.14),W/2,far)
        act={...act,water:out<.5?act.water:null,floating:act.floating*(1-clamp(out/.5)),risen:act.y-cy,pitch:-.22*Math.sin(out*Math.PI)*(1-far),roll:Math.sin(far*Math.PI)*.1}
        near=far*.4
        wet=false
      }else if(!wet){wet=true;hands.splash()}
      // Someone who typed the word has been waiting for it to turn up.
      if(wanted&&surfaced&&act.floating===1&&t-entered>.4+SWIM){wanted=false;enterGame()}
      was={x,y:cy,w:width,water:act.water}
      if(!g)Object.assign(swimming,{x,water:act.water||0,w:width})
    }else if(was){
      if(game.open)game.leave()
      g=out=mid=far=0;wet=true;leaving=null
      const q=soft((t-left)/.62)
      if(q>=1||still)was=null
      else{x=mix(was.x,x,q);cy=mix(was.y,cy,q)-Math.sin(q*Math.PI)*H*.09;width=mix(was.w,width,q);act={water:q<.4?was.water:null,pitch:0,roll:Math.sin(q*Math.PI)*-.3}}
    }
    // Between the later sections it leaves the ground and leans into the move.
    const between=mobile||still?0:Math.sin(p.award*Math.PI)*(1-p.stack)
    flight=Math.max(flight,between*.62)
    const watching=active>=0&&active<=4
    if(active!==lastActive){
      if(!still&&lastActive!==-2)greet=lastActive
      lastActive=active
      host.setAttribute('aria-label',watching?'Ask the robot about this project':active===7?'Next technology':active===5?'Shake the snow off the robot':active===6?'Next hackathon prize':active===8?'Play a game with the robot':'Change the robot’s expression')
      host.removeAttribute('title')
    }
    // It comes down in the snow, and some of it flies up.
    if(p.enter<.6||p.award>.4)landed=false
    else if(!landed&&p.enter>.97&&p.award<.05){landed=true;if(!still&&!quiet()){impact=performance.now();past.dispatchEvent(new CustomEvent('shake',{detail:{x,y:cy,w:width,low:true}}))}}
    // Greet a page once it has actually arrived there, not every page it flies over.
    if(greet!==null&&!bot.mood.rushing){
      const back=greet>active,first=bot.mood.recover()
      greet=null
      const hello=active===6?[{face:'wow',ms:800},...(bot.snowy?[]:[{face:'proud',ms:2000}])]
        :active===5?[...(back?[]:[{face:'wow',ms:700}]),...chapter(+past.dataset.step||0)]:active===-1?[{face:'joy',ms:1700}]:[]
      if(first.length||hello.length)bot.show(...first,...hello)
      bot.mood.greeted=active
      if(active===6&&bot.snowy)bot.sneeze(1+first.reduce((sum,step)=>sum+step.ms/1000,0))
    }
    const since=t-impact/1000
    const bounce=!still&&impact&&since<.69?Math.sin(since*4.55)*Math.exp(-since*2):0
    const winter=still?Number(active===5):p.enter*(1-p.award)*(1-p.mail)
    const stand=still?Number(active===5):winter
    const dip=watching?pose.dip*(1-flight):0
    // On a phone it scrolls away with its painting, so there it goes by how far that has come.
    const snow=active!==5?0:mobile?DEEP[0]+(1-DEEP[0])*clamp(-past.getBoundingClientRect().top/(H*.36)):DEEP[+past.dataset.step||0]
    lean=mix(lean,still?0:hover,.16)
    if(!inside&&!near){
      width*=1+lean*.045*(1-stand)
      cy-=width*(bounce*.23*(1-stand*.8)+lean*.022*(1-stand))
    }
    // Leaning over to a medal that is showing its back.
    if(mirrored&&(stage.flipped!==mirrored.i||active!==6||p.stack>0||still||t-mirrored.at>ADMIRE))mirrored=null
    if(mirrored||vain>.001){
      const spot=stage.focus?.[6],step=1-Math.exp(-clamp((t-wasT)*20)/20*(mirrored?4.4:5.2)),up=mirrored&&t-mirrored.at>.22&&spot?1:0
      if(up){
        const dx=spot.x-x,way=clamp(Math.abs(dx)/(width*.7))*Math.sign(dx)
        toX+=(way*width*.17-toX)*step;toY+=(-width*(mobile?.1:.2)-toY)*step;tilt+=(-way*.19+Math.sin((t-mirrored.at)*2.3)*.035-tilt)*step
      }else{toX-=toX*step;toY-=toY*step;tilt-=tilt*step}
      vain+=(up-vain)*step
      x+=toX;cy+=toY
      stage.vain=vain>.01?{i:mirrored?.i??stage.vain?.i,k:vain,x,y:cy,w:width,roll:tilt}:null
    }else if(vain){vain=toX=toY=tilt=0;stage.vain=null}
    // Where a hand has taken it, away from where it belongs.
    const kind=inside?'water':watching||stand>.5?'floor':'air'
    const glass=watching&&!still&&!flight&&stage.tube&&r.top<=2?stage.glass?.():null
    const hand=hands.step({w:width,W,H,x,y:cy,kind,water:act?.water||0,near:inside&&g?1:near,active,glass:glass||hands.away&&watching&&stage.glass?.()||null})
    width*=hand.scale;stage.stood=hand.scale<1?clamp(hand.scale*1.6-.6):1
    hands.enabled=!near&&!g&&!still&&!hands.away&&!(inside&&!act?.floating)
    if(hand.x||hand.y){x+=hand.x;cy+=hand.y}
    const lifted=clamp(-hand.y/(width*.3))
    const mirror=inside&&act?.floating||0
    lake.swimmer=mirror||inside&&still?{x:x-hand.x,y:act.water,w:width,on:still?1:mirror*(1-lifted)}:null
    // Its reflection thins out as it is lifted.
    const above=hand.y-(act?.risen||0)
    stage.bot={x,y:cy,w:width,active}
    // Where the television shines on the dots around it.
    stage.set={x:m.left+m.width/2,y:m.top+m.height*.58,r:m.width*.98,on:watching?1:0,tint:stage.shine[pose.index]}
    wasT=t
    let look=watching?(.5-pose.dock)*1.05:-tilt*1.5
    let focus=stage.focus?.[active]
    // Having landed, it has a look at what is on.
    if(watching&&!still&&t-peek<1.5&&!flight){focus={x:m.left+m.width*(1-pose.dock),y:m.top+m.height*.6};look=0}
    shade.style.opacity=(1-clamp(scrollY/H*3))*(1-lifted*.55)
    shade.style.transform=hand.x&&active===-1?'translateX('+hand.x.toFixed(1)+'px)':''
    // Sitting on the television it can be pulled down with a finger, into the picture.
    const grip=glass?'none':'';if(host.style.touchAction!==grip)host.style.touchAction=grip
    host.style.pointerEvents=hands.away||flight>.7||near>.08||g>0||inside&&!act?.floating?'none':'auto'
    host.style.transform='translate3d('+(x-width/2)+'px,'+(cy-width/2)+'px,0) scale('+width/start.w+')'
    return {hidden:!!hand.hidden,shake,shaken:clock-DRY,lifted,pat:hand.pat,side:hand.side,above:hand.above,rub:hand.rub,more:hand.more,width,flight,active,look,dip,kick:bounce*.34-lean*.1*(1-stand),cx:x,cy,stand:inside?.62:stand,winter,snow,focus,water:act?.water??null,pitch:(act?.pitch||0)+hand.pitch,roll:(act?.roll||0)+hand.roll+tilt,squash:(act?.squash||0)+hand.squash,within:act?.floating||0,mirror:(act?.floating||0)*(1-clamp(-above/(width*.5))),
      // How near it is, how far it has turned to face you, and whether its screen is there to be read.
      near:inside&&!g?0:near,close:inside?soft((far-.25)/.75):soft(near/.72),read:!!p.reading}
  }
}
