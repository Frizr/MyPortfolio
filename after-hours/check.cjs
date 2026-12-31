// Run with the preview server on; `npm test` starts it and runs this too.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const url=process.env.PREVIEW_URL||'http://127.0.0.1:4187/after-hours/'

async function check(browser,width){
  const mobile=width<500
  const page=await browser.newPage({viewport:{width,height:mobile?844:580},hasTouch:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error' && /shader|webgl/i.test(m.text()))errors.push(m.text())})
  page.setDefaultTimeout(15000)
  const view=name=>page.waitForSelector(`[data-view="${name}"] canvas`)
  const menu=async id=>{await page.keyboard.press('p');await page.click('#settings');await page.click('#'+id)}
  await page.goto(url)
  await page.waitForSelector('#boot:visible')
  // The loader has one way in: shortcuts must not open the portfolio behind it.
  assert.equal(await page.locator('#boot button').count(),1)
  await page.keyboard.press('p')
  assert.equal(await page.locator('#portfolio').isVisible(),false)
  // Both first clips arrive with the loader, and the TV survives a dead connection after it.
  await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>2))
  await page.click('#start')
  await page.waitForSelector('#boot',{state:'hidden'})
  await view('diorama')
  await page.waitForTimeout(1800)
  // Observe actual rendered camera positions, independent of the UI state label.
  await page.evaluate(async()=>{
    const module=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname.endsWith('/room.js'))
    window.room=await import(module.name)
    const {scene}=window.room
    scene.onAfterRender=(renderer,_,cam)=>{
      window.eye=cam.position.toArray()
      window.facing=cam.getWorldDirection(cam.position.clone()).toArray()
      window.signX=cam.position.clone().set(0,-.08,2.833).project(cam).x
      window.signY=cam.position.clone().set(0,-.08,2.833).project(cam).y
      window.screens=room.monitors.map(screen=>{
        screen.geometry.computeBoundingBox()
        const bounds=screen.geometry.boundingBox
        return [bounds.min,bounds.max].map(point=>screen.localToWorld(point.clone()).project(cam).toArray())
      })
    }
  })
  await page.waitForFunction(()=>window.eye)
  // Clicks count only once the opening move has landed, and a busy computer draws that move slowly.
  await page.waitForFunction(()=>{const at=eye.join();window.rested=at===window.restedAt?rested+1:0;window.restedAt=at;return rested>20})
  async function dragAxes(){
    const x=width/2,y=mobile?422:290
    await page.mouse.move(x,y)
    await page.mouse.down()
    const look=()=>page.evaluate(()=>[Math.atan2(facing[0],-facing[2]),-Math.asin(facing[1])])
    const start=await look()
    for(const [dx,dy] of [[0,48],[0,-48],[48,0],[-48,0]]){
      await page.mouse.move(x+dx,y+dy,{steps:4})
      const after=await look()
      const angle=dx?after[0]-start[0]:after[1]-start[1]
      assert.ok(Math.sign(dx||dy)*angle>.06,`drag ${dx},${dy}: ${angle} rad`)
      await page.mouse.move(x,y,{steps:4})
      assert.ok((await look()).every((a,i)=>Math.abs(a-start[i])<.001))
    }
    await page.mouse.up()
  }
  assert.equal(await page.locator('#direct').count(),0)
  await page.click('#sound')
  await page.waitForFunction(()=>document.querySelector('audio').muted)
  if(!mobile){
    await page.mouse.move(450,290)
    await page.mouse.down()
    const before=await page.evaluate(()=>signX)
    await page.mouse.move(600,290,{steps:6})
    await page.mouse.up()
    await page.waitForFunction(x=>signX>x+.04,before)
    await page.mouse.down()
    const vertical=await page.evaluate(()=>signY)
    await page.mouse.move(600,210,{steps:6})
    await page.mouse.up()
    await page.waitForFunction(y=>signY>y+.025,vertical)
    await page.mouse.down()
    await page.mouse.move(600,290,{steps:6})
    await page.mouse.up()
    await page.waitForFunction(y=>Math.abs(signY-y)<.025,vertical)
    await page.mouse.move(450,290)
    await page.mouse.move(50,75)
    await page.waitForTimeout(850)
    const left=await page.evaluate(()=>window.eye)
    await page.mouse.move(width-50,490)
    await page.waitForFunction(([x,y])=>eye[0]<x-1 && eye[1]>y+.35,left)
    await view('diorama')
    await page.mouse.move(450,290)
    await page.mouse.down()
    await page.mouse.move(280,290,{steps:6})
    await page.mouse.up()
    await view('diorama')
    await page.mouse.click(450,290)
  }else await page.touchscreen.tap(195,422)
  await view('room')
  await page.waitForFunction(()=>eye[2]===2.05)
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.1)
  await dragAxes()
  if(!mobile){
    // The view must travel less than the cursor, or turning feels too fast.
    await page.mouse.move(450,290)
    await page.mouse.down()
    const from=await page.evaluate(()=>facing[0])
    await page.mouse.move(550,290,{steps:5})
    const turned=Math.asin(await page.evaluate(()=>facing[0]))-Math.asin(from)
    await page.mouse.move(450,290,{steps:5})
    await page.mouse.up()
    assert.ok(turned>.1 && turned<.2,`100 px turned ${turned} rad`)
  }
  assert.ok(await page.isVisible('#back'))
  await page.click('#sound')
  await page.waitForFunction(()=>!document.querySelector('audio').muted && !document.querySelector('audio').paused)
  assert.equal(await page.getAttribute('#volume','max'),'50')
  await page.waitForFunction(()=>room.television.some(o=>o.material.map?.isVideoTexture))
  const firstClip=await page.evaluate(()=>[...document.querySelectorAll('video')].find(v=>!v.paused).currentSrc)
  await page.waitForFunction(src=>[...document.querySelectorAll('video')].some(v=>v.currentSrc!==src && v.muted && v.duration===5 && !v.paused && v.currentTime>.1),firstClip)
  await page.keyboard.press('p')
  await page.waitForSelector('#bio:visible')
  assert.equal(await page.getAttribute('html','lang'),'en')
  assert.match(await page.innerText('#bio'),/Telkom University Surabaya[\s\S]*DBKlik/)
  await page.click('nav [data-page=experience]')
  assert.match(await page.innerText('#experience'),/HRIS[\s\S]*SPARK/)
  await page.click('nav [data-page=study]')
  assert.match(await page.innerText('#study'),/MyJalan/)
  await page.click('#lang')
  assert.match(await page.innerText('#study'),/IPK 3,62/)
  await page.click('nav [data-page=contact]')
  // The open tab stays readable while the pointer still rests on it.
  await page.waitForTimeout(300)
  assert.ok(await page.locator('nav [data-page=contact]').evaluate(el=>el.matches(':hover') && getComputedStyle(el).color!==getComputedStyle(el).backgroundColor))
  await page.click('#preview')
  for(const lang of ['en','id']){
    await page.click(`#reader [data-cv=${lang}]`)
    assert.equal(await page.getAttribute(`#cv [data-cv=${lang}]`,'aria-pressed'),'true')
    const download=page.waitForEvent('download')
    await page.click('#save')
    const file=await download
    assert.equal(file.suggestedFilename(),`Afrizal-Rizky-Setyawan-${lang}-ats.pdf`)
    assert.equal(require('node:fs').readFileSync(await file.path()).subarray(0,4).toString(),'%PDF')
    await page.waitForFunction(lang=>document.querySelectorAll('#document img').length===1 && [...document.querySelectorAll('#document img')].every(img=>img.src.includes('/'+lang+'-') && img.naturalWidth>1000),lang)
    assert.equal(await page.locator('#contact [download]').count(),1)
    await page.locator('.sheet').first().click()
    assert.ok(await page.locator('.sheet').first().evaluate(el=>el.scrollWidth>el.clientWidth))
  }
  // Escape closes the reader only; the portfolio stays open underneath.
  await page.keyboard.press('Escape')
  await page.waitForSelector('#reader',{state:'hidden'})
  assert.ok(await page.isVisible('#contact'))
  await page.click('#exit')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>room.glass.material.uniforms.seconds.value===0)
  await menu('lounge')
  await view('lounge')
  await dragAxes()
  await page.keyboard.press('3')
  await view('workspace')
  await dragAxes()
  assert.ok(await page.evaluate(()=>screens.every(points=>points.every(([x,y,z])=>Math.abs(x)<1 && Math.abs(y)<1 && z<1))))
  const seated=await page.evaluate(()=>screens)
  const [x,y]=await page.evaluate(()=>{
    const [a,b]=screens[0]
    return [(2+a[0]+b[0])*innerWidth/4,(2-a[1]-b[1])*innerHeight/4]
  })
  if(mobile)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  await page.waitForSelector('#bio:visible')
  assert.deepEqual(await page.evaluate(()=>screens),seated)
  await page.click('nav [data-page=work]')
  await page.waitForSelector('#work:visible')
  await page.waitForSelector('#lines button:visible')
  const verse=page.locator('#lines button').nth(2)
  const words=await verse.textContent()
  if(mobile)await verse.tap()
  else await verse.click()
  await page.waitForFunction(words=>!document.getElementById('lyric').hidden &&
    document.getElementById('lyric').textContent===words &&
    document.querySelector('#lines [aria-current]')?.textContent===words,words)
  if(!mobile){
    const scroll=await page.locator('#lines').evaluate(el=>el.scrollTop)
    await page.locator('#lines').hover()
    await page.mouse.wheel(0,360)
    await page.waitForFunction(before=>document.querySelector('#lines').scrollTop>before+100,scroll)
    assert.deepEqual(await page.evaluate(()=>screens),seated)
  }
  await page.click('#exit')
  await view('workspace')
  for(const direction of [1,-1]){
    for(let n=0;n<3;n++){
      await page.mouse.move(direction>0?30:width-30,260)
      await page.mouse.down()
      await page.mouse.move(direction>0?width-30:30,260,{steps:4})
      await page.mouse.up()
    }
    const [side,,depth]=await page.evaluate(()=>facing)
    assert.ok(direction>0?side>.93 && depth>0 && depth<.27:side<-.89 && depth<0)
  }
  await page.keyboard.press('1')
  await view('room')
  await page.keyboard.press('f')
  assert.ok(await page.evaluate(()=>room.scene.children.some(o=>o.userData.action==='fridge' && o.isGroup && o.rotation.y>1)))
  await page.keyboard.press('f')
  if(!mobile){
    await page.keyboard.press('r')
    await page.mouse.click(553,347)
    await view('workspace')
    assert.ok(await page.isHidden('#portfolio'))
    await page.keyboard.press('1')
    for(let n=0;n<2;n++){
      await page.mouse.move(90,290)
      await page.mouse.down()
      await page.mouse.move(572,290,{steps:8})
      await page.mouse.up()
    }
    await page.mouse.click(394,345)
    assert.ok(await page.evaluate(()=>room.scene.children.some(o=>o.isGroup && o.userData.action==='fridge' && o.rotation.y>1)))
    await page.mouse.click(394,345)
    const before=await page.evaluate(()=>[...document.querySelectorAll('video')].find(v=>!v.paused).id)
    await page.mouse.click(137,218)
    await page.waitForFunction(id=>document.getElementById(id).paused,before)
    await view('room')
    assert.ok(await page.isHidden('#portfolio'))
  }
  await page.keyboard.press('m')
  await page.waitForSelector('#player:visible')
  assert.equal(await page.locator('input[type=file]').count(),0)
  assert.equal(await page.locator('#tracks button').count(),2)
  // Transport: next changes the song, scrubbing moves it, previous restarts it.
  const song=await page.textContent('#track')
  await page.click('#next')
  await page.waitForFunction(old=>document.querySelector('#track').textContent!==old && document.querySelector('audio').currentTime>.1,song)
  await page.locator('#seek').evaluate(el=>{el.value=60;el.dispatchEvent(new Event('input'))})
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>=60 && document.querySelector('#elapsed').textContent.startsWith('1:0'))
  await page.click('#previous')
  await page.waitForFunction(()=>document.querySelector('audio').currentTime<5)
  for(const [button,file] of [['watson','watson.mp3'],['love','in-love.mp3']]){
    // The track may already be playing, so wait for its reload before seeking.
    await page.evaluate(()=>{window.reloaded=false;document.querySelector('audio').addEventListener('emptied',()=>{window.reloaded=true},{once:true})})
    await page.click('#'+button)
    await page.waitForFunction(file=>{
      const audio=document.querySelector('audio')
      return window.reloaded&&new URL(audio.currentSrc).pathname.endsWith(file)&&audio.currentTime>.1
    },file)
    const version=await page.evaluate(()=>room.monitors[1].material.map.version)
    await page.locator('audio').evaluate((audio,t)=>audio.currentTime=t,button==='love'?10:30)
    await page.waitForFunction(([prefix,version])=>{
      const line=document.querySelector('#lyric').textContent
      return line.startsWith(prefix)&&document.querySelector('#radioLine').textContent===line&&room.monitors[1].material.map.version>version
    },[button==='love'?"We're coming":"Didn't mean",version])
    await page.locator('#lines button').nth(1).click()
    await page.waitForFunction(time=>Math.abs(document.querySelector('audio').currentTime-time)<1.5,
      require('./lyrics.json')[button].filter(([,line])=>line)[1][0])
  }
  await page.click('#exit')
  await view('room')
  await page.focus('canvas')
  await page.keyboard.press('Enter')
  await view('monitor')
  await page.waitForSelector('#bio:visible')
  await page.click('#mute')
  await page.waitForFunction(()=>document.querySelector('audio').paused && document.querySelector('#lyric').hidden)
  await page.click('nav [data-page=work]')
  await page.waitForSelector('#work:visible')
  assert.equal(await page.locator('#work .project').count(),6)
  await page.keyboard.press('Escape')
  await menu('city')
  await view('window')
  await dragAxes()
  await page.mouse.move(width/2,300)
  await page.mouse.down()
  await page.mouse.move(width/2+60,320)
  const time=()=>page.evaluate(()=>room.glass.material.uniforms.seconds.value)
  assert.equal(await time(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  const first=await time()
  await page.waitForTimeout(700)
  assert.ok(await time()>first)
  await page.mouse.up()
  assert.deepEqual(errors,[])
  await page.close()
  console.log(width,'passed')
}
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
  try{for(const width of process.env.WIDTH?[+process.env.WIDTH]:[900,390])await check(browser,width)}
  finally{await browser.close()}
})()
