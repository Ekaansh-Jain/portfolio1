// The backs of the medals. Each shows what the project does, in relief on a frosted field,
// with the name of whoever won it cut in underneath. One drawing serves for the height and
// for the finish: h goes from 0, the bottom of the die, to 1, the highest polish.
const TAU=Math.PI*2

// Letters set around a circle. Returns the angle they take up.
export function around(g,c,R,text,middle,flip,px,r=.742){
  g.font='700 '+px*R+'px "Helvetica Neue",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle'
  const chars=[...text],gap=.024*R,wide=chars.map(ch=>g.measureText(ch).width+gap),far=r*R
  const span=wide.reduce((x,y)=>x+y,0)/far
  let a=middle+(flip?1:-1)*span/2
  chars.forEach((ch,i)=>{
    const half=wide[i]/2/far*(flip?-1:1)
    a+=half
    g.save();g.translate(c+Math.cos(a)*far,c+Math.sin(a)*far);g.rotate(a+(flip?-1:1)*Math.PI/2);g.fillText(ch,0,0);g.restore()
    a+=half
  })
  return span
}

const mix=(a,b,k)=>a+(b-a)*k
const tools=(g,ink)=>{
  const trace=(pts,close)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath()}
  return {
    fill:(pts,h)=>{trace(pts,true);g.fillStyle=ink(h);g.fill()},
    line:(pts,h,w=.012,close)=>{trace(pts,close);g.strokeStyle=ink(h);g.lineWidth=w;g.stroke()},
    disc:(x,y,r,h)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=ink(h);g.fill()},
    ring:(x,y,r,h,w=.012,a=0,b=TAU)=>{g.beginPath();g.arc(x,y,r,a,b);g.strokeStyle=ink(h);g.lineWidth=w;g.stroke()},
    box:(x,y,w,h,r,z)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=ink(z);g.fill()}
  }
}

