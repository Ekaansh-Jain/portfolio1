const $=selector=>document.querySelector(selector)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const dialog=$('dialog')
const narrowed=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)')
const names=['Drone traffic','trifectaguard','Energy trading','disksage','Grant Evaluator']
const titles=['Drone <em>traffic</em>','trifecta<em>guard</em>','Energy <em>trading</em>','disk<em>sage</em>','Grant <em>Evaluator</em>']
const stories=[
 'Two drones, one flight path. My agents work out who gives way.',
 'Stops hidden instructions from making an AI agent leak private data.',
 'An agent that learns when to sell spare solar power.',
 'Two apps, one copy of the same AI model.',
 'Three agents review a grant proposal side by side.'
]
const tints=['#b3d8ce','#cbbde6','#ffcb8e','#bcd3a7','#ffa78a']
// The same colours, deep enough to be seen in a dot.
const SHINE=['#1f9a80','#7a55d6','#ee8210','#5a9a2e','#f0501e']
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'

// Text that arrives a line at a time. Every word sits behind its own small window,
// and words on the same line move together. CSS does the moving: see .ln.
function lines(el,after=0){
  const all=[]
  const walk=node=>{
    for(const child of [...node.childNodes]){
      if(child.nodeType!==3){walk(child);continue}
      const line=document.createDocumentFragment()
      child.textContent.split(/([ \t\r\n]+)/).forEach(word=>{
        if(!word.trim()){line.append(word);return}
        const pane=document.createElement('span'),text=document.createElement('i')
        pane.className='ln';text.textContent=word
        pane.append(text);line.append(pane);all.push(pane)
      })
      child.replaceWith(line)
    }
  }
  walk(el)
  const measure=()=>{
    let top=-1e9,n=after-1
    for(const pane of all){
      const y=pane.offsetTop+pane.offsetHeight
      if(y-top>pane.offsetHeight*.45){n++;top=y}
      pane.style.setProperty('--l',n)
    }
  }
  new ResizeObserver(measure).observe(el)
  measure()
  return el
}

const clamp=v=>Math.min(1,Math.max(0,v))
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const stage=$('#stage'), area=$('#projects'), screenEl=$('.screen')
stage.shine=SHINE
const SMALL=c=>c.image.replace('.jpg','-sm.webp'),LARGE=c=>c.image.replace('.jpg','.webp')
const work=[],images=[],previews=[]
let current=-1
CASES.forEach((item,i)=>{
  const row=document.createElement('div')
  row.innerHTML=`<h3><button aria-haspopup="dialog" aria-label="Read about ${names[i]}">${titles[i]}</button></h3><p>${stories[i]}</p><a href="#projects" role="button" aria-haspopup="dialog">See how it works${ARROW}</a>`
  row.querySelector('button').onclick=()=>openCase(i)
  row.querySelector('a').onclick=e=>{e.preventDefault();openCase(i)}
  $('#works').append(row)
  work.push(row)
  const title=row.querySelector('h3 button')
  title.innerHTML=title.innerHTML.split(/<\/?em>/).filter(Boolean).map((word,k)=>'<span class="word"><span>'+(k?'<em>'+word.trim()+'</em>':word.trim())+'</span></span>').join('')
  const plate=document.createElement('span')
  const img=new Image()
  img.alt=''
  // Only seen where there is no television. See television.js.
  img.sizes='(max-width:800px) 70vw, 58vw'
  const fetch_=()=>{img.srcset=SMALL(item)+' 1024w, '+LARGE(item)+' 2560w'}
  calm.then(()=>setTimeout(()=>{if(!document.querySelector('.machine.built'))fetch_()},2500))
  plate.append(img)
  $('.surfaces').append(plate)
  images.push(plate)
  const key=document.createElement('button')
  key.setAttribute('aria-label','Preview '+names[i])
  key.title=names[i]
  key.onclick=()=>{if(current===i&&from===to)openCase(i);else{pressed=true;go(i)}}
  $('.reel').append(key)
  previews.push(key)
})
screenEl.onclick=()=>openCase(current)
function activate(i,dir){
  current=i
  stage.style.setProperty('--tint',tints[i])
  screenEl.setAttribute('aria-label','Read about '+names[i])
  work.forEach((row,k)=>{
    row.hidden=i!==k
    previews[k].setAttribute('aria-pressed',i===k)
  })
  if(motion.matches)return
  // The new colour spreads through the dots from the television.
  const {set}=stage
  if(set?.on)dispatchEvent(new CustomEvent('wave',{detail:{x:set.x,y:set.y,power:.85,reach:set.r*1.25,color:SHINE[i],life:1.7}}))
  const animation={easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}
  work[i].querySelectorAll('.word>span').forEach((word,j)=>{
    word.getAnimations().forEach(a=>a.cancel())
    word.animate([{transform:'translateY('+dir*118+'%)'},{transform:'none'}],{...animation,duration:900,delay:j*70})
  })
  work[i].querySelectorAll('p,a').forEach((line,j)=>line.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'none'}],{...animation,duration:800,delay:170+j*80}))
}

