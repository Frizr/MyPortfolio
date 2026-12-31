import {AdditiveBlending, CustomBlending, ConstantAlphaFactor, OneMinusConstantAlphaFactor, OneFactor, PerspectiveCamera, Vector2, Vector3, Matrix4, Raycaster, MathUtils, Sprite, CanvasTexture, SRGBColorSpace, BoxGeometry, Mesh, MeshStandardMaterial} from 'three'
import {scene,renderer,monitors,glass,animateRoom,cycleLamp,setLamp,television,radio,broadcast,highlight,showClip,toggleFridge,interior,chair,paint,blank,solid,moving,show,snapshot,arcade,wire} from './room.js'
import {face,facing,SCREEN} from './arcade.js'
import {pack,PICK_LAYER} from './pack.js'

export function start(viewer, go, fallback, sound, reveal, followLine, blip) {
  const canvas = renderer.domElement
  const cam = new PerspectiveCamera(27,1,.025,150)
  const ray = new Raycaster()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = MathUtils.clamp
  const seat={yaw:.04,tilt:.095,zoom:1}
  const defaults = [
    {yaw:.14, tilt:.43, zoom:1},
    {yaw:0, tilt:.10, zoom:1},
    seat,
    {yaw:0, tilt:0, zoom:1},
    {yaw:1.04,tilt:.32,zoom:1},
    seat,
    {yaw:0,tilt:0,zoom:1}
  ]
  const views=defaults.map(v=>({...v,x:0,y:0}))
  // frame: a move is under way and trip draws its next step.
  let level = 0, frame = 0, trip, active = true
  const pointers = new Map()
  // The cutaway gains its ceiling and side wall on the way in, and the wall behind the visitor
  // once they are inside.
  const shell=[...television,...interior],front=[]
  function trim(x,y,z,w,h,d,color=0x252838,emissive=0) {
    const part=new Mesh(new BoxGeometry(w,h,d),emissive?blank(new MeshStandardMaterial({color,emissive}),'map','emissiveMap'):paint(color))
    part.position.set(x,y,z)
    scene.add(part)
    ;(z>2.3?front:shell).push(part)
    return part
  }
  trim(0,3.08,0,6.2,.12,5.2)
  trim(3.05,1.5,0,.1,3.1,5.2)
  trim(0,1.5,2.57,6.2,3.1,.12)
  trim(.2,1.14,2.48,1.45,2.28,.05,0x121b2d)
  trim(.2,2.32,2.44,1.48,.035,.04,0,0xff9044)
  for(const x of [-.55,.95])trim(x,1.14,2.43,.045,2.28,.055,0x636371)
  trim(.2,1.14,2.43,.018,2.28,.04)
  for(let i=0;i<6;i++){
    trim(0,2.985,-2.2+i*.8,6,.09,.06,0x141723)
    trim(2.96,1.5,-2.2+i*.8,.08,3,.065,0x141723)
  }
  wire(trim(0,2.928,-2.2,5.7,.02,.03,0,0x60dfff))
  wire(trim(2.92,1.5,-2.17,.02,2.85,.03,0,0x60dfff))
  for(const part of shell.filter(o=>o.position.z>2.3))front.push(...shell.splice(shell.indexOf(part),1))
  const screen=document.createElement('canvas')
  screen.width=1400;screen.height=700
  const texture=new CanvasTexture(screen)
  texture.colorSpace=SRGBColorSpace
  monitors[0].material.map=texture
  const desk=document.getElementById('portfolio')
  const portrait=desk.querySelector('figure img')
  function wallpaper(){
    const c=screen.getContext('2d')
    c.fillStyle='#0a0e15';c.fillRect(0,0,1400,700)
    c.save();c.beginPath();c.moveTo(1000,0);c.lineTo(1400,0);c.lineTo(1400,700);c.lineTo(880,700);c.clip()
    if(portrait.naturalWidth)c.drawImage(portrait,860,-10,540,717)
    c.restore()
    c.fillStyle='#f3f7f8';c.font='italic 900 118px "DM Sans Variable",Arial'
    c.fillText('Afrizal Rizky',70,270,800)
    c.fillStyle='#36e3f0';c.fillText('Setyawan',70,385)
    c.font='700 40px "DM Sans Variable",Arial';c.fillText('Full-stack developer',74,462)
    c.fillStyle='#fcee0a';c.beginPath();c.moveTo(74,520);c.lineTo(338,520);c.lineTo(338,582);c.lineTo(316,604);c.lineTo(74,604);c.fill()
    c.fillStyle='#07080b';c.font='800 40px "DM Sans Variable",Arial';c.fillText('Portfolio',108,576)
    texture.needsUpdate=true
  }
  wallpaper()
  document.fonts.load('italic 900 100px "DM Sans Variable"').then(()=>{wallpaper();if(reduced.matches)render()})
  portrait.onload=()=>{wallpaper();if(reduced.matches)render()}
  function screensVisible(){
    return monitors.every(panel=>{
      const {width,height}=panel.geometry.parameters
      return [-1,1].every(x=>[-1,1].every(y=>{
        const p=panel.localToWorld(new Vector3(x*width/2,y*height/2,0)).project(cam)
        return Math.abs(p.x)<1 && Math.abs(p.y)<1 && Math.abs(p.z)<1
      }))
    })
  }
  const lyrics=document.getElementById('lyrics')
  function projectPanel(screen,width,height){
    const {width:w,height:h}=screen.geometry.parameters
    // Project the interactive DOM through the same lens as the physical display.
    const matrix=new Matrix4().makeScale(innerWidth/2,-innerHeight/2,1).setPosition(innerWidth/2,innerHeight/2,0)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(screen.matrixWorld)
      .multiply(new Matrix4().makeScale(w/width,-h/height,1).setPosition(-w/2,h/2,0))
    matrix.multiplyScalar(1/matrix.elements[15])
    return `matrix3d(${matrix.elements.join(',')})`
  }
  function placeLyrics(){
    const visible=!frame && (level===2||level===5) && monitors[1].position.clone().project(cam).z<1 &&
      Math.abs(views[level].yaw)<.96 && Math.abs(views[level].tilt)<.58
    const opening=visible && lyrics.hidden
    lyrics.hidden=!visible
    if(!visible)return
    lyrics.style.transformOrigin='0 0'
    lyrics.style.transform=projectPanel(monitors[1],400,687)
    if(opening)followLine()
  }
  let deskShape
  function trackDesk(){desk.style.transform=projectPanel(monitors[0],...deskShape)}
  function placeDesk(){
    if(level!==2)return
    const screen=monitors[0]
    const {width:w,height:h}=screen.geometry.parameters
    const width=Math.max(540,Math.round(w*innerHeight*cam.projectionMatrix.elements[5]/(2*cam.position.distanceTo(screen.position))))
    const height=Math.round(width*h/w)
    deskShape=[width,height]
    desk.classList.remove('standalone')
    desk.classList.toggle('below',cam.aspect<.95)
    Object.assign(desk.style,{left:'0',top:'0',width:`${width}px`,height:`${height}px`,transformOrigin:'0 0'})
    trackDesk()
    reveal()
  }
  pack(scene,[shell,front,chair],moving,solid)
  // Parts that fade as one. They blend over the finished picture by a constant, so the shaders
  // stay the same, and their depth goes first so nothing shows through itself.
  function ghost(parts){
    const drawn=o=>o.material&&o.layers.isEnabled(0),own=new Map(),orders=new Map()
    const others=new Set()
    scene.traverse(o=>{if(drawn(o)&&!parts.includes(o))others.add(o.material)})
    for(const o of parts.filter(drawn)){
      const m=o.material
      orders.set(o,o.renderOrder)
      if(!m.colorWrite)continue
      if(!own.has(m))own.set(m,others.has(m)?Object.assign(m.clone(),{onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey}):m)
      o.material=own.get(m)
    }
    let shown
    return amount=>{
      if(amount<.004)amount=0
      if(shown===amount)return
      shown=amount
      for(const o of parts)o.visible=amount>0
      if(!amount)return
      for(const [o,order] of orders){
        const m=o.material
        o.userData.shown=amount
        o.renderOrder=amount===1?order:m.colorWrite?25:24
        if(!m.colorWrite)continue
        const look=m.userData.look??={blending:m.blending,opacity:m.opacity}
        if(m.transparent&&!m.isShaderMaterial){m.opacity=look.opacity*amount;continue}
        const glow=look.blending===AdditiveBlending
        m.blending=amount===1?look.blending:CustomBlending
        m.blendSrc=ConstantAlphaFactor
        m.blendDst=glow?OneFactor:OneMinusConstantAlphaFactor
        m.blendAlpha=amount
      }
    }
  }
  const fadeShell=ghost(shell),fadeChair=ghost(chair),seatBack=new Vector3(1.41,1.05,-.55)
  ray.layers.enable(PICK_LAYER)
  const pickables = scene.children.filter(o => !(o instanceof Sprite) && (!o.material?.transparent || o.userData.page || o.userData.pickable))
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  canvas.tabIndex = 0

  const goals=views.map(v=>({...v}))
  const cameraKeys=['yaw','tilt','zoom','x','y']
  let hoverX=0,hoverY=0,anchorX=.5,anchorY=.5
  const speed={yaw:0,tilt:0,zoom:0,x:0,y:0}
  function brake(){for(const key of cameraKeys)speed[key]=0}
  function pose(i) {
    const {yaw,tilt,zoom,x,y} = views[i]
    const direction = new Vector3().setFromSphericalCoords(1, Math.PI/2-tilt, yaw)
    if (i === 0) {
      const target = new Vector3(x*Math.cos(yaw),.91+y,-x*Math.sin(yaw))
      const distance = Math.max(18.8, 21.5 / cam.aspect)
      return {eye:direction.multiplyScalar(distance).add(target),target,fov:27/zoom}
    }
    if(i===5 || i===2){
      const eye=new Vector3(1.36+x,1.36+y,-.84)
      const span=Math.max(.55,.91/cam.aspect)
      const towardTV=MathUtils.smoothstep(-yaw,.86,1.81)
      direction.setFromSphericalCoords(1,Math.PI/2-tilt+.21*towardTV,yaw)
      return {eye,target:eye.clone().sub(direction),fov:2*Math.atan(span/zoom)*180/Math.PI,offset:cam.aspect<.95?.22*(1-towardTV):0}
    }
    if (i === 1 || i===4) {
      const eye = i===4?new Vector3(.32+x,1.39+y,1.39):new Vector3(x,1.55+y,2.05)
      return {eye,target:eye.clone().addScaledVector(direction,-4),fov:Math.min(85,64/Math.min(1,cam.aspect))/zoom}
    }
    if(i===6){
      // Leaning over the cabinet: marquee, tube and wheel fill the view at any shape of window.
      const target=face.clone().add(new Vector3(0,.03,0)),reach=.72
      const half=Math.max(SCREEN[1]*.5+.108,(SCREEN[0]*.5+.03)/cam.aspect)
      return {eye:target.clone().addScaledVector(facing,reach).add(new Vector3(0,.2,0)),target,fov:2*Math.atan(half/reach)*180/Math.PI}
    }
    const eye=new Vector3(-.56+x,1.68+y,-1.05)
    return {eye,target:eye.clone().sub(direction),fov:Math.min(92,73/Math.min(1,cam.aspect))/zoom}
  }
  // The cabinet: keys and pointers steer while the visitor stands at it. Elsewhere it plays itself,
  // unless it is too far to see or motion is unwelcome.
  const held=new Set(),grip=new Map()
  let ticked=0
  function playCabinet(){
    const now=performance.now()/1000,dt=Math.min(.05,now-ticked),at=level===6
    ticked=now
    if(!level && !frame)return
    let steer=(held.has('right')?1:0)-(held.has('left')?1:0)
    for(const p of grip.values())steer=clamp((p-innerWidth/2)/(Math.min(innerWidth,520)*.3),-1,1)
    arcade.animate(dt,now,{steer,push:held.has('push')||grip.size>1},at && arcade.game.mode!=='attract',reduced.matches)
  }
  arcade.listen(blip)
  const wheelKeys={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'push',w:'push',W:'push',' ':'push'}
  addEventListener('keydown',e=>{
    if(level!==6 || frame || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('button,a,input'))return
    const move=wheelKeys[e.key]
    if(!move && e.key!=='Enter')return
    e.preventDefault()
    if(move)held.add(move)
    if(!e.repeat && (e.key===' ' || e.key==='Enter'))arcade.game.press()
  })
  addEventListener('keyup',e=>held.delete(wheelKeys[e.key]))
  addEventListener('blur',()=>{held.clear();grip.clear()})
  let current,compiled=false
  function render(){
    // Drawing before the shaders are linked would freeze the page, loader included, for seconds.
    if(!compiled){cam.updateMatrixWorld();return}
    const t=reduced.matches?0:performance.now()/1000
    const local=cam.worldToLocal(radio.position.clone())
    const distance=local.length()
    const bins=sound(distance,local.x/Math.max(.1,distance))
    const signal=bins?Math.min(1,(bins[1]+bins[2]+bins[3])/620):0
    animateRoom(t,reduced.matches?0:signal)
    playCabinet()
    show(cam)
  }
  function draw({eye,target,fov,offset=0}) {
    current={eye,target,fov,offset}
    const inside=Math.abs(eye.z)<2.51 && eye.y<2.92 && Math.abs(eye.x)<2.92
    front.forEach(part=>part.visible=inside)
    fadeShell(inside?1:1-MathUtils.smoothstep(Math.hypot(Math.max(0,Math.abs(eye.x)-2.7),Math.max(0,eye.y-2.7),Math.max(0,Math.abs(eye.z)-2.5)),.15,3.6))
    fadeChair(MathUtils.smoothstep(eye.distanceTo(seatBack),.8,1.6))
    glass.material.uniforms.offset.value.set(clamp(-eye.x*.019,-.041,.041),clamp(-.018*(eye.y-1.68),-.04,.04))
    cam.position.copy(eye)
    cam.lookAt(target)
    cam.fov=fov
    cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*offset,innerWidth,innerHeight)
    render()
    placeLyrics()
    // The page on the monitor fades out while it still follows the glass.
    if(deskShape && level!==2 && performance.now()-left<400)trackDesk()
  }
  let timer,last=0,lastInput=0,left=0
  // Uneven gaps between frames read as stutter. Where the screen refreshes faster than the room can
  // be drawn, draw on every second or fourth refresh instead, never below sixty a second.
  let stride=1,beat=0,refresh=16.7,late=0
  const gaps=[]
  function due(gap){
    if(gap>2&&gap<40){
      gaps.push(gap)
      if(gaps.length>120)gaps.shift()
      if(gaps.length>30&&gaps.length%10===0)refresh=[...gaps].sort((a,b)=>a-b)[Math.floor(gaps.length*.2)]
    }
    late=late*.96+(gap>refresh*1.5?.04:0)
    if(late>.3&&stride*2*refresh<17.5){stride*=2;late=0}
    return ++beat%stride===0
  }
  let hoverEvent
  function hover(e){
    const hitObject=hit(e)
    const obj=hitObject?.object
    highlight(level?(isScreen(obj)?'monitor':obj?.userData.action):obj?.userData.page)
    if(obj===glass && level)glass.material.uniforms.finger.value.copy(hitObject.uv)
    else glass.material.uniforms.finger.value.set(-1,-1)
    canvas.style.cursor=(!level && obj) || isScreen(obj) || obj===glass || obj?.userData.action?'pointer':'grab'
  }
  function settle(){
    Object.assign(views[level],goals[level])
    if(frame)return
    draw(pose(level))
    // A drag already drew this frame; keep the ambient loop from drawing it again.
    last=performance.now()
  }
  function spring(dt){
    const view=views[level],goal=goals[level]
    let moved=false
    for(const key of cameraKeys){
      const target=goal[key]+(key==='yaw'?hoverX:key==='tilt'?hoverY:0)
      const delta=view[key]-target
      if(Math.abs(delta)<.00005 && Math.abs(speed[key])<.0005)continue
      // Critically damped spring: identical response at different refresh rates.
      const rate=key==='zoom'?14:11
      const decay=Math.exp(-rate*dt)
      const slope=speed[key]+rate*delta
      view[key]=target+(delta+slope*dt)*decay
      speed[key]=(speed[key]-rate*slope*dt)*decay
      moved=true
    }
    return moved
  }
  function ambient() {
    cancelAnimationFrame(timer)
    if(!active || document.hidden)return
    if(reduced.matches){
      hoverX=hoverY=0
      // Nothing steps a move from here on, so finish the one under way.
      const landing=frame
      frame=0
      settle()
      if(landing)placeDesk()
      return
    }
    lastInput=performance.now()
    let pending=0
    function update(now){
      // Reading the setting elsewhere can swallow its change event, so look here too.
      if(reduced.matches)return ambient()
      const gap=now-lastInput
      timer=requestAnimationFrame(update)
      lastInput=now
      pending+=clamp(gap/1000,0,.065)
      if(!due(gap))return
      const dt=pending
      pending=0
      if(!frame && hoverEvent){hover(hoverEvent);hoverEvent=null}
      const moved=spring(dt)
      if(frame)trip(dt)
      else if(moved)draw(pose(level))
      else if(now-last>=(level===2?30:level===6?8:13))render()
      else return
      last=now
    }
    timer=requestAnimationFrame(update)
  }
  // Time a few finished frames behind the loader. Slow graphics chips get fewer 3D pixels;
  // the portfolio itself is ordinary HTML and stays sharp.
  let detail=1
  function tune(){
    const gl=renderer.getContext(),pixel=new Uint8Array(4)
    const cost=()=>{
      const start=performance.now()
      show(cam)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return performance.now()-start
    }
    // Upload everything the other views need now, not in the middle of a camera move.
    const outside=current
    document.querySelectorAll('video').forEach(showClip)
    const culled=[]
    scene.traverse(o=>{if(o.frustumCulled){culled.push(o);o.frustumCulled=false}})
    for(const view of [1,5]){
      draw(pose(view))
      // The first click test measures every shape it could hit.
      hit({clientX:innerWidth/2,clientY:innerHeight/2})
    }
    for(const o of culled)o.frustumCulled=true
    draw(outside)
    cost();cost()
    const best=Math.min(cost(),cost(),cost())
    if(best<=9)return
    // Never so few that edges turn jagged: one per CSS pixel, or 1.1 million on a large screen.
    const floor=Math.min(1.1e6,innerWidth*innerHeight)/(canvas.width*canvas.height)
    detail=Math.sqrt(Math.min(1,Math.max(floor,.5,9/best)))
    resize()
  }
  function resize() {
    cam.aspect=innerWidth/innerHeight
    const ratio=detail*Math.min(1.65,devicePixelRatio,Math.sqrt(1800000/(innerWidth*innerHeight)))
    const {x,y}=renderer.getSize(new Vector2())
    // Each call throws the drawing buffer away, even when nothing changed.
    if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio)
    if(x!==innerWidth||y!==innerHeight)renderer.setSize(innerWidth,innerHeight,false)
    draw(frame?current:pose(level))
    if(!frame)placeDesk()
  }
  function move(to,slow) {
    if (!active) return
    brake()
    pointers.clear()
    held.clear();grip.clear()
    if(level===6 && to!==6)arcade.game.leave()
    hoverX=hoverY=0
    hoverEvent=null
    glass.material.uniforms.finger.value.set(-1,-1)
    anchorX=anchorY=.5
    const sameSeat=(level===5 && to===2 && screensVisible()) || (level===2 && to===5 && screensVisible())
    if(level!==to)Object.assign(goals[level],views[level])
    if(to===2)Object.assign(goals[2],sameSeat?views[5]:{...seat,x:0,y:0})
    if(sameSeat && to===5)Object.assign(goals[5],views[2])
    Object.assign(views[to],goals[to])
    highlight('')
    const from=current
    const monitorTrip=level===2 || to===2,atCabinet=level===6 || to===6
    if(level===2)left=performance.now()
    level=to
    let end=pose(to)
    if(reduced.matches || sameSeat){
      frame=0
      draw(end)
      placeDesk()
      return
    }
    const outside=from.eye.length()>6 || end.eye.length()>6
    const initial=cam.quaternion.clone()
    const final=cam.clone()
    const entering=from.eye.length()>6
    const sameOrbit=entering && end.eye.length()>6
    const around=({eye,target})=>{
      const orbit=eye.clone().sub(target),radius=orbit.length()
      return {radius,angle:Math.atan2(orbit.x,orbit.z),pitch:Math.asin(orbit.y/radius)}
    }
    const viaFront=outside && Math.abs(around(entering?from:end).angle)>.92
    const doorway=new Vector3(0,1.58,2.06)
    const doorwayTarget=new Vector3(0,1.18,-1.93)
    const duration=slow?2600:outside&&!sameOrbit?(monitorTrip?3650:2250)+(viaFront?850:0):monitorTrip?1550:1250
    let elapsed=0
    frame=1
    trip=dt=>{
      // A late frame delays the move instead of making it jump.
      elapsed+=Math.min(dt*1000,34)
      // The visitor may already look around, so the end of the move is not fixed.
      end=pose(to)
      if(elapsed>=duration){
        frame=0
        draw(end)
        placeDesk()
        return
      }
      // Sets off at once and lands softly.
      const t=1-(1-elapsed/duration)**1.35
      const k=t*t*(3-2*t)
      final.position.copy(end.eye)
      final.lookAt(end.target)
      const eye=from.eye.clone().lerp(end.eye,k)
      const target=from.target.clone().lerp(end.target,k)
      if(sameOrbit){
        const a=around(from),b=around(end),turn=b.angle-a.angle
        const shortest=Math.atan2(Math.sin(turn),Math.cos(turn))
        eye.setFromSphericalCoords(MathUtils.lerp(a.radius,b.radius,k),Math.PI/2-MathUtils.lerp(a.pitch,b.pitch,k),a.angle+shortest*k).add(target)
        draw({eye,target,fov:MathUtils.lerp(from.fov,end.fov,k)})
      }else if(outside){
        // Pass the doorway at room FOV before approaching the screen.
        const outer=entering?from:end,inner=entering?end:from
        const {radius:far,angle,pitch}=around(outer)
        const p=entering?t:1-t
        const turnEnd=viaFront?.38:.58
        const turn=MathUtils.smoothstep(p,0,turnEnd)
        const approach=MathUtils.smoothstep(p,viaFront?.16:0,monitorTrip?.66:.95)
        const focus=MathUtils.smoothstep(p,monitorTrip?.49:.42,1)
        const radius=far**(1-approach)*doorway.distanceTo(doorwayTarget)**approach
        const pivot=outer.target.clone().lerp(doorwayTarget,approach)
        eye.setFromSphericalCoords(radius,Math.PI/2-MathUtils.lerp(pitch,.1,turn),angle*(1-turn)).add(pivot)
        eye.lerp(inner.eye,focus)
        if(monitorTrip)eye.x-=.27*Math.sin(Math.PI*focus)
        const facing=entering?final.quaternion:initial
        cam.position.copy(eye)
        cam.lookAt(pivot)
        target.set(0,0,-1).applyQuaternion(cam.quaternion.slerp(facing,focus)).add(eye)
        const roomFov=Math.min(85,64/Math.min(1,cam.aspect))
        draw({eye,target,fov:MathUtils.lerp(MathUtils.lerp(outer.fov,roomFov,approach),inner.fov,focus),offset:(inner.offset||0)*focus})
      }else{
        eye.y+=Math.sin(k*Math.PI)*(atCabinet?.05:Math.max(from.eye.x,end.eye.x)>1.6?.55:.14)
        target.set(0,0,-1).applyQuaternion(initial.clone().slerp(final.quaternion,k)).add(eye)
        draw({eye,target,fov:MathUtils.lerp(from.fov,end.fov,k),offset:MathUtils.lerp(from.offset,end.offset||0,k)})
      }
    }
  }
  function adjust(dx,dy,scale=1) {
    if (level===2 || level===6) return
    const v=goals[level]
    // Inside, tie the turn to the lens so the view travels a fixed share of the drag at any zoom.
    const small=canvas.clientWidth<700
    const turn=level===0
      ?1.2/clamp(canvas.clientWidth,500,1120)/v.zoom
      :(small?1:.7)*2*Math.tan(cam.fov*Math.PI/360)/canvas.clientHeight
    v.yaw-=dx*turn
    if(level===3)v.yaw=clamp(v.yaw,-1.16,1.16)
    if(level===5)v.yaw=clamp(v.yaw,-1.81,1.22)
    v.tilt=clamp(v.tilt+dy*turn,level===0?.08:level===3?-.76:-1.38,level===3?.8:1.38)
    if(level===5)v.tilt=clamp(v.tilt,-.45,.63)
    v.zoom=clamp(v.zoom*scale,.85,level===0?3.8:2.4)
    if(reduced.matches || pointers.size)settle()
  }
  function pan(dx,dy){
    if(level===2||level===5||level===6)return
    const v=goals[level]
    const factor=(level===0?4:1.25)/canvas.clientHeight/v.zoom
    const limit=[2.3,1.32,.28,.42,.71,.24][level]
    v.x=clamp(v.x-dx*factor,-limit,limit)
    v.y=clamp(v.y+dy*factor,-Math.min(limit,.65),Math.min(limit,.65))
    if(reduced.matches || pointers.size)settle()
  }
  function reset(){
    Object.assign(goals[level],defaults[level],{x:0,y:0})
    move(level)
  }
  function hit(e) {
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
    return ray.intersectObjects(pickables.filter(o=>o.visible),true)[0]
  }
  function isScreen(obj) {
    return monitors.includes(obj) || obj?.name==='screen' || obj?.name==='case'
  }
  function beginPointer(e,button){
    if(![0,2].includes(button) || frame && level===2)return
    if(!pointers.size){
      brake()
      Object.assign(goals[level],views[level])
      hoverX=hoverY=0
    }
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,pan:button===2})
    if(pointers.size>1) pointers.forEach(p=>p.moved=true)
  }
  canvas.onpointerdown=e=>{
    if(level===6 && !frame && e.button===0){
      canvas.setPointerCapture(e.pointerId)
      // The first press starts the game; only the next one takes the wheel.
      if(arcade.game.mode==='play')grip.set(e.pointerId,e.clientX)
      else arcade.game.press()
      return
    }
    beginPointer(e,e.button)
  }
  canvas.onpointermove=e=>{
    if(grip.has(e.pointerId)){grip.set(e.pointerId,e.clientX);return}
    if(level===6)return
    const p=pointers.get(e.pointerId)
    if(!p) {
      if(!frame && e.pointerType==='mouse'){
        if(level===0 && !reduced.matches){
          const v=goals[level]
          hoverX=(anchorX-e.clientX/innerWidth)*.22/v.zoom
          hoverY=clamp((e.clientY/innerHeight-anchorY)*.085/v.zoom,.08-v.tilt,1.38-v.tilt)
        }
        if(reduced.matches)hover(e)
        else hoverEvent=e
      }
      return
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(!p.moved && Math.hypot(dx,dy)<5) return
    if(level===2 && !p.moved && pointers.size===1 && !p.pan){
      go(5)
      pointers.set(e.pointerId,p)
    }
    p.moved=true
    const other=[...pointers.values()].find(q=>q!==p)
    if(other){
      adjust(0,0,Math.hypot(e.clientX-other.x,e.clientY-other.y)/Math.max(1,Math.hypot(p.x-other.x,p.y-other.y)))
      pan(dx/2,dy/2)
    }
    else if(p.pan)pan(dx,dy)
    else adjust(dx,dy)
    p.x=e.clientX;p.y=e.clientY
  }
  let tap=false
  canvas.onpointerup=e=>{
    grip.delete(e.pointerId)
    const p=pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    tap=!!p && !p.pan && !p.moved && !frame
    anchorX=e.clientX/innerWidth
    anchorY=e.clientY/innerHeight
  }
  canvas.onclick=e=>{
    if(!tap || frame)return
    tap=false
    const intersection=hit(e)
    const obj=intersection?.object
    if(!level){if(obj)go(obj.userData.page||1);return}
    if(obj?.userData.action==='lamp')go('lamp')
    else if(obj?.userData.action==='switch')go('switch')
    else if(obj?.userData.action==='arcade')go(6)
    else if(obj?.userData.action==='radio')go('radio')
    else if(obj?.userData.action==='tv')go('channel')
    else if(obj?.userData.action==='fridge'){toggleFridge(reduced.matches);render()}
    else if(obj?.userData.action==='sofa')go(4)
    else if(obj?.userData.action==='desk')go(5)
    else if(obj===monitors[1])go('radio')
    else if(isScreen(obj))go(2)
    else if(obj===glass && level!==3)go(3)
    else if(level===2 || level===3)go(1)
  }
  canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);grip.delete(e.pointerId)}
  // Keep sideways drags continuous when a turn starts over the lyric text.
  let gesture
  lyrics.onpointerdown=e=>{
    if(e.button!==0)return
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
    e.target.setPointerCapture(e.pointerId)
  }
  lyrics.onpointermove=e=>{
    if(!gesture || gesture.id!==e.pointerId || !(e.buttons&1))return
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
    if(!gesture.scroll && Math.hypot(dx,dy)<6)return
    if(!gesture.scroll && Math.abs(dx)>Math.abs(dy)){
      beginPointer(e,0)
      const p=pointers.get(e.pointerId)
      if(p){
        p.x=gesture.x;p.y=gesture.y
        canvas.onpointermove(e)
      }
      gesture=null
    }else if(e.pointerType==='mouse'){
      const list=document.getElementById('lines')
      if(!gesture.scroll)list.setPointerCapture(e.pointerId)
      gesture.scroll=true
      list.scrollTop-=dy*list.clientHeight/list.getBoundingClientRect().height
      gesture.y=e.clientY
    }
  }
  lyrics.onpointerup=lyrics.onpointercancel=()=>{gesture=null}
  canvas.onpointerleave=()=>{
    hoverEvent=null
    highlight('')
    glass.material.uniforms.finger.value.set(-1,-1)
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onwheel=e=>{e.preventDefault();adjust(0,0,Math.exp(-clamp(e.deltaY,-180,180)*.00055))}
  canvas.onkeydown=e=>{
    if(level===6 && (e.key==='Enter' || Object.hasOwn(wheelKeys,e.key)))return
    const keys={ArrowLeft:[-34,0],ArrowRight:[34,0],ArrowUp:[0,-34],ArrowDown:[0,34],'+':[0,0,1.1],'-':[0,0,.9]}
    if(Object.hasOwn(keys,e.key)){e.preventDefault();(e.shiftKey && e.key.startsWith('Arrow')?pan:adjust)(...keys[e.key])}
    if(e.key.toLowerCase()==='r')reset()
    if(e.key==='Enter' && !frame)go(level===5?2:level>=2?1:level+1)
    if(level && level!==2 && /^[1-5]$/.test(e.key))go([1,4,5,3,6][Number(e.key)-1])
    if(level && e.key.toLowerCase()==='f'){toggleFridge(reduced.matches);render()}
  }
  canvas.addEventListener('webglcontextlost',()=>{
    active=false
    cancelAnimationFrame(timer)
    document.removeEventListener('visibilitychange',ambient)
    reduced.removeEventListener('change',ambient)
    removeEventListener('resize',resize)
    fallback(new Error('WebGL context lost'))
  },{once:true})
  for(const video of document.querySelectorAll('video')){
    let callback
    video.onplaying=()=>{
    function refresh(){
      // Not before the first picture is there, or the TV blinks black.
      showClip(video)
      if(!active || video.paused)return
      if(reduced.matches && !document.hidden && !frame)render()
      callback=video.requestVideoFrameCallback(refresh)
    }
    if(callback)video.cancelVideoFrameCallback(callback)
    if(video.requestVideoFrameCallback)callback=video.requestVideoFrameCallback(refresh)
    else showClip(video)
    }
  }
  // Most shaders are already on their way. As soon as one is linked, draw what uses it out of sight:
  // the graphics driver then does its own part while the remaining shaders finish.
  showClip(document.querySelector('video'))
  const drawn=[]
  scene.traverse(o=>{if(o.material&&o.layers.isEnabled(0))drawn.push(o)})
  async function prime(){
    renderer.compile({traverse:f=>drawn.forEach(f),traverseVisible(){}},cam,scene)
    const usual=new Map(drawn.map(o=>[o,[o.visible,o.frustumCulled]]))
    let waiting=drawn
    while(waiting.length && active){
      // Two shaders at a time, so the loader keeps moving.
      const now=new Set(),shaders=new Set()
      for(const o of waiting){
        const {currentProgram}=renderer.properties.get(o.material)
        if(!shaders.has(currentProgram) && (shaders.size>1 || !currentProgram.isReady()))continue
        shaders.add(currentProgram)
        now.add(o)
      }
      if(now.size){
        for(const o of drawn){o.visible=now.has(o);o.frustumCulled=false}
        renderer.shadowMap.needsUpdate=true
        renderer.render(scene,cam)
        waiting=waiting.filter(o=>!now.has(o))
        for(const [o,[visible,culled]] of usual){o.visible=visible;o.frustumCulled=culled}
      }
      await new Promise(done=>setTimeout(done,8))
    }
    renderer.shadowMap.needsUpdate=true
    if(active)snapshot()
  }
  const ready=prime().catch(console.error).then(()=>{
    compiled=true
    if(!active)return
    draw(current)
    tune()
  })
  resize()
  viewer.replaceChildren(canvas)
  addEventListener('resize',resize)
  document.addEventListener('visibilitychange',ambient)
  reduced.addEventListener('change',ambient)
  ambient()
  // The loader lifts on a high, wide angle and settles into the diorama.
  function intro(){
    if(!reduced.matches){
      Object.assign(views[0],{yaw:-.62,tilt:.78,zoom:.62})
      draw(pose(0))
    }
    Object.assign(goals[0],defaults[0],{x:0,y:0})
    move(0,true)
  }
  function caption(track,playing,lines,cue,head){
    // Scrolling is too small to see from across the room, and every step uploads the screen again.
    broadcast(track,playing,lines,cue,reduced.matches || !!frame || level!==2 && level!==5,head)
    if(active && reduced.matches)render()
  }
  function light(mode){
    mode=mode===undefined?cycleLamp():setLamp(mode)
    render()
    return mode
  }
  return {move,intro,ready,caption,light,resetRoom(){Object.assign(goals[1],defaults[1],{x:0,y:0})}}
}
