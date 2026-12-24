'use strict'
// The robot in the tab nods off while you are somewhere else, and is startled awake when
// you come back.
{
  const link=document.querySelector('link[rel=icon][type="image/svg+xml"]'),usual=link?.getAttribute('href')
  const EYES=/<path d="M12\.200 15\.400[^>]*>/,BALL=/<circle [^>]*>/
  const eyes=(d,w=1.9)=>'<path d="'+d+'" stroke="#fff3d6" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>'
  const DARK='<circle cx="16" cy="3.3" r="2.9" fill="#a8482a"/>'
  const looks={}
  let timer=0,now='usual'
  // Drawn from the real icon, so there is only one to look after.
  const ready=()=>fetch(usual).then(r=>r.text()).then(svg=>{
    if(!EYES.test(svg)||!BALL.test(svg))return
    const make=(look,ball,more='')=>'data:image/svg+xml,'+encodeURIComponent(svg.replace(EYES,look).replace(BALL,ball||'$&').replace('</svg>',more+'</svg>'))
    looks.drowsy=make(eyes('M12.2 18.4v2m7.6-2v2',3.6))
    looks.asleep=make(eyes('M9.6 17.6q2.6 3 5.2 0m2.400 0q2.600 3 5.200 0'),DARK,'<path d="M23.200 1.500h6.200l-6.200 6.400h6.200" stroke="#3f9fe0" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')
    looks.awake=make(eyes('M9.300 18a2.900 3.900 0 1 0 5.800 0a2.900 3.900 0 1 0-5.800 0m7.600 0a2.900 3.900 0 1 0 5.800 0a2.900 3.900 0 1 0-5.800 0',2))
  }).catch(()=>{})
  function wear(look){
    if(look===now||look!=='usual'&&!looks[look])return
    now=look;link.href=look==='usual'?usual:looks[look]
  }
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(timer)
    if(document.hidden)timer=setTimeout(()=>{wear('drowsy');timer=setTimeout(wear,2600,'asleep')},2400)
    else if(now==='asleep'){wear('awake');timer=setTimeout(wear,1100,'usual')}
    else wear('usual')
  })
  if(link)addEventListener('load',()=>setTimeout(ready,2500),{once:true})
}
