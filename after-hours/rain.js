// Rain synthesised in the browser: no recording to download or license.
// Open and bright outside, muffled by the glass inside, closest at the window.
// Per view: brightness of the downpour (Hz), its level, fine patter, drops on the pane.
const views=[
  [2600,.06,.1,0],
  [1500,.085,.08,.12],
  [1700,.085,.08,.13],
  [3400,.085,.2,.22],
  [1250,.08,.05,.1],
  [2000,.085,.1,.16],
  [1800,.08,.08,.13]
]

// Written once behind the loader, a piece at a time, so START has nothing left to compute.
const RATE=32000,sounds={}
function record(name,seconds,fill){
  if(sounds[name])return
  const buffer=new AudioBuffer({numberOfChannels:2,length:Math.round(seconds*RATE),sampleRate:RATE})
  fill([buffer.getChannelData(0),buffer.getChannelData(1)],RATE)
  sounds[name]=buffer
}
const recipes=[
  ()=>record('wash',6.1,sides=>{for(const side of sides)for(let i=0;i<side.length;i++)side[i]=Math.random()*2-1}),
  ()=>record('patter',5.3,(sides,rate)=>drops(sides,rate,2200,1800,7000,.0018)),
  ()=>record('pane',8.7,(sides,rate)=>drops(sides,rate,260,300,1100,.006))
]
if(window.AudioContext)recipes.forEach((write,i)=>setTimeout(write,60*i))
function loop(ctx,name){
  const source=ctx.createBufferSource()
  source.buffer=sounds[name]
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
  recipes.forEach(write=>write())
  const out=ctx.createGain(),body=ctx.createBiquadFilter(),muffle=ctx.createBiquadFilter()
  const [wash,patter,pane]=[0,0,0].map(()=>{const g=ctx.createGain();g.gain.value=0;g.connect(out);return g})
  body.type='highpass';body.frequency.value=220
  muffle.type='lowpass';muffle.Q.value=.3
  loop(ctx,'wash').connect(body).connect(muffle).connect(wash)
  loop(ctx,'patter').connect(patter)
  const glass=ctx.createBiquadFilter()
  glass.type='lowpass';glass.frequency.value=1600
  loop(ctx,'pane').connect(glass).connect(pane)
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
  let ctx,sky,started=false,view=0,muted=false,under=false,loud=.3
  // A bed under the room, never the main sound; it steps back further for the radio.
  const level=()=>sky.out.gain.setTargetAtTime(muted?0:loud*(under?.5:1),ctx.currentTime,muted?.05:.9)
  document.addEventListener('visibilitychange',()=>{
    if(started)document.hidden?ctx.suspend():ctx.resume()
  })
  function open(){
    if(!window.AudioContext||ctx)return
    ctx=new AudioContext()
    sky=weather(ctx,view)
    sky.out.gain.value=0
    sky.out.connect(ctx.destination)
  }
  return {
    // The first AudioContext blocks the page for up to a second and a half while the browser starts
    // its audio service. Listing devices starts it in the background; it asks for no permission.
    async prepare(){
      await navigator.mediaDevices?.enumerateDevices().catch(()=>{})
      open()
    },
    // Browsers only allow sound after a click, so this is called from one.
    start(){
      open()
      if(!ctx||started&&ctx.state==='running')return
      started=true
      level()
      if(!document.hidden)ctx.resume()
    },
    place(i){view=i;sky?.place(i)},
    mute(value){muted=value;if(started)level()},
    volume(value){loud=value;if(started)level()},
    duck(value){under=value;if(started)level()},
    get playing(){return ctx?.state==='running'&&!muted}
  }
}
