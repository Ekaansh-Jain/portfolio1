// The robot when it has fallen into the television: a small one made of lights, that
// hops about on top of whatever project is on. It comes to the pointer if there is one.
import {miniature} from './game.js'
export const WIDE=160,TALL=90
const FLOOR=TALL-9,SIZE=1.3
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

export function createVisitor(){
  const canvas=document.createElement('canvas')
  canvas.width=WIDE;canvas.height=TALL
  const g=canvas.getContext('2d')
  const me={x:80,y:0,vx:0,vy:0,v:0,squash:0,here:false,since:0,wait:0,goal:80,mood:'wow',until:0,mark:'',marked:-9,landed:0}
  let clock=0,seen=-9,look=80
  const say=(mark,mood,ms)=>{me.mark=mark;me.marked=clock;me.mood=mood;me.until=clock+ms/1000}
  function jump(high){
    const reach=clamp(me.goal-me.x,-26,26)
    me.vy=-(high||34+Math.abs(reach)*.55)
    me.vx=reach/(2*-me.vy/150)
    me.squash=-.5
  }
  function heart(x,y,s){
    g.beginPath();g.moveTo(x,y+s)
    g.bezierCurveTo(x-s*1.65,y-s*.1,x-s*.95,y-s*1.25,x,y-s*.42)
    g.bezierCurveTo(x+s*.95,y-s*1.25,x+s*1.65,y-s*.1,x,y+s);g.fillStyle='#ff4a3d';g.fill()
  }
  function draw(){
    g.clearRect(0,0,WIDE,TALL)
    if(!me.here)return
    // A dark edge, so that it can be told from a light picture.
    const high=clamp((FLOOR-me.y)/40)
    g.fillStyle='rgba(8,8,9,'+(.5-.3*high)+')';g.beginPath();g.ellipse(me.x,FLOOR+7.6,13-4*high,1.7,0,0,7);g.fill()
    g.save();g.translate(me.x,me.y);g.scale(SIZE,SIZE)
    const s=me.squash*.16
    g.save();g.translate(0,4.6);g.scale(1+s,1-s);g.translate(0,-4.6)
    g.lineJoin=g.lineCap='round';g.strokeStyle='#0b0b0c';g.lineWidth=3
    g.beginPath();g.roundRect(-9.2,-2.3,18.4,4.8,1.6);g.stroke();g.beginPath();g.roundRect(-7.8,-5.4,15.6,10.8,4);g.stroke();g.beginPath();g.moveTo(0,-5);g.lineTo(0,-8.8);g.stroke()
    g.fillStyle='#0b0b0c';g.beginPath();g.roundRect(-7.8,-5.4,15.6,10.8,4);g.fill()
    g.restore()
    miniature(g,{x:0,y:0,v:me.v,squash:me.squash,mood:clock<me.until?me.mood:'calm',look:clamp((look-me.x)/40,-1,1)},clock)
    g.restore()
    const age=clock-me.marked
    if(me.mark&&age<1.5){
      const up=me.y-19-6*(1-Math.exp(-age*5)),k=clamp(age*9)*clamp((1.5-age)*4)
      g.globalAlpha=k
      if(me.mark==='heart')heart(me.x,up+1,4.2)
      else{
        g.font='700 14px "Helvetica Neue",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle'
        g.lineWidth=3;g.strokeStyle='#0b0b0c';g.strokeText(me.mark,me.x,up);g.fillStyle='#ffc53a';g.fillText(me.mark,me.x,up)
      }
      g.globalAlpha=1
    }
  }
  return {
    canvas,
    get here(){return me.here},
    get u(){return me.x/WIDE},get v(){return me.y/TALL},
    enter(u,v){
      Object.assign(me,{here:true,x:clamp(u*WIDE,14,WIDE-14),y:clamp(v*TALL,12,FLOOR-2),vx:0,vy:-12,v:0,squash:.4,since:clock,wait:.9})
      me.goal=me.x;seen=-9;say('!','wow',1300)
    },
    leave(){me.here=false},
    // The channel has changed under its feet.
    startle(){if(me.here){me.goal=me.x;if(me.y>FLOOR-1)jump(52);say('?','wow',900)}},
    // Where the pointer is over the picture, or nothing.
    call(u){if(u!==null){seen=clock;look=u*WIDE}},
    update(dt){
      clock+=dt
      if(!me.here)return false
      const down=me.y>=FLOOR-.01&&me.vy>=0,called=clock-seen<1.2
      if(down){
        me.wait-=dt
        if(called)me.goal=clamp(look,15,WIDE-15)
        const off=me.goal-me.x
        if(me.wait<=0){
          if(Math.abs(off)>7){jump();me.wait=.09}
          else if(called){
            // It has caught up with you.
            if(clock-me.marked>4){say('heart','glad',1500);jump(44)}
            me.wait=.8
          }else{me.goal=16+Math.random()*(WIDE-32);look=me.goal;me.wait=.7+Math.random()*1.5}
        }
      }else{
        me.vy+=150*dt;me.x+=me.vx*dt;me.y+=me.vy*dt
        if(me.y>=FLOOR){me.squash=clamp(me.vy/60,.3,1);me.y=FLOOR;me.vy=0;me.vx=0}
      }
      me.x=clamp(me.x,14,WIDE-14)
      me.v+=(me.vx*1.5-me.v)*(1-Math.exp(-dt*14))
      me.squash*=Math.exp(-dt*9)
      if(!called)look+=(me.goal-look)*Math.min(1,dt*4)
      draw()
      return true
    },
    clear(){me.here=false;draw()}
  }
}
