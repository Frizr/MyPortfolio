// Rain synthesised in the browser: no recording to download or license.
// Open and bright outside, muffled by the glass inside, closest at the window.
// Per view: brightness of the downpour (Hz), its level, fine patter, drops on the pane.
const views=[
  [7200,.05,.32,0],
  [1500,.085,.08,.12],
  [1700,.085,.08,.13],
  [3400,.085,.2,.22],
  [1250,.08,.05,.1],
  [2000,.085,.1,.16]
]

function loop(ctx,seconds,fill){
  const rate=ctx.sampleRate,buffer=ctx.createBuffer(2,Math.round(seconds*rate),rate)
  fill([buffer.getChannelData(0),buffer.getChannelData(1)],rate)
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.loop=true
  source.start()
  return source
}
// Decaying pings at random moments. They wrap past the end, so the loop has no seam.
function drops([left,right],rate,count,low,high,length){
  for(let i=0;i<count;i++){
    const start=Math.floor(Math.random()*left.length),side=Math.random()
    const pitch=low*(high/low)**Math.random(),size=.05+.95*Math.random()**6
    const decay=length*(.5+Math.random())*rate
    for(let n=0;n<decay*4;n++){
      const s=size*Math.min(1,n/12)*Math.exp(-n/decay)*(.6*Math.sin(2*Math.PI*pitch*n/rate)+.8*Math.random()-.4)
      const at=(start+n)%left.length
      left[at]+=s*Math.sqrt(1-side)
      right[at]+=s*Math.sqrt(side)
    }
  }
}
export function weather(ctx,view=0){
  const out=ctx.createGain(),body=ctx.createBiquadFilter(),muffle=ctx.createBiquadFilter()
  const [wash,patter,pane]=[0,0,0].map(()=>{const g=ctx.createGain();g.gain.value=0;g.connect(out);return g})
  body.type='highpass';body.frequency.value=220
  muffle.type='lowpass';muffle.Q.value=.3
  loop(ctx,6.1,sides=>{for(const side of sides)for(let i=0;i<side.length;i++)side[i]=Math.random()*2-1}).connect(body).connect(muffle).connect(wash)
  loop(ctx,5.3,(sides,rate)=>drops(sides,rate,2200,1800,7000,.0018)).connect(patter)
  const glass=ctx.createBiquadFilter()
  glass.type='lowpass';glass.frequency.value=1600
  loop(ctx,8.7,(sides,rate)=>drops(sides,rate,260,300,1100,.006)).connect(glass).connect(pane)
  // Gusts: the downpour swells and eases.
  const gust=ctx.createOscillator(),depth=ctx.createGain()
  gust.frequency.value=.09
  depth.gain.value=.012
  gust.connect(depth).connect(wash.gain)
  gust.start()
  function place(i,ease=.5){
    const [tone,...levels]=views[i]
    const set=(param,value)=>ease?param.setTargetAtTime(value,ctx.currentTime,ease):param.value=value
    set(muffle.frequency,tone)
    ;[wash,patter,pane].forEach((node,n)=>set(node.gain,levels[n]))
  }
  place(view,0)
  return {out,place}
}
export function rainfall(){
  let ctx,sky,view=0,muted=false,under=false
  // Under the radio the rain steps back.
  const level=()=>sky.out.gain.setTargetAtTime(muted?0:under?.5:1.5,ctx.currentTime,muted?.05:.9)
  document.addEventListener('visibilitychange',()=>{
    if(ctx)document.hidden?ctx.suspend():ctx.resume()
  })
  return {
    // Browsers only allow sound after a click, so this is called from one.
    start(){
      if(!window.AudioContext)return
      if(!ctx){
        ctx=new AudioContext()
        sky=weather(ctx,view)
        sky.out.gain.value=0
        sky.out.connect(ctx.destination)
        level()
      }
      if(ctx.state==='suspended'&&!document.hidden)ctx.resume()
    },
    place(i){view=i;sky?.place(i)},
    mute(value){muted=value;if(sky)level()},
    duck(value){under=value;if(sky)level()},
    get playing(){return ctx?.state==='running'&&!muted}
  }
}
