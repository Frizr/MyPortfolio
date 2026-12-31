// KURO RUN: a wheel-and-one-button night drive for the cabinet on the desk. The road is the avenue
// outside the window. Grown from Night Driver's posts and vanishing point; shapes and names are 047's own.
const W=400,H=480,HORIZON=176,FAR=62
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const digits=n=>String(Math.floor(n)).padStart(6,'0')

export function kuroRun(best,{say=()=>{},finish=()=>{}}={}){
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d')
  const g={mode:'attract',time:0,best,score:0,lives:3,mult:1,record:false}
  let speed,far,x,lean,bend,wanted,turnIn,things,next,safe,shake,note,noteTime,boost,overAt=-9
  function reset(){
    speed=15;far=0;x=0;lean=0;bend=wanted=0;turnIn=2.5;things=[];next=16;safe=1.5;shake=0;note='';noteTime=0;boost=0
    g.score=0;g.lives=3;g.mult=1
  }
  reset()
  // p: 1 at the windscreen, toward 0 at the horizon.
  const depth=z=>1/(1+z*.135)
  const place=(side,z)=>{
    const p=depth(z)
    return [W/2+bend*(1-p)**2*230-x*W*.33*p+side*W*.46*p,HORIZON+(H-80-HORIZON)*p,p]
  }
  function spawn(){
    const lane=[-.68,-.23,.23,.68][Math.floor(Math.random()*4)],roll=Math.random()
    things.push({z:FAR,lane,kind:roll<.2?'cell':roll<.36?'gate':'car',slow:.35+Math.random()*.3,tone:Math.floor(Math.random()*3)})
    // Always leave a way through.
    if(roll>.72&&far>260)things.push({z:FAR+1.5,lane:lane>0?lane-.9:lane+.9,kind:'car',slow:.5,tone:1})
    next=Math.max(6.5,15-far/190)*(.75+Math.random()*.5)
  }
  function shout(text){note=text;noteTime=.9}
  function crash(thing){
    thing.gone=true
    if(safe>0)return
    g.lives--;g.mult=1;safe=1.7;shake=1;speed=Math.max(13,speed*.55)
    if(g.lives>0){say('crash');return}
    g.mode='over';overAt=g.time
    g.score=Math.floor(g.score)
    g.record=g.score>g.best
    if(g.record)g.best=g.score
    say('over')
    finish(g.score,g.record)
  }
  function press(){
    // A moment to read the score, so a late tap does not throw it away.
    if(g.mode==='play'||g.mode==='over'&&g.time-overAt<.7)return
    reset()
    g.mode='play'
    say('start')
  }
  function leave(){g.mode='attract';reset()}
  function update(dt,{steer=0,push=false}={}){
    g.time+=dt
    if(g.mode==='over'){shake=Math.max(0,shake-dt*2);speed=Math.max(0,speed-dt*14);far+=speed*dt;return}
    if(g.mode==='attract'){
      // The demo drives itself: look for the nearest thing in the way and lean off it.
      const near=things.filter(o=>o.kind!=='cell'&&o.z>2&&o.z<24).sort((a,b)=>a.z-b.z)[0]
      steer=near&&Math.abs(near.lane-x)<.42?(near.lane>x?(x>-.7?-1:1):(x<.7?1:-1)):clamp(-x*1.4,-.5,.5)
      safe=1
    }
    boost+=((push?1:0)-boost)*Math.min(1,dt*5)
    speed+=((17+Math.min(25,far*.017))*(1+boost*.38)-speed)*Math.min(1,dt*1.3)
    far+=speed*dt
    turnIn-=dt
    if(turnIn<0){wanted=(Math.random()*2-1)*Math.min(1,.45+far/900);turnIn=2+Math.random()*2.6}
    bend+=(wanted-bend)*Math.min(1,dt*.9)
    lean+=(steer-lean)*Math.min(1,dt*9)
    // The bend throws the car outward; the wheel has to answer.
    x=clamp(x+(lean*1.55-bend*.02*speed)*dt,-1.04,1.04)
    if(Math.abs(x)>.97&&g.mode==='play'){speed=Math.max(12,speed-dt*22);shake=Math.max(shake,.22);g.mult=1}
    safe-=dt;shake=Math.max(0,shake-dt*2.4);noteTime-=dt
    next-=speed*dt
    if(next<0)spawn()
    for(const o of things){
      const before=o.z
      o.z-=speed*(o.kind==='car'?1-o.slow*.55:1)*dt
      if(before<=1.1||o.z>1.1||o.gone||g.mode==='over')continue
      const gap=Math.abs(o.lane-x)
      if(o.kind==='cell'){
        if(gap<.26){
          o.gone=true
          g.score+=150*g.mult;g.mult=Math.min(9,g.mult+1)
          if(g.mode==='play'){shout(`x${g.mult}`);say('cell')}
        }
      }else if(gap<(o.kind==='gate'?.27:.24))crash(o)
      else if(gap<.42&&g.mode==='play'){g.score+=60*g.mult;shout('CLOSE +'+60*g.mult);say('near')}
    }
    if(g.mode==='over')return
    things=things.filter(o=>o.z>-1.5&&!(o.gone&&o.kind==='cell'))
    if(g.mode==='play')g.score+=speed*dt*(1+boost)*g.mult*.9
  }
  const tones=['#ff2b3f','#25e4f2','#ffb52e']
  function text(line,at,size,color,align='center',px=W/2,font='900 italic'){
    c.font=`${font} ${size}px Arial`;c.textAlign=align
    c.fillStyle='#000a';c.fillText(line,px+2,at+3)
    c.fillStyle=color;c.fillText(line,px,at)
  }
  function draw(){
    c.setTransform(1,0,0,1,0,0)
    c.globalAlpha=1
    const sky=c.createLinearGradient(0,0,0,HORIZON+10)
    sky.addColorStop(0,'#07040f');sky.addColorStop(.6,'#3a0b1f');sky.addColorStop(1,'#d8322f')
    c.fillStyle=sky;c.fillRect(0,0,W,H)
    if(shake)c.translate((Math.random()-.5)*14*shake,(Math.random()-.5)*10*shake)
    // The skyline turns against the bend.
    for(let layer=0;layer<2;layer++){
      const slide=(-bend*70-x*10)*(layer+1)*.5
      for(let i=0;i<22;i++){
        const h=[34,60,22,84,46,70,30][(i*3+layer*2)%7]*(layer?.8:1.35),bx=((i*29+slide+layer*13)%638+638)%638-110
        c.fillStyle=layer?'#0a0714':'#2b0b1e';c.fillRect(bx,HORIZON-h,24,h+4)
        c.fillStyle=layer?'#ffb14a':'#ff5a4a'
        for(let k=0;k<h/11;k++)if((i*7+k*5+layer)%4<2)c.fillRect(bx+4+(k*7+i)%14,HORIZON-h+6+k*10,3,3)
      }
    }
    const [kx]=place(0,FAR)
    c.fillStyle='#12050b';c.fillRect(kx-31,HORIZON-104,62,108)
    c.strokeStyle='#ff2b3f';c.lineWidth=1.5;c.strokeRect(kx-31,HORIZON-104,62,108)
    c.fillStyle='#ff4055';c.font='900 17px Arial';c.textAlign='center';c.fillText('KURO',kx,HORIZON-84)
    // Road in bands, so it reads as speed.
    c.fillStyle='#07060d';c.fillRect(-20,HORIZON,W+40,H)
    const STEP=2.6
    for(let z=FAR;z>-3;z-=STEP){
      const a=z-far%STEP
      if(a+STEP<-.9)continue
      const odd=Math.round((far+a)/STEP)%2,near=Math.max(-.95,a)
      const [lx,ly]=place(-1.15,a+STEP),[rx]=place(1.15,a+STEP),[l2,y2]=place(-1.15,near),[r2]=place(1.15,near)
      c.fillStyle=odd?'#15121f':'#0b0a13'
      c.beginPath();c.moveTo(lx,ly);c.lineTo(rx,ly);c.lineTo(r2,y2);c.lineTo(l2,y2);c.fill()
      if(odd)for(const lane of [-.46,0,.46]){
        const [ax,ay,ap]=place(lane,a+STEP*.8),[ex,ey,ep]=place(lane,near)
        c.fillStyle='#8d8aa0';c.beginPath();c.moveTo(ax-ap*2,ay);c.lineTo(ax+ap*2,ay);c.lineTo(ex+ep*2.6,ey);c.lineTo(ex-ep*2.6,ey);c.fill()
      }
    }
    c.lineCap='round'
    for(const [side,color] of [[-1.15,'#ff2f6e'],[1.15,'#23dcf0']]){
      for(const [width,alpha] of [[13,.16],[6,.4],[2.4,1]]){
        c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath()
        for(let i=0;i<=26;i++){const [px,py]=place(side,FAR*(1-i/26)**2-.9);if(i)c.lineTo(px,py);else c.moveTo(px,py)}
        c.stroke()
      }
      c.globalAlpha=1
      // Posts, the only scenery Night Driver had.
      for(let z=FAR-far%7;z>0;z-=7){
        const [px,py,p]=place(side*1.12,z),h=96*p
        c.fillStyle='#1a1524';c.fillRect(px-3*p,py-h,6*p,h)
        c.fillStyle=color;c.fillRect(px-4*p,py-h,8*p,h*.34)
        c.globalAlpha=.2;c.fillRect(px-13*p,py-h-5*p,26*p,h*.34+10*p);c.globalAlpha=1
      }
    }
    for(const o of things.filter(o=>o.z>-.9).sort((a,b)=>b.z-a.z)){
      const [px,py,p]=place(o.lane,o.z)
      if(o.kind==='cell'){
        const s=13*p,y=py-26*p+Math.sin(g.time*6+o.lane*9)*4*p
        c.fillStyle='#fcee0a33';c.beginPath();c.arc(px,y,s*2,0,7);c.fill()
        c.fillStyle='#fcee0a';c.beginPath();c.moveTo(px,y-s*1.4);c.lineTo(px+s,y);c.lineTo(px,y+s*1.4);c.lineTo(px-s,y);c.fill()
      }else if(o.kind==='gate'){
        const w=92*p,h=40*p
        c.fillStyle='#14121b';c.fillRect(px-w/2,py-h,w,h)
        c.save();c.beginPath();c.rect(px-w/2,py-h,w,h*.55);c.clip()
        c.fillStyle='#ffb52e';c.fillRect(px-w/2,py-h,w,h*.55);c.fillStyle='#14121b'
        for(let i=-3;i<6;i++){const q=px-w/2+i*w/5;c.beginPath();c.moveTo(q,py);c.lineTo(q+w/10,py);c.lineTo(q+w/10+h*.8,py-h);c.lineTo(q+h*.8,py-h);c.fill()}
        c.restore()
        if(g.time*6%2<1){c.fillStyle='#ff2b3f';for(const s of [-1,1])c.fillRect(px+s*w*.42-4*p,py-h-9*p,8*p,8*p)}
      }else car(px,py-9*p,p,tones[o.tone],0,false)
    }
    if(g.mode!=='over'&&(safe<0||g.mode==='attract'||Math.floor(g.time*12)%2))car(W/2+lean*9,H-72,1.02,'#fcee0a',lean,true)
    c.setTransform(1,0,0,1,0,0)
    if(boost>.1){
      c.strokeStyle='#cfefff';c.globalAlpha=boost*.35;c.lineWidth=1.5
      for(let i=0;i<14;i++){
        const a=i*.45+g.time*3%.45,r=170+(i*53+g.time*900)%150
        c.beginPath();c.moveTo(W/2+Math.cos(a)*r,HORIZON+70+Math.sin(a)*r);c.lineTo(W/2+Math.cos(a)*(r+46),HORIZON+70+Math.sin(a)*(r+46));c.stroke()
      }
      c.globalAlpha=1
    }
    text(digits(g.score),46,30,'#fff','left',22,'bold');text('HI '+digits(g.best),40,17,'#ff8a94','right',W-22,'bold')
    if(g.mode==='play'){
      for(let i=0;i<g.lives;i++){c.fillStyle='#fcee0a';c.beginPath();c.moveTo(24+i*22,70);c.lineTo(32+i*22,58);c.lineTo(40+i*22,70);c.fill()}
      text('x'+g.mult,74,24,g.mult>1?'#36e3f0':'#8d8aa0','right',W-22)
      if(noteTime>0){c.globalAlpha=Math.min(1,noteTime*2.4);text(note,H-104-(1-noteTime)*26,25,'#36e3f0');c.globalAlpha=1}
    }else if(g.mode==='attract'){
      text('KURO',126,82,'#ff2b3f');text('RUN',190,82,'#fcee0a')
      if(g.time%1.2<.8)text('PRESS START',H-196,27,'#fff')
      text('© 047  NIGHT SHIFT GAMES',H-30,12,'#b9b2c8','center',W/2,'bold')
    }else{
      c.fillStyle='#05030acc';c.fillRect(0,136,W,190)
      text('GAME OVER',192,48,'#ff2b3f');text(digits(g.score),246,46,'#fff')
      text(g.record?'NEW RECORD ON KURO TOWER':'HI '+digits(g.best),280,20,g.record?'#fcee0a':'#ff8a94')
      if(g.time-overAt>.7&&g.time%1.2<.8)text('PRESS START',312,20,'#36e3f0')
    }
  }
  function car(px,py,p,color,tilt,own){
    c.save();c.translate(px,py);c.rotate(tilt*.13);c.scale(p,p)
    c.globalAlpha=.3;c.fillStyle=color;c.beginPath();c.ellipse(0,13,50,9,0,0,7);c.fill();c.globalAlpha=1
    c.fillStyle='#0c0b12';c.beginPath();c.moveTo(-42,6);c.lineTo(-37,-13);c.lineTo(-19,-20);c.lineTo(-13,-33);c.lineTo(13,-33);c.lineTo(19,-20);c.lineTo(37,-13);c.lineTo(42,6);c.fill()
    c.fillStyle=color;c.beginPath();c.moveTo(-38,-3);c.lineTo(-35,-12);c.lineTo(-18,-19);c.lineTo(18,-19);c.lineTo(35,-12);c.lineTo(38,-3);c.fill()
    c.fillStyle='#152333';c.beginPath();c.moveTo(-16,-21);c.lineTo(-11,-31);c.lineTo(11,-31);c.lineTo(16,-21);c.fill()
    c.fillStyle='#ff2032'
    for(const s of [-1,1])c.fillRect(s*28-9,-9,18,5)
    if(own){
      c.fillStyle=boost>.2?'#9ff2ff':'#36e3f0'
      for(const s of [-1,1]){c.beginPath();c.moveTo(s*20-6,7);c.lineTo(s*20+6,7);c.lineTo(s*20,14+boost*26+Math.random()*7);c.fill()}
    }
    c.restore()
  }
  draw()
  return Object.assign(g,{canvas,update,draw,press,leave,lean:()=>lean})
}

// Short square-wave blips; no files, and nothing sounds before the visitor has clicked.
export function chip(muted){
  let audio
  const tone=(from,to,length,type='square',level=.05,wait=0)=>{
    const at=audio.currentTime+wait,o=audio.createOscillator(),v=audio.createGain()
    o.type=type
    o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
    v.gain.setValueAtTime(level,at);v.gain.exponentialRampToValueAtTime(.0004,at+length)
    o.connect(v).connect(audio.destination);o.start(at);o.stop(at+length)
  }
  return name=>{
    if(muted()||navigator.userActivation?.hasBeenActive===false)return
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
    if(name==='start')[262,392,523,784].forEach((f,i)=>tone(f,f*1.001,.11,'square',.045,i*.075))
    if(name==='cell'){tone(880,1320,.09);tone(1320,1980,.1,'square',.04,.06)}
    if(name==='near')tone(320,720,.09,'triangle',.08)
    if(name==='crash')tone(210,42,.38,'sawtooth',.09)
    if(name==='over')[392,330,262,131].forEach((f,i)=>tone(f,f*.97,.2,'square',.05,i*.15))
    if(name==='switch'){tone(1900,240,.035,'square',.06);tone(95,60,.1,'triangle',.12,.02)}
  }
}
