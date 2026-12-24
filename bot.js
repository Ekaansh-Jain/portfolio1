import * as T from './vendor/three.module.min.js'
import {build,studio} from './model.js'
import {journey,closeUp} from './journey.js'
import {play,say,SHAKE} from './sound.js'
import {createDrops,FALL} from './drops.js'
import {createWet} from './wet.js'
import {createShore} from './shore.js'
import {createFace} from './face.js'
import {temperament} from './mood.js'
import {createWall,NEAR} from './wall.js'
import {createHands} from './hands.js'
import {createGame,PANE} from './game.js'
import {createNight} from './night.js'
import {createFrost} from './frost.js'
import {createPeek} from './peek.js'
import {createTricks} from './tricks.js'
import {createHabits} from './habits.js'
import {createAntics} from './antics.js'
import {createTurns} from './turns.js'
import {createCap,festive} from './cap.js'
const host=document.querySelector('.bot')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const TAU=Math.PI*2
const canvas=document.createElement('canvas')
host.disabled=true
const plain=quality.none||!canvas.getContext('webgl2',{antialias:true,alpha:true})
if(!plain) init()
else{document.body.classList.add('flat');dawn()}
// The television, the medals and the printer come after the robot, and are built while the
// page is still dark if there is time.
waits.push(Promise.all((plain?['./printer.js']:['./television.js','./medals.js','./printer.js']).map(file=>import(file))).catch(console.error))