// Changing channel goes straight from what is on to what was asked for, however
// far apart they are. Scrolling picks the channel; the change itself runs on time.
const CHANGE=480
let from=-1,to=-1,start=0,aimed=-1,landed=-1
const berth=i=>i%2?.82:.18
function surface(f){
  const travel=Math.sin(f*Math.PI),next=f<.5?from:to,dir=to>=from?1:-1
  if(next!==current)activate(next,dir)
  const a=berth(from),b=berth(to),forwards=a===b?dir>0:b>a
  images.forEach((plate,k)=>{
    plate.style.visibility=k===from||k===to?'visible':'hidden'
    if(k!==from&&k!==to)return
    plate.style.zIndex=k===to?1:0
    plate.style.clipPath=k!==to||from===to?'none':forwards?'inset(0 '+100*(1-f)+'% 0 0)':'inset(0 0 0 '+100*(1-f)+'%)'
  })
  const dip=1-ease((Math.min(f,1-f)-.08)/.25)
  stage.pose={dock:lerp(a,b,f),lift:travel,dip,index:current}
  stage.view={a:from,b:to,f,forwards,travel,pos:lerp(from,to,f),on:next}
  stage.dispatchEvent(new Event('shown'))
}
stage.replay=asked=>stage.dispatchEvent(new CustomEvent('land',{detail:{project:current,asked}}))

let frame=0
function render(now){
  frame=0
  const r=area.getBoundingClientRect()
  let selected=shelf.sel
  if(aimed>=0){if(selected===aimed)aimed=-1;else selected=aimed}
  const away=r.top>innerHeight||r.bottom<0
  let f=0,moved=false
  if(from<0||away||motion.matches){
    moved=from!==selected||to!==selected
    from=to=selected
  }else{
    if(from!==to){
      f=ease((now-start)/CHANGE);moved=true
      if(now-start>=CHANGE){from=to;f=0}
    }
    if(from===to&&selected!==to){to=selected;start=now;f=0;moved=true}
  }
  if(from!==to)refresh()
  if(moved||!stage.pose)surface(f)
  const mid=r.top<innerHeight*.09&&r.bottom>innerHeight*.86
  if(!mid||from!==to)landed=-1
  else if(landed!==current){landed=current;stage.replay(pressed);pressed=false}
}
function refresh(){if(!frame)frame=requestAnimationFrame(render)}
// The section is pinned, so moving along inside it changes nothing but the channel.
let pressed=false
const shelf=eachStep(area,5,refresh)
function go(i,cut){
  if(cut)from=to=-1
  if(!shelf.go(i,cut||motion.matches))aimed=i
  refresh()
}
for(const type of ['wheel','touchmove'])addEventListener(type,()=>{aimed=-1},{passive:true})
// The dial on the television does the same as the keys. See television.js.
stage.tune=i=>{if(i!==current||from!==to)go(i)}
stage.names=names
addEventListener('scroll',refresh,{passive:true})
addEventListener('glided',()=>{if(!frame)render(performance.now())})
addEventListener('resize',refresh)
motion.addEventListener('change',refresh)
render(performance.now())

