// Looks for bugs the way a visitor would run into them. Run with `npm test`.
//   ONLY=loader npm test   runs the cases whose name contains "loader"
//   SEED=123 npm test      repeats a random walk that failed
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const fs=require('node:fs')

const url=process.env.PREVIEW_URL||'http://127.0.0.1:4187/after-hours/'
const seed=Number(process.env.SEED)||Math.floor(Math.random()*1e6)
const sizes={desktop:{width:1280,height:720},phone:{width:390,height:844}}
const tabs=['bio','experience','work','study','contact']

// Opens a page that collects everything a visitor would call broken.
async function open(browser,size,{hash='',before,...options}={}){
  const context=await browser.newContext({viewport:sizes[size],hasTouch:size==='phone',...options})
  const page=await context.newPage()
  const faults=[]
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>faults.push(`page error: ${e.message}`))
  page.on('console',m=>{if(m.type()==='error')faults.push(`console: ${m.text().slice(0,200)}`)})
  page.on('response',r=>{if(r.status()>=400)faults.push(`${r.status()} ${r.url()}`)})
  await page.addInitScript(()=>{
    // Mail and outside links must not leave the test.
    addEventListener('click',e=>{if(e.target.closest?.('a[href^="mailto:"],a[target=_blank]'))e.preventDefault()},true)
    // Watch every frame for a portfolio that shows during loading or outside the monitor.
    window.early=0
    window.flat=0
    const watch=()=>{
      const desk=document.getElementById('portfolio'),boot=document.getElementById('boot')
      if(desk&&!desk.hidden){
        if(boot&&!boot.hidden&&!boot.classList.contains('leave'))early++
        if(desk.classList.contains('standalone'))flat++
      }
      requestAnimationFrame(watch)
    }
    requestAnimationFrame(watch)
  })
  if(before)await before(page)
  await page.goto(url+hash)
  return {page,faults,close:()=>context.close()}
}
const enter=async page=>{
  await page.click('#start')
  await page.waitForSelector('#boot',{state:'hidden'})
}
const portfolio=page=>page.waitForSelector('#portfolio:visible')
const direct={hash:'#portfolio',reducedMotion:'reduce'}

