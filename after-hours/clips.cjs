// Films the TV clips from our own city model. Needs ffmpeg, Playwright on NODE_PATH and the dev server.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {mkdirSync,mkdtempSync,copyFileSync}=require('node:fs')
const {tmpdir}=require('node:os')
const path=require('node:path')
const url=process.env.PREVIEW_URL||'http://127.0.0.1:4187/after-hours/'
// name: eye from, eye to, target from, target to, lens
const shots={
  'a-kuro':[[.6,2.1,-1.7],[-.3,2.4,-2.2],[-.9,2,-5.9],[-.9,2.3,-5.9],48],
  'a-truck':[[-2.6,1.7,-1.9],[2.4,1.7,-1.9],[-2.6,1.7,-8],[2.4,1.7,-8],58],
  'a-avenue':[[2,3.8,-1.9],[2,2.3,-2.1],[2,-1.6,-12],[2,-1,-14],46],
  'a-wide':[[0,3.4,.6],[0,2,-.4],[.2,1.2,-9],[.2,2,-9],62],
  'b-sign':[[-1.4,1.1,-2],[-2.1,2,-2],[-2.4,1.1,-4],[-2.2,1.5,-4],52],
  'b-roofs':[[2.6,3.2,-1.8],[.7,2.9,-1.9],[-.9,1,-6],[-.9,1.3,-6],50],
  'b-east':[[1,1.2,-1.9],[1.9,2.5,-1.6],[3.2,1.6,-7],[3.4,2.1,-7],54],
  'b-street':[[1.72,.9,-2],[1.72,.1,-2.2],[1.95,-3,-13],[1.95,-3,-16],44]
}
;(async()=>{
  // Film outside the project: Vite reloads the page whenever a watched clip changes.
  const reel=mkdtempSync(path.join(tmpdir(),'clips-')),out=path.join(__dirname,'tv')
  const browser=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--ignore-gpu-blocklist']})
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  await page.goto(url+'studio.html')
  await page.waitForSelector('canvas',{timeout:40000})
  await page.evaluate(async()=>{
    const load=end=>import(performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname.endsWith(end)).name)
    const [T,room,sky]=await Promise.all([load('/deps/three.js'),load('/room.js'),load('/skyline.js')])
    const tex=(w,h,draw)=>{
      const canvas=Object.assign(document.createElement('canvas'),{width:w,height:h})
      draw(canvas.getContext('2d'),w,h)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      return map
    }
    const halo=tex(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff48');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
    // A pane far larger than the frame: the whole picture is city.
    const scene=new T.Scene(),{glass,animate}=sky.cityWindow(scene,tex,halo,160,160,0,0,-2.448)
    glass.visible=false
    const cam=new T.PerspectiveCamera(50,16/9,.025,150),r=room.renderer
    r.setPixelRatio(1);r.setSize(640,360,false)
    window.frame=([a,b,c,d,lens],k,t)=>{
      const mix=(p,q)=>new T.Vector3(...p).lerp(new T.Vector3(...q),k*k*(3-2*k))
      cam.fov=lens;cam.updateProjectionMatrix()
      cam.position.copy(mix(a,b));cam.lookAt(mix(c,d))
      animate(t);r.render(scene,cam)
      return r.domElement.toDataURL('image/jpeg',.93).split(',')[1]
    }
  })
  let start=0
  for(const [name,shot] of Object.entries(shots)){
    const film=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-an','-c:v','libx264','-crf','28','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',path.join(reel,name+'.mp4')],{stdio:['pipe','inherit','inherit']})
    for(let i=0;i<150;i+=30){
      const frames=await page.evaluate(([shot,i,start])=>Array.from({length:30},(_,n)=>frame(shot,(i+n)/149,start+(i+n)/30)),[shot,i,start])
      for(const f of frames)film.stdin.write(Buffer.from(f,'base64'))
    }
    film.stdin.end()
    await new Promise((done,fail)=>film.on('close',code=>code?fail(new Error(name)):done()))
    start+=9
    console.log(name)
  }
  await browser.close()
  mkdirSync(out,{recursive:true})
  for(const name of Object.keys(shots))copyFileSync(path.join(reel,name+'.mp4'),path.join(out,name+'.mp4'))
})()