// ---- a project's own page ----
// The picture on the television is the picture on the page: it grows out of the set
// when you open a project and goes back into it when you close it.
let reading=-1,arrivals=null
const glass=()=>stage.glass?.()||$('.display').getBoundingClientRect()
function openCase(i,turn){
  const c=CASES[i],p=PAGES[i],n=(i+1)%CASES.length
  reading=i;stepped=0
  arrivals?.disconnect()
  dialog.style.setProperty('--tint',tints[i])
  $('dialog article').innerHTML=`<header><h2 id="title">${titles[i]}</h2><p>${p.gist}</p></header>
  <figure><img src="${LARGE(c)}" srcset="${SMALL(c)} 1024w, ${LARGE(c)} 2560w" sizes="92vw" alt="${names[i]} on screen"></figure>
  <section class="how"><div class="visor"><canvas aria-hidden="true"></canvas></div><ol>${p.steps.map(([title,text])=>`<li><h3>${title}</h3><p>${text}</p></li>`).join('')}</ol></section>
  <section class="outcome"><h3>${p.result}</h3><div><p>${p.proof}</p><p>${[p.made,p.note].filter(Boolean).join('. ')}.</p>${c.repo?`<a href="${c.repo}" target="_blank" rel="noopener">Read the code${ARROW}</a>`:''}</div></section>
  <button id="next" style="--tint:${tints[n]}"><span>Next project</span><strong>${titles[n]}</strong><span class="window"><span class="bar"><i></i><i></i><i></i>${names[n]}</span><img src="${SMALL(CASES[n])}" srcset="${SMALL(CASES[n])} 1024w, ${LARGE(CASES[n])} 2560w" sizes="74vw" alt=""></span></button>`
  $('#next').onclick=()=>{go(n,true);openCase(n,true)}
  const page=$('dialog article'),still=motion.matches
  page.querySelectorAll('h2,header p,h3').forEach(el=>{lines(el);el.classList.add('before')})
  page.querySelector('h2').style.setProperty('--d',turn?'0ms':'240ms')
  page.querySelector('header p').style.setProperty('--d',turn?'120ms':'380ms')
  if(!dialog.open)dialog.showModal()
  dialog.dispatchEvent(new Event('caseopen'))
  dialog.scrollTop=0
  $('form button').focus({preventScroll:true})
  explain.mount($('.visor canvas'),i)
  arrivals=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){e.target.classList.remove('before');arrivals.unobserve(e.target)}
  },{root:dialog,rootMargin:'0px 0px -12% 0px'})
  requestAnimationFrame(()=>page.querySelectorAll('.before').forEach(el=>arrivals.observe(el)))
  if(still)return
  const figure=$('dialog figure')
  if(turn)figure.animate([{transform:'translateY(14svh)',opacity:0},{transform:'none',opacity:1}],{duration:1000,easing:'cubic-bezier(.16,1,.3,1)'})
  else{
    dialog.animate([{backgroundColor:'#f6f5f100'},{backgroundColor:'#f6f5f1'}],{duration:300,easing:'ease-out'})
    figure.animate([{transform:toGlass(figure)},{transform:'none'}],{duration:980,easing:'cubic-bezier(.3,.9,.2,1)'})
  }
}
function toGlass(figure){
  const a=glass(),b=figure.getBoundingClientRect()
  return 'translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale('+a.width/b.width+','+a.height/b.height+')'
}
// Which step is being read decides what the display shows.
dialog.addEventListener('scroll',()=>{
  const middle=innerHeight*(narrowed.matches?.74:.5)
  let best=0,near=1e9
  dialog.querySelectorAll('.how li').forEach((li,k)=>{
    const r=li.getBoundingClientRect(),off=Math.abs(r.top+r.height/2-middle)
    if(off<near){near=off;best=k}
  })
  if(best!==stepped){stepped=best;explain.step(best);dialog.dispatchEvent(new CustomEvent('casepage',{detail:best}))}
  // The next project's window comes up from below as you reach it.
  const next=$('#next')
  if(next&&!motion.matches)next.style.setProperty('--up',1-ease((innerHeight-next.getBoundingClientRect().top)/next.offsetHeight/.96))
},{passive:true})
let folding=false,stepped=0
function closeCase(){
  if(folding)return
  const done=()=>{dialog.close();dialog.classList.remove('leaving');dialog.getAnimations({subtree:true}).forEach(a=>a.cancel());folding=false}
  if(motion.matches)return done()
  folding=true
  dialog.dispatchEvent(new Event('caseclose'))
  // Let the set draw again before it is uncovered.
  dialog.classList.add('leaving')
  stage.dispatchEvent(new Event('shown'))
  const figure=$('dialog figure'),near=dialog.scrollTop<innerHeight*.6
  const text=[...$('dialog article').children].filter(el=>el!==figure)
  const out={duration:near?300:380,easing:'ease-in',fill:'forwards'}
  for(const el of [...text,$('dialog form')])el.animate([{opacity:1},{opacity:0}],out)
  dialog.animate([{backgroundColor:'#f6f5f1'},{backgroundColor:'#f6f5f100'}],{duration:620,delay:near?60:0,easing:'ease-in-out',fill:'forwards'})
  const last=near?figure.animate([{transform:'none',opacity:1},{transform:toGlass(figure),opacity:1,offset:.86},{transform:toGlass(figure),opacity:0}],{duration:760,easing:'cubic-bezier(.4,0,.15,1)',fill:'forwards'})
    :figure.animate([{opacity:1},{opacity:0}],{duration:620,fill:'forwards'})
  last.onfinish=done
}
$('dialog form').addEventListener('submit',e=>{e.preventDefault();closeCase()})
dialog.addEventListener('cancel',e=>{e.preventDefault();closeCase()})

