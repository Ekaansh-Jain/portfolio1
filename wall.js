// The robot's screen from so close that it fills the window: every tool I use, in
// lights. It is a second, finer panel behind the same curved glass as the face, so it
// moves, shrinks and reflects with the robot. Positions are in CSS pixels from the
// middle of the window, which is what they come to when the robot is right up close.
import * as T from './vendor/three.module.min.js'

const WIDE=[['Python','Java','SQL','FastAPI'],['PyTorch','TensorFlow','Whisper'],['scikit-learn','Hugging Face','RL'],['LangChain','LangGraph','RAG'],['Multi-Agent Systems','LLMs']]
const TALL=[['Python','Java','SQL'],['FastAPI','PyTorch'],['TensorFlow','Whisper'],['scikit-learn','RL'],['Hugging Face','RAG'],['LangChain','LLMs'],['LangGraph'],['Multi-Agent Systems']]
const FINE=4,FONT='"Helvetica Neue",Arial,sans-serif'
// How far away the camera is when the robot has come right up to it.
export const NEAR=5.4

export function createWall(){
  const names=WIDE.flat(),count=names.length
  const texture=filter=>{
    const map=new T.DataTexture(new Uint8Array(4),1,1)
    map.minFilter=map.magFilter=filter
    return map
  }
  const uniforms={
    data:{value:texture(T.NearestFilter)},glow:{value:texture(T.LinearFilter)},
    size:{value:new T.Vector2(1,1)},mouse:{value:new T.Vector2(0,0)},
    pitch:{value:5},unit:{value:1},far:{value:1},on:{value:0},pool:{value:0},hot:{value:new Float32Array(count)}
  }
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float unit;varying vec2 u,px;
      void main(){
        u=position.xy;
        px=position.xy*unit*${(NEAR-1).toFixed(2)}/(${NEAR.toFixed(2)}-position.z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D data,glow;uniform vec2 size,mouse;uniform float pitch,far,on,pool;uniform float hot[${count}];
      varying vec2 u,px;
      const vec3 WARM=vec3(1.,.915,.775),ORANGE=vec3(1.,.4,.13);
      void main(){
        // Rounded off just inside the edge of the glass.
        float edge=pow(abs(u.x)/1.245,4.3)+pow(abs(u.y)/.852,4.3);
        if(edge>1.)discard;
        vec2 p=px/pitch,c=floor(p)+.5,q=(c+size*.5)/size;
        bool inside=all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)));
        vec4 cell=inside?texture2D(data,q):vec4(0.);
        float halo=inside?texture2D(glow,(p+size*.5)/size).r:0.;
        int id=int(cell.g*255.+.5);
        float h=id>0?hot[id-1]:0.;
        // Switches on from the middle outwards, one light at a time.
        vec2 at=c*pitch;
        float away=length(at),front=on*(far+320.);
        float lit=smoothstep(front,front-320.,away+fract(sin(dot(c,vec2(12.99,78.23)))*43758.5)*110.);
        float wave=exp(-pow((away-front+60.)/90.,2.))*step(on,.999);
        // The pointer warms the lights around it, whether they are lit or not.
        vec2 o=(at-mouse)/vec2(125.);
        float near=exp(-dot(o,o))*pool;
        float lum=cell.r*lit;
        float aa=max(fwidth(p.x),.02)*.8,d=length(p-c);
        float on_=1.-smoothstep(-aa,aa,d-mix(.25,.5,min(1.,lum*1.25)));
        float off_=1.-smoothstep(-aa,aa,d-(.2+.12*near));
        vec3 ink=mix(WARM*(.94+.06*near),ORANGE*1.1,h);
        vec3 col=ink*min(1.,lum*1.25)*on_;
        col+=off_*(1.-lum)*(vec3(.05,.052,.058)*lit+WARM*(near*.2*lit+wave*.34));
        col+=ink*halo*lit*(.17+.16*h)*(1.-.85*on_*lum);
        gl_FragColor=vec4(col*smoothstep(1.,.86,edge),1.);
      }`
  })
  const wall={
    material,names,boxes:[],lively:false,
    // Draws the names for this window: a quarter-size step per light, then averaged.
    layout(W,H,unit,narrow){
      const pitch=narrow?Math.max(2.3,W/152):Math.max(4,W/262)
      const cols=2*Math.ceil(W/pitch/2),rows=2*Math.ceil(H/pitch/2)
      const order=narrow?TALL:WIDE,pad=(narrow?W*.066:W*.088)/pitch
      const top=(narrow?.085:.115)*rows,deep=(narrow?.545:.6)*rows,line=deep/order.length
      const canvas=document.createElement('canvas')
      canvas.width=cols*FINE;canvas.height=rows*FINE
      const g=canvas.getContext('2d',{willReadFrequently:true})
      g.scale(FINE,FINE)
      const set=size=>{g.font='700 '+size+'px '+FONT;g.letterSpacing=size*.018+'px'}
      set(100)
      const wide=n=>g.measureText(n).width/100,room=cols-2*pad
      const longest=Math.max(...order.map(r=>r.reduce((sum,n)=>sum+wide(n),0)+(r.length-1)*.56))
      const size=Math.min(room/longest,line*.92)
      set(size);g.textBaseline='alphabetic';g.fillStyle='#fff'
      const ids=new Uint8Array(cols*rows)
      wall.boxes=[]
      order.forEach((row,j)=>{
        const widths=row.map(n=>g.measureText(n).width),sum=widths.reduce((a,b)=>a+b,0)
        // On a wide screen every row runs from margin to margin.
        const gap=narrow||row.length<2?size*.56:(room-sum)/(row.length-1)
        const mid=top+line*(j+.5)
        let x=pad
        row.forEach((name,k)=>{
          g.fillText(name,x,mid+size*.36)
          const x0=Math.floor(x-size*.2),x1=Math.ceil(x+widths[k]+size*.2),y0=Math.floor(mid-line/2),y1=Math.ceil(mid+line/2)
          for(let yy=Math.max(0,y0);yy<Math.min(rows,y1);yy++)for(let xx=Math.max(0,x0);xx<Math.min(cols,x1);xx++)ids[yy*cols+xx]=names.indexOf(name)+1
          wall.boxes.push({name,x:(x-size*.18)*pitch,y:(mid-line/2)*pitch,w:(widths[k]+size*.36)*pitch,h:line*pitch})
          x+=widths[k]+gap
        })
      })
      // The grid is centred on the window, so nudge the boxes by what was rounded up.
      for(const b of wall.boxes){b.x+=(W-cols*pitch)/2;b.y+=(H-rows*pitch)/2}
      const from=g.getImageData(0,0,cols*FINE,rows*FINE).data,cover=new Float32Array(cols*rows)
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        let sum=0
        for(let j=0;j<FINE;j++)for(let i=0;i<FINE;i++)sum+=from[((y*FINE+j)*cols*FINE+x*FINE+i)*4+3]
        cover[y*cols+x]=sum/(FINE*FINE*255)
      }
      let soft=cover
      for(const step of [1,cols,1,cols]){
        const next=new Float32Array(soft.length)
        for(let i=0;i<soft.length;i++)next[i]=((soft[i-2*step]||0)+(soft[i-step]||0)+soft[i]+(soft[i+step]||0)+(soft[i+2*step]||0))/5
        soft=next
      }
      const data=new Uint8Array(cols*rows*4),glow=new Uint8Array(cols*rows*4)
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const a=y*cols+x,b=((rows-1-y)*cols+x)*4
        data[b]=cover[a]*255;data[b+1]=ids[a];data[b+3]=255
        glow[b]=soft[a]*255;glow[b+3]=255
      }
      for(const [key,pixels] of [['data',data],['glow',glow]]){
        uniforms[key].value.dispose()
        const map=new T.DataTexture(pixels,cols,rows)
        map.minFilter=map.magFilter=key==='glow'?T.LinearFilter:T.NearestFilter
        map.needsUpdate=true
        uniforms[key].value=map
      }
      uniforms.size.value.set(cols,rows)
      uniforms.pitch.value=pitch;uniforms.unit.value=unit
      uniforms.far.value=Math.hypot(W,H)/2
    },
    picked:-1,
    pick(name){wall.picked=names.indexOf(name);wall.lively=true},
    // power: how much of it is switched on. x and y: the pointer, from the middle.
    update(dt,power,x,y,touching,still){
      const {hot,mouse,pool,on}=uniforms,k=r=>still?1:1-Math.exp(-dt*r)
      on.value=power
      let moving=0
      const ease=(from,to,rate)=>{const v=from+(to-from)*k(rate);moving=Math.max(moving,Math.abs(to-v));return Math.abs(to-v)<.002?to:v}
      for(let i=0;i<count;i++)hot.value[i]=ease(hot.value[i],Number(i===wall.picked),i===wall.picked?11:6)
      pool.value=ease(pool.value,Number(touching),5)
      mouse.value.x+=(x-mouse.value.x)*k(9);mouse.value.y+=(y-mouse.value.y)*k(9)
      if(touching)moving=Math.max(moving,Math.hypot(x-mouse.value.x,y-mouse.value.y)/100)
      wall.lively=moving>.003
    }
  }
  return wall
}
