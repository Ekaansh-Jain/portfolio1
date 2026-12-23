// What water sounds like, worked out rather than recorded. Nearly everything you hear in
// a splash is bubbles: each one rings at a pitch set by its size and climbs a little as
// it reaches the surface (after van den Doel). A few hundred of them, over the rush of
// the spray, make water. It is worked out once, ahead of time, and then only played.
const TAU=Math.PI*2
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a)
const between=(a,b,skew=1)=>a*Math.pow(b/a,Math.pow(Math.random(),skew))

function pool(rate,seconds){
  const n=Math.round(rate*seconds),out=[new Float32Array(n),new Float32Array(n)]
  return {
    out,n,rate,
    // t: when, f: its pitch, a: how loud, climb: how much it rises, ring: how long it lasts
    bubble(t,f,a,{climb=.1,ring=1,pan=rnd(-.7,.7)}={}){
      const d=(.0433*f+.00139*Math.pow(f,1.5))/ring,first=Math.round(t*rate),count=Math.min(n-first,Math.round(rate*5.5/d))
      const l=a*Math.sqrt(.5-pan*.5),r=a*Math.sqrt(.5+pan*.5),up=climb*d
      let phase=0
      for(let i=0;i<count;i++){
        const s=i/rate
        phase+=TAU*f*(1+up*s)/rate
        const v=Math.sin(phase)*Math.exp(-d*s)*Math.min(1,i/24)
        out[0][first+i]+=v*l;out[1][first+i]+=v*r
      }
    },
    // The rush of the spray: noise that is bright at first and dull at the end, and never
    // even, because it is thousands of drops and not a hiss.
    rush(level,bright,{low=260,grain=.75}={}){
      for(const ch of out){
        let a=0,b=0,h=0,g1=0,g2=0,flick=0
        for(let i=0;i<n;i++){
          const t=i/rate,e=level(t)
          if(e<.0004)continue
          const k=1-Math.exp(-TAU*bright(t)/rate),w=Math.random()*2-1
          a+=(w-a)*k;b+=(a-b)*k
          h+=(b-h)*(1-Math.exp(-TAU*low/rate))
          // Two speeds of unevenness.
          if(!(i%Math.round(rate/240)))flick=Math.random()<.34?Math.random()*2.4:Math.random()*.7
          g1+=(flick-g1)*.02;g2+=(g1-g2)*.004
          ch[i]+=(b-h)*e*(1-grain+grain*(g1*.6+g2*.7))
        }
      }
    },
    done(peak=.9){
      let top=0
      for(const ch of out)for(let i=0;i<n;i++)top=Math.max(top,Math.abs(ch[i]))
      const tail=Math.round(rate*.12)
      for(const ch of out)for(let i=0;i<n;i++)ch[i]*=peak/top*Math.min(1,(n-i)/tail)
      return out
    }
  }
}
const bump=(t,at,wide)=>Math.exp(-(((t-at)/wide)**2))

// Something the size of a head dropping into a river.
export function splash(rate){
  const p=pool(rate,2.1)
  p.rush(t=>.5*(1-Math.exp(-t/.004))*(.95*Math.exp(-t/.05)+.6*bump(t,.2,.1)+.26*Math.exp(-t/.3)),t=>620+3300*Math.exp(-t/.11),{low:210,grain:.9})
  // The hole it makes closing behind it: a few big bubbles over each other, none of them long.
  for(const [t,f,a] of [[.06,205,.62],[.085,290,.5],[.125,246,.44],[.17,372,.36],[.225,318,.26],[.29,430,.2]])p.bubble(t,f*rnd(.95,1.05),a,{climb:rnd(.12,.24),ring:rnd(.75,1.05),pan:rnd(-.4,.4)})
  for(let i=0;i<620;i++){const t=.012-Math.log(1-rnd(.988))*.15;p.bubble(t,between(380,4200,1.15),rnd(.05,.3)*Math.exp(-t*1.3),{climb:rnd(.02,.2),ring:rnd(.9,1.7)})}
  // What was thrown up, coming down again.
  for(let i=0;i<52;i++){const t=.36+rnd()*rnd()*1.3;p.bubble(t,between(800,3400),rnd(.05,.22)*(1.5-t*.65),{climb:rnd(.1,.3),ring:rnd(1.2,2.2)})}
  return p.done()
}
// Lifting out of it: water streaming off, then dripping.
export function rising(rate){
  const p=pool(rate,1.5)
  p.rush(t=>.34*bump(t,.13,.1)+.2*bump(t,.34,.16)+.05*Math.exp(-t/.4),t=>900+1900*bump(t,.16,.2),{low:300,grain:.9})
  p.bubble(.03,280,.34,{climb:.2,ring:.9});p.bubble(.09,360,.26,{climb:.2,ring:.9})
  for(let i=0;i<520;i++){const t=.012+Math.abs(rnd()+rnd()-.62)*.56;p.bubble(t,between(460,4400),rnd(.05,.26)*(1.1-t),{climb:rnd(.03,.22),ring:rnd(.9,1.7)})}
  for(let i=0;i<18;i++)p.bubble(.6+rnd(.75),between(1000,3200),rnd(.08,.22),{climb:rnd(.12,.3),ring:rnd(1.3,2.3)})
  return p.done()
}
// Shaking dry. beat: how many times a second it goes from side to side.
export function shaking(rate,beat,length){
  const p=pool(rate,length+.75),swings=Array.from({length:40},()=>rnd(.6,1.15))
  const body=t=>t<length?Math.min(1,t/.1)*Math.min(1,(length-t)/.26):0
  const swing=t=>Math.abs(Math.sin(TAU*beat*t))*swings[Math.floor(2*beat*t)%40]
  p.rush(t=>.42*body(t)*Math.pow(swing(t),1.5),t=>850+1500*swing(t),{low:260,grain:.85})
  // Every swing throws some off, which lands a moment later.
  for(let i=0;i<900;i++){
    const t=rnd(length)
    if(swing(t)<.62)continue
    const late=Math.random()<.55?rnd(.03):rnd(.1,.45)
    p.bubble(t+late,between(late<.04?600:1200,late<.04?3600:5200),rnd(.05,.28)*body(t),{climb:rnd(.03,.2),ring:rnd(.9,1.8),pan:Math.sin(TAU*beat*t)*.8})
  }
  return p.done()
}
// Two or three drops.
export function drip(rate){
  const p=pool(rate,.7)
  p.bubble(.004,560,1,{climb:.34,ring:2.2,pan:-.1});p.bubble(.11,840,.6,{climb:.3,ring:2.1,pan:.2});p.bubble(.24,1240,.3,{climb:.24,ring:2,pan:-.25})
  for(let i=0;i<9;i++)p.bubble(.01+rnd(.22),between(1500,4200),rnd(.03,.09),{climb:.15,ring:1.5})
  return p.done()
}

// Worked out off to the side, so that the page never waits for it.
if(typeof document==='undefined')self.onmessage=({data:{name,rate,beat,length}})=>{
  const [l,r]={splash,rising,shaking,drip}[name](rate,beat,length)
  self.postMessage({name,l,r},[l.buffer,r.buffer])
}