// Experience: the text stays beside the painting and changes in place, a line at a
// time. Going forward it moves up and out; going back it comes down again.
const past=$('.history'),diary=$('.past'),pages=Array.from(diary.children)
pages.forEach(page=>{
  const title=page.querySelector('h3'),fact=page.querySelector('strong')
  title.setAttribute('aria-label',title.textContent)
  lines(title);lines(page.querySelector('p'),2)
  const usual=fact.textContent
  let saying=usual,back=0
  // Pointing at a project says what I changed in it, in the line underneath.
  const say=text=>{
    clearTimeout(back)
    if(text===saying)return
    saying=text;fact.textContent=text
    if(motion.matches)return
    lines(fact);fact.className='before';fact.getBoundingClientRect();fact.className='quick'
  }
  lines(fact,7)
  page.querySelectorAll('[data-note]').forEach(link=>{
    link.onpointerenter=link.onfocus=()=>say(link.dataset.note)
    link.onpointerleave=link.onblur=()=>{clearTimeout(back);back=setTimeout(say,260,usual)}
  })
})
diary.classList.add('paged')
let step=-1
function follow(){
  const H=innerHeight,narrow=narrowed.matches
  const box=past.parentElement.getBoundingClientRect()
  let i
  if(narrow){
    const off=pages.map(page=>{const r=page.getBoundingClientRect();return Math.abs(r.top+r.height/2-H/2)})
    i=off.indexOf(Math.min(...off))
    pages.forEach(page=>{const top=page.getBoundingClientRect().top;page.className=top<H*.86?'on':'before'})
  }else{
    i=chapterAt.sel
    const here=box.top<H*.42
    pages.forEach((page,k)=>{
      const state=k<i?'after':k===i&&here?'on':'before'
      if(page.className!==state){page.className=state;page.inert=state!=='on'}
    })
  }
  if(narrow)pages.forEach(page=>{page.inert=false})
  if(i===step)return
  step=i
  past.dataset.step=i
  past.dispatchEvent(new CustomEvent('chapter',{detail:i}))
}
let following=0
const track=()=>{following||=requestAnimationFrame(()=>{following=0;follow()})}
const chapterAt=eachStep(past.parentElement,pages.length,track,()=>!narrowed.matches)
// Then the medals, and the names of the tools once they are up.
stopAt(()=>$('#achievements').getBoundingClientRect().top+scrollY)
stopAt(H=>$('#stack').getBoundingClientRect().top+scrollY+H*.3,H=>[$('#stack').getBoundingClientRect().top+scrollY,$('#contact').getBoundingClientRect().top+scrollY-H])
addEventListener('scroll',track,{passive:true})
addEventListener('resize',track)
follow()

