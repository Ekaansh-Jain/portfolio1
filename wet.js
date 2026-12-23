// Water on the robot. Beads of three sizes sit where they landed, rounder below than
// above, some gather and run down in stops and starts, and a film pours off it when it
// has just come up. Worked out per pixel from the place on the shell, so there is
// nothing to simulate, and nothing at all is done while it is dry.
import * as T from './vendor/three.module.min.js'

export const NOISE=`
  const mat3 TURN=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
  float hash1(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  // Value and slope.
  vec4 rough(vec3 x){
    vec3 i=floor(x),w=fract(x),u=w*w*(3.-2.*w),du=6.*w*(1.-w);
    float a=hash1(i),b=hash1(i+vec3(1,0,0)),c=hash1(i+vec3(0,1,0)),d=hash1(i+vec3(1,1,0)),e=hash1(i+vec3(0,0,1)),f=hash1(i+vec3(1,0,1)),g=hash1(i+vec3(0,1,1)),h=hash1(i+vec3(1,1,1));
    float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
    return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
      du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));
  }`

// Everything returns which way the water leans (xyz) and how much of it is there (w).
// light: brighter where a drop gathers the light, darker at its edge and underneath it.
export const WATER=`
  uniform float wet,film,clock;uniform sampler2D wiped;float glint=0.,here=1.;
  vec4 bead(vec3 p,vec3 n,vec3 down,float scale,float share,float fine,float seed,inout float light){
    vec3 q=p*scale+seed,c=floor(q),v=q-c;
    float a=hash1(c+.5),b=hash1(c+9.5),e=hash1(c+19.5),g=hash1(c+29.5);
    float grow=smoothstep(g,g+.2,wet*here*share*1.2)*smoothstep(.62,.3,fine*scale);
    if(grow<=0.)return vec4(0.);
    float r=mix(.13,.345,a*a)*grow,m=min(.5,r*1.45);
    v-=mix(vec3(m),vec3(1.-m),vec3(b,e,fract(a*7.3+e*3.1)));
    float h=dot(v,n),R=r*r-h*h;
    if(R<.0006)return vec4(0.);
    R=sqrt(R);v-=n*h;
    float s=dot(v,down);
    v+=down*s*(s<0.?-.2:.12);v/=R;
    float d=length(v)*(1.+.15*dot(v/max(1.,length(v)),vec3(b,e,a)-.5)),low=dot(v,down),soft=clamp(fine*scale/R*1.4,.05,.6);
    float k=1.-smoothstep(1.-soft,1.,d);
    // The smallest would only be dark specks, so they are little more than a gleam.
    float speck=mix(1.,.12,smoothstep(.1,.34,fine*scale/R));
    light+=speck*(k*(mix(-.24,.62,smoothstep(-.7,.9,low))-.34*smoothstep(.74,1.,d)*(1.-.6*max(0.,low)))-(1.-k)*smoothstep(1.4,1.,d)*max(0.,low)*.32);
    glint=mix(glint,smoothstep(.3,.1,length(v+down*.42)),k)*(1.-smoothstep(.2,.6,fine*scale/R)*.5);
    return vec4(v*mix(.85,2.1,d*d)*k*(.4+.6*speck),k);
  }
  vec4 trail(vec3 p,vec3 n,float scale,float fine,float seed,inout float light){
    float side=abs(n.z)-abs(n.x),u=side>0.?p.x:p.z,steep=length(n.xz);
    float there=smoothstep(.02,.14,abs(side))*smoothstep(.3,.6,steep);
    if(there<=0.)return vec4(0.);
    float q=u*scale+seed+sin(p.y*5.7+seed*3.)*.1+sin(p.y*13.+seed)*.035,c=floor(q),v=q-c;
    vec3 own=vec3(c,seed,side>0.?sign(n.z):3.+sign(n.x));
    float id=hash1(own+.5),every=mix(6.,13.,id),turn=clock/every+id*17.,go=floor(turn),age=(turn-go)*every;
    float a=hash1(own+go*3.+7.5),b=hash1(own+go*5.+3.5),e=hash1(own+go*7.+11.5);
    if(e>wet*here*.62)return vec4(0.);
    float R=mix(.13,.25,a);
    v=(v-mix(R,1.-R,b))/R;
    // It clings, gives way, and clings again.
    float head=1.02-age*.34-.032*sin(age*4.6+a*9.)-.012*sin(age*10.7),y=(p.y-head)*scale/R;
    if(y<-1.)return vec4(0.);
    float thin=.5*exp(-y*.035)*smoothstep(34.,8.,y),wide=y<0.?sqrt(max(0.,1.-y*y)):mix(1.,thin,smoothstep(0.,2.6,y));
    float d=abs(v)/max(wide,.02),soft=clamp(fine*scale/(R*max(wide,.12))*1.4,.06,.7),bulk=smoothstep(3.,0.,y);
    float k=(1.-smoothstep(1.-soft,1.,d))*there*smoothstep(every,every-1.4,age);
    light+=k*(mix(.12,mix(.7,-.3,smoothstep(-.9,.9,y)),bulk)-.4*smoothstep(.6,1.,d));
    vec3 across=side>0.?vec3(1.,0.,0.):vec3(0.,0.,1.);
    return vec4((across*sign(v)*d*mix(.8,1.7,bulk)+vec3(0.,clamp(y,-1.,1.)*1.3*bulk,0.))*k,k);
  }
  vec4 water(vec3 p,vec3 n,float fine,out float light){
    light=0.;here=1.-texture2D(wiped,vec2(p.x+2.,p.y+1.7)/vec2(4.,3.4)).r*step(-.4,p.z);
    if(here<.01)return vec4(0.);
    vec3 down=vec3(0.,-1.,0.)+n*n.y;down/=max(length(down),.05);
    float l1=0.,l2=0.,l3=0.,l4=0.;
    vec4 small=bead(TURN*TURN*p,TURN*TURN*n,TURN*TURN*down,18.,.72,fine,5.,l1);small.xyz=small.xyz*TURN*TURN;
    vec4 middle=bead(TURN*p,TURN*n,TURN*down,8.2,.72,fine,3.,l2);middle.xyz=middle.xyz*TURN;
    vec4 large=bead(p,n,down,4.3,.5,fine,9.,l3);
    vec4 run=trail(p,n,7.5,fine,4.,l4);
    vec4 all=mix(small,middle,middle.w);all=mix(all,large,large.w);all=mix(all,run,run.w);
    light=mix(l1,l2,min(1.,middle.w+step(l2,-.001)));light=mix(light,l3,min(1.,large.w+step(l3,-.001)));light=mix(light,l4,run.w);
    if(film*here>.01){
      vec3 flow=rough(vec3(p.x*5.,p.y*1.3+clock*3.2,p.z*5.)).yzw*vec3(1.,.3,1.)+rough(vec3(p.x*13.,p.y*2.6+clock*5.4,p.z*13.)).yzw*vec3(1.,.25,1.)*.5;
      all.xyz-=(flow-n*dot(flow,n))*.3*film*here;
    }
    return all;
  }`

