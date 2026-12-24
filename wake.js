// Runs before anything is painted. The page opens in the dark, with two sleepy eyes in it
// that need nothing but the stylesheet, and everything is got ready in that time; night.js
// does the rest. Coming back to the middle of the page,
// or following a link to a section, there is a plain sheet of paper instead, which is
// taken away once what is under it is all there.
{
  const root=document.documentElement,theme=document.querySelector('meta[name=theme-color]')
  const kind=performance.getEntriesByType('navigation')[0]?.type
  const read=(store,key)=>{try{return store.getItem(key)}catch{}}
  const write=(store,key,value)=>{try{store.setItem(key,value)}catch{}}
  const left=+read(sessionStorage,'left')||0
  addEventListener('pagehide',()=>write(sessionStorage,'left',Math.round(scrollY)))
  // first: never been here. back: been here before. again: only reloaded the page.
  root.dataset.visit=read(sessionStorage,'here')?'again':read(localStorage,'met')?'back':'first'
  write(sessionStorage,'here',1);write(localStorage,'met',1)
  // Whatever has to be ready before the page is shown puts itself in here.
  window.waits=[]
  // Pictures from further down are fetched once the robot is up, so that they are not in
  // its way, or as soon as somebody is going there.
  window.calm=new Promise(done=>{window.settle=done})
  addEventListener('scroll',()=>{if(scrollY>innerHeight*.15)settle()},{passive:true})
  setTimeout(settle,7000)
  // From the first of December until the decorations come down.
  const day=new Date;root.classList.toggle('festive',day.getMonth()===11||day.getMonth()===0&&day.getDate()<7)
  const top=kind==='reload'||kind==='back_forward'?left<60:true
  const dark=top&&(!location.hash||location.hash==='#top')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  root.classList.add(dark?'asleep':'arriving')
  if(dark)theme.content='#000000'
  else settle()
  const asleep=()=>root.classList.contains('asleep')&&!root.dataset.robot
  // Turn on the light before the robot has got here. A picture stands in for it until then.
  window.dawn=()=>{
    const cover=document.querySelector('.night')
    root.dataset.early='';root.classList.remove('asleep','arriving');theme.content='#f5f4ef'
    if(!cover)return
    cover.classList.add('stirring','dawn');setTimeout(()=>cover.remove(),1100)
  }
  // Nobody has to wait: whatever would wake the robot also works while it is on its way.
  for(const type of ['click','keydown','wheel','touchmove'])addEventListener(type,e=>{
    if(!asleep()||!document.querySelector('.night'))return
    if(type==='keydown'&&[' ','ArrowDown','ArrowUp','PageDown','PageUp','End'].includes(e.key))e.preventDefault()
    dawn()
  },{passive:type!=='keydown'})
  if(dark)setTimeout(()=>{if(asleep())document.querySelector('.night')?.classList.add('ask')},2800)
  // If the robot never turns up, the page shows itself without it: at once if its files
  // could not be fetched, or after a while if they are only very slow.
  const without=()=>{
    if(root.dataset.robot)return
    dawn()
  }
  addEventListener('error',e=>{if(e.target.src?.includes('/bot.js'))without()},true)
  setTimeout(without,dark?5200:3000)
}