const scenes=[
  // ---- Urban Watch: a satellite, and the one building that was not there last time ----
  (g,ink)=>{
    const {fill,line,disc,ring}=tools(g,ink),N=5
    const at=(x,y,z=0)=>[(x-y)*.093,-.1+(x+y)*.0475-z*.1]
    fill([at(-.25,-.25),at(N+.25,-.25),at(N+.25,N+.25),at(-.25,N+.25)],.13)
    for(let i=0;i<=N;i++){line([at(i,-.25),at(i,N+.25)],.03,.01);line([at(-.25,i),at(N+.25,i)],.03,.01)}
    const high=[[1.5,.8,1.9,1.1,.7],[.9,2.3,1.2,.6,1],[1.6,1,0,.9,.5],[.8,1.3,.7,.5,.8],[.5,.7,.45,.7,.35]],lot=[2,2]
    // What the satellite can see.
    const eye=[-.3,-.4],spot=at(2.5,2.5)
    fill([eye,at(2,3),at(3,2)],.2)
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      const m=.14,a=i+m,b=i+1-m,c=j+m,d=j+1-m
      if(i===lot[0]&&j===lot[1]){
        // Still a frame, with a crane standing over it.
        fill([at(a,c),at(b,c),at(b,d),at(a,d)],.35)
        for(const [x,y] of [[a,c],[b,c],[a,d],[b,d]])line([at(x,y),at(x,y,1.5)],.98,.013)
        for(const z of [.5,1,1.5])line([at(a,c,z),at(b,c,z),at(b,d,z),at(a,d,z)],.95,.011,true)
        const [x]=at(b,c),top=at(b,c,3.3)[1]
        line([[x,at(b,c)[1]],[x,top]],1,.02);line([[x-.17,top+.03],[x+.09,top+.03]],1,.016);line([[x-.17,top+.03],[x,top-.03],[x+.09,top+.03]],.9,.007);line([[x-.13,top+.03],[x-.13,top+.13]],.9,.007)
        continue
      }
      const z=high[j][i]
      fill([at(a,d),at(b,d),at(b,d,z),at(a,d,z)],.56)
      fill([at(b,c),at(b,d),at(b,d,z),at(b,c,z)],.36)
      fill([at(a,c,z),at(b,c,z),at(b,d,z),at(a,d,z)],.86)
      for(let k=.22;k<z-.1;k+=.24){line([at(a+.08,d,k),at(b-.08,d,k)],.22,.0065);line([at(b,c+.08,k),at(b,d-.08,k)],.12,.0065)}
    }
    // The frame around what it found.
    const [sx,sy]=[spot[0],spot[1]-.075],w=.125,k=.045
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])line([[sx+i*w,sy+j*(w-k)],[sx+i*w,sy+j*w],[sx+i*(w-k),sy+j*w]],1,.014)
    g.save();g.translate(...eye);g.rotate(-.42)
    for(const s of [-1,1]){
      g.beginPath();g.rect(s>0?.065:-.245,-.05,.18,.1);g.fillStyle=ink(.8);g.fill()
      for(let i=1;i<5;i++)line([[s*(.065+i*.036),-.05],[s*(.065+i*.036),.05]],.3,.006)
      line([[s*.065,0],[s*.245,0]],.3,.006);line([[s*.03,0],[s*.07,0]],1,.016)
    }
    g.beginPath();g.roundRect(-.04,-.06,.08,.12,.014);g.fillStyle=ink(1);g.fill()
    line([[-.04,-.02],[.04,-.02]],.4,.007);ring(0,.085,.034,1,.014,Math.PI,TAU);disc(0,.07,.009,1)
    g.restore()
    for(const [x,y,r] of [[.16,-.47,.011],[.36,-.33,.009],[.27,-.41,.006],[-.04,-.53,.007],[.44,-.22,.006],[-.49,-.2,.008]])disc(x,y,r,.9)
  },
  // ---- The corporate ladder: straight up between two towers ----
  (g,ink)=>{
    const {fill,line,disc}=tools(g,ink),top=-.4
    for(let i=0;i<40;i++){const a=i/40*TAU;fill([[0,top],[Math.cos(a-.038)*1.1,top+Math.sin(a-.038)*1.1],[Math.cos(a+.038)*1.1,top+Math.sin(a+.038)*1.1]],.17)}
    // Everything runs to one point high above.
    const V=-.98,to=(x,y)=>x*(y-V)/(.4-V)
    for(const s of [-1,1]){
      const face=(a,b,y0,y1,h)=>fill([[s*to(a,y0),y0],[s*to(b,y0),y0],[s*to(b,y1),y1],[s*to(a,y1),y1]],h)
      face(.3,.72,-.27,.42,.55);face(.255,.3,-.245,.42,.32);face(.29,.73,-.295,-.27,.92)
      for(let r=0;r<9;r++){
        const y=-.235+.072*r*(1+r*.018),d=.034*(1+r*.03)
        for(let c=0;c<5;c++)face(.33+c*.078,.33+c*.078+.05,y,y+d,(r*3+c*5)%7===0?.95:.14)
      }
    }
    const w=.165,foot=.41,head=-.33
    // Rungs that come closer together the higher they are.
    for(let i=0;i<13;i++){const y=V+(foot-.02-V)*Math.pow(.945,i);if(y<head)break;line([[-to(w,y),y],[to(w,y),y]],.9,.022*(y-V)/(.4-V))}
    for(const s of [-1,1])fill([[s*to(w-.014,foot),foot],[s*to(w+.017,foot),foot],[s*to(w+.017,head),head],[s*to(w-.014,head),head]],1)
    // Somebody on the way up, briefcase and all.
    g.lineCap=g.lineJoin='round'
    const limb=(pts,h,wide)=>{line(pts,0,wide+.022);line(pts,h,wide)}
    limb([[-.03,.115],[-.062,.2],[-.045,.275]],.86,.036);limb([[.03,.115],[.066,.165],[.05,.22]],.86,.036)
    limb([[-.05,-.03],[-.105,-.075],[-.085,-.145]],.86,.031)
    limb([[.052,-.03],[.115,.03],[.118,.085]],.86,.031)
    fill([[-.066,-.052],[.066,-.052],[.05,.13],[-.05,.13]],1);line([[0,-.04],[0,.125]],.55,.008)
    disc(0,-.105,.056,0);disc(0,-.105,.046,1)
    g.beginPath();g.roundRect(.075,.095,.095,.07,.012);g.fillStyle=ink(1);g.fill();line([[.075,.125],[.17,.125]],.4,.007);line([[.105,.095],[.105,.08],[.14,.08],[.14,.095]],1,.01)
    g.lineCap='butt';g.lineJoin='miter'
    const star=(r,h)=>{const pts=[];for(let i=0;i<10;i++){const q=i%2?r*.42:r,a=i*Math.PI/5-Math.PI/2;pts.push([Math.cos(a)*q,top+Math.sin(a)*q])}fill(pts,h)}
    star(.155,.05);star(.128,.75);star(.075,1)
  },
  // ---- CAT Copilot: a question from the cab, and an answer that has been checked ----
  (g,ink)=>{
    const {fill,line,disc,ring,box}=tools(g,ink)
    for(let i=0;i<9;i++)line([[-.62,.285+i*.0145],[.62,.285+i*.0145]],.1,.004)
    // The bank it is digging into.
    fill([[.2,.4],[.3,.31],[.39,.27],[.47,.29],[.56,.22],[.66,.2],[.66,.4]],.42)
    for(const [x,y,r] of [[.34,.345,.02],[.42,.33,.028],[.5,.36,.022],[.53,.3,.018],[.28,.375,.014]])disc(x,y,r,.6)
    // Tracks.
    box(-.44,.235,.56,.165,.082,.72);box(-.415,.26,.51,.115,.057,.12)
    for(let i=0;i<26;i++){const x=-.36+i*.0162;line([[x,.236],[x,.252]],.25,.006);line([[x,.383],[x,.399]],.25,.006)}
    for(const x of [-.355,.035]){disc(x,.317,.05,.85);ring(x,.317,.028,.3,.01);disc(x,.317,.012,1)}
    for(let i=0;i<4;i++){disc(-.262+i*.068,.333,.027,.7);disc(-.262+i*.068,.333,.01,.2)}
    box(-.29,.195,.24,.045,.012,.4)
    // House, engine and cab.
    fill([[-.5,.02],[-.47,-.03],[-.22,-.03],[-.22,.2],[-.5,.2]],.72);line([[-.49,.15],[-.02,.15]],.3,.009)
    for(let i=0;i<5;i++)line([[-.46,.015+i*.022],[-.33,.015+i*.022]],.25,.008)
    box(-.42,-.09,.026,.07,.006,.8)
    fill([[-.24,.2],[-.24,-.17],[-.2,-.2],[-.03,-.2],[.02,.03],[.02,.2]],.94)
    fill([[-.205,.03],[-.205,-.15],[-.185,-.168],[-.055,-.168],[-.012,.03]],.16)
    // Whoever is driving.
    disc(-.13,-.09,.032,.95);fill([[-.175,.03],[-.165,-.035],[-.1,-.05],[-.07,.03]],.95)
    line([[-.02,.06],[-.02,.17]],.4,.008)
    // Boom, arm and bucket, with their hydraulics.
    const beam=(pts,h)=>{line(pts,.02,.022,true);fill(pts,h)}
    line([[.005,.12],[.13,-.13]],.55,.026);line([[.05,.03],[.13,-.13]],1,.013)
    beam([[-.02,.1],[.03,.13],[.225,-.235],[.27,-.31],[.225,-.345],[.165,-.29]],.86)
    line([[.02,.07],[.2,-.27]],.45,.008)
    line([[.15,-.33],[.29,-.335]],.55,.024);line([[.22,-.333],[.32,-.335]],1,.012)
    beam([[.215,-.315],[.255,-.36],[.325,-.35],[.475,.03],[.44,.05],[.245,-.27]],.92)
    line([[.29,-.31],[.445,.02]],.45,.008)
    disc(.235,-.315,.022,1);disc(.235,-.315,.009,.2);disc(.455,.035,.02,1)
    beam([[.485,.02],[.505,.12],[.47,.21],[.385,.245],[.32,.21],[.34,.18],[.4,.17],[.425,.06]],.82)
    for(let i=0;i<4;i++)fill([[.318+i*.026,.205+i*.011],[.302+i*.026,.24+i*.01],[.336+i*.026,.216+i*.011]],1)
    // Said out loud, and the answer.
    for(let i=0;i<3;i++)ring(-.13,-.1,.155+i*.042,.9-i*.13,.013,-Math.PI*.86,-Math.PI*.64)
    g.beginPath();g.roundRect(-.4,-.51,.29,.2,.06);g.fillStyle=ink(.9);g.fill();fill([[-.2,-.33],[-.13,-.33],[-.15,-.262]],.9)
    g.lineCap=g.lineJoin='round';line([[-.315,-.412],[-.27,-.366],[-.19,-.458]],.1,.027);g.lineCap='butt';g.lineJoin='miter'
  },
  // ---- Nexus AML: a web of accounts, and the one worth a closer look ----
  (g,ink)=>{
    const {fill,line,disc,ring}=tools(g,ink)
    const nodes=[[-.44,-.2,.05],[-.25,-.41,.062],[.06,-.49,.045],[.33,-.38,.058],[.49,-.13,.05],[-.49,.09,.045],[-.31,.25,.06],[-.05,.32,.045],[.45,.17,.042],[-.26,-.08,.04]]
    const eye=[.09,-.06],R=.225
    const links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[4,8],[9,0],[9,1],[9,5],[9,6],[1,3],[7,5]]
    for(const [a,b] of links)line([nodes[a].slice(0,2),nodes[b].slice(0,2)],.5,.0095)
    for(const i of [1,2,3,4,7,9,6])line([nodes[i].slice(0,2),eye],.62,.0095)
    // Something changing hands along the way.
    for(const [a,b,k] of [[0,1,.5],[2,3,.45],[5,6,.5],[4,8,.5],[9,5,.5]])disc(mix(nodes[a][0],nodes[b][0],k),mix(nodes[a][1],nodes[b][1],k),.014,.95)
    nodes.forEach(([x,y,r],i)=>{
      disc(x,y,r+.014,.02);disc(x,y,r,.86);ring(x,y,r*.74,.3,.008)
      g.lineCap=g.lineJoin='round';line([[x-r*.34,y+r*.02],[x-r*.08,y+r*.3],[x+r*.38,y-r*.3]],.15,.012+r*.06);g.lineCap='butt';g.lineJoin='miter'
    })
    // The glass, and what it is held over.
    g.save();g.translate(...eye);g.rotate(Math.PI*.27)
    g.beginPath();g.roundRect(R+.01,-.026,.07,.052,.006);g.fillStyle=ink(.6);g.fill()
    g.beginPath();g.roundRect(R+.065,-.04,.24,.08,.036);g.fillStyle=ink(.96);g.fill()
    for(let i=0;i<6;i++)line([[R+.105+i*.028,-.04],[R+.105+i*.028,.04]],.4,.007)
    g.restore()
    disc(...eye,R+.022,.02);disc(...eye,R,1);disc(...eye,R-.032,.08)
    g.save();g.beginPath();g.arc(...eye,R-.032,0,TAU);g.clip()
    for(let i=0;i<7;i++){const a=i/7*TAU+.35;line([eye,[eye[0]+Math.cos(a)*.3,eye[1]+Math.sin(a)*.3]],.42,.016)}
    disc(...eye,.145,.02);disc(...eye,.132,.8);ring(...eye,.106,.35,.01)
    for(let i=0;i<44;i++){const a=i/44*TAU;line([[eye[0]+Math.cos(a)*.121,eye[1]+Math.sin(a)*.121],[eye[0]+Math.cos(a)*.132,eye[1]+Math.sin(a)*.132]],.4,.005)}
    // Flagged.
    const [x,y]=eye
    line([[x-.04,y+.072],[x-.04,y-.075]],.06,.016)
    g.beginPath();g.moveTo(x-.036,y-.075);g.bezierCurveTo(x-.005,y-.1,x+.02,y-.05,x+.062,y-.072);g.lineTo(x+.062,y+.002);g.bezierCurveTo(x+.02,y+.024,x-.005,y-.026,x-.036,y);g.closePath();g.fillStyle=ink(.06);g.fill()
    g.restore()
    ring(...eye,R-.07,.3,.011,-Math.PI*.93,-Math.PI*.66)
  }
]

