'use strict'
// How each page arrives. Titles rise out of their own baseline, as the name does
// at the very start, and the smaller things follow. landscape.js handles how
// pages leave, since that is tied to the scroll position.
{
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const all=s=>Array.from(document.querySelectorAll(s))
  const ease='cubic-bezier(.17,.8,.2,1)'
  const rise=(el,delay)=>el.animate([
    {opacity:0,translate:'0 .62em',clipPath:'inset(-10% -8% 100% -8%)'},
    {opacity:1,translate:'none',clipPath:'inset(-22% -8% -32% -8%)'}
  ],{duration:900,delay,easing:ease,fill:'backwards'})
  // It ends at whatever the page says. On a phone that is nothing at all for three of the
  // four stories, since they share one place.
  const follow=(el,delay)=>el.animate([{opacity:0,translate:'0 20px'},{translate:'none'}],{duration:780,delay,easing:ease,fill:'backwards'})
  const parts=[
    [all('.wins h2,.letter h2'),rise,()=>0],
    [all('.tales li'),follow,k=>300+k*110],
    [all('.address,.signature a'),follow,k=>220+k*90]
  ]
  const plan=new Map()
  for(const [nodes,move,delay] of parts)nodes.forEach((el,k)=>plan.set(el,{move,delay:delay(k)}))
  // Seen from below: wait until it is properly on the page, then arrive once.
  const arrive=entries=>{
    for(const e of entries){
      const el=e.target
      if(!e.isIntersecting||!el.classList.contains('waiting'))continue
      el.classList.remove('waiting')
      const {move,delay}=plan.get(el)
      if(!still.matches)move(el,delay)
    }
  }
  const arriving=new IntersectionObserver(arrive,{rootMargin:'0px 0px -14% 0px'})
  // The signature sits at the very foot of the last page, which can scroll no further.
  const last=new IntersectionObserver(arrive,{rootMargin:'0px 0px -1% 0px'})
  // Once it is back below the fold it may arrive again. Scrolling up never hides anything.
  const leaving=new IntersectionObserver(entries=>{
    for(const e of entries)if(!still.matches&&!e.isIntersecting&&e.boundingClientRect.top>=innerHeight*.98)e.target.classList.add('waiting')
  },{rootMargin:'0px 0px 2% 0px'})
  for(const el of plan.keys()){leaving.observe(el);(el.closest('.signature,.lead')?last:arriving).observe(el)}
  still.addEventListener('change',()=>{for(const el of plan.keys())el.classList.remove('waiting')})
}
