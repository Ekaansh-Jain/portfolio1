// One thing at a time. Whatever the robot is about to do asks here first, so that it is
// never stroked, startled, sneezing and looking for you all at once. What you do to it
// goes before what it does by itself, and what it is already doing is not cut short by
// something no more important. A few things never ask, because they go with anything: the
// snow landing on its head, the ball on its antenna when it is pressed, and its hearts.
const RANK={
  idle:1,flake:1,lost:1,hide:1,hiccup:1,
  rub:2,tickle:2,ball:2,boat:2,dance:2,
  page:3,press:3,knock:3,shed:3,hi:3,boo:3,sneeze:3,miss:3,sing:3,
  held:4
}
// What a page has to say is worth hearing out for this long. After that you may interrupt.
const HEARD=1100
export function createTurns(){
  let who='',until=0,since=0
  const now=()=>performance.now()
  const rank=()=>now()>=until?0:who==='page'&&now()-since>HEARD?1:RANK[who]
  return {
    get free(){return !rank()},
    has:name=>who===name&&now()<until,
    take(name,ms){
      const theirs=rank(),mine=RANK[name]
      if(theirs&&who!==name&&(mine<theirs||mine===theirs&&mine<3))return false
      who=name;since=now();until=since+ms
      return true
    },
    end(name){if(who===name)until=0}
  }
}
