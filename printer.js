// The résumé. The robot prints it, a line at a time, out of the top of its head, and
// holds it up to be read. Pressing the page takes it home. Without this file the link
// is still an ordinary link to the PDF.
import {play} from './sound.js'
const root=document.documentElement,link=document.querySelector('#print')
const stage=document.querySelector('#stage'),lake=document.querySelector('.lake')
const still=matchMedia('(prefers-reduced-motion: reduce)'),mouse=matchMedia('(hover:hover)').matches
const TALL=2420/1870,LINES=13,LINE=.12,FLY=.95,FALL=.62
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k
const soft=x=>{x=clamp(x);return x*x*(3-2*x)},settle=x=>1-(1-clamp(x))**3.4

const leaflet=document.createElement('div')
leaflet.className='leaflet';leaflet.hidden=true
leaflet.setAttribute('role','dialog');leaflet.setAttribute('aria-modal','true');leaflet.setAttribute('aria-label','Résumé')
leaflet.innerHTML='<div class="veil"></div><a class="sheet" href="'+link.getAttribute('href')+'"><img alt="Résumé of Ekaansh Jain. Open the PDF to read it as text." width="1870" height="2420" decoding="async"></a><p>'+(mouse?'Click the page to download it':'Tap the page to open it')+'</p><button aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19"/></svg></button>'
document.body.append(leaflet)
const [veil,sheet,note,shut]=leaflet.children,img=sheet.firstChild
if(mouse)sheet.download='Ekaansh-Jain-Resume.pdf'
else{sheet.target='_blank';sheet.rel='noopener'}
// Fetched when it might be wanted, not before.
const fetchPage=()=>{img.src||=link.dataset.page}
new IntersectionObserver(([e],watch)=>{if(e.isIntersecting){fetchPage();watch.disconnect()}}).observe(lake)