const wins=$('.wins'),prizes=Array.from(document.querySelectorAll('.prize'))
let prize=-1
function showAward(i,quiet){
  prize=i
  prizes.forEach((item,k)=>{item.setAttribute('aria-pressed',k===i);tales[k].classList.toggle('told',k===i)})
  if(quiet)return
  wins.dispatchEvent(new CustomEvent('award',{detail:i}))
  const r=prizes[i].getBoundingClientRect()
  dispatchEvent(new CustomEvent('wave',{detail:{x:r.left+r.width/2,y:r.top+r.width/2,power:1,reach:r.width*2.4,color:{1:'#c98a12',2:'#7d8796',3:'#b0622c'}[parseInt(AWARDS[i][1])],life:1.9}}))
}
// Each story hangs under its own medal.
const tales=prizes.map((btn,i)=>{
  const [org,rank,,title,text,place]=AWARDS[i],tale=document.createElement('li')
  btn.innerHTML='<span class="disc"><em>'+rank[0]+'<sup>'+rank.slice(1)+'</sup></em></span>'
  btn.setAttribute('aria-label',rank+' place, '+org)
  btn.onclick=()=>showAward(i)
  tale.innerHTML='<h3>'+title+'</h3><p>'+text+'</p><strong>'+place+'</strong>'
  tale.onclick=()=>btn.click()
  $('.tales').append(tale)
  return tale
})
wins.addEventListener('advance',()=>showAward((prize+1)%prizes.length))
if(narrowed.matches)showAward(0,true)

// Tech stack: the robot's screen shows the names (wall.js). These are the real
// buttons that lie over them, and all there is when there is no WebGL.
const keyboard=$('#tools'),board=$('.collection'),usage=$('#usage'),heading=board.querySelector('h2')
const techs=Object.keys(TECH)
lines(heading)
let chosen=-1,telling=0,holding=false
const satellites=techs.map((name,i)=>{
  const key=document.createElement('button')
  key.dataset.tool=name
  key.textContent=name
  key.setAttribute('aria-pressed',false)
  key.onclick=()=>selectTool(i,true)
  key.onpointerenter=e=>{if(e.pointerType==='mouse'){holding=true;selectTool(i,true)}}
  key.onpointerleave=()=>{holding=false;resume(2600)}
  key.onfocus=()=>{if(key.matches(':focus-visible')){holding=true;selectTool(i,true)}}
  key.onblur=()=>{holding=false;resume(2600)}
  return key
})
keyboard.append(...satellites)
function selectTool(i,asked=false){
  if(i===chosen)return
  chosen=i
  satellites.forEach((key,j)=>key.setAttribute('aria-pressed',i===j))
  // Only read it out when someone asked for it.
  usage.setAttribute('aria-live',asked?'polite':'off')
  usage.textContent=i<0?'':TECH[techs[i]]
  if(i>=0&&!motion.matches){
    lines(usage);usage.className='before'
    usage.getBoundingClientRect()
    usage.className=''
  }
  keyboard.dispatchEvent(new CustomEvent('techpress',{detail:{index:i,name:techs[i],asked}}))
  if(asked)resume(6500)
}
// Left alone, it goes through them by itself.
function resume(ms){
  clearTimeout(telling)
  if(motion.matches||!board.classList.contains('lit'))return
  telling=setTimeout(()=>{
    if(!holding&&!document.hidden)selectTool((chosen+1)%techs.length)
    resume(3000)
  },ms)
}
board.addEventListener('lit',e=>{
  heading.classList.toggle('before',!e.detail)
  clearTimeout(telling)
  if(!e.detail){holding=false;selectTool(-1);return}
  if(motion.matches)selectTool(0)
  else resume(700)
})
keyboard.addEventListener('advance',()=>selectTool((chosen+1)%techs.length,true))
let reset
$('#copy').onclick=async()=>{
  const link=$('.address a')
  try{await navigator.clipboard.writeText(link.textContent);$('#reply').textContent='Copied'}
  catch{
    const range=document.createRange()
    range.selectNodeContents(link)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    $('#reply').textContent='Address selected'
  }
  clearTimeout(reset)
  reset=setTimeout(()=>$('#reply').textContent='',1900)
}
