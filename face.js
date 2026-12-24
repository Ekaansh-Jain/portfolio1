// The robot's display: a 60 x 30 LED panel. Expressions are drawn as vectors,
// averaged down to one value per LED, and each LED fades towards its new value,
// so any face can turn into any other without a cut.
import {createPanel} from './panel.js'

const COLS=60,ROWS=30,FINE=4
const WARM='#fff1d0',ORANGE='#ff7430',RED='#ff4a3d',BLUE='#79ccff',GOLD='#ffc53a',BLUSH='#ff8a78'
const TAU=Math.PI*2
const LEFT=15,RIGHT=45,EYE=14.2

export function createFace(wet){
  const panel=createPanel(COLS,ROWS,FINE,0,wet),{g,material}=panel

  // ---- drawing helpers, in LED units ----
  const stroke=(w,c=WARM)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  const fill=(c=WARM)=>{g.fillStyle=c;g.fill()}
  const path=(...pts)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))}
  function pill(x,y,w,h,c=WARM){
    h=Math.max(1.6,h)
    g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,Math.min(w,h)/2);fill(c)
  }
  // A straight eyelid that comes down at an angle. slope > 0 drops towards the nose.
  function lid(x,y,side,amount,slope=0){
    g.save();g.globalCompositeOperation='destination-out'
    const top=y-12,edge=y-10.5+amount*21
    path([x-9,top-6],[x+9,top-6],[x+9,edge-side*slope],[x-9,edge+side*slope])
    g.closePath();fill();g.restore()
  }
  const arch=(x,y,w,h,c=WARM,lw=3)=>{g.beginPath();g.moveTo(x-w,y+h);g.quadraticCurveTo(x,y-h*1.25,x+w,y+h);stroke(lw,c)}
  const smile=(x=30,y=17.4,r=4.4,k=.15,lw=1.35)=>{g.beginPath();g.arc(x,y,r,k*Math.PI,(1-k)*Math.PI);stroke(lw)}
  function laugh(x,y,w,h){
    g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.quadraticCurveTo(x+w,y+h*1.35,x,y+h*1.35);g.quadraticCurveTo(x-w,y+h*1.35,x-w,y);g.closePath();fill()
    g.save();g.clip();g.beginPath();g.ellipse(x,y+h*1.3,w*.72,h*.5,0,0,TAU);fill(RED);g.restore()
  }
  function star(x,y,r,turn=0,c=GOLD){
    g.beginPath()
    for(let i=0;i<10;i++){const q=i%2?r*.46:r,a=i*Math.PI/5-Math.PI/2+turn;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
    g.closePath();fill(c)
  }
  function heart(x,y,s,c=RED){
    g.beginPath();g.moveTo(x,y+s)
    g.bezierCurveTo(x-s*1.65,y-s*.1,x-s*.95,y-s*1.25,x,y-s*.42)
    g.bezierCurveTo(x+s*.95,y-s*1.25,x+s*1.65,y-s*.1,x,y+s);fill(c)
  }
  // Teeth, pressed together, or chattering if h goes up and down.
  function teeth(x,y,w,h){
    g.beginPath();g.roundRect(x-w,y-h,w*2,h*2,Math.min(h,1.9));fill()
    g.save();g.globalCompositeOperation='destination-out';g.lineCap='butt'
    path([x-w,y],[x+w,y]);stroke(.85)
    for(let i=-1;i<=1;i++){path([x+i*w*.5,y-h],[x+i*w*.5,y+h]);stroke(.7)}
    g.restore()
  }
  const both=fn=>{fn(LEFT,-1);fn(RIGHT,1)}
  const pulse=(t,f=1)=>.5+.5*Math.sin(t*f)
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

  // ---- the faces ---- t: clock, a: seconds since it began, s: gaze and blink
  const faces={
    calm(t,a,s){
      // The resting face is never quite the same: it shows how it is doing.
      const joy=s.joy||0,up=Math.max(0,Math.min(1,(joy-.25)/.6)),down=Math.max(0,Math.min(1,(-joy-.05)/.6))
      const tired=s.tired||0,cold=ease(((s.cold||0)-.5)*2),shake=Math.sin(t*43)*(.12*cold+.5*(s.tremble||0))
      const ex=s.x*3.4+shake,ey=EYE+s.y*2.2+tired*2.8,mx=30+s.x*2+shake,my=17.4+s.y*1.4
      both((x,k)=>{pill(x+ex,ey+cold*1.2,10.6-cold*.4,(20.5-tired*9-cold*6.5)*s.open);if(cold>.02)lid(x+ex,ey+cold*1.2,k,.33*cold,-2.7*cold);else if(down>.1)lid(x+ex,ey,k,.17+.2*down,3.6*down)})
      // The smile goes flat before the teeth start.
      if(cold>.62)teeth(mx,my+5,4.6,1.9*ease((cold-.62)*4+.25)+(s.tremble||0)*1.1*Math.abs(Math.sin(t*33)))
      else if(cold>.3){path([mx-3.8,my+4.6],[mx+3.8,my+4.6]);stroke(1.4)}
      else if(down>.35){path([mx-4,my+4.2],[mx+4,my+4.2-down*.6]);stroke(1.4)}
      else smile(mx,my-up*1.3,4.4+up*2.1,.15+down*.17,1.35+up*.4)
    },
    joy(t,a){
      const b=Math.abs(Math.sin(a*7))*1.2*Math.exp(-a*.5)
      both(x=>arch(x,13-b,6.6,4.6,WARM,3.4))
      laugh(30,18.5-b,5.2,4+pulse(a,14)*1.3)
    },
    stars(t,a){
      const grow=ease(a*4)
      both((x,k)=>star(x,13.4,(8.8+pulse(t,6)*1.6)*grow,Math.sin(t*2.6)*.22*k))
      smile(30,18.6,4.6,.1,1.5)
      for(const [x,y,p] of [[4,5,0],[56,6,2],[30,6,4]])star(x,y,1.1+pulse(t,5)*pulse(t*1.3+p,3)*2,0,WARM)
    },
    love(t,a){
      const beat=1+.14*Math.max(0,Math.sin(t*8))
      both(x=>heart(x,13.6,8*beat*ease(a*4)))
      smile(30,18,4.6,.1)
    },
    tears(t,a){
      both(x=>arch(x,11.5,6.8,4.2,WARM,3.4))
      laugh(30,16,5.6,5+pulse(t,17)*1.6)
      both((x,k)=>{
        for(let i=0;i<3;i++){
          const p=(t*1.25+i/3+(k>0?.16:0))%1
          g.globalAlpha=1-p*p
          pill(x+k*(6.4+p*2.4),15+p*15,2.4,4.2,BLUE)
        }
        g.globalAlpha=1
      })
    },
    wink(t,a,s){
      pill(LEFT,EYE,10.6,20.5)
      arch(RIGHT,14,6.8,3.6,WARM,3.4)
      g.beginPath();g.moveTo(25.4,19);g.quadraticCurveTo(30,24.4,35.4,18.4);stroke(1.4)
      if(a>.25){g.beginPath();g.ellipse(32.4,22.8,2,2.7,-.25,0,TAU);fill(RED)}
    },
    cool(t,a){
      const y=-16+ease(a*2.1)*27
      const lens=x=>{g.beginPath();g.moveTo(x-9.6,y-5);g.lineTo(x+9.6,y-5);g.lineTo(x+7.6,y+4.6);g.quadraticCurveTo(x+6.4,y+7,x+3.6,y+7);g.lineTo(x-3.6,y+7);g.quadraticCurveTo(x-6.4,y+7,x-7.6,y+4.6);g.closePath()}
      both(x=>{
        lens(x);fill(ORANGE)
        const sweep=((a*1.1)%2.6-.4)*24
        g.save();lens(x);g.clip();path([x-15+sweep,y+9],[x-6+sweep,y-7],[x-2+sweep,y-7],[x-11+sweep,y+9]);g.closePath();fill(WARM);g.restore()
      })
      path([5,y-5.6],[55,y-5.6]);stroke(1.9,ORANGE)
      if(a>.5){g.beginPath();g.moveTo(26,23);g.quadraticCurveTo(31.4,25.8,35.4,21.4);stroke(1.5)}
    },
    wow(t,a){
      const r=5.4+ease(a*6)*3.6
      both(x=>{g.beginPath();g.arc(x,13,r,0,TAU);stroke(2.7)
        g.beginPath();g.arc(x+Math.sin(t*3)*.8,13,2.1,0,TAU);fill()})
      g.beginPath();g.ellipse(30,21.6,2.7,3.5+pulse(t,9)*.5,0,0,TAU);stroke(1.7)
    },
    dizzy(t){
      both((x,k)=>{
        g.beginPath()
        for(let i=0;i<=54;i++){const q=i/54,r=q*8.6,n=q*TAU*2.15-t*7*k;g.lineTo(x+Math.cos(n)*r,13.4+Math.sin(n)*r)}
        stroke(1.9)
      })
      g.beginPath();for(let i=0;i<=16;i++)g.lineTo(24+i*.75,23+Math.sin(i*.8+t*6)*1.3);stroke(1.4)
    },
    cold(t){
      // Shoulders up, brows together, teeth going.
      const j=Math.sin(t*47)*.45
      both((x,k)=>{pill(x+j,15.6,10,13);lid(x+j,15.6,k,.34,-2.6)})
      teeth(30+j,23.6,6,2.5+1.1*Math.abs(Math.sin(t*33)))
      both((x,k)=>{for(let i=0;i<2;i++)pill(x+k*(4.4+i*2.4)+j,25.4,1.1,2.4,BLUE)})
    },
    brr(t){
      const j=Math.sin(t*47)*.5
      g.save();g.translate(j,Math.sin(t*39)*.25);faces.say(t,9,{},{text:'BRRR',color:'#bfe4ff'});g.restore()
    },
    sleepy(t,a){
      const breath=pulse(t,1.7)
      both(x=>{g.beginPath();g.moveTo(x-6.4,14);g.quadraticCurveTo(x,18+breath,x+6.4,14);stroke(2.5)})
      g.beginPath();g.ellipse(30,21.6,1.3+breath*1.1,1.1+breath*1.4,0,0,TAU);stroke(1.3)
      for(let i=0;i<3;i++){
        const p=(t*.36+i/3)%1,z=1.5+p*2.6,x=47+p*7+Math.sin(p*7)*1.3,y=13-p*12
        g.globalAlpha=Math.sin(p*Math.PI);path([x-z,y-z],[x+z,y-z],[x-z,y+z],[x+z,y+z]);stroke(1.1,BLUE);g.globalAlpha=1
      }
    },
    sad(t,a){
      both((x,k)=>{pill(x,15,10.4,16);lid(x,15,k,.36,-3.2)})
      g.beginPath();g.arc(30,26.4,4.2,1.18*Math.PI,1.82*Math.PI);stroke(1.4)
      const p=(a*.62)%1;if(a>.3){g.globalAlpha=1-p*p;pill(9,22+p*8,2.5,3.7,BLUE);g.globalAlpha=1}
    },
    grumpy(t,a){
      both((x,k)=>{pill(x,15,10.6,17);lid(x,15,k,.42,3.7)})
      path([25.4,23.4],[34.6,22.4]);stroke(1.6)
      if(a>.3)for(const n of [0,1,2,3]){const q=n*TAU/4;g.beginPath();g.arc(54+Math.cos(q)*2.3,5+Math.sin(q)*2.3,1.5,q+2.2,q+4.1);stroke(.9,RED)}
    },
    shy(t){
      const w=Math.sin(t*2.2)*1.4
      both(x=>pill(x-2+w,14.5,8.6,13))
      both((x,k)=>{for(let i=0;i<3;i++){path([x+k*3+i*2.3-3.2,25.6],[x+k*3+i*2.3-1.8,22.6]);stroke(1.15,BLUSH)}})
      g.beginPath();for(let i=0;i<=12;i++)g.lineTo(27+i*.5,20.4+Math.sin(i*1.05)*.9);stroke(1.3)
    },
    curious(t,a,s){
      pill(LEFT+s.x*3,EYE-1+s.y*2,12.4,23*s.open)
      pill(RIGHT+s.x*3,EYE+2+s.y*2,9.6,11*s.open)
      path([38.4,5.4],[50.6,3.2]);stroke(1.7)
      g.beginPath();g.ellipse(31+s.x*2,22,1.9,1.7,0,0,TAU);stroke(1.3)
    },
    think(t){
      both(x=>pill(x+2.4,10.6,9,13))
      for(let i=0;i<3;i++){const h=Math.max(0,Math.sin(t*5.4-i*.85));g.globalAlpha=.35+.65*h;pill(25+i*5,23.6-h*1.9,2.5,2.5,ORANGE)}
      g.globalAlpha=1
    },
    ouch(t){
      const j=Math.sin(t*38)*.4
      both((x,k)=>{path([x-k*-5+j,7.4],[x-k*5+j,14],[x-k*-5+j,20.6]);stroke(3)})
      g.beginPath();for(let i=0;i<=14;i++)g.lineTo(24.6+i*.8,23.4+Math.sin(i*1.25)*1.35);stroke(1.4)
    },
    proud(t,a){
      both(x=>{g.beginPath();g.moveTo(x-6.4,12.6);g.quadraticCurveTo(x,18.4,x+6.4,12.6);stroke(3)})
      g.beginPath();g.moveTo(24,20);g.quadraticCurveTo(30,26,36.4,19);stroke(1.5)
      star(55,6,1+pulse(t,5)*2.3,t*.6);star(6,8,1+pulse(t+2,4)*1.7,-t*.6)
    },
    // Being stroked: eyes closed, cheeks warm.
    bliss(t,a){
      const b=Math.sin(t*5.2)*.5
      both(x=>{g.beginPath();g.moveTo(x-6.2,12.4+b);g.quadraticCurveTo(x,18.8+b,x+6.2,12.4+b);stroke(3)})
      both((x,k)=>{g.globalAlpha=ease(a*2.5);for(let i=0;i<3;i++){path([x+k*3+i*2.3-3.2,23.4],[x+k*3+i*2.3-1.8,20.4]);stroke(1.15,BLUSH)}g.globalAlpha=1})
      g.beginPath();g.moveTo(25.6,20.6+b);g.quadraticCurveTo(27.8,24+b,30,21+b);g.quadraticCurveTo(32.2,24+b,34.4,20.6+b);stroke(1.4)
    },
    // Shaking the water off, eyes tight shut.
    soaked(t){
      const j=Math.sin(t*48)*1.3
      both((x,k)=>{path([x-k*-5+j,8.6],[x-k*4.6+j,14],[x-k*-5+j,19.4]);stroke(3)})
      g.beginPath();for(let i=0;i<=14;i++)g.lineTo(23.6+i*.92-j,23.6+Math.sin(i*1.25+t*30)*1.7);stroke(1.5)
    },
    // Knocked on: it looks at the place, where the glass still rings, then answers from
    // the inside. u and v say where, back when.
    knock(t,a,s,{u=0,v=0,back=[]}){
      const px=30+u*26,py=15+v*12.5,hit=Math.max(0,...back.map(x=>1-Math.abs(a-x)/.12))
      const wide=ease(a*9)
      both(x=>pill(x+u*4.6,EYE+v*3-1,10.6+wide*.8,(20.5+wide*1.4)*(1-.86*ease(hit*1.6))))
      const ring=(q,c)=>{if(q<0||q>.6)return;const k=1-(1-q/.6)**2;g.globalAlpha=1-q/.6;g.beginPath();g.arc(px,py,1.5+k*13,0,TAU);stroke(1.9-k,c);g.globalAlpha=1}
      ring(a,WARM);for(const x of back)ring(a-x,ORANGE)
      if(a>(back[0]??9)-.05)smile(30+u*2,17.4,4.6,.13,1.5)
      else{g.beginPath();g.ellipse(30+u*3,22.4,1.9,2.1,0,0,TAU);stroke(1.4)}
    },
    // Something tickles. Each breath goes in a little further.
    sniff(t,a){
      const n=ease((a-.12)*5)*.3+ease((a-.6)*5)*.3+ease((a-1.02)*5)*.4,j=n>.9?Math.sin(t*46)*.35:0
      both((x,k)=>{pill(x+j,EYE-n*2.4,10.6,20.5-n*11.5);lid(x+j,EYE-n*2.4,k,.1+n*.36,-3.4*n)})
      g.beginPath();g.ellipse(30+j,21.4-n*.6,1.5+n*2.2,1.2+n*2.9,0,0,TAU);stroke(1.5)
    },
    achoo(t,a){
      const j=Math.sin(t*50)*1.1*Math.exp(-a*5),k=ease(a*14),shut=ease((a-.2)*5)
      both((x,q)=>{path([x-q*-5+j,8.4],[x-q*4.8+j,13.6],[x-q*-5+j,18.8]);stroke(3)})
      g.beginPath();g.ellipse(30+j,22.6,(2+5.4*k)*(1-.55*shut),(1+4.6*k)*(1-.8*shut),0,0,TAU);fill()
      // Out it comes.
      for(let i=0;i<9;i++){
        const w=Math.PI*(.04+.92*i/8),q=Math.min(1,a*4.2+(i%3)*.07),r=6+q*17
        g.globalAlpha=(1-q)*.95;pill(30+Math.cos(w)*r*1.25,21+Math.sin(w)*r*.5-q*2,2.1,2.1,i%2?BLUE:WARM)
      }
      g.globalAlpha=1
    },
    // Afterwards. A drop runs down, and is sniffed up again.
    sniffle(t,a){
      const c=a%1.8,run=ease(c/1.05),up=ease((c-1.2)/.13),gone=ease((c-1.36)/.1)
      both((x,k)=>{pill(x,15.4,10.4,13-3*up*(1-gone));lid(x,15.4,k,.2+.12*up*(1-gone),-2.9)})
      both((x,k)=>{for(let i=0;i<3;i++){path([x+k*3+i*2.3-3.2,26],[x+k*3+i*2.3-1.8,23]);stroke(1.1,BLUSH)}})
      g.beginPath();for(let i=0;i<=12;i++)g.lineTo(26.4+i*.6,25+Math.sin(i*1.05)*.8);stroke(1.3)
      if(gone<1&&c>.08)pill(30,15.5+run*5.4*(1-up),1.5+run*.9,(1.8+run*2.6)*(1-up*.7),BLUE)
    },
    // Under the chin!
    giggle(t,a){
      const j=Math.sin(t*31)*.4
      both((x,k)=>{path([x+k*5,8.2+j],[x-k*4.6,13+j],[x+k*5,17.8+j]);stroke(3)})
      laugh(30+j,18.6,5.2,4.2+pulse(t,16)*1.5)
      both((x,k)=>{for(let i=0;i<3;i++){path([x+k*5+i*2.3-3.2,24.2],[x+k*5+i*2.3-1.8,21.2]);stroke(1.1,BLUSH)}})
    },
    // Round eyes that go after whatever it is looking at.
    follow(t,a,s){
      both(x=>{g.beginPath();g.arc(x+s.x*1.6,13.8+s.y*1,8.2,0,TAU);stroke(2.3)
        g.beginPath();g.arc(x+s.x*5.2,13.8+s.y*3.6,2.7,0,TAU);fill()})
      smile(30+s.x*2,18.8+s.y,3.2,.17,1.35)
    },
    // Something is sitting on the end of its antenna.
    cross(t,a){
      const k=ease(a*6)
      both((x,q)=>{g.beginPath();g.arc(x,13.6,8.2,0,TAU);stroke(2.3)
        g.beginPath();g.arc(x-q*3.7*k,13.6-2.7*k,2.7,0,TAU);fill()})
      g.beginPath();g.ellipse(30,23.6,1.7,1.7+pulse(t,5)*.3,0,0,TAU);stroke(1.4)
    },
    yawn(t,a,s){
      const k=ease(a/.75)*(1-ease((a-1.65)/.55))
      both(x=>{
        if(k<.62)pill(x,EYE,10.6,20.5*(1-k*1.35))
        else{g.beginPath();g.moveTo(x-6.2,12.2);g.quadraticCurveTo(x,8.6,x+6.2,12.2);stroke(2.8)}
      })
      if(k>.1){g.beginPath();g.ellipse(30,20.6,1.6+2.9*k,1.1+5*k,0,0,TAU);fill();g.save();g.clip();g.beginPath();g.ellipse(30,20.6+5*k,2.7*k,2.6*k,0,0,TAU);fill(RED);g.restore()}
      else smile(30,17.4,4.4,.15)
      if(a>1.15){g.globalAlpha=1-ease((a-2)/.4);pill(52.6,14+ease((a-1.15)/1)*7,2.1,3.4,BLUE);g.globalAlpha=1}
    },
    // Peekaboo. If it cannot see you, you are not there.
    hide(t,a){
      const k=ease(a*7)
      both((x,q)=>{const y=EYE+1.6+Math.sin(t*9+q)*.25;g.beginPath();g.moveTo(x-6,y-1.4*q*k);g.quadraticCurveTo(x,y+1.5,x+6,y+1.4*q*k);stroke(3)})
      smile(30,18.6,3.4+pulse(t,4)*.5,.17)
    },
    // Are you still there?
    peep(t,a,s){
      const k=ease(a*5)*(1-ease((a-1.25)*6))
      g.beginPath();g.moveTo(LEFT-6,EYE+3);g.quadraticCurveTo(LEFT,EYE+3.1,LEFT+6,EYE+.2);stroke(3)
      pill(RIGHT+s.x*2.5,EYE+1.4,10,2.4+9*k)
      smile(31,18.6,3.2,.2)
    },
    found(t,a){
      const k=1+.16*Math.exp(-a*8)*Math.cos(a*30)
      both(x=>pill(x,EYE-.8,12.4*k,22.5*k))
      laugh(30,18.8,4.9,4.5)
    },
    hic(t,a){
      const k=Math.exp(-a*7)
      both((x,q)=>{path([x+q*4.6,9.2],[x-q*4,13.6],[x+q*4.6,18]);stroke(2.9)})
      g.beginPath();g.ellipse(30,21.4-3*k,2.2+1.2*k,1.6+2.8*k,0,0,TAU);fill()
    },
    // Eyes shut, on the beat.
    groove(t,a,s,o){
      const p=o.phase?.()??t*2,side=Math.cos(p*Math.PI),down=Math.cos(p*TAU)
      both((x,q)=>arch(x+side*1.6,14.4+down*1.2-side*q*1.5,5.6,4.4,WARM,3))
      smile(30+side*1.6,17.6+down*.9,4.2,.13,1.5)
      for(let i=0;i<2;i++){
        const n=((p*.25+i*.5)%1+1)%1,x=i?53-n*2+Math.sin(n*8)*1.4:7+n*2+Math.sin(n*8)*1.4,y=25-n*21
        g.globalAlpha=Math.sin(n*Math.PI);g.beginPath();g.ellipse(x,y,1.6,1.2,-.3,0,TAU);fill(ORANGE);path([x+1.3,y],[x+1.3,y-5],[x+3.3,y-3.8]);stroke(1,ORANGE);g.globalAlpha=1
      }
    },
    // Singing, eyes shut. The mouth opens for every note.
    carol(t,a,s,o){
      const m=o.mouth?.()??.6,p=o.phase?.()??0,side=Math.cos(p*Math.PI)
      both((x,q)=>arch(x+side*1.4,13.4-m*.9-side*q*1.2,5.6,4,WARM,2.9))
      const x=30+side*1.4
      if(m>.12){
        const w=2.1+1.1*m,h=1.1+3.3*m
        g.beginPath();g.ellipse(x,20.6,w,h,0,0,TAU);fill()
        g.save();g.clip();g.beginPath();g.ellipse(x,20.6+h*.85,w*.85,h*.55,0,0,TAU);fill(RED);g.restore()
      }else smile(x,18,3.8,.16)
      both((x,q)=>{for(let i=0;i<2;i++){path([x+q*5+i*2.4-2.2,23],[x+q*5+i*2.4-.9,20.4]);stroke(1.1,BLUSH)}})
    },
    // Santa himself, on a snowy night.
    santa(t,a,s,o){
      const m=o.mouth?.()??.5,p=o.phase?.()??0,k=ease(a*4),SNOW='#eef4ff',SKIN='#ffb488',HAT='#ff2f28'
      for(let i=0;i<13;i++){
        const y=((i*.377+t*(.1+i%3*.035))%1)*33-1.5,x=(i*17.3+Math.sin(t*.9+i)*1.6+60)%60
        if(x>15&&x<45)continue
        g.globalAlpha=.55+.3*(i%2);g.beginPath();g.arc(x,y,.62+.18*(i%2),0,TAU);fill('#bcd8ff');g.globalAlpha=1
      }
      g.save();g.translate(30,15+(1-k)*26);g.rotate(Math.cos(p*Math.PI)*.07);g.translate(0,-Math.cos(p*TAU)*.6)
      // The beard is drawn first, then everything that lies on top of it.
      g.beginPath();for(const [x,y,r] of [[-8,1.5,3.6],[8,1.5,3.6],[-7.2,6,4.1],[7.2,6,4.1],[-3.8,9.8,4],[3.8,9.8,4],[0,11.6,3.5],[0,5,7]]){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}fill(SNOW)
      g.beginPath();g.roundRect(-7.6,-6.2,15.2,10.4,4.6);fill(SKIN)
      g.beginPath();g.moveTo(-8.6,-6);g.quadraticCurveTo(-7,-14.6,1.5,-14.6);g.quadraticCurveTo(10,-14.4,13,-6.4);g.quadraticCurveTo(9.6,-9.4,7.4,-9);g.lineTo(8.6,-6);g.closePath();fill(HAT)
      g.beginPath();g.arc(13,-5,2.3,0,TAU);fill(SNOW)
      g.beginPath();g.roundRect(-9.8,-7.9,19.6,3.7,1.8);fill(SNOW)
      // Cut out rather than painted: on a screen like this, dark is where nothing is lit.
      const cut=fn=>{g.save();g.globalCompositeOperation='destination-out';fn();g.restore()}
      const wink=a>1.5&&a<2.1
      cut(()=>{for(const q of [-1,1]){if(wink&&q>0){g.beginPath();g.moveTo(2.1,-.9);g.quadraticCurveTo(3.8,-2.5,5.5,-.9);stroke(1.3)}else{g.beginPath();g.ellipse(q*3.8,-1.4,1.15,1.6,0,0,TAU);fill()}}})
      cut(()=>{g.beginPath();g.ellipse(0,5.3+m*.9,2.3+m*.5,.5+2*m,0,0,TAU);fill()})
      if(m>.3){g.beginPath();g.ellipse(0,6.2+m*1.5,1.6,.9*m,0,0,TAU);fill(RED)}
      // The moustache, with a dark line around it so that it stands out from the beard.
      const lip=()=>{g.beginPath();g.moveTo(0,1.7);g.bezierCurveTo(3.4,.6,6.2,2.2,8.2,1.2);g.bezierCurveTo(7.4,5.2,2.6,5.4,0,3.6);g.bezierCurveTo(-2.6,5.4,-7.4,5.2,-8.2,1.2);g.bezierCurveTo(-6.2,2.2,-3.4,.6,0,1.7);g.closePath()}
      cut(()=>{lip();stroke(1.5)});lip();fill(SNOW)
      cut(()=>{g.beginPath();g.arc(0,1,2.3,0,TAU);fill()});g.beginPath();g.arc(0,.9,1.7,0,TAU);fill('#ff6a4d')
      g.restore()
    },
    // Would you like to play?
    pad(t,a,s){
      // An arcade machine with nobody at it: the controller, then the question, blinking.
      const turn=(a%3)/3
      if(turn>.5&&!s.still){
        // Someone who has played before is asked to do better.
        if(s.best>4){const late=turn>.72;faces.say(t,9,s,{text:late?s.best+'?':'BEAT',color:late?ORANGE:WARM});return}
        if((a*2.4)%1<.7)faces.say(t,9,s,{text:'PLAY?',color:(a%6)>3?ORANGE:WARM})
        return
      }
      const k=ease(a%3*4),bob=Math.sin(t*4)*.6
      g.save();g.translate(30,15.5+bob);g.scale(k,k)
      g.beginPath();g.moveTo(-13,-7);g.lineTo(13,-7);g.quadraticCurveTo(20,-7,21.4,3);g.quadraticCurveTo(22.4,10.4,17.6,10.4);g.quadraticCurveTo(14,10.4,10.6,5);g.lineTo(-10.6,5);g.quadraticCurveTo(-14,10.4,-17.6,10.4);g.quadraticCurveTo(-22.4,10.4,-21.4,3);g.quadraticCurveTo(-20,-7,-13,-7);g.closePath();stroke(1.9)
      path([-12.4,-3.6],[-12.4,2.4]);stroke(1.9);path([-15.4,-.6],[-9.4,-.6]);stroke(1.9)
      const hot=pulse(t,6)
      g.beginPath();g.arc(9.6,1.2,1.5+hot*.5,0,TAU);fill(ORANGE);g.beginPath();g.arc(14.4,-2.4,1.5+(1-hot)*.5,0,TAU);fill(RED)
      g.restore()
    },
    // Printing: its eyes go along each line, and so does the light underneath.
    print(t,a){
      const n=a/.12,k=Math.min(1,(n%1)/.62),x=(k-.5)*4.6
      both(q=>pill(q+x,EYE-2.6,10.6,9.4))
      const w=24*k;if(w>1.5)pill(18+w/2,21.4,w,2,ORANGE)
    },
    // Nothing but eyes, for the dark.
    eyes(t,a,s){both(x=>pill(x+s.x*5,EYE+s.y*2.4,10.6,20.5*s.open))},
    whistle(t){
      both(x=>pill(x+3.4,12.6,9.4,13.5))
      g.beginPath();g.arc(27,22,1.5+pulse(t,8)*.5,0,TAU);stroke(1.4)
      for(let i=0;i<2;i++){
        const p=(t*.5+i*.5)%1,x=32+p*18,y=22-p*6-Math.sin(p*9)*1.8
        g.globalAlpha=Math.sin(p*Math.PI);g.beginPath();g.ellipse(x,y,1.5,1.15,-.3,0,TAU);fill(ORANGE);path([x+1.2,y],[x+1.2,y-4.6],[x+3.2,y-3.5]);stroke(.95,ORANGE);g.globalAlpha=1
      }
    },
    // ---- signs ----
    say(t,a,s,o){
      const text=o.count===undefined?o.text:Math.round(o.count*ease(a/1.25))+(o.unit||'')
      const size=Math.min(25,72/Math.max(2,text.length)*(o.tight||1))
      g.font='700 '+size+'px "Helvetica Neue",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle'
      g.fillStyle=o.color||WARM;g.fillText(text,30,16,56)
    },
    draw(t,a,s,o){
      g.save();g.translate(30,15);const k=ease(a*5)*(o.size||24)/24;g.scale(k,k);g.translate(-12,-12)
      const p=new Path2D(o.d);g.lineWidth=o.weight||1.7;g.strokeStyle=o.color||WARM;g.stroke(p)
      if(o.solid){g.fillStyle=o.color||WARM;g.fill(p)}
      g.restore()
    }
  }

  let queue=[],name='calm',options={},began=0,until=Infinity,torn=0
  function begin(step,now){
    name=faces[step.face]?step.face:'calm'
    options=step
    began=now
    until=step.ms?now+step.ms:Infinity
  }
  return {
    material,
    names:Object.keys(faces),
    get busy(){return name!=='calm'},
    get name(){return name},
    // play({face:'joy',ms:1800}, {face:'wink',ms:900})
    play(...steps){queue=steps;begin(queue.shift(),performance.now())},
    tear(){torn=performance.now()+130},
    update(state,dt,fine){
      const now=performance.now()
      if(now>=until)begin(queue.shift()||{face:'calm'},now)
      const t=now/1000
      panel.clear()
      faces[name](state.still?.35:t,state.still?9:(now-began)/1000,state,options)
      panel.show(state.still?1:1-Math.exp(-dt*26),state.still?1:1-Math.exp(-dt*13),torn>now?y=>Math.round(Math.sin(y*12.9+Math.floor(now/40)*7.7)*7):null)
      material.uniforms.fine.value=fine
    }
  }
}