function init(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.toneMapping=T.NeutralToneMapping
  // Without them it is hard to tell the difference. See quality.js.
  renderer.shadowMap.enabled=quality.level>1
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,40)
  camera.position.z=9
  scene.environment=studio(renderer)
  const key=new T.DirectionalLight(0xfff6ea,1.25)
  key.position.set(-2.6,6,4.2)
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=2.5;key.shadow.normalBias=.03;key.shadow.bias=-.0004
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:2,far:13})
  const rim=new T.DirectionalLight(0xffe7d8,1.6)
  rim.position.set(3,2,-4)
  const {body,antenna,beacon,screen,glass,surfaces}=build(),cap=festive()?createCap(body):null
  // The hat can be pressed as well, so there is a little more of it to reach.
  if(cap){surfaces.push(cap.felt);host.style.clipPath='ellipse(43% 42.5% at 50% 49%)'}
  const wet=createWet(),winterly=createFrost({body,antenna,beacon,glass,surfaces},wet),shore=createShore(renderer)
  scene.add(body,key,rim)
  const face=createFace(wet.glass),drops=createDrops(scene)
  screen(face.material)
  // Its screen from right up close. See wall.js.
  const wall=createWall(),names=screen(wall.material,2.56,1.76,0)
  const board=document.querySelector('.collection'),narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
  names.visible=false
  // And the game, on a panel of its own.
  const arcade=document.querySelector('.arcade')
  const game=createGame({note:arcade.querySelector('p'),quit:()=>stop()}),cabinet=screen(game.material,...PANE,0)
  cabinet.visible=false
  let shut=0,power=0,shown=false,settled=false

  let hovering=false
  document.documentElement.addEventListener('pointerleave',()=>{hovering=false;wake(700)})
  let px=innerWidth/2,py=innerHeight/2,turn=0,target=0,raf
  let burst=0,move={kind:'',at:-9}
  // Every feeling is a face and a movement.
  const manners={
    joy:'hop',stars:'hop',love:'sway',tears:'nod',wink:'tilt',cool:'nod',wow:'back',dizzy:'wobble',cold:'shiver',brr:'shiver',
    sleepy:'droop',sad:'droop',grumpy:'shake',shy:'tilt',curious:'tilt',think:'tilt',ouch:'shake',proud:'back',whistle:'sway',yawn:'yawn'
  }
  const wake=ms=>{burst=Math.max(burst,performance.now()+ms)}
  function gesture(kind){
    if(reduced.matches||!kind)return
    move={kind,at:performance.now()*.001}
    wake(1500)
  }
  function show(...steps){
    face.play(...steps)
    gesture(manners[steps[0].face])
    if(reduced.matches){draw();steps.reduce((sum,step)=>{setTimeout(draw,sum+step.ms+20);return sum+step.ms},0)}
  }
  // Everything goes through here, and only what has its turn is shown. See turns.js.
  const turns=createTurns()
  function act(who,...steps){
    if(!turns.take(who,steps.reduce((sum,step)=>sum+(step.ms??Infinity),0)))return false
    show(...steps)
    return true
  }
  const bot={
    act,gesture,turns,
    show:(...steps)=>act('page',...steps),
    // Back to its usual face, without a word.
    quiet:()=>face.play({face:'calm',ms:1}),
    get busy(){return face.busy},
    feel:(name,ms=2100,who='page')=>act(who,{face:name,ms}),
    pick:name=>{wall.pick(name);wake(500);if(reduced.matches)requestAnimationFrame(draw)},
    spin(){if(!reduced.matches){target+=TAU;wake(1600)}},
    // What a press does depends on how it has been treated so far.
    next(){
      const pick=mood.poked()
      if(pick==='love'){say('love');return hearts()}
      bot.feel(pick,pick==='cool'?2900:pick==='grumpy'?1700:2300,'press')
      say(pick)
      if(pick==='joy'||pick==='stars')bot.spin()
    },
    get mood(){return mood},
    // Snow on its head tickles once it is out of the cold.
    get snowy(){return frost>.18&&!reduced.matches},
    shakeOff:()=>tricks.shakeOff(),
    // A press on its hat.
    carol:()=>antics.carol(),
    // What being dizzy leads to.
    hiccup:after=>antics.hiccup(after),
    startle(){tricks.kick+=7;tricks.ring=1},
    sneeze:after=>tricks.sneeze(after),
    hearts
  }
  function hearts(few){
    if(!few)act('press',{face:'love',ms:2300})
    if(reduced.matches)return
    const rect=host.getBoundingClientRect()
    for(let i=0;i<(few?4:6);i++){
      const spark=document.createElement('i')
      const size=Math.max(11,rect.width*(.028+.013*(i%3)))
      const side=i%2?1:-1
      spark.className='spark'
      spark.style.cssText='width:'+size+'px;top:'+(rect.top+rect.width*.3)+'px;left:'+(rect.left+rect.width*(.5+side*.2))+'px'
      document.body.append(spark)
      spark.animate([{transform:'scale(0)'},{opacity:1,offset:.45},{opacity:0,transform:'translate('+side*(30+i*11)+'px,-'+(85+i*18)+'px) rotate('+side*24+'deg) scale(1.3)'}],{duration:1250,delay:i*100,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'}).onfinish=()=>spark.remove()
    }
  }
  const mood=temperament({host,bot,face,reduced})
  const hands=createHands({host,bot,reduced}),tricks=createTricks({host,bot,face,body,antenna,hands,reduced,scene,cap})
  const habits=createHabits({bot,face,hands,tricks,reduced,game})
  const antics=createAntics({host,bot,face,hands,tricks,reduced,game})
  const travel=journey(host,bot,hands,game)
  const night=createNight(bot)
  function stop(){game.leave();play('close')}
  arcade.querySelector('button').onclick=e=>{e.stopPropagation();stop()}
  document.querySelector('.lake').addEventListener('click',()=>game.press())
  addEventListener('pointermove',e=>{
    hovering=e.pointerType==='mouse'
    px=e.clientX;py=e.clientY;wake(260)
    if(game.open)game.point((px-place.x)/(place.w*.48))
  })
  addEventListener('pointerdown',e=>{px=e.clientX;py=e.clientY;if(game.open)game.point((px-place.x)/(place.w*.48))},{passive:true})
  const place={x:innerWidth/2,w:1}
  const shadow=document.querySelector('.shadow')
  let wasX=0,wasY=0,wasW=0,moved=0
  let heading=-.27,pitch=0,bufW=0,bufH=0,fullSide=0,side=1,before=performance.now()
  let tide=0,lit=0,lamp=1,dusk=1,absent=false,chill=0,chilled=0
  let whipX=0,whipZ=0,speedX=0,speedZ=0,lastYaw=0,lastRoll=0,frost=0,thaw=0,deep=0,snowing=0
  // The next drop to fall from one of its ears.
  const EAR=new T.Vector3(),river=document.querySelector('.lake')
  // Where the snow runs off when it thaws, how long that takes, and how far below the
  // robot its drops can fall, in widths of the robot from the top of it.
  const EDGES=[[-1.66,-.585,.12],[1.66,-.585,.12],[-.5,-1.09,.62],[.62,-1.07,.6],[.1,-1.42,.2],[1.2,-.86,.5],[-1.18,-.88,.5]],THAW=30,POOL=1.42
  let drip=null,dripAt=0,dripSide=1,edge=0
  const gaze={x:0,y:0,open:1,still:false,joy:0,tired:0,cold:0}
  let veiled=false
  function draw(){
    // Until it wakes, the eyes in the stylesheet are all there is to see.
    if(veiled!==night.waiting){veiled=night.waiting;canvas.style.opacity=veiled?0:''}
    const still=reduced.matches,now=performance.now(),t=still?0:now*.001
    const dt=Math.min(.05,Math.max(.001,(now-before)/1000))
    before=now
    const {width,flight,active,look,dip,kick,cx,cy,stand,winter,snow,focus,water,pitch:nose,roll:list,squash,within,mirror,near,close,read,lifted,pat,above,rub,more,shake,shaken,side:leaning,hidden}=travel(still,t)
    // It is in the television.
    if(hidden!==absent){absent=hidden;canvas.style.visibility=hidden?'hidden':''}
    if(hidden){place.x=cx;moved=now;wake(200);return}
    if(night.busy){night.update(now);wake(200)}
    if(hands.lively||game.open||game.light)wake(120)
    place.x=cx;place.w=width
    game.update(dt,close)
    mood.chilly=tricks.chilly
    if(!still)mood.update(dt,{x:cx,y:cy,w:width,active},winter<.5?0:frost)
    if(!still){tricks.update(dt,t,{x:cx,y:cy,w:width,active,near,frost});const where={x:cx,y:cy,w:width,active,near,floating:within};habits.update(dt,t,where);antics.update(dt,t,where)}
    if(tricks.lively||habits.lively||antics.lively||cap?.lively)wake(120)
    const wild=drops.wild||tricks.airborne
    const weary=still?0:mood.tired
    beacon.emissiveIntensity=night.busy?night.beacon:(mood.late?.6:1)*(face.busy?.85:.16)+.15*Math.sin(t*(face.busy?9:2.9))*(mood.late?.6:1)
    // Use a smaller buffer after landing. Hysteresis keeps the buffer stable
    // while scrolling back and forth across the changeover.
    const small=width<(bufW===fullSide?280:360)
    // Next to the medals it gets ready to come closer: a buffer the shape of the window.
    const W=innerWidth,H=innerHeight,ready=active===6||active===7||game.open||active===8&&near>0
    const most=narrow.matches?quality.pick(1.25,1.75,2):quality.level===2?Math.max(1.25,Math.min(devicePixelRatio,2)*.8):quality.sharp*.88
    const fine=ready?Math.min(most,Math.sqrt(quality.pick(1.1e6,2.1e6,3.7e6)/(W*H))):1
    const needW=ready?Math.round(W*fine):small?Math.min(720,fullSide):fullSide,needH=ready?Math.round(H*fine):needW
    // Swapping buffers costs a few frames, so it waits until the robot is standing still.
    if(Math.abs(cx-wasX)+Math.abs(cy-wasY)+Math.abs(width-wasW)>.6)moved=now
    wasX=cx;wasY=cy;wasW=width
    if((needW!==bufW||needH!==bufH)&&(!bufW||still||now-moved>350)){
      bufW=needW;bufH=needH
      renderer.setSize(bufW,bufH,false)
    }
    // The part of the window the canvas covers: the robot's own square, or once it is
    // too big for that, as much of it as can be seen.
    let rw=width,rh=width,rx=cx-width/2,ry=cy-width/2
    if((near>0||active===6||drops.alive)&&water===null){
      // With water in the air it has to cover all of the window.
      const shaped=bufW!==bufH,k=wild&&shaped?1:Math.min(1,width/Math.min(W,H))
      rw=shaped?W*k:Math.min(W,width);rh=shaped?H*k:Math.min(H,width)
      rx=Math.max(0,Math.min(W-rw,cx-rw/2));ry=Math.max(0,Math.min(H-rh,cy-rh/2))
      // Thawing, it needs some room underneath for what falls off it.
      if(!near&&!wild&&(drops.alive||thaw&&frost>0)){ry=cy-width/2;rh=Math.max(rh,Math.min(H-ry,width*POOL))}
    }
    // In the river there has to be room underneath for its reflection.
    if(water!==null){rh=width*1.38;wake(120)}
    // Coming closer is a real move of the camera, so the curve of the glass opens up.
    const from=9+(NEAR-9)*near
    camera.position.z=from
    camera.fov=Math.atan(Math.tan(Math.PI*16/180)*8/(from-1))*360/Math.PI
    camera.setViewOffset(width,width,rx-(cx-width/2),ry-(cy-width/2),rw,rh)
    // Only as much of the buffer is used as the window can show, with a little to spare.
    // It changes with the robot's size, and costs nothing to change.
    const dense=water!==null||wild||still?99:quality.sharp
    const useW=Math.min(bufW,Math.ceil(rw*dense)),useH=Math.min(bufH,Math.ceil(rh*dense))
    renderer.clear()
    renderer.setViewport(0,bufH-useH,useW,useH)
    // Look at whatever matters in this section, otherwise at the pointer.
    const aim=night.look?{x:cx+night.look.x*innerWidth*.42,y:cy+night.look.y*innerHeight*.46}:focus||{x:px,y:py}
    const ex=still?0:Math.max(-1,Math.min(1,(aim.x-cx)/(innerWidth*.42)))
    const ey=still?0:Math.max(-1,Math.min(1,(aim.y-cy)/(innerHeight*.46)))
    const k=1-Math.exp(-dt*5)
    heading+=((active===-1?-.27:look)+ex*.42-heading)*(still?1:k)
    pitch+=(ey*.3-pitch)*(still?1:k)
    turn+=(target-turn)*(1-Math.exp(-dt*3.1))
    const p=(t-move.at)/(move.kind==='yawn'?2.3:1.25),on=!still&&p>=0&&p<1,bell=on?Math.sin(p*Math.PI):0,fade=on?1-p:0
    const is=kind=>on&&move.kind===kind
    const float=(1-stand)*(night.busy?.45:1)
    body.rotation.order='YXZ'
    body.rotation.y=turn+heading+flight*.69+Math.sin(t*.68)*.08*float+(is('shake')?Math.sin(p*20)*.34*fade:0)+(is('shiver')?Math.sin(t*58)*.022*bell:0)
    body.rotation.x=.105*float+.03+pitch+flight*.18+dip*.25+(is('nod')?Math.sin(p*17)*.2*fade:0)+(is('back')?-.24*bell:0)+(is('yawn')?-.2*bell:0)+(is('start')?-.3*Math.exp(-p*6)*Math.sin(Math.min(Math.PI,p*14)):0)+(is('droop')?.26*bell:0)+weary*(.15+Math.sin(t*1.7)*.025)+nose
    body.rotation.z=(.125+Math.sin(t*1.2)*.056)*float+Math.sin(t*1.05)*.018*stand-flight*.44+kick+(is('tilt')?-.27*bell:0)+(is('sway')?Math.sin(p*12.5)*.17*bell:0)+(is('wobble')?Math.sin(p*17)*.2*fade:0)+list
    const hop=is('hop')?Math.abs(Math.sin(p*Math.PI*2))*.42*fade:0
    body.position.y=-.21+Math.sin(t*1.9)*.094*(1-dip)*float+hop+(is('yawn')?.05*bell:0)+(is('start')?.62*Math.exp(-p*4.5)*Math.sin(Math.min(Math.PI,p*11)):0)-(is('droop')?.09*bell:0)-weary*.05
    body.position.x=is('shiver')?Math.sin(t*61)*.02*bell:0
    // The studio lights would get in the way of the names, so they dim as it comes near.
    glass.envMapIntensity=.82-.36*close;glass.clearcoat=1-.4*close
    // Right up close it looks straight at you and holds still, all but a breath.
    if(close){
      const calm=1-close
      body.rotation.x=body.rotation.x*calm-ey*.012*close
      body.rotation.y=turn+(body.rotation.y-turn)*calm+ex*.014*close
      body.rotation.z*=calm
      body.position.y*=calm;body.position.x*=calm
    }
    // Being stroked, it pushes its head into the hand and rubs along it. When the hand
    // stops, it does all of the rubbing by itself.
    if(pat){
      const lean=leaning*pat,own=pat*(.3+.7*more),rubs=Math.sin(rub)*own
      body.rotation.z-=lean*.19+rubs*.115;body.rotation.y+=lean*.24+Math.sin(rub-.7)*own*.2
      body.rotation.x+=(.07+above*.1)*pat
      body.position.x+=lean*.13+rubs*.1
      body.position.y+=(-.035-above*.06)*pat+Math.cos(rub*2)*.028*own
    }
    // Under the chin is where it is ticklish. It squirms, and cannot keep still.
    if(hands.tickle){
      const k=hands.tickle
      body.rotation.z+=Math.sin(t*15.5)*.1*k;body.rotation.y+=Math.sin(t*10.3+1)*.15*k;body.rotation.x-=.09*k
      body.position.x+=Math.sin(t*15.5+.9)*.05*k;body.position.y+=Math.abs(Math.sin(t*7.7))*.12*k
    }
    body.rotation.x+=tricks.pitch;body.rotation.y+=tricks.yaw;body.rotation.z+=tricks.roll
    body.position.x+=tricks.x;body.position.y+=tricks.y;body.position.z=tricks.z
    // Shaking itself dry, from the shoulders it does not have. The drops leave on the swing.
    if(shake){
      const beat=shaken*TAU*SHAKE.beat,swing=Math.sin(beat),whip=Math.cos(beat)
      body.rotation.y+=swing*.56*shake;body.rotation.z+=Math.sin(beat+.8)*.15*shake;body.rotation.x+=.1*shake
      body.position.x+=swing*.05*shake
      drops.fling(t,dt,shake*(.35+.65*Math.abs(whip)),-whip*shake,body.position.x,body.position.y)
    }else if(game.open&&water===null&&!close)drops.drip(t,dt,shaken<0?90:22,body.position.x,body.position.y)
    // In the game the whole of it leans the way it is going.
    if(game.light){
      body.rotation.z-=game.lean*.045*game.light;body.rotation.y+=game.lean*.09*game.light
      body.rotation.z+=Math.sin(t*52)*.035*game.jolt;body.position.y-=game.bump*.028
    }
    // Every so often the cold runs right through it.
    const felt=Math.max(0,mood.cold-.5)*2
    chill=active===5&&!close&&!still?felt*felt*(3-2*felt):0
    const tremble=chill?Math.max(0,Math.sin(t*1.25))**5*chill:0
    gaze.tremble=tremble
    if(tremble>.02){body.rotation.y+=Math.sin(t*57)*.017*tremble;body.rotation.z+=Math.sin(t*49)*.007*tremble;body.position.x+=Math.sin(t*63)*.013*tremble;wake(90)}
    // It draws its head in a little.
    body.rotation.x+=.05*chill;body.position.y-=.03*chill
    const press=((is('hop')?Math.max(0,.09-hop)*.75*fade:0)+squash*.13)*(1-close)+pat*(.03+.014*Math.sin(rub*2))+game.bump*.012
    body.scale.set(1+press*.6,1-press,1+press*.6)

    // The antenna lags behind every movement of the head.
    const yaw=body.rotation.y+body.position.y,roll=body.rotation.z+body.rotation.x*.4
    // Flicked, it takes its time to come to rest.
    const damp=6.5-4.4*tricks.ring
    speedX+=(-whipX*190-speedX*damp-(yaw-lastYaw)/dt*7)*dt
    speedZ+=(-whipZ*190-speedZ*damp-(roll-lastRoll)/dt*24)*dt+tricks.kick
    tricks.kick=0
    lastYaw=yaw;lastRoll=roll
    whipX=Math.max(-.6,Math.min(.6,whipX+speedX*dt));whipZ=Math.max(-.7,Math.min(.7,whipZ+speedZ*dt))
    antenna.rotation.set(still?0:whipX*.5,0,still?0:whipZ+whipX*.5)

    // Snow gathers on its head for as long as it stands in the Magpie. It takes it along
    // from there, and it thaws bit by bit: the river, a spin or coming up close is quicker.
    const spinning=Math.max(Math.abs(target-turn),lifted>.5?1.3:0)
    if(still)frost=Number(winter>.5)
    else if(winter<.5||spinning>1.2)frost=Math.max(0,frost-dt*(spinning>1.2?5:water!==null||game.open?2.5:near?1.1:1/THAW))
    // Every scroll brings a load of it: first snow, then ice on the glass, and by the last
    // page it is freezing. Standing around adds a little more. Stroking warms it up.
    else if(pat>.4)frost=Math.max(0,frost-dt*.17*pat)
    else if(snowing&&frost<snow)frost=t<snowing?frost:Math.min(snow,frost+dt*(.08+(snow-frost)*1.7))
    else frost=Math.min(1,frost+dt/(frost<snow?20:45))
    if(snow!==deep){
      if(snow>deep){
        const load=snow-deep>.2&&deep>0&&!still
        snowing=load?t+.36:snowing||t
        if(load&&!document.hidden)tricks.plop(t,snow)
      }
      deep=snow
    }
    if(spinning>1.2||pat>.4||snow&&frost>=snow)snowing=0
    if(tricks.shed&&frost>tricks.left){frost=Math.max(tricks.left,frost-dt*tricks.pace);snowing=0}
    thaw=still?0:Math.max(0,Math.min(1,thaw+(winter<.5?dt/7:-dt/3)))
    cap?.update(dt,frost,still,width*Math.min(devicePixelRatio,2,quality.pick(.8,1.3,2)))
    body.updateMatrixWorld()
    wet.update(dt,t,{afloat:water!==null&&cy+width*(wet.afloat?.34:.23)>water,shake,close,still,thaw:frost>.03?thaw*Math.min(1,.25+frost)*.66:0},body.matrixWorld)
    winterly.update(frost,t,chill,still,thaw,tricks.bare)
    tricks.flakes.update(t,useH)
    // While it floats, a drop gathers under one ear, then under the other, and makes a
    // small ring where it lands.
    if(within===1&&!still&&!game.open&&lifted<.5){
      const under=()=>body.localToWorld(EAR.set(dripSide*1.66,-.585,.12))
      if(!drip&&t>dripAt){dripSide=Math.random()<.5?-1:1;under();drip=drops.hang(t,EAR.x,EAR.y,EAR.z,.026+Math.random()*.017)}
      if(drip&&t<drip.falls){under();drip.move(EAR.x,EAR.y,EAR.z)}
      else if(drip){
        const unit=width/4.59,x=cx+EAR.x*unit,h=Math.max(0,(water-cy)/unit+EAR.y),y=water+width*.004
        setTimeout(()=>river.dispatchEvent(new CustomEvent('ripple',{detail:{x,y,power:.9,small:true}})),Math.sqrt(2*h/FALL)*1040)
        drip=null;dripAt=t+.5+Math.random()*2.6
      }
    }else if(active===6&&!near&&frost>.05&&thaw>.3&&!lifted&&!shake){
      // Among the medals the snow runs off it. A drop hangs from its ears, its foot or its
      // chin, falls, and is gone in the dots with a ring.
      const under=()=>body.localToWorld(EAR.set(...EDGES[edge]))
      if(!drip&&t>dripAt){edge=Math.floor(Math.random()*EDGES.length);under();drip=drops.hang(t,EAR.x,EAR.y,EAR.z,.032+Math.random()*.02)}
      else if(drip&&t<drip.falls){under();drip.move(EAR.x,EAR.y,EAR.z)}
      else if(drip){
        const unit=width/4.59,x=cx+EAR.x*unit,y=cy+width*(POOL-.56),h=Math.max(0,(y-cy)/unit+EAR.y)
        setTimeout(()=>{if(!document.hidden)dispatchEvent(new CustomEvent('wave',{detail:{x,y,power:.95,reach:88,color:'#7f9cc4',life:.95}}))},Math.sqrt(2*h/FALL)*1040)
        drip=null;dripAt=t+.25+Math.random()*(.6+1.6*(1-frost))
      }
    }else drip=null
    drops.update(t,[rx/W,1-(ry+rh)/H,rw/W,rh/H],Number(active!==8),active===6&&!drops.wild?1-(cy+width*(POOL-.56))/H:-1)

    gaze.x+=((tricks.look?.x??ex)-gaze.x)*(1-Math.exp(-dt*12))
    gaze.y+=((tricks.look?.y??ey)-gaze.y)*(1-Math.exp(-dt*12))
    gaze.open=still?1:1-.95*Math.pow(Math.max(0,Math.cos(t*1.5)),230)
    gaze.still=still;gaze.best=game.best
    // It shuts its eyes, and the names come on behind them. Leaving, the other way round.
    const want=read&&!face.busy||read&&power>0
    if(read&&face.busy&&!still)face.play({face:'calm',ms:1})
    const lids=Number(want||power>.25)
    shut+=(lids-shut)*(still?1:1-Math.exp(-dt*13))
    if(still)power=Number(read)
    else if(want&&shut>.9)power=Math.min(1,power+dt/1.15)
    else if(!want)power=Math.max(0,power-dt/.42)
    if(power>0&&power<1||Math.abs(lids-shut)>.01)wake(120)
    gaze.open*=(1-Math.min(1,shut*1.04))*night.open
    face.material.uniforms.power.value=(1-Math.min(1,power*4))*(1-Math.min(1,game.light*1.6))*night.power*(mood.late&&!game.open?.8:1)
    cabinet.visible=game.light>0
    names.visible=power>0
    if(names.visible)wall.update(dt,power,px-W/2,H/2-py,hovering&&power>.6,still)
    if(shown!==(want&&power>.5)){shown=!shown;board.classList.toggle('lit',shown);board.dispatchEvent(new CustomEvent('lit',{detail:shown}))}
    settled=close===1&&power===1&&!wall.lively
    gaze.cold=still?frost:mood.cold
    if(!still){gaze.joy=mood.joy;gaze.tired=mood.tired}
    const pitchPx=width*.391/60*Math.min(devicePixelRatio,2,quality.sharp)
    face.update(gaze,dt,Math.max(0,Math.min(1,(pitchPx-1.5)/1.5)))
    shadow.style.scale=String(.94-Math.sin(t*1.9)*.08)
    if(width<1)return
    canvas.style.transform='translate3d('+rx+'px,'+ry+'px,0) scale('+rw/side*bufW/useW+','+rh/side*bufH/useH+')'
    // In the painting it is lit by the painting.
    tide+=(within-tide)*(still?1:1-Math.exp(-dt*5))
    const glow=night.glow
    const air=Math.round(winter*50)/50
    if(tide!==lit||night.light!==lamp||glow!==dusk||air!==chilled){
      chilled=air
      dusk=glow
      if(Math.abs(tide-within)<.002)tide=within
      lit=tide;lamp=night.light
      const on=lamp
      key.color.setRGB(1-.12*air,.93-.12*tide,.84-.1*tide+.16*air);key.intensity=(1.25-.35*tide)*on
      rim.color.setRGB(1-.38*tide,.8-.12*tide,.7+.3*tide);rim.intensity=(1.6+.9*tide)*Math.max(on,glow*.42)
      scene.environmentIntensity=(1-.3*tide)*(on+(1-on)*glow*.09)
    }
    // Under water it is only drawn a little way down. shore.js does the rest.
    const line=water===null?1:Math.max(0,Math.min(1,(water-ry)/rh))
    const level=bufH*(1-line),across=bufW*width/rw,down=bufH*width/rh
    if(water!==null){
      const from=Math.max(0,Math.floor(level-down*shore.under))
      renderer.setScissorTest(true);renderer.setScissor(0,from,bufW,bufH-from)
    }
    if(line>0)renderer.render(scene,camera)
    renderer.setScissorTest(false)
    if(water!==null&&line>0)shore.draw(bufW,bufH,level,bufW*(cx-rx)/rw,across,down,still?2:t,mirror)
  }
  // The robot by itself, for the page about a project: drawn in a corner of the buffer and
  // copied from there.
  const other={x:0,y:0,open:1,still:false,joy:.6,tired:0,cold:0},spring={v:0,x:0,was:0}
  function paint(pen,size,{y,yaw,pitch,roll,look,open},dt){
    const S=Math.min(size,bufW,bufH),now=performance.now(),t=now*.001
    camera.position.z=9;camera.fov=32;camera.clearViewOffset();camera.aspect=1;camera.updateProjectionMatrix()
    body.rotation.set(pitch,yaw,roll);body.position.set(0,y,0);body.scale.setScalar(1)
    spring.v+=(-spring.x*190-spring.v*6-(y-spring.was)/dt*2.6-(roll+yaw*.5)*3)*dt;spring.was=y;spring.x=Math.max(-.5,Math.min(.5,spring.x+spring.v*dt))
    antenna.rotation.set(0,0,spring.x)
    beacon.emissiveIntensity=.3+.15*Math.sin(t*4)
    glass.envMapIntensity=.82;glass.clearcoat=1
    names.visible=cabinet.visible=false
    face.material.uniforms.power.value=1
    body.updateMatrixWorld()
    wet.update(dt,t,{afloat:false,shake:0,close:0,still:false},body.matrixWorld);winterly.update(frost,t,0,false,thaw)
    other.x=look.x;other.y=look.y;other.open=open
    face.update(other,dt,Math.max(0,Math.min(1,(S*.391/60-1.5)/1.5)))
    renderer.clear();renderer.setViewport(0,bufH-S,S,S);renderer.render(scene,camera)
    pen.clearRect(0,0,size,size)
    pen.drawImage(canvas,0,0,S,S,0,0,size,size)
  }
  createPeek({bot,paint,redraw:()=>draw(),reduced})

  renderer.autoClear=false
  canvas.id='objects'
  canvas.setAttribute('aria-hidden','true')
  document.body.append(canvas)
  // The names are laid out for this window, and the real buttons go on top of them.
  let laid=''
  function lay(){
    const W=innerWidth,H=innerHeight,key=W+'x'+H
    if(key===laid)return
    laid=key
    wall.layout(W,H,closeUp(W,H)/(16*Math.tan(Math.PI*16/180)),narrow.matches)
    for(const b of wall.boxes)document.querySelector('#tools [data-tool="'+b.name+'"]').style.cssText='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px'
  }
  function resize(){
    side=document.querySelector('.home').getBoundingClientRect().width
    canvas.style.width=canvas.style.height=side+'px'
    canvas.style.transformOrigin='0 0'
    fullSide=Math.min(Math.ceil(side*(quality.level===2?2.5:quality.sharp)),1600)
    lay()
    draw()
  }
  resize()
  // Get everything ready that only turns up later, the drops and the river included.
  renderer.compile(scene,camera);shore.prepare()
  function lighten(){
    // Switching shadows off for good would mean building every material again.
    key.shadow.autoUpdate=false;key.shadow.intensity=0
    fullSide=Math.min(Math.ceil(side*quality.sharp),1600)
  }
  quality.on(lighten)
  // Asking for a pixel makes it wait until the graphics chip is done.
  if(quality.level&&!document.hidden){
    const gl=renderer.getContext(),pixel=new Uint8Array(4)
    const time=()=>{const from=performance.now();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return performance.now()-from}
    let best=time();for(let n=0;n<4&&n*best<160;n++)best=Math.min(best,time())
    quality.judge(best)
  }
  // The picture that stood in for it. With the light already on, the one fades into the other.
  const double=document.querySelector('.fallback'),root=document.documentElement
  if(root.classList.contains('asleep')||root.classList.contains('arriving')||reduced.matches)double.remove()
  else canvas.animate({opacity:[0,1]},{duration:420,easing:'ease-out'}).onfinish=()=>double.remove()
  host.disabled=false
  addEventListener('resize',resize)
  const dialog=document.querySelector('dialog')
  let lastFrame=-100,lent=false
  // While the page glides it is drawn right after the page has moved, and never twice.
  addEventListener('glided',()=>{if(document.hidden||dialog.open)return;draw();lastFrame=performance.now();lent=true})
  function animate(now=performance.now()){
    cancelAnimationFrame(raf)
    if(document.hidden||dialog.open)return
    quality.tick(now)
    // Everything else is being got ready, and nobody can see it yet.
    if(night.waiting){raf=requestAnimationFrame(animate);return}
    // Once the names are up and nothing is happening there is nothing to draw.
    if(lent)lent=false
    else if(now-lastFrame>=(now<burst?7:30)&&!(settled&&now>burst&&!wall.lively)){
      draw()
      lastFrame=now
    }
    if(!reduced.matches)raf=requestAnimationFrame(animate)
  }
  function resume(){lastFrame=-100;animate()}
  dialog.addEventListener('close',resume)
  window.addEventListener('scroll',()=>{
    wake(300)
    // Wait for the frame, so the new position has been worked out first.
    if(reduced.matches)requestAnimationFrame(draw)
  },{passive:true})
  document.addEventListener('click',()=>{if(reduced.matches)requestAnimationFrame(draw)})
  animate()
  document.addEventListener('visibilitychange',resume)
  reduced.onchange=resume
}
