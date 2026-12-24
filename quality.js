'use strict'
// How finely everything is drawn. The page looks the same on every device; a phone or a
// plain laptop only gets fewer pixels and fewer shadows, and that is hard to see. It
// starts with a guess, the robot is timed while it is still dark (judge), and after that
// the frames themselves are watched (tick). It only ever goes down within a visit.
//
// level: 2 everything, 1 lighter, 0 as light as it gets. ?quality=0, 1 or 2 pins it.
{
  const read=()=>{try{return sessionStorage.getItem('quality')}catch{}}
  const asked=new URLSearchParams(location.search).get('quality'),pinned=/^[012]$/.test(asked||'')
  const finger=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches
  const memory=navigator.deviceMemory||8,cores=navigator.hardwareConcurrency||8
  const guess=memory<=2?0:finger||memory<=4||cores<=4||navigator.connection?.saveData?1:2
  const listeners=[]
  const quality=window.quality={
    none:false,
    level:pinned?+asked:Math.min(guess,read()??2),
    // Pixels drawn for every pixel of the page, for the robot.
    get sharp(){const d=Math.min(devicePixelRatio||1,2);return [Math.max(.85,d*.55),Math.max(1.1,d*.78),d*1.3][this.level]},
    pick(...ways){return ways[this.level]},
    on(fn){listeners.push(fn)},
    lower(to=this.level-1){
      if(pinned||to<0||to>=this.level)return
      this.level=to
      try{sessionStorage.setItem('quality',to)}catch{}
      for(const fn of listeners)fn()
    },
    // The name of the graphics chip, where the browser tells. These are built into the
    // processor, and too slow for all of it.
    look(gl){
      if(!gl)return
      const more=gl.getExtension('WEBGL_debug_renderer_info')
      const name=String(gl.getParameter(more?more.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
      // No graphics chip at all: then nothing moves, and pictures take the place of it.
      if(/swiftshader|llvmpipe|software|basic render/i.test(name)){this.none=!pinned;this.lower(0)}
      else if(/intel/i.test(name)&&!/iris|arc|apple/i.test(name))this.lower(1)
    },
    // What it takes to draw the robot once, in milliseconds. A chip that is still cold can
    // take three times as long, so this only finds the ones that are far too slow.
    judge(ms){
      this.took=Math.round(ms*10)/10
      if(ms>(this.level===2?32:45))this.lower()
    },
    // Called on every frame. Two bad seconds in a row, and it is drawn more lightly.
    tick(now){
      const gap=now-last;last=now
      if(pinned||!this.level||done||gap>140||now<rest)return
      gaps.push(gap)
      if(gaps.length<60)return
      const sorted=gaps.sort((a,b)=>a-b),middle=sorted[30],late=sorted.filter(g=>g>24).length/60
      gaps=[]
      // It was no use the last time, so it is not the drawing: a phone saving power, or a
      // busy computer.
      if(before){if(middle>before*.9&&late>.35)done=true;before=0;if(done)return}
      bad=late>.35?bad+1:0
      if(bad<2)return
      bad=0;before=middle;rest=now+1500
      this.lower()
    }
  }
  let last=0,gaps=[],bad=0,before=0,rest=0,done=false
  // Not while the page is being put together.
  quality.start=()=>{rest=performance.now()+2500;gaps=[]}
  rest=Infinity
}
