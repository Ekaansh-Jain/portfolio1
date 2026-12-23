// A small game on the robot's own screen: a smaller robot catches hearts and keeps out
// of the rain. It goes wherever the pointer, the finger or the arrow keys go.
import {createPanel} from './panel.js'
import {play} from './sound.js'
const COLS=66,ROWS=45,FINE=4,FLOOR=ROWS-5
const WARM='#fff1d0',ORANGE='#ff6a24',RED='#ff4a3d',BLUE='#6cc4ff',GOLD='#ffc53a'
const TAU=Math.PI*2
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const soft=x=>{x=clamp(x);return x*x*(3-2*x)}
const DIGITS=['6999996','2622227','691248F','6916196','26AAF22','F8E1196','688E996','F112244','6996996','6997116']
export const PANE=[2.5,1.705]

// The robot in lights, about eighteen of them wide.
export function miniature(g,{x,y,v,squash,mood,look=0},t){
  const s=squash*.16,fill=c=>{g.fillStyle=c;g.fill()}
  g.save();g.translate(x,y+4.6);g.rotate(clamp(v*.0065,-.24,.24));g.scale(1+s,1-s);g.translate(0,-4.6)
  g.lineCap=g.lineJoin='round'
  g.strokeStyle=ORANGE;g.lineWidth=1.1;g.beginPath();g.moveTo(0,-5);g.lineTo(-v*.012,-8);g.stroke()
  g.beginPath();g.arc(-v*.015,-8.8,1.5,0,TAU);fill(RED)
  g.beginPath();g.roundRect(-9.2,-2.3,18.4,4.8,1.6);fill('#b8410f')
  g.beginPath();g.roundRect(-7.8,-5.4,15.6,10.8,4);fill(ORANGE)
  g.globalCompositeOperation='destination-out';g.beginPath();g.roundRect(-5.9,-3.6,11.8,7.2,2.5);fill('#000')
  g.globalCompositeOperation='destination-over';g.beginPath();g.roundRect(-5.9,-3.6,11.8,7.2,2.5);fill('#050505');g.globalCompositeOperation='source-over'
  g.lineWidth=1.1;g.strokeStyle=g.fillStyle=WARM
  for(const x of [-2.6,2.6]){
    g.beginPath()
    if(mood==='hurt'){g.moveTo(x-1.1,-1.5);g.lineTo(x+1.1,1.1);g.moveTo(x+1.1,-1.5);g.lineTo(x-1.1,1.1);g.stroke()}
    else if(mood==='glad'){g.arc(x,.9,1.5,Math.PI*1.08,Math.PI*1.92);g.stroke()}
    else if(mood==='wow'){g.arc(x,-.1,1.7,0,TAU);g.stroke()}
    else{g.roundRect(x-.95+look*.8,-2.1,1.9,Math.sin(t*1.7)>.985?.8:4,.9);g.fill()}
  }
  g.restore()
}