// ink(h) is the style for a height: grey for the relief, roughness for the finish.
export function reverse(g,size,i,award,ink,grain){
  const c=size/2,R=c/.93,[org,,year,title]=award
  const plain=title.replace(/<[^>]+>/g,'').replace(/^Climb the /,'')
  const disc=(r,h)=>{g.fillStyle=ink(h);g.beginPath();g.arc(c,c,r*R,0,TAU);g.fill()}
  const ring=(r,w,h)=>{g.strokeStyle=ink(h);g.lineWidth=w*R;g.beginPath();g.arc(c,c,r*R,0,TAU);g.stroke()}
  disc(1.1,.1)
  // Sandblasted: every grain of it is a tiny pit.
  if(grain)for(let n=0;n<size*size/26;n++){g.fillStyle=ink(.1+(Math.random()-.5)*.075);g.fillRect(Math.random()*size,Math.random()*size,1.6,1.6)}
  ring(.915,.05,.72)
  g.fillStyle=ink(.8)
  // A rope instead of beads, so the two sides are not the same.
  for(let k=0;k<120;k++){const a=k/120*TAU;g.save();g.translate(c+Math.cos(a)*.868*R,c+Math.sin(a)*.868*R);g.rotate(a+.75);g.beginPath();g.ellipse(0,0,.023*R,.0105*R,0,0,TAU);g.fill();g.restore()}
  g.fillStyle=ink(.92)
  const upper=around(g,c,R,plain.toUpperCase(),-Math.PI/2,false,plain.length>13?.124:.142,.738)
  const lower=around(g,c,R,(org+' '+year).toUpperCase(),Math.PI/2,true,org.length>13?.1:.118,.738)
  // A small star where the two inscriptions meet.
  for(const s of [-1,1]){
    const from=Math.PI/2-lower/2,to=-Math.PI/2+upper/2,a=(from+to)/2,x=c+s*Math.cos(a)*.738*R,y=c+Math.sin(a)*.738*R
    g.beginPath();for(let k=0;k<8;k++){const q=(k%2?.014:.044)*R,b=k*Math.PI/4;g.lineTo(x+Math.cos(b)*q,y+Math.sin(b)*q)}g.closePath();g.fill()
  }
  ring(.628,.014,.75)
  g.save();g.beginPath();g.arc(c,c,.618*R,0,TAU);g.clip()
  g.translate(c,c);g.scale(R,R)
  scenes[i](g,ink)
  // Under the ground line, by hand and with a fine point.
  const flat=.4
  g.fillStyle=ink(.66);g.fillRect(-.7,flat,1.4,.4)
  g.fillStyle=ink(.95);g.fillRect(-.7,flat-.008,1.4,.018)
  g.restore()
  g.save();g.translate(c,c+.478*R)
  g.font='italic 700 '+.104*R+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink(0);g.fillText('Ekaansh Jain',0,0)
  g.restore()
}