const cases={
  async 'loader stays up until the room is ready'(browser,size){
    for(const hash of ['','#portfolio']){
      const {page,faults,close}=await open(browser,size,{hash})
      if(hash)await portfolio(page)
      else await enter(page)
      assert.equal(await page.evaluate(()=>early),0,`portfolio showed during loading (${hash||'no hash'})`)
      assert.equal(await page.evaluate(()=>flat),0,`flat portfolio showed (${hash||'no hash'})`)
      assert.equal(await page.getAttribute('#viewer','data-view'),hash?'monitor':'diorama')
      assert.deepEqual(faults,[])
      await close()
    }
  },
  async 'portfolio still opens when 3D cannot start'(browser,size){
    const broken={
      'no WebGL':page=>page.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:original.call(this,type,...rest)}
      }),
      '3D file missing':page=>page.route(/camera[^/]*\.js/,route=>route.abort()),
    }
    for(const [name,before] of Object.entries(broken)){
      const {page,close}=await open(browser,size,{before})
      await portfolio(page).catch(()=>assert.fail(`stuck on the loader: ${name}`))
      for(const tab of tabs){
        await page.click(`nav [data-page=${tab}]`)
        assert.ok(await page.isVisible(`#${tab}`),`${tab} does not open: ${name}`)
      }
      await close()
    }
  },
  async 'every tab is complete in both languages'(browser,size){
    const {page,faults,close}=await open(browser,size,direct)
    await portfolio(page)
    const english={}
    for(const language of ['en','id']){
      if(language==='id')await page.click('#lang')
      for(const tab of tabs){
        await page.click(`nav [data-page=${tab}]`)
        const problems=await page.evaluate(async tab=>{
          const list=[],section=document.getElementById(tab),pages=document.getElementById('pages')
          for(const image of section.querySelectorAll('img')){
            image.scrollIntoView({block:'center'})
            await Promise.race([image.decode().catch(()=>{}),new Promise(done=>setTimeout(done,4000))])
            if(!image.naturalWidth){list.push(`image missing: ${image.src}`);continue}
            const real=image.naturalWidth/image.naturalHeight,shown=image.clientWidth/image.clientHeight
            if(getComputedStyle(image).objectFit==='fill'&&Math.abs(real/shown-1)>.04)list.push(`image stretched: ${image.src}`)
          }
          if(section.querySelector('video'))list.push('video in the portfolio')
          if(pages.scrollWidth>pages.clientWidth+1)list.push(`wider than the page by ${pages.scrollWidth-pages.clientWidth}px`)
          for(const element of section.querySelectorAll('h1,h2,h3,p,dd,dt,a,button')){
            if(!element.offsetParent||getComputedStyle(element).display==='inline')continue
            if(element.scrollWidth>element.clientWidth+2)list.push(`text cut off: ${element.textContent.trim().slice(0,40)}`)
          }
          for(const link of section.querySelectorAll('a'))if(!link.getAttribute('href'))list.push(`dead link: ${link.textContent}`)
          return list
        },tab)
        assert.deepEqual(problems,[],`${tab} (${language}): ${problems.join(', ')}`)
        const text=await page.$$eval(`#${tab} [data-id]`,all=>all.map(e=>e.textContent.trim()))
        assert.ok(text.every(Boolean),`${tab} has empty text (${language})`)
        if(language==='en')english[tab]=text
        else text.forEach((line,i)=>{if(line.split(' ').length>3)assert.notEqual(line,english[tab][i],`not translated: ${line.slice(0,60)}`)})
      }
    }
    assert.deepEqual(faults,[])
    await close()
  },
  async 'pictures are ready before they are opened'(browser,size){
    const {page,faults,close}=await open(browser,size,direct)
    await portfolio(page)
    // Still on the first tab: the project pictures must not wait for a click.
    await page.waitForFunction(()=>[...document.querySelectorAll('#work img')].every(i=>i.complete&&i.naturalWidth),null,{timeout:15000})
      .catch(()=>assert.fail('project pictures only load once the tab is open'))
    await page.waitForLoadState('networkidle',{timeout:5000}).catch(()=>{})
    const late=[]
    page.on('request',r=>{if(/\/cv\/.*\.(webp|jpg)|\/(en|id)-1/.test(r.url()))late.push(r.url())})
    await page.click('nav [data-page=contact]')
    await page.click('#preview')
    for(const language of ['id','en','id']){
      await page.click(`#reader [data-cv=${language}]`)
      const seen=await page.evaluate(()=>{const i=document.querySelector('#document img');return i.complete&&i.naturalWidth>1000&&i.src})
      assert.match(String(seen),new RegExp(`/${language}-`),`the ${language} CV is blank right after choosing it`)
    }
    assert.deepEqual(late,[],'CV pages are fetched again')
    assert.deepEqual(faults,[])
    await close()
  },
  async 'CV page says so when it cannot load'(browser,size){
    const {page,close}=await open(browser,size,{...direct,before:page=>page.route(/\/id-1\./,r=>r.request().resourceType()==='image'?r.abort():r.continue())})
    await portfolio(page)
    await page.click('nav [data-page=contact]')
    await page.click('#preview')
    await page.click('#reader [data-cv=id]')
    await page.waitForSelector('#document [role=alert]')
    await page.click('#reader [data-cv=en]')
    await page.waitForFunction(()=>document.querySelector('#document img')?.naturalWidth)
    await close()
  },
  async 'CV preview and download work'(browser,size){
    const {page,faults,close}=await open(browser,size,{...direct,acceptDownloads:true})
    await portfolio(page)
    await page.click('nav [data-page=contact]')
    for(const language of ['en','id']){
      await page.click(`#contact [data-cv=${language}]`)
      await page.click('#preview')
      await page.waitForFunction(language=>{
        const pages=[...document.querySelectorAll('#document img')]
        return pages.length&&pages.every(i=>i.naturalWidth&&i.src.includes(`/${language}-`))
      },language)
      const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
      assert.match(download.suggestedFilename(),new RegExp(`${language}-ats.*\\.pdf$`))
      assert.equal(fs.readFileSync(await download.path()).subarray(0,5).toString(),'%PDF-')
      await page.click('#shut')
      assert.ok(await page.isHidden('#reader'))
    }
    assert.deepEqual(faults,[])
    await close()
  },
  async 'light switch and arcade'(browser,size){
    const {page,faults,close}=await open(browser,size,{reducedMotion:'reduce'})
    const at=(view,why)=>page.waitForSelector(`#viewer[data-view=${view}]`).catch(()=>assert.fail(why))
    const lamp=()=>page.textContent('#lamp b')
    await enter(page)
    await page.keyboard.press('Enter')
    await at('room','Enter does not open the room')
    const lit=await lamp()
    await page.keyboard.press('l')
    assert.notEqual(await lamp(),lit,'L does not switch the lights off')
    await page.keyboard.press('l')
    assert.equal(await lamp(),lit,'L does not switch the lights back on')
    await page.keyboard.press('5')
    await at('arcade','5 does not open the arcade')
    const {width,height}=sizes[size]
    if(size==='phone')await page.touchscreen.tap(width/2,height/2)
    else await page.keyboard.press('Enter')
    // Nobody steers, so the run always ends in the scenery; the score must outlive it.
    await page.waitForFunction(()=>Number(localStorage.getItem('kuro-run'))>0,null,{timeout:90000}).catch(()=>assert.fail('a finished run leaves no record'))
    await page.keyboard.press('Escape')
    await at('workspace','leaving the arcade does not return to the computer')
    assert.deepEqual(faults,[])
    await close()
  },
  async 'random visitor breaks nothing'(browser,size){
    let state=seed+(size==='phone'?1:0)
    const random=n=>{state=(state*1103515245+12345)%2147483648;return Math.floor(state/2147483648*n)}
    const {page,faults,close}=await open(browser,size)
    const trail=[],{width,height}=sizes[size]
    await enter(page)
    const actions={
      async key(){
        const key=['1','2','3','4','5','l','f','p','m','Escape',' ','Tab','Enter','+','-','ArrowLeft'][random(16)]
        trail.push(`key ${key}`)
        await page.keyboard.press(key)
      },
      async click(){
        const x=random(width),y=random(height)
        trail.push(`click ${x},${y}`)
        await page.mouse.click(x,y)
      },
      async tab(){
        const tab=tabs[random(5)]
        trail.push(`tab ${tab}`)
        await page.evaluate(tab=>{const button=document.querySelector(`nav [data-page=${tab}]`);if(button.offsetParent)button.click()},tab)
      },
      async drag(){
        const x=random(width),y=random(height)
        trail.push(`drag ${x},${y}`)
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(random(width),random(height),{steps:4})
        await page.mouse.up()
      },
      async wheel(){
        const distance=random(1200)-600
        trail.push(`wheel ${distance}`)
        await page.mouse.wheel(0,distance)
      },
      async resize(){
        const size={width:360+random(1000),height:420+random(500)}
        trail.push(`resize ${size.width}x${size.height}`)
        await page.setViewportSize(size)
      },
      async rush(){
        trail.push('rush 1 4 p Escape 2')
        for(const key of ['1','4','p','Escape','2'])await page.keyboard.press(key)
      },
    }
    const names=Object.keys(actions),until=Date.now()+14000
    const story=why=>`${why}\nSEED=${seed}, last steps: ${trail.slice(-12).join(' > ')}`
    while(Date.now()<until){
      await actions[names[random(names.length)]]()
      await page.waitForTimeout(60+random(300))
      assert.deepEqual(faults,[],story(`something broke: ${faults[0]}`))
    }
    // Whatever happened, the visitor must still reach the portfolio and get out again.
    await page.setViewportSize(sizes[size])
    await page.evaluate(()=>{document.getElementById('reader').close();document.activeElement?.blur()})
    await page.keyboard.press('p')
    await portfolio(page).catch(()=>assert.fail(story('the portfolio no longer opens')))
    assert.equal(await page.getAttribute('#viewer','data-view'),'monitor',story('the room and the portfolio disagree'))
    assert.equal(await page.evaluate(()=>flat),0,story('flat portfolio showed'))
    await page.keyboard.press('Escape')
    await page.waitForSelector('#portfolio',{state:'hidden'}).catch(()=>assert.fail(story('Escape does not leave the portfolio')))
    assert.deepEqual(faults,[],story(`something broke: ${faults[0]}`))
    await close()
  },
}