let phase='',began=0,raf=0,from=null,w=0,h=0,cx=0,cy=0,top=0,wheeled=-1e9
function measure(){
  h=Math.min(innerHeight*.85,innerWidth*.92*TALL);w=h/TALL
  cx=innerWidth/2;cy=innerHeight*.485
  Object.assign(sheet.style,{width:w+'px',height:h+'px',left:cx-w/2+'px',top:cy-h/2+'px'})
}
const place=(x,y,s,turn=0,tip=0)=>{sheet.style.transform=s===1&&!turn&&!tip&&x===cx&&y===cy?'none':'perspective(1600px) translate3d('+(x-cx).toFixed(2)+'px,'+(y-cy).toFixed(2)+'px,0) rotateX('+tip.toFixed(2)+'deg) rotateZ('+turn.toFixed(2)+'deg) scale('+s.toFixed(4)+')'}
function set(name){phase=name;began=performance.now();leaflet.dataset.phase=name}
function start(){
  measure();leaflet.hidden=false;veil.style.opacity=0
  sheet.style.clipPath='';sheet.style.opacity=1
  if(still.matches)return read()
  const b=stage.bot,ready=lake.swimmer?.on===1&&b?.w>1&&!root.classList.contains('playing')
  top=scrollY
  if(ready){
    set('print');play('print',LINES)
    lake.dispatchEvent(new CustomEvent('print',{detail:LINES*LINE}))
  }else{
    // The robot is busy, so it comes straight out of the link.
    const r=link.getBoundingClientRect()
    from={x:r.left+r.width/2,y:r.top+r.height/2,s:.05,free:true}
    set('fly');hold();play('open')
  }
  tick(performance.now())
}
function hold(){root.classList.add('reading')}
function read(){
  set('read');hold()
  sheet.style.clipPath='';veil.style.opacity=1
  place(cx,cy,1)
  for(const el of document.querySelectorAll('body>header,main,footer'))el.inert=true
  sheet.focus({preventScroll:true})
}
function close(){
  if(phase!=='fly'&&phase!=='read')return
  play('close')
  for(const el of document.querySelectorAll('body>header,main,footer'))el.inert=false
  link.focus({preventScroll:true})
  if(still.matches)return end()
  set('fall');cancelAnimationFrame(raf);tick(performance.now())
}
function end(){
  set('');leaflet.hidden=true
  // What is left of the push that closed it must not move the page as well.
  const free=()=>performance.now()-wheeled<170?setTimeout(free,60):phase||root.classList.remove('reading')
  free()
}
function tick(now){
  const t=(now-began)/1000,b=stage.bot
  if(phase==='print'||phase==='back'){
    // One line, a short stop, the next line.
    const n=Math.floor(t/LINE),line=Math.min(1,(n+soft((t/LINE-n)/.62))/LINES)
    const out=phase==='print'?line:from.out*(1-soft(t/.24))
    const s=b.w*.35/w,slot=b.y-b.w*.165
    sheet.style.clipPath='inset(0 0 '+((1-out)*100).toFixed(2)+'% 0)'
    place(b.x,slot-h*s*(out-.5),s)
    if(phase==='back'&&t>.24)return end()
    if(phase==='print'&&Math.abs(scrollY-top)>6){from={out};set('back')}
    else if(phase==='print'&&t>LINES*LINE+.2){from={x:b.x,y:slot-h*s/2,s,up:b.w*.13};set('fly');hold();sheet.style.clipPath='';play('open')}
  }else if(phase==='fly'){
    // Pulled clear of the slot first, and only then in front of everything.
    const k=clamp(t/FLY),pull=from.free?1:soft(k/.2),go=from.free?settle(k):settle((k-.14)/.86)
    leaflet.classList.toggle('near',pull>.9)
    const swing=Math.sin(Math.PI*Math.min(1,go))*(1-go*.4)
    place(mix(from.x,cx,go)-swing*w*.05,mix(from.y-(from.up||0)*pull,cy,go)-swing*h*.05,from.s*Math.pow(1/from.s,go),swing*-7,swing*24)
    veil.style.opacity=soft((k-.15)/.6)
    if(k===1)return read()
  }else if(phase==='fall'){
    const k=clamp(t/FALL)
    place(cx+k*w*.05,cy+k*k*innerHeight*1.12,1-k*.06,k*k*11,k*-14)
    veil.style.opacity=1-soft(k/.8)
    if(k===1){leaflet.classList.remove('near');return end()}
  }else return
  raf=requestAnimationFrame(tick)
}
link.addEventListener('pointerenter',fetchPage)
link.addEventListener('focus',fetchPage)
link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  if(phase)return
  fetchPage()
  img.decode().then(start,()=>{location.href=link.href})
})
for(const el of [veil,shut])el.addEventListener('click',close)
sheet.addEventListener('click',()=>{play('copied');lake.dispatchEvent(new Event('taken'))})
// Scrolling puts it away.
let pushed=0,touch=0
addEventListener('wheel',e=>{
  if(!root.classList.contains('reading'))return
  const now=performance.now()
  pushed=now-wheeled>250?Math.abs(e.deltaY):pushed+Math.abs(e.deltaY)
  wheeled=now
  if(phase==='read'&&pushed>40&&now-began>350)close()
},{passive:true})
leaflet.addEventListener('touchstart',e=>{touch=e.touches[0].clientY},{passive:true})
leaflet.addEventListener('touchmove',e=>{if(phase==='read'&&Math.abs(e.touches[0].clientY-touch)>56)close()},{passive:true})
addEventListener('keydown',e=>{
  if(phase!=='fly'&&phase!=='read')return
  if(e.key==='Escape')close()
  else if(e.key==='Tab'){e.preventDefault();(document.activeElement===sheet?shut:sheet).focus()}
  else if(e.key==='Enter'||e.key===' '&&document.activeElement===shut)return
  else if(!e.metaKey&&!e.ctrlKey)e.preventDefault()
  e.stopImmediatePropagation()
},true)
addEventListener('resize',()=>{if(phase){measure();if(phase==='read')place(cx,cy,1)}})