export function createGame({note,quit}){
  const panel=createPanel(COLS,ROWS,FINE,1),{g,material}=panel
  let mode='off',clock=0,wait=0,score=0,best=0,lives=3,streak=0,lastX=33
  let things=[],bits=[],aim=COLS/2,key=0,ended=0
  try{best=+localStorage.getItem('best')||0}catch{}
  const me={x:COLS/2,y:-12,vy:0,v:0,hop:0,hurt:-9,glad:-9,squash:0}
  const game={
    material,open:false,light:0,lean:0,bump:0,jolt:0,
    get mode(){return mode},
    get best(){return best},
    enter(){if(game.open)return;game.open=true;mode='wait';document.body.classList.add('playing');note.textContent='Catch the hearts, dodge the rain.'},
    leave(){if(!game.open)return;game.open=false;mode='off';document.body.classList.remove('playing');key=0},
    // Where the pointer is, as a share of the screen's width from its middle.
    point(u){if(!key)aim=COLS/2+u*COLS},
    press(){if(mode==='over'&&performance.now()-ended>650)begin()},
    update
  }
  function begin(){
    mode='play';clock=0;wait=.75;score=0;lives=3;streak=0;things=[];bits=[]
    Object.assign(me,{y:-10,vy:0,hurt:-9,glad:-9})
    note.textContent='Catch the hearts, dodge the rain.'
    play('ready')
  }
  function finish(){
    mode='over';ended=performance.now();things=[]
    const record=score>best
    if(record){best=score;try{localStorage.setItem('best',best)}catch{}}
    const again=matchMedia('(hover:hover)').matches?'Click':'Tap'
    note.textContent=(record?'You caught '+score+', your best yet. ':'You caught '+score+'. Your best is '+best+'. ')+again+' to play again.'
    setTimeout(play,320,record&&score>4?'best':'over')
    game.jolt=1
  }
  const burst=(x,y,color,n)=>{for(let i=0;i<n;i++){const a=i/n*TAU+Math.random()*.5,v=9+Math.random()*13;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-7,age:0,color})}}
  function spawn(){
    const roll=Math.random(),rain=.24+Math.min(.3,clock*.0085)
    const kind=clock<2?'heart':roll<rain?'rain':roll>.93?'star':'heart'
    // Never so far from the last one that it could not be reached.
    const reach=kind==='rain'?60:30
    let x=clamp(lastX+(Math.random()*2-1)*reach,9,COLS-9)
    if(kind==='rain'&&Math.random()<.4)x=clamp(me.x+(Math.random()*2-1)*9,8,COLS-8)
    if(kind!=='rain')lastX=x
    things.push({kind,x,y:-4,v:(13.5+Math.min(22,clock*.5))*(kind==='rain'?1.16:kind==='star'?1.3:1),p:Math.random()*TAU})
    wait=Math.max(.33,.92-clock*.0135)*(.8+Math.random()*.4)
  }
  function advance(dt){
    clock+=dt;wait-=dt
    if(key)aim=clamp(aim+key*62*dt,8,COLS-8)
    if(wait<=0)spawn()
    for(const o of things){
      o.y+=o.v*dt
      if(o.kind==='heart')o.x+=Math.cos(clock*2.4+o.p)*2.2*dt
      const near=Math.abs(o.x-me.x),level=o.y>me.y-6.5&&o.y<me.y+4
      if(level&&near<(o.kind==='rain'?6.4:9.4)){
        o.gone=true
        if(o.kind==='rain'){
          lives--;streak=0;me.hurt=clock;game.jolt=1;me.squash=.6
          burst(o.x,o.y,BLUE,7);play('zap')
          if(!lives)return finish()
        }else{
          const gain=o.kind==='star'?5:1
          score+=gain;me.glad=clock;me.squash=1;game.bump=1
          burst(o.x,o.y,o.kind==='star'?GOLD:RED,o.kind==='star'?10:5)
          if(gain>1)play('star');else play('catch',streak)
          streak++
        }
      }else if(o.y>FLOOR+3.5){
        o.gone=true
        if(o.kind==='rain')burst(o.x,FLOOR+3,BLUE,3)
        else streak=0
      }
    }
    things=things.filter(o=>!o.gone)
  }
  // ---- drawing, in lights ----
  const fill=c=>{g.fillStyle=c;g.fill()}
  function heart(x,y,s){
    g.beginPath();g.moveTo(x,y+s)
    g.bezierCurveTo(x-s*1.65,y-s*.1,x-s*.95,y-s*1.25,x,y-s*.42)
    g.bezierCurveTo(x+s*.95,y-s*1.25,x+s*1.65,y-s*.1,x,y+s);fill(RED)
  }
  function star(x,y,r,turn){
    g.beginPath()
    for(let i=0;i<10;i++){const q=i%2?r*.48:r,a=i*Math.PI/5-Math.PI/2+turn;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}
    g.closePath();fill(GOLD)
  }
  const drop=(x,y)=>{g.beginPath();g.moveTo(x,y-3.6);g.bezierCurveTo(x+.6,y-1.6,x+1.9,y-.4,x+1.9,y+1);g.arc(x,y+1,1.9,0,Math.PI);g.bezierCurveTo(x-1.9,y-.4,x-.6,y-1.6,x,y-3.6);fill(BLUE)}
  function number(n,x,y,k,color){
    g.fillStyle=color
    for(const ch of String(n)){
      ;[...DIGITS[+ch]].forEach((row,j)=>{const bits=parseInt(row,16);for(let i=0;i<4;i++)if(bits&8>>i)g.fillRect(x+i*k,y+j*k,k,k)})
      x+=5*k
    }
  }
  function robot(t){
    const hurt=mode==='over'||clock-me.hurt<.75
    miniature(g,{x:me.x+(hurt&&mode==='play'?Math.sin(t*60)*.7:0),y:me.y,v:me.v,squash:me.squash,mood:hurt?'hurt':clock-me.glad<.42?'glad':'calm',look:clamp(me.v*.017,-1,1)},t)
  }
  function draw(t){
    panel.clear()
    const over=mode==='over'
    if(over){
      const k=soft((performance.now()-ended)/420),size=3,w=(String(score).length*5-1)*size
      g.globalAlpha=k;number(score,Math.round((COLS-w)/2),Math.round(4-(1-k)*4),size,WARM);g.globalAlpha=1
    }else if(mode==='play'){
      number(score,8,6,1,WARM)
      // Its battery: one bar for every time it can still get wet.
      g.strokeStyle='#8d8676';g.lineWidth=1;g.strokeRect(45.5,6.5,12,6);g.fillStyle='#8d8676';g.fillRect(58,8.5,1,2)
      const low=lives===1&&Math.sin(t*9)>0
      g.fillStyle=lives>1?ORANGE:RED
      for(let i=0;i<lives;i++)if(!low||i)g.fillRect(47+i*3.34,8,2.6,3)
    }
    for(const o of things){
      // Under the score and the battery they only come into view once they are past them.
      g.globalAlpha=o.x<24||o.x>42?soft((o.y-13.5)/3.5):1
      o.kind==='rain'?drop(o.x,o.y):o.kind==='star'?star(o.x,o.y,4.1+Math.sin(t*9)*.4,Math.sin(t*3)*.3):heart(o.x,o.y,3.1+Math.sin(t*7+o.p)*.22)
    }
    for(const b of bits){g.globalAlpha=1-b.age/.55;g.beginPath();g.arc(b.x,b.y,1.05*(1-b.age/.8),0,TAU);fill(b.color)}
    g.globalAlpha=1
    if(mode!=='off'&&mode!=='wait')robot(t)
  }
  // near: how close the robot has come. The screen changes over once it has arrived.
  function update(dt,near){
    const on=game.open&&near>.93
    game.light=clamp(game.light+(on?dt/.3:-dt/.16))
    if(mode==='wait'&&game.light===1)begin()
    if(!game.light&&!game.open){game.lean=game.bump=game.jolt=0;return}
    const was=me.x,left=9.5,right=COLS-9.5
    if(mode==='play')advance(dt)
    if(mode==='over')aim=COLS/2
    me.x+=(clamp(aim,left,right)-me.x)*(1-Math.exp(-dt*(mode==='over'?5:21)))
    me.v+=((me.x-was)/dt-me.v)*(1-Math.exp(-dt*18))
    // It drops in from above.
    if(mode==='play'||mode==='over'){me.vy+=150*dt;me.y+=me.vy*dt;if(me.y>FLOOR-4){if(me.vy>18)me.squash=1;me.y=FLOOR-4;me.vy=0}}
    me.squash*=Math.exp(-dt*9)
    for(const b of bits){b.age+=dt;b.vy+=42*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}
    bits=bits.filter(b=>b.age<.55)
    game.lean+=((mode==='play'?(me.x/COLS-.5)*2:0)-game.lean)*(1-Math.exp(-dt*8))
    game.bump*=Math.exp(-dt*11);game.jolt*=Math.exp(-dt*5)
    draw(performance.now()/1000)
    panel.show(1-Math.exp(-dt*46),1-Math.exp(-dt*24))
    material.uniforms.power.value=soft(game.light)
  }
  const arrows={ArrowLeft:-1,ArrowRight:1,a:-1,d:1}
  addEventListener('keydown',e=>{
    if(!game.open)return
    if(e.key==='Escape')return quit()
    if(arrows[e.key]){key=arrows[e.key];e.preventDefault()}
    else if(mode==='over'&&(e.key===' '||e.key==='Enter')&&!e.target.closest?.('.arcade button')){e.preventDefault();game.press()}
    else if(['ArrowUp','ArrowDown',' '].includes(e.key)&&!e.target.closest?.('.arcade button'))e.preventDefault()
  })
  addEventListener('keyup',e=>{if(arrows[e.key]===key)key=0})
  return game
}
