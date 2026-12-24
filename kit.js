// Shared by the medals and the tools: one studio light, one camera where a
// world unit is a CSS pixel, and a loop that only runs while it can be seen.
import * as T from './vendor/three.module.min.js'
import {studio} from './model.js'
export const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const dialog=document.querySelector('dialog')

// crop: how much of the height is drawn, counted from the top, when the rest is empty.
export function theatre(canvas,{ratio=1.75,crop=1,light}={}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,1,10)
  scene.environment=studio(renderer,light)
  const view={renderer,scene,camera,W:1,H:1,narrow:false,resize(){},frame(){return false},covered(){return false}}
  let raf=0,last=0,visible=false,ready=false,heavy=false,half=false,scrolled=0
  addEventListener('scroll',()=>{scrolled=performance.now()},{passive:true})
  function fit(){
    const w=canvas.clientWidth,h=Math.round(canvas.clientHeight/crop)
    if(!w||!h)return
    view.W=w;view.H=h
    view.narrow=matchMedia('(max-aspect-ratio:6/5),(max-width:800px)').matches
    renderer.setPixelRatio(Math.min(devicePixelRatio,ratio,quality.pick(1,1.4,2)))
    renderer.setSize(w,canvas.clientHeight,false)
    if(crop<1)camera.setViewOffset(w,h,0,0,w,canvas.clientHeight)
    const far=h*2.7
    camera.fov=Math.atan(h/2/far)*360/Math.PI
    camera.aspect=w/h;camera.near=far*.35;camera.far=far*1.8
    camera.position.set(w/2,-h/2,far)
    camera.updateProjectionMatrix()
    view.resize()
    view.wake()
  }
  function tick(now){
    raf=0
    if(!visible||view.covered()||document.hidden||dialog.open&&!dialog.classList.contains('leaving'))return
    // Hanging there by itself, half the frames are plenty for a plain device.
    if(quality.level<2&&!heavy&&now-scrolled>400&&(half=!half)){view.wake();return}
    const dt=Math.min(.034,Math.max(.004,(now-last)/1000))
    last=now
    const again=view.frame(dt,now/1000)
    renderer.render(scene,camera)
    // Changing the size of the canvas is a hitch of its own: not in the middle of a scroll.
    // It also empties it, so it is drawn again at once.
    if(heavy&&now-scrolled>300){heavy=false;fit();renderer.render(scene,camera)}
    if((again||heavy)&&!reduced.matches)view.wake()
  }
  quality.on(()=>{heavy=ready;view.wake()})
  view.wake=()=>{if(!raf&&visible&&ready)raf=requestAnimationFrame(tick)}
  view.begin=async()=>{
    fit()
    await renderer.compileAsync(scene,camera).catch(()=>{})
    // Draw it once out of sight, so that nothing is left to upload on the way past.
    view.frame(0,performance.now()/1000)
    const kept=[]
    scene.traverse(o=>{kept.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false})
    renderer.render(scene,camera)
    for(const [o,visible,culled] of kept){o.visible=visible;o.frustumCulled=culled}
    ready=true
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=performance.now();view.wake()},{rootMargin:'8% 0px'}).observe(canvas)
    new ResizeObserver(fit).observe(canvas)
    document.addEventListener('visibilitychange',view.wake)
    dialog.addEventListener('close',view.wake)
    reduced.addEventListener('change',view.wake)
  }
  return view
}

export function drawing(w,h,draw,srgb=true){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d',{willReadFrequently:!srgb}),w,h)
  const map=new T.CanvasTexture(c)
  if(srgb)map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}

