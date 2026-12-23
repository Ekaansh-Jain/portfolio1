'use strict'
// One scroll moves one step, however hard it was: one project, one chapter.
//
// Those sections are pinned, so where exactly the page stands inside them cannot be
// seen, and it can be put right without anyone noticing. Every step has a place of its
// own in there. A push may take you to the next one, and what is left of it is spent.
// Between the sections one push is one move as well: the page glides the whole way over,
// in one breath. On a narrow page, or without the gliding, it scrolls as it always does
// and a push only never carries you past the start of the next one.
const {eachStep,stopAt}=(()=>{
const reader=document.querySelector('dialog'),stage=document.querySelector('#stage')
const BEFORE=.24,APART=.62
const groups=[],posts=[]

// ---- gliding ----
// A wheel or a trackpad says where to go, and the page glides there: it gathers speed,
// is never faster than the eye can follow, and settles softly.
const SOFT=.17,FASTEST=3.3,OVER=1150
const plain=matchMedia('(prefers-reduced-motion: reduce)')
let sluggish=0,native=false
function glider(read,write,end,after,done){
  let at=0,goal=0,v=0,last=0,trip=null,raf=0
  const run=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
  function tick(now){
    raf=0
    const gap=now-last,dt=Math.min(.05,Math.max(.001,gap/1000))
    let there=false
    last=now
    // A machine that cannot keep up scrolls better without help.
    if(gap<200)sluggish=sluggish*.97+(gap>30?.03:0)
    if(trip){
      // Counted in time that was drawn, so that a hitch is not followed by a leap.
      trip.at+=dt*1000
      const p=Math.min(1,trip.at/trip.ms),far=goal-trip.from,{a,b,c,d}=trip
      at=trip.from+far*p*(trip.v+p*(a+p*(b+p*(c+p*d))))
      v=far*(trip.v+p*(2*a+p*(3*b+p*(4*c+p*5*d))))/trip.ms*1000
      if(p===1){trip=null;at=goal;v=0;there=true}
    }else{
      // A spring without any bounce, with a limit on how hard it can pull.
      const w=2/SOFT,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),most=FASTEST*innerHeight*SOFT
      const d=Math.max(-most,Math.min(most,at-goal)),to=at-d,pull=(v+w*d)*dt,up=goal>at
      v=(v-w*pull)*e;at=to+(d+pull)*e
      if(up===at>goal||Math.abs(goal-at)<.3&&Math.abs(v)<12){at=goal;v=0}
    }
    write(at)
    after?.()
    if(there)done?.()
    if(at!==goal||trip)raf=requestAnimationFrame(tick)
    else if(sluggish>.6)native=true
  }
  const g={
    get moving(){return raf>0},
    get goal(){return raf?goal:read()},
    get tripping(){return !!trip},
    // How much of the way it has come, from 0 to 1.
    get along(){return trip?Math.min(1,trip.at/trip.ms):1},
    set goal(y){
      if(!raf){at=read();v=0}
      trip=null;goal=Math.max(0,Math.min(end(),y))
      if(goal!==at)run()
    },
    // Somewhere further off, in its own time. It leaves gently, is quickest a third of the way in and takes the rest to settle.
    // lead: how fast it is from the first moment on, for when a hand is behind it. The page has to go when the fingers do.
    // Whatever speed it already has it keeps, so a change of mind never shows as a jolt.
    travel(y,ms,lead=0){
      if(!raf){at=read();v=0}
      goal=Math.max(0,Math.min(end(),y))
      const way=goal-at,far=Math.abs(way)/innerHeight
      if(far<.002)return
      ms||=Math.min(2000,780+440*Math.sqrt(far))
      const own=v*ms/1000/way,s=Math.max(-9,Math.min(2.5,own<0?own:Math.max(lead,own))),push=Math.max(0,(lead&&own>=0?8.8:11)-4*s)
      trip={from:at,at:0,ms,v:s,a:push/2,b:10-6*s-1.5*push,c:-15+8*s+1.5*push,d:6-3*s-.5*push}
      run()
    },
    // It has been moved by hand to somewhere that looks the same.
    shift(by){at+=by;goal+=by;if(trip)trip.from+=by},
    stop(){cancelAnimationFrame(raf);raf=0;trip=null;v=0},
    // Someone else has moved the page: let them.
    check(){if(raf&&Math.abs(read()-at)>3)g.stop()}
  }
  return g
}
const root=document.documentElement
const page=glider(()=>scrollY,y=>scrollTo({top:y,behavior:'instant'}),()=>root.scrollHeight-innerHeight,()=>{
  for(const g of groups)if(g.when()&&g!==push.own?.g)pick(g,nearest(g,scrollY))
  // Everything that follows the page moves in the same frame as the page does.
  dispatchEvent(new Event('glided'))
},()=>{
  // Arrived at the edge of a pinned section. Its step has a place further in, which looks
  // exactly the same.
  const g=groups.find(g=>g.pinned),m=!g&&post(scrollY)
  if(g)slip(g.places[g.sel])
  else if(m)slip(m.y)
})
const post=y=>!narrow.matches&&marks.find(m=>m.free&&y>=m.from-2&&y<=m.to+2)
const book=glider(()=>reader.scrollTop,y=>reader.scrollTo({top:y,behavior:'instant'}),()=>reader.scrollHeight-reader.clientHeight)
stage.gliding=()=>page.moving
let marks=[],guided=false,touching=false,still=scrollY

// area: the tall section, count: how many steps, when: whether it is pinned at all.
function eachStep(area,count,changed,when=()=>true){
  const group={area,count,when,changed,sel:0,places:[],top:0,room:1,
    get pinned(){return when()&&scrollY>=group.top-1&&scrollY<=group.top+group.room+1},
    // Straight there when that cannot be seen, otherwise by scrolling.
    go(i,instant){
      guided=false;push.own=null
      const seen=!group.pinned
      if(seen&&!instant)glideTo(group.places[i])
      else{page.stop();slip(group.places[i]);still=scrollY;pick(group,i)}
      return !seen||instant
    }
  }
  groups.push(group);measure()
  return group
}
// Somewhere a push should not carry you past, without being a section of steps. If the
// page looks the same for a while around it, span says from where to where.
function stopAt(place,span){posts.push({place,span});measure()}

function measure(){
  const H=innerHeight
  for(const g of groups){
    const r=g.area.getBoundingClientRect()
    g.top=r.top+scrollY;g.room=Math.max(1,r.height-H)
    g.places=Array.from({length:g.count},(_,i)=>g.top+H*(BEFORE+APART*i))
  }
  marks=groups.filter(g=>g.when()).flatMap(g=>g.places.map((y,i)=>({y,g,i})))
  if(!narrow.matches)marks.push(...posts.map(({place,span})=>{const y=place(H),[from,to]=span?.(H)||[y,y];return {y,from,to,free:true}}))
  marks.sort((a,b)=>a.y-b.y)
}
const narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
const smooth=()=>!native&&!plain.matches
const glideTo=y=>smooth()?page.travel(y):scrollTo({top:y,behavior:plain.matches?'instant':'smooth'})
stage.glideTo=y=>{guided=rolling=false;push.own=null;glideTo(y)}
// Moves the page by itself. Whatever follows the scrolling leaves these out.
stage.slid=0
function slip(y){
  const by=y-scrollY
  if(Math.abs(by)<1)return
  const was=scrollY
  scrollTo({top:y,behavior:'instant'})
  stage.slid+=scrollY-was
  page.shift(scrollY-was)
}
// All the way to a mark, or to one of the ends of the page. A pinned section has been
// reached as soon as its edge has, so that is where the gliding comes to rest.
function cross(mark,sign){
  const g=mark?.g,y=!mark?sign>0?1e9:0:g?sign>0?g.top:g.top+g.room:sign>0?mark.from:mark.to
  page.travel(y,OVER*Math.max(.8,Math.abs(Math.min(y,root.scrollHeight-innerHeight)-scrollY)/innerHeight)**.4,1.2)
}
function pick(g,i){if(g.sel!==i){g.sel=i;g.changed(i)}}
const nearest=(g,y)=>Math.max(0,Math.min(g.count-1,Math.round(((y-g.top)/innerHeight-BEFORE)/APART)))

// The push being made right now. from: where the page was, own: the step it was at,
// low and high: how far it may go, spent: whether it has had its step.
const push={from:0,own:null,low:-1e9,high:1e9,spent:0,sign:0,peak:0,dip:1e9,rising:0}
function begin(now,sign,fresh){
  page.stop();rolling=false
  aim(fresh?still:scrollY,sign)
  guided=true
}
function aim(from,sign){
  const touch=!sign
  const g=groups.find(g=>g.when()&&from>=g.top-1&&from<=g.top+g.room+1)
  const list=touch?marks.filter(m=>!m.free):marks
  let own=null,low,high
  if(g){
    const now=page.moving&&!page.tripping?nearest(g,from):g.sel,at=list.findIndex(m=>m.g===g&&m.i===now)
    own=list[at];low=list[at-1];high=list[at+1]
  }else{
    const at=touch?null:post(from)
    low=list.filter(m=>m!==at&&m.y<from-2).pop();high=list.find(m=>m!==at&&m.y>from+2)
  }
  Object.assign(push,{from,own,before:low,next:high,low:low?low.y:-1e9,high:high?high.y:1e9,spent:0,sign,peak:0,dip:1e9,rising:0})
}
function hold(){
  if(page.moving)return
  const y=scrollY,{own,low,high}=push
  if(!guided){
    for(const g of groups)if(g.when())pick(g,nearest(g,y))
    still=y
    return
  }
  for(const g of groups)if(g.when()&&g!==own?.g)pick(g,nearest(g,Math.max(low,Math.min(high,y))))
  if(own&&!push.spent){
    const gone=y-push.from,way=Math.sign(gone),next=own.i+way,g=own.g
    if(Math.abs(gone)>Math.min(80,innerHeight*.12)){
      push.spent=performance.now()
      if(next>=0&&next<g.count)pick(g,next)
      else{
        // Off one of the ends: no waiting for the page to start moving.
        push.spent=0;push.own=null
        const edge=way>0?g.top+g.room:g.top
        if((edge-y)*way>0)return slip(edge+way*Math.min(40,Math.abs(gone)-60))
      }
    }
  }
  const to=y>high?high:y<low?low:y
  if(to!==y){push.spent||=performance.now();slip(to)}
}
// How long nothing has moved, counting only time in which the page was being drawn: a
// page that hangs for a moment has not been let go of.
let calm=0,beat=0,ticking=0,rolling=false
function rest(){
  calm=0
  if(!ticking){beat=performance.now();ticking=requestAnimationFrame(tick)}
}
function tick(now){
  calm+=Math.min(34,Math.max(0,now-beat));beat=now
  if(guided&&(touching||calm<150)||rolling&&calm<150){ticking=requestAnimationFrame(tick);return}
  ticking=0;rolling=false
  // When everything has come to rest, the step that is showing gets its own place back.
  if(page.moving)return
  const g=guided&&groups.find(g=>g.pinned)
  guided=false
  if(g){
    const y=scrollY,first=g.places[0],last=g.places[g.count-1]
    if(!(g.sel===0&&y<first)&&!(g.sel===g.count-1&&y>last))slip(g.places[g.sel])
  }
  still=scrollY
}

// A new push, or the tail of the last one? New after a pause, the other way, when it
// picks up again after dying down, or when the fingers simply have not stopped.
function anew(e,speed,sign){
  const now=e.timeStamp,{spent,dip,peak}=push,since=spent?now-spent:0
  push.rising=dip<peak*.5&&speed>dip*1.8+8?push.rising+1:0
  return calm>130||sign!==push.sign||since>260&&push.rising>2||since>(push.own||!narrow.matches?950:520)&&speed>peak*.55
}
function weigh(speed){
  if(speed>push.peak){push.peak=speed;push.dip=speed}
  else if(recent.length>3)push.dip=Math.min(push.dip,speed)
}
// How fast, over the last moment rather than from one event to the next: a busy page
// is handed several at once, which is not the same as being pushed harder.
let recent=[]
function pace(t,by){
  recent=recent.filter(r=>t-r[0]<120&&r[1]*by>0)
  recent.push([t,by])
  return recent.reduce((sum,r)=>sum+Math.abs(r[1]),0)/7.5
}
const ENOUGH=30
// One step on or back, from wherever the page is or is already going.
function step(sign){
  const {own}=push,g=own?.g,next=own?own.i+sign:-1
  if(g&&next>=0&&next<g.count){
    pick(g,next)
    // Pinned, the step changes and the page does not have to move at all.
    if(g.pinned&&!page.tripping){page.stop();slip(g.places[next])}
    return
  }
  // Off one of the ends: straight to where the page starts to move.
  const edge=!page.tripping&&(g?.pinned?{from:g.top,to:g.top+g.room}:!g&&post(scrollY))
  if(edge){page.stop();slip(sign>0?edge.to:edge.from)}
  push.own=null
  cross(sign>0?push.next:push.before,sign)
}
function wheel(e){
  if(e.ctrlKey)return
  const across=Math.abs(e.deltaX),along=Math.abs(e.deltaY)
  if(!along||across>along){
    // Fingers rarely start out straight. Left alone, those first few points would hand the
    // rest of the push to the browser, which then scrolls against the gliding.
    if(across<5&&smooth()&&e.cancelable&&!reader.open)e.preventDefault()
    return
  }
  const by=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1),sign=Math.sign(by),speed=pace(e.timeStamp,by)
  if(root.classList.contains('asleep')||root.classList.contains('reading')||reader.classList.contains('leaving')){if(e.cancelable)e.preventDefault();return}
  if(!smooth()||!e.cancelable){
    if(reader.open)return
    const fresh=!guided||calm>130
    if(fresh||anew(e,speed,sign))begin(e.timeStamp,sign,fresh&&!guided)
    weigh(speed);rest()
    return
  }
  e.preventDefault()
  if(reader.open){book.goal+=by;return}
  // Slow clicks of a wheel are one push, not many that are each too small to count.
  const lone=!rolling,faint=lone&&!push.spent&&sign===push.sign&&e.timeStamp-push.last<700?push.gone:0
  if(!rolling||anew(e,speed,sign)){
    guided=false
    aim(page.goal,sign)
    push.gone=faint
  }
  push.last=e.timeStamp
  weigh(speed);rolling=true;rest()
  const {own}=push
  if(!narrow.matches){
    if(push.spent)return
    // A single slow click reports next to nothing. Three of them are meant.
    push.gone+=lone?sign*Math.max(10,Math.abs(by)):by
    if(Math.abs(push.gone)<ENOUGH)return
    // Pushing on while it is still on its way does not make it miss a stop.
    if(page.tripping&&sign===Math.sign(page.goal-scrollY)&&page.along<.45)return
    push.spent=e.timeStamp
    return step(sign)
  }
  if(!own){
    const to=Math.max(push.low,Math.min(push.high,page.goal+by))
    if(to!==page.goal+by)push.spent||=e.timeStamp
    page.goal=to
    return
  }
  if(push.spent)return
  push.gone+=by
  if(Math.abs(push.gone)<ENOUGH)return
  const g=own.g,next=own.i+sign
  if(next>=0&&next<g.count){
    push.spent=e.timeStamp
    pick(g,next)
    // Pinned, the step changes and the page does not have to move at all.
    if(g.pinned){page.stop();slip(g.places[next])}
    else page.goal=g.places[next]
  }else{
    // Off one of the ends: straight to where the page starts to move.
    push.own=null
    if(g.pinned){page.stop();slip(sign>0?g.top+g.room:g.top)}
    page.goal=Math.max(push.low,Math.min(push.high,page.goal+push.gone))
  }
}
addEventListener('wheel',wheel,{passive:false})
addEventListener('touchstart',()=>{if(!reader.open){touching=true;begin(performance.now(),0,!guided)}},{passive:true})
for(const type of ['touchend','touchcancel'])addEventListener(type,e=>{if(!e.touches.length){touching=false;rest()}},{passive:true})
addEventListener('scroll',()=>{page.check();if(reader.open)return;hold();if(guided)rest()},{passive:true})
reader.addEventListener('scroll',()=>book.check(),{passive:true})
for(const type of ['caseopen','close'])reader.addEventListener(type,()=>book.stop())
// Links go where they say, straight past everything in between.
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]')
  if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey)return
  const name=link.getAttribute('href').slice(1),el=document.getElementById(name)
  guided=rolling=false;push.own=null
  if(!el||!smooth())return
  e.preventDefault()
  page.travel(name==='top'?0:el.getBoundingClientRect().top+scrollY)
  if(location.hash!=='#'+name)history.pushState(null,'','#'+name)
  // With the keyboard, carry on from there.
  if(!e.detail){el.tabIndex=-1;el.focus({preventScroll:true})}
})

const keys={ArrowDown:1,ArrowUp:-1,PageDown:1,PageUp:-1,' ':1}
addEventListener('keydown',e=>{
  const by=e.key===' '&&e.shiftKey?-1:keys[e.key]
  if(!by||reader.open||document.body.classList.contains('playing')||e.metaKey||e.altKey||e.ctrlKey||e.key===' '&&e.target.closest('button,a'))return
  const g=groups.find(g=>g.pinned),next=g?g.sel+by:-1
  if(!narrow.matches&&smooth()){
    e.preventDefault()
    if(e.repeat||page.tripping&&page.along<.45&&by===Math.sign(page.goal-scrollY))return
    guided=rolling=false
    aim(page.goal,by);push.spent=e.timeStamp
    return step(by)
  }
  if(!g||next<0||next>=g.count)return
  e.preventDefault()
  if(!e.repeat)g.go(next)
})
new ResizeObserver(()=>{
  measure()
  const g=!guided&&!page.moving&&groups.find(g=>g.pinned)
  if(g&&g.sel>0&&g.sel<g.count-1)slip(g.places[g.sel])
  else if(!guided)hold()
  still=scrollY
}).observe(document.querySelector('main'))
addEventListener('resize',measure)
return {eachStep,stopAt}
})()
