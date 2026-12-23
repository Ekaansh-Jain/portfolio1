// Where the robot meets the river. What has just been drawn is taken up again and laid
// back down with a water line that follows its round belly: the water climbs a little up
// the shell, a short way down the shell still shows through, and the rest is reflection,
// which bends with the swell and comes apart further out.
import * as T from './vendor/three.module.min.js'
export function createShore(renderer){
  const scene=new T.Scene(),camera=new T.Camera(),corner=new T.Vector2()
  const uniforms={shown:{value:null},size:{value:new T.Vector2(1,1)},base:{value:0},line:{value:0},wide:{value:new T.Vector3(1,1,0)},t:{value:0},mirror:{value:0}}
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D shown;uniform vec2 size;uniform vec3 wide;uniform float base,line,t,mirror;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      vec4 look(vec2 p){vec2 u=vec2(p.x,p.y-base)/size;return u.y>=1.||u.y<0.||u.x<0.||u.x>1.?vec4(0.):texture2D(shown,u);}
      void main(){
        vec2 px=gl_FragCoord.xy;
        // In widths of the robot, from the middle of the water line.
        float x=(px.x-wide.z)/wide.x,y=(px.y-line)/wide.y;
        float belly=pow(max(0.,1.-pow(min(1.,abs(x)/.33),3.2)),.5);
        float edge=.011-.036*belly+(noise(vec2(x*9.+t*.35,t*.8))-.5)*.0055+(noise(vec2(x*27.-t*.7,t*1.7+9.))-.5)*.0026;
        float up=y-edge,aa=1.1/wide.y,above=smoothstep(-aa,aa,up);
        vec4 own=look(px);
        // The skin of the water where it climbs: a dark fold with a bright lip.
        float fold=exp(-pow((up-.0062)/.0034,2.)),lip=exp(-pow((up-.0014)/.0013,2.));
        own.rgb*=1.-.36*fold-.16*exp(-max(0.,up)*38.);
        own.rgb+=own.a*vec3(1.,.95,.88)*lip*(.12+.6*noise(vec2(x*21.+t*.5,t*.7)));
        float deep=max(0.,-up);
        float push=((noise(vec2(x*2.4+t*.2,deep*62.-t*1.9))-.5)+(noise(vec2(x*5.-t*.3,deep*140.-t*3.1))-.5)*.6)*(.006+deep*.1);
        // A little of what is under the surface.
        vec4 below=look(px+vec2(push*.8,0.)*wide.xy)*exp(-deep*34.)*.8;
        below.rgb*=vec3(.4,.47,.5);
        // And what stands above it, upside down.
        float far=smoothstep(0.,.3,deep);
        vec2 turned=vec2(px.x+push*wide.x*(1.+far),line+(edge+deep*1.03+push*.45)*wide.y);
        vec4 image=look(turned)*.5+look(turned+vec2(.004,.007)*far*wide.xy)*.25+look(turned-vec2(.004,.007)*far*wide.xy)*.25;
        float strips=mix(1.,smoothstep(.22,.62,noise(vec2(x*3.6+t*.12,deep*92.-t*1.9))*.62+noise(vec2(x*10.,deep*190.-t*3.1))*.38),smoothstep(.02,.15,deep)*.92);
        float lum=dot(image.rgb,vec3(.3,.55,.15));
        image.rgb=mix(image.rgb,vec3(.72,.82,1.)*lum,.24)*.82;
        image*=mirror*strips*.68*exp(-deep*3.4)*smoothstep(.41,.2,deep);
        vec4 sea=image+below*(1.-image.a);
        gl_FragColor=mix(sea,own,above);
      }`
  }))
  quad.frustumCulled=false;scene.add(quad)
  let copy=null
  return {
    prepare(){renderer.compile(scene,camera)},
    // How far below the line the robot itself has to be drawn, in robot widths.
    under:.115,
    // line and middle: where the water is and the robot is, w and h: one robot width across
    // and down, all in pixels of the buffer, counted from the bottom left.
    draw(bufW,bufH,line,middle,w,h,t,mirror){
      const tall=Math.min(bufH,Math.ceil(h*.6))
      if(!copy||copy.image.width!==bufW||copy.image.height!==tall){copy?.dispose();copy=new T.FramebufferTexture(bufW,tall);copy.minFilter=copy.magFilter=T.LinearFilter;copy.generateMipmaps=false;uniforms.shown.value=copy}
      const base=Math.max(0,Math.min(bufH-tall,Math.floor(line-h*.125)))
      corner.set(0,base)
      renderer.copyFramebufferToTexture(copy,corner)
      uniforms.size.value.set(bufW,tall);uniforms.base.value=base;uniforms.line.value=line
      uniforms.wide.value.set(w,h,middle);uniforms.t.value=t%900;uniforms.mirror.value=mirror
      renderer.setScissorTest(true)
      const left=Math.max(0,Math.floor(middle-w*.7))
      renderer.setScissor(left,0,Math.min(bufW-left,Math.ceil(w*1.4)),Math.min(bufH,Math.ceil(line+h*.05)))
      renderer.render(scene,camera)
      renderer.setScissorTest(false)
    }
  }
}