// Turns a greyscale height drawing into a normal map with soft shoulders.
export function relief(size,draw,strength=2.4,soften=2,wrap=false){
  const c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d',{willReadFrequently:true})
  draw(g,size)
  const px=g.getImageData(0,0,size,size),d=px.data
  let h=new Float32Array(size*size)
  for(let i=0;i<h.length;i++)h[i]=d[i*4]/255
  const at=wrap?v=>(v+size)%size:v=>Math.max(0,Math.min(size-1,v))
  for(let pass=0;pass<soften;pass++)for(const step of [1,size]){
    const o=new Float32Array(h.length)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=step===1?y*size+at(x-1):at(y-1)*size+x,b=step===1?y*size+at(x+1):at(y+1)*size+x
      o[y*size+x]=(h[a]+2*h[y*size+x]+h[b])/4
    }
    h=o
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(h[y*size+at(x-1)]-h[y*size+at(x+1)])*strength*size/256*4
    const dy=(h[at(y+1)*size+x]-h[at(y-1)*size+x])*strength*size/256*4
    const n=1/Math.hypot(dx,dy,1),i=(y*size+x)*4
    d[i]=(dx*n*.5+.5)*255;d[i+1]=(dy*n*.5+.5)*255;d[i+2]=(n*.5+.5)*255;d[i+3]=255
  }
  g.putImageData(px,0,0)
  const map=new T.CanvasTexture(c)
  map.anisotropy=8
  return map
}

// Building things takes a moment. While the page is still covered that is the time to do
// it, and the cover waits for it. Otherwise it is done when nothing else is going on.
export function later(fn,delay){
  const root=document.documentElement,covered=()=>root.classList.contains('asleep')&&!root.querySelector('.night.stirring')||root.classList.contains('arriving')
  const go=wait=>setTimeout(()=>(window.requestIdleCallback||(f=>f()))(fn,{timeout:1500}),wait)
  if(covered()){
    window.waits?.push(new Promise(done=>setTimeout(async()=>{
      // Somebody has turned on the light in the meantime: not in the middle of that.
      if(!covered()){go(1700+delay);return done()}
      try{await fn()}catch(e){console.error(e)}
      done()
    },60)))
    return
  }
  const soon=root.querySelector('.night')?1700+delay:delay
  if(document.readyState==='complete')go(soon)
  else addEventListener('load',()=>go(soon),{once:true})
}

// Works out the slopes and the shaded crevices of a height drawing on the graphics
// card, so a large, crisp one costs nothing noticeable.
export function carve(renderer,size,draw,{depth=1,shade=1,only}={}){
  const c=document.createElement('canvas'),[w,h]=[size].flat().length>1?size:[size,size]
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const height=new T.CanvasTexture(c)
  height.generateMipmaps=true;height.minFilter=T.LinearMipmapLinearFilter
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene()
  const pass=new T.ShaderMaterial({
    uniforms:{h:{value:height},px:{value:new T.Vector2(1/w,1/h)},depth:{value:depth},shade:{value:shade},kind:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D h;uniform vec2 px;uniform float depth,shade,kind;varying vec2 v;
      float at(vec2 o){return texture2D(h,v+o*px).r*.6+textureLod(h,v+o*px,1.).r*.4;}
      void main(){
        if(kind>.5){
          float a=0.;for(int i=1;i<6;i++)a+=max(0.,textureLod(h,v,float(i)+.6).r-texture2D(h,v).r);
          gl_FragColor=vec4(vec3(clamp(1.-a*shade,.08,1.)),1.);return;
        }
        float dx=(at(vec2(-1,-1))+2.*at(vec2(-1,0))+at(vec2(-1,1))-at(vec2(1,-1))-2.*at(vec2(1,0))-at(vec2(1,1)));
        float dy=(at(vec2(-1,-1))+2.*at(vec2(0,-1))+at(vec2(1,-1))-at(vec2(-1,1))-2.*at(vec2(0,1))-at(vec2(1,1)));
        gl_FragColor=vec4(normalize(vec3(dx*depth,dy*depth,1.))*.5+.5,1.);
      }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
  const out=(only===undefined?[0,1]:[only]).map(kind=>{
    const target=new T.WebGLRenderTarget(w,h,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false})
    target.texture.anisotropy=8
    pass.uniforms.kind.value=kind
    renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null)
    return target.texture
  })
  height.dispose();pass.dispose()
  return {normal:out[0],crevice:out[1]}
}
