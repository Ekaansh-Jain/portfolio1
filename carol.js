// Jingle Bells, by James Pierpont, 1857: the chorus, cut to eight bars. Written out as
// steps of a quarter note, and turned into a list of everything that has to sound, in order.
export const QUARTER=.262,LENGTH=32
const N={C:523.25,D:587.33,E:659.26,F:698.46,G:783.99}
const TUNE='E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 F1 F1 F1.5 F.5 F1 E1 E1 E.5 E.5 G1 G1 F1 D1 C4'
const WALK=['CG','CG','CG','CG','FC','CG','GD','CC']
export const SONG=[]
let at=0
for(const n of TUNE.split(' ')){const long=+n.slice(1);SONG.push({at:at*QUARTER,kind:'sing',arg:{f:N[n[0]],d:long*QUARTER*.94}});at+=long}
WALK.forEach((bar,i)=>[...bar].forEach((n,j)=>SONG.push({at:(i*4+j*2)*QUARTER,kind:'bass',arg:N[n]/(n==='G'||n==='F'?4:2)})))
for(let i=0;i<LENGTH-2;i++)SONG.push({at:i*QUARTER,kind:'jingle',arg:i%2?.38:.7})
SONG.sort((a,b)=>a.at-b.at)
