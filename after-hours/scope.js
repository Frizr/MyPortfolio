// The equaliser is a skyline: each tower is one slice of the song, its windows light with the level.
const towers=26,floors=17,held=new Float32Array(towers)
export function skyline(canvas,bins,tone){
  const c=canvas.getContext('2d'),{width:w,height:h}=canvas,step=w/towers,rise=h/(floors+2)
  c.clearRect(0,0,w,h)
  let moving=false
  for(let i=0;i<towers;i++){
    const build=.34+.6*Math.abs(Math.sin(i*2.7+.8)*Math.cos(i*1.13))
    const bin=1+Math.round((i/towers)**1.35*30)
    // Bass sits near full scale all the time, so each slice is measured against its own usual loudness.
    const level=bins?Math.min(1,Math.max(0,bins[bin]/255-(.52-i*.017))*2.3):0
    held[i]=Math.max(level,held[i]-.045)
    if(held[i]>.01)moving=true
    const top=(build*.55+held[i]*.45)*floors,x=i*step,glow=held[i]*top
    c.fillStyle='#1b2433';c.fillRect(x+1,h-top*rise,step-2,top*rise)
    for(let f=0;f<Math.floor(top);f++){
      const lit=f<glow
      c.fillStyle=lit?(f>=glow-1?'#fff':tone):(i*7+f*5)%4?'#26324544':'#3b4b62'
      for(const s of [.2,.56])c.fillRect(x+s*step,h-(f+.8)*rise,step*.24,rise*.5)
    }
  }
  return moving
}
