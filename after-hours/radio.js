// The songs and their lyrics are licensed to others, so they stay out of the repository.
// Without them the station is simply off air and the page hides its controls.
const files=import.meta.glob('./*.mp3',{eager:true,import:'default',query:'?url'})
const lyrics=Object.values(import.meta.glob('./lyrics.json',{eager:true,import:'default'}))[0]
export const onAir=!!(lyrics && files['./watson.mp3'] && files['./in-love.mp3'])

export function radioPlayer(update,report,progress){
  if(!onAir)return {sound(){return null},levels(){return null},seek(){},step(){},scrub(){},start(){},toggle(){},refresh(){}}
  const audio=document.querySelector('#audio')
  const slider=document.querySelector('#volume')
  const tracks=[
    {name:'Watson · Petite Meller ft. Oslo Green',length:190.8,url:files['./watson.mp3'],lines:lyrics.watson},
    {name:'In Love With Myself · Cyberpunk: Edgerunners 2',length:174.5,url:files['./in-love.mp3'],lines:lyrics.love}
  ]
  let index=Math.floor(Math.random()*tracks.length),started=false
  let ctx,output,fade,pan,tone,meter,bins,timer,frame,cue=-1
  let distance=14,bearing=0
  audio.src=tracks[index].url
  function acoustics(){
    if(!ctx)return
    const near=1/(1+.24*Math.max(0,distance-1))
    output.gain.setTargetAtTime((.12+.39*near)*slider.valueAsNumber/100,ctx.currentTime,.23)
    tone.frequency.setTargetAtTime(2300+2300*near,ctx.currentTime,.25)
    pan.pan.setTargetAtTime(bearing*.47,ctx.currentTime,.16)
  }
  function speaker(){
    if(!window.AudioContext){audio.volume=slider.valueAsNumber/200;return}
    if(!ctx){
      ctx=new AudioContext()
      const source=ctx.createMediaElementSource(audio)
      const high=ctx.createBiquadFilter(),compress=ctx.createDynamicsCompressor()
      // One small mono cabinet, with a quiet early reflection off the room.
      high.channelCount=1;high.channelCountMode='explicit'
      high.type='highpass';high.frequency.value=145;high.Q.value=.55
      tone=ctx.createBiquadFilter();tone.type='lowpass';tone.Q.value=.5
      compress.threshold.value=-24;compress.ratio.value=2.5;compress.attack.value=.024;compress.release.value=.38
      output=ctx.createGain();output.gain.value=0
      fade=ctx.createGain();fade.gain.value=0
      pan=ctx.createStereoPanner()
      meter=ctx.createAnalyser();meter.fftSize=128
      bins=new Uint8Array(meter.frequencyBinCount)
      source.connect(high).connect(tone).connect(compress).connect(meter).connect(fade).connect(output)
      output.connect(pan).connect(ctx.destination)
      const wall=ctx.createDelay(),wet=ctx.createGain()
      wall.delayTime.value=.029;wet.gain.value=.105
      output.connect(wall).connect(wet).connect(ctx.destination)
      acoustics()
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  slider.oninput=()=>ctx?acoustics():speaker()
  function sound(d,b){
    if(Math.abs(distance-d)>.025||Math.abs(bearing-b)>.01){
      distance=d;bearing=b;acoustics()
    }
    if(!meter||audio.paused)return null
    meter.getByteFrequencyData(bins)
    return bins
  }
  function sync(force=false){
    progress(audio.currentTime,tracks[index].length)
    const track=tracks[index],lines=track.lines
    const next=audio.paused?-1:lines.findLastIndex(([time])=>time<=audio.currentTime)
    if(!force && cue===next)return
    cue=next
    update(track.name,!audio.paused,lines,cue)
  }
  function follow(){
    cancelAnimationFrame(frame)
    sync()
    if(!audio.paused)frame=requestAnimationFrame(follow)
  }
  function ramp(value,seconds){
    if(!fade)return
    const t=ctx.currentTime
    fade.gain.cancelScheduledValues(t)
    fade.gain.setValueAtTime(fade.gain.value,t)
    fade.gain.linearRampToValueAtTime(value,t+seconds)
  }
  function switchTo(action){
    clearTimeout(timer)
    if(audio.paused||!ctx)return action()
    ramp(0,.24)
    timer=setTimeout(action,250)
  }
  function resume(){
    speaker()
    started=true
    report(false)
    audio.play().catch(e=>{if(e.name!=='AbortError')report(true)})
  }
  function play(i){
    speaker()
    switchTo(()=>{
      index=i
      audio.src=tracks[i].url
      resume()
    })
  }
  audio.onplay=()=>{started=true;speaker()}
  audio.onplaying=()=>{ramp(1,1.4);sync(true);follow()}
  audio.onpause=()=>{ramp(0,0);sync(true);follow()}
  audio.onseeked=()=>sync(true)
  audio.ontimeupdate=()=>sync()
  audio.onended=()=>play((index+1)%tracks.length)
  document.querySelector('#watson').onclick=()=>play(0)
  document.querySelector('#love').onclick=()=>play(1)
  function step(way){
    // Like any deck: past the first seconds, "previous" restarts the song.
    if(way<0 && audio.currentTime>4)audio.currentTime=0
    else play((index+way+tracks.length)%tracks.length)
  }
  function levels(){
    if(!meter||audio.paused)return null
    meter.getByteFrequencyData(bins)
    return bins
  }
  function seek(time){
    audio.currentTime=time
    if(audio.paused)resume()
    sync(true)
  }
  return {sound,seek,step,levels,scrub(time){audio.currentTime=time},start(){if(!started)resume()},toggle(){if(audio.paused)resume();else switchTo(()=>audio.pause())},refresh(){sync(true)}}
}