async function links(){
  const site=fs.readFileSync(`${__dirname}/index.html`,'utf8')
  // LinkedIn refuses automated visitors, so its answer says nothing.
  const found=[...new Set([...site.matchAll(/<a[^>]+href="(https:[^"]+)"/g)].map(m=>m[1]))].filter(link=>!link.includes('linkedin.com'))
  const dead=await Promise.all(found.map(async link=>{
    const answer=await fetch(link,{signal:AbortSignal.timeout(10000)}).catch(()=>null)
    return [404,410].includes(answer?.status)&&link
  }))
  assert.deepEqual(dead.filter(Boolean),[],'dead links')
}

const command=(args,env)=>new Promise((done,fail)=>{
  const child=spawn(process.execPath,args,{cwd:`${__dirname}/..`,env:{...process.env,...env}})
  let output=''
  for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output+=data})
  child.on('exit',code=>code?fail(new Error(output)):done())
})
const awake=()=>fetch(url,{signal:AbortSignal.timeout(3000)}).then(answer=>answer.ok,()=>false)

;(async()=>{
  let server
  if(!await awake()){
    const {hostname,port}=new URL(url)
    server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host',hostname,'--port',port,'--strictPort'],{cwd:`${__dirname}/..`,stdio:'ignore'})
    for(let i=0;i<40&&!await awake();i++)await new Promise(done=>setTimeout(done,250))
  }
  const browser=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--mute-audio']})
  const jobs=[['project links answer',links]]
  for(const [name,job] of Object.entries(cases))for(const size of Object.keys(sizes))jobs.push([`${name}, ${size}`,()=>job(browser,size)])
  // The full tour also follows the lyrics, so it needs the songs that only exist on the owner's computer.
  if(fs.existsSync(`${__dirname}/lyrics.json`))for(const [size,WIDTH] of [['desktop','900'],['phone','390']])
    jobs.unshift([`full tour, ${size}`,()=>command(['after-hours/check.cjs'],{WIDTH})])
  else console.log('skip full tour: no local songs')
  const chosen=jobs.filter(([name])=>name.includes(process.env.ONLY||''))
  let failed=0
  console.log(`Seed ${seed}`)
  // Three at a time: more would starve the GPU and cause false alarms.
  await Promise.all([1,2,3].map(async()=>{
    for(let next;next=chosen.shift();){
      const [name,job]=next,start=Date.now()
      const error=await job().then(()=>null,e=>e)
      console.log(`${error?'FAIL':'ok  '} ${name} (${Math.round((Date.now()-start)/1000)}s)`)
      if(error){
        failed++
        console.log(`     ${error.message.split('\n').slice(0,16).join('\n     ')}`)
      }
    }
  }))
  await browser.close()
  server?.kill()
  console.log(failed?`${failed} failed`:'All passed')
  process.exitCode=failed?1:0
})()
