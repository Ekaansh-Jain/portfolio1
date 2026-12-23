// A panel of lights behind the robot's glass. Whatever is drawn on it, in units of one
// light, is averaged down to a value per light, and each light fades towards its new
// value. The face uses one and so does the game.
import * as T from './vendor/three.module.min.js'
import {NOISE,WATER} from './wet.js'

export function createPanel(COLS,ROWS,FINE,rounded=0,wet){
  const canvas=document.createElement('canvas')
  canvas.width=COLS*FINE;canvas.height=ROWS*FINE
  const g=canvas.getContext('2d',{willReadFrequently:true})
  const level=new Float32Array(COLS*ROWS*3)
  const pixels=new Uint8Array(COLS*ROWS*4).fill(255)
  const map=new T.DataTexture(pixels,COLS,ROWS)
  map.minFilter=map.magFilter=T.LinearFilter
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{map:{value:map},fine:{value:1},power:{value:1},...wet},
    vertexShader:'varying vec2 v;varying vec3 on;void main(){v=uv;on=position+vec3(0.,.02,-.005);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`${wet?'#define WET\n'+NOISE+WATER:''}
      uniform sampler2D map;uniform float fine,power;varying vec2 v;varying vec3 on;
      const vec2 N=vec2(${COLS}.,${ROWS}.);
      vec3 led(vec2 p){return texture2D(map,vec2(p.x,N.y-p.y)/N).rgb;}
      void main(){
        vec2 p=v*N;float sharp=max(fwidth(p.x),.02)*.8,shine=1.;
        #ifdef WET
          // A drop on the glass is a lens in front of the lights.
          if(wet>.002){
            float light;vec3 n=normalize(cross(dFdx(on),dFdy(on)));
            vec4 drop=water(on,n,length(fwidth(on))*.6,light);
            p-=drop.xy*vec2(.62,.62)*(1.+drop.w*.5);shine=1.+light*.55*step(.01,drop.w);
          }
        #endif
        vec2 c=floor(p)+.5;
        vec3 own=led(c);
        float lum=max(own.r,max(own.g,own.b));
        float aa=sharp,d=length(p-c);
        float lit=1.-smoothstep(-aa,aa,d-mix(.27,.45,lum));
        float unlit=1.-smoothstep(-aa,aa,d-.2);
        vec3 halo=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*.7854;vec2 o=vec2(cos(a),sin(a));
          halo+=led(p+o*1.3)*.6+led(p+o*2.9)*.4;
        }
        halo/=8.;
        vec3 col=mix(led(p),own*lit*1.06+unlit*(1.-lum)*vec3(.05,.053,.06),fine);
        col+=halo*vec3(.34,.25,.17);
        vec2 e=min(v,1.-v)*N,r=abs(v*2.-1.);
        float edge=${rounded?'smoothstep(1.,.86,pow(r.x,4.3)+pow(r.y,4.3))':'smoothstep(0.,1.2,min(e.x,e.y))'};
        gl_FragColor=vec4(col*power*edge*shine,1.);
      }`
  })
  return {
    g,material,
    clear(){
      g.setTransform(FINE,0,0,FINE,0,0)
      g.globalAlpha=1;g.globalCompositeOperation='source-over'
      g.clearRect(0,0,COLS,ROWS)
      g.lineCap=g.lineJoin='round'
    },
    // up and down: how much of the way each light goes this frame. slip: moves a row sideways.
    show(up,down,slip){
      const data=g.getImageData(0,0,COLS*FINE,ROWS*FINE).data
      for(let y=0;y<ROWS;y++){
        const s=slip?slip(y):0
        for(let x=0;x<COLS;x++){
          const from=Math.max(0,Math.min(COLS-1,x+s))
          let r=0,gr=0,b=0
          for(let j=0;j<FINE;j++)for(let i=0;i<FINE;i++){
            const k=((y*FINE+j)*COLS*FINE+from*FINE+i)*4,al=data[k+3]
            r+=data[k]*al;gr+=data[k+1]*al;b+=data[k+2]*al
          }
          const n=y*COLS+x,div=FINE*FINE*255
          for(let c=0;c<3;c++){
            const want=(c?c===1?gr:b:r)/div,k=n*3+c
            level[k]+=(want-level[k])*(want>level[k]?up:down)
            pixels[n*4+c]=level[k]
          }
        }
      }
      map.needsUpdate=true
    }
  }
}