// Where a towel has been, seen from the front.
const CELLS=96
export function createWet(){
  const been=new Float32Array(CELLS*CELLS),bytes=new Uint8Array(CELLS*CELLS),wiped=new T.DataTexture(bytes,CELLS,CELLS,T.RedFormat)
  wiped.minFilter=wiped.magFilter=T.LinearFilter;wiped.unpackAlignment=1;wiped.needsUpdate=true
  let marks=false,changed=false
  // Only the front of it counts.
  const front=[];for(let j=0;j<CELLS;j++)for(let i=0;i<CELLS;i++){const x=(i+.5)/CELLS*4-2,y=(j+.5)/CELLS*3.4-1.7;if((Math.abs(x)/1.42)**3.9+(Math.abs(y)/1.02)**3.9<1)front.push(j*CELLS+i)}
  const shared={wiped:{value:wiped},film:{value:0},clock:{value:0},posed:{value:new T.Matrix4()}}
  // The glass clears as it comes close enough to be read.
  const shell={wet:{value:0},...shared},glass={wet:{value:0},...shared}
  let damp=0,film=0,under=false
  return {
    shell,glass,
    get amount(){return damp},
    get afloat(){return under},
    pour(){film=.8},
    // Takes some of the water away at a place, and says how much there was to take.
    wipe(x,y,k){
      const a=(x+2)/4*CELLS-.5,b=(y+1.7)/3.4*CELLS-.5;let took=0
      if(k<.004)return 0
      for(let j=Math.floor(b)-1;j<=b+2;j++)for(let i=Math.floor(a)-1;i<=a+2;i++){
        if(i<0||j<0||i>=CELLS||j>=CELLS)continue
        const d=Math.hypot(i-a,j-b),n=j*CELLS+i,add=(1-been[n])*k*Math.max(0,1-d/2.4)
        been[n]+=add;took+=add
      }
      if(took){marks=changed=true}
      return took*damp
    },
    dried(){let sum=0;for(const n of front)sum+=been[n]>.55?1:been[n];return sum/front.length},
    // afloat: it is in the river. shake: how hard it is shaking itself. thaw: how much
    // water the snow on it is giving off.
    update(dt,t,{afloat,shake,close,still,thaw=0,drying=null},matrix){
      if(marks&&drying===null&&(afloat||damp<.01)){
        // Back in the river, or dry all over: start again.
        marks=false
        for(let i=0;i<been.length;i++){been[i]*=Math.exp(-dt*5);if(been[i]>.01)marks=true;else been[i]=0}
        changed=true
      }
      if(changed){changed=false;for(let i=0;i<been.length;i++)bytes[i]=been[i]*255;wiped.needsUpdate=true}
      if(still){damp=Number(afloat);film=0}
      else{
        if(afloat&&!under)film=1
        damp=drying!==null&&!afloat?drying===1?Math.max(0,damp-dt*1.5):Math.min(damp,1-.3*drying):afloat?damp+(1-damp)*(1-Math.exp(-dt*7)):shake?Math.max(.36,damp-dt*.6*shake):thaw>damp?damp+(thaw-damp)*(1-Math.exp(-dt*.45)):Math.max(0,damp-dt/24)
        film*=Math.exp(-dt*(shake?4:1.05));if(film<.012)film=0
      }
      under=afloat
      shell.wet.value=damp;glass.wet.value=damp*(1-Math.min(1,close*1.3))
      shared.film.value=film;shared.clock.value=still?7:t%3600
      shared.posed.value.copy(matrix)
    }
  }
}
