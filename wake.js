// Runs before anything is painted. The page opens completely dark, and everything is
// got ready in that time; night.js does the rest. Coming back to the middle of the page,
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
  const top=kind==='reload'||kind==='back_forward'?left<60:true
  const dark=top&&(!location.hash||location.hash==='#top')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  root.classList.add(dark?'asleep':'arriving')
  if(dark)theme.content='#000000'
  // If the robot never turns up, the page shows itself without it: at once if its files
  // could not be fetched, or after a while if they are only very slow.
  const without=()=>{
    if(root.dataset.robot)return
    root.classList.remove('asleep','arriving');theme.content='#f5f4ef'
  }
  addEventListener('error',e=>{if(e.target.src?.includes('/bot.js'))without()},true)
  setTimeout(without,dark?6500:3000)
}
