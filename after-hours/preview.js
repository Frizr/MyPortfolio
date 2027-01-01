import {radioPlayer,onAir} from './radio.js'
import {skyline} from './scope.js'
import {rainfall} from './rain.js'
import {chip} from './kuro-run.js'

const $=id=>document.getElementById(id)
const viewer=$('viewer'),poster=viewer.firstElementChild,desk=$('portfolio')
const pages=[...desk.querySelectorAll('section')]
const translations=[...document.querySelectorAll('[data-id]')].map(el=>[el,el.textContent])
const names=['diorama','room','monitor','window','lounge','workspace','arcade']
const text=(en,id)=>english?en:id
let english=true,camera,stage=-1,origin=0,lamp=0,subtitles=true,failed=false
let hintTimer,cvLang='en',shown
const rain=rainfall(),blip=chip(()=>$('audio').muted)
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'})
function localTime(){$('clock').textContent=clock.format(new Date())}
localTime()
setInterval(localTime,15000)
const cv=import.meta.glob('./cv/*-ats.pdf',{eager:true,import:'default',query:'?url'})
const previews=import.meta.glob('./cv/*.webp',{eager:true,import:'default',query:'?url'})
// Each CV page is fetched once and the same picture is shown again on every visit.
const sheets={}
function sheet(lang){
  if(sheets[lang])return sheets[lang]
  const img=sheets[lang]=new Image()
  img.alt=`CV ${lang.toUpperCase()}`
  img.addEventListener('error',()=>{delete sheets[lang]})
  img.src=previews[`./cv/${lang}-1.webp`]
  return img
}
// Pictures come in once the room is ready, before the songs: a visitor should not wait on a click.
function warm(){
  for(const img of document.querySelectorAll('#work img'))img.loading='eager'
  sheet('en')
  sheet('id')
}
function downloads(){
  const file=`Afrizal-Rizky-Setyawan-${cvLang}-ats.pdf`
  for(const link of [$('ats'),$('save')]){
    link.href=cv['./cv/'+file]
    link.download=file
  }
  for(const button of document.querySelectorAll('[data-cv]'))button.setAttribute('aria-pressed',String(button.dataset.cv===cvLang))
  $('cover').src=previews[`./cv/${cvLang}-1.webp`]
  if($('reader').open)previewCV()
}
function previewCV(){
  const zoom=document.createElement('button')
  zoom.className='sheet'
  const show=expanded=>{
    zoom.setAttribute('aria-pressed',String(expanded))
    zoom.ariaLabel=expanded?text('Fit page','Perkecil halaman'):text('Zoom page','Perbesar halaman')
  }
  show(false)
  zoom.onclick=()=>show(zoom.getAttribute('aria-pressed')!=='true')
  const img=sheet(cvLang)
  if(!img.complete){
    zoom.ariaBusy='true'
    zoom.dataset.wait=text('Loading CV…','Memuat CV…')
    img.addEventListener('load',()=>{zoom.ariaBusy=null},{once:true})
    img.addEventListener('error',()=>{
      if(!zoom.isConnected)return
      const note=document.createElement('p')
      note.role='alert'
      note.textContent=text('The preview did not load. Download the PDF, or choose the language again.','Pratinjau gagal dimuat. Unduh PDF-nya, atau pilih bahasanya lagi.')
      zoom.replaceWith(note)
    },{once:true})
  }
  zoom.append(img)
  $('document').replaceChildren(zoom)
  $('document').scrollTop=0
}
$('preview').onclick=()=>{
  $('reader').showModal()
  previewCV()
}
$('shut').onclick=()=>$('reader').close()
$('reader').onclick=e=>{if(e.target===$('reader'))$('reader').close()}
for(const button of document.querySelectorAll('[data-cv]'))button.onclick=()=>{cvLang=button.dataset.cv;downloads()}
downloads()
const touch=()=>matchMedia('(pointer:coarse)').matches
function hint(message,delay=3400){
  clearTimeout(hintTimer)
  $('hint').hidden=!message
  $('hint').textContent=message
  if(delay)hintTimer=setTimeout(()=>$('hint').hidden=true,delay)
}
const list=$('lines')
let song,activeLine,followTimer
function followLine(){
  if(!activeLine||$('lyrics').hidden)return
  list.scrollTo({top:activeLine.offsetTop-list.offsetTop+(activeLine.offsetHeight-list.clientHeight)/2,
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
function browseLines(){
  clearTimeout(followTimer)
  followTimer=setTimeout(()=>{followTimer=null;followLine()},5000)
}
for(const event of ['wheel','touchmove','keydown'])list.addEventListener(event,browseLines,{passive:true})
list.addEventListener('pointermove',e=>{if(e.buttons&1)browseLines()})
$('tuner').onclick=()=>dashboard('player')
function renderLines(track,lines,cue){
  if(song!==lines){
    song=lines
    clearTimeout(followTimer)
    followTimer=null
    $('tuner').querySelector('strong').textContent=track.split(' · ')[0]
    $('lyrics').style.setProperty('--cover',track.startsWith('Watson')?'#a34432':'#485897')
    list.replaceChildren()
    list.scrollTop=0
    lines.forEach(([time,line],i)=>{
      if(!line)return
      const button=document.createElement('button')
      button.textContent=line
      button.dataset.cue=i
      button.onclick=()=>{
        clearTimeout(followTimer)
        followTimer=null
        radio.seek(time)
      }
      list.append(button)
    })
  }
  activeLine?.removeAttribute('aria-current')
  activeLine=list.querySelector(`[data-cue="${cue}"]`)
  activeLine?.setAttribute('aria-current','true')
  if(!followTimer)followLine()
}
const radio=radioPlayer((track,playing,lines,cue)=>{
  renderLines(track,lines,cue)
  const line=lines[cue]?.[1]||''
  const [title,artist]=track.split(' · ')
  $('track').textContent=title
  $('artist').textContent=artist
  $('music').firstElementChild.textContent=title
  $('music').lastElementChild.textContent=artist
  desk.dataset.song=title.startsWith('Watson')?'watson':'love'
  desk.classList.toggle('playing',playing)
  for(const id of ['watson','love'])$(id).toggleAttribute('data-on',id===desk.dataset.song)
  for(const id of ['mute','play'])$(id).ariaLabel=playing?text('Pause radio','Jeda radio'):text('Play radio','Putar radio')
  $('previous').ariaLabel=text('Previous song','Lagu sebelumnya')
  $('next').ariaLabel=text('Next song','Lagu berikutnya')
  $('seek').ariaLabel=text('Song position','Posisi lagu')
  scope()
  $('radioLine').textContent=line
  const span=document.createElement('span')
  span.textContent=line
  $('lyric').replaceChildren(span)
  $('lyric').hidden=!subtitles||!line
  camera?.caption(track,playing,lines,cue)
},error=>{$('error').textContent=error?text('Playback stopped. Press play to retry.','Pemutaran terhenti. Tekan putar untuk mencoba lagi.'):''},(time,length)=>{
  // Four updates a second are plenty; styles must not be recalculated every frame.
  if(shown===(shown=Math.floor(time*4)+length*1e5+!$('player').hidden*.5))return
  desk.style.setProperty('--played',Math.min(1,time/length))
  if($('player').hidden)return
  const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
  $('elapsed').textContent=clock(time)
  $('length').textContent=clock(length)
  $('seek').max=Math.floor(length)
  $('seek').value=time
  $('seek').setAttribute('aria-valuetext',`${clock(time)} / ${clock(length)}`)
})
// Draw only while the player is on screen and the towers still have light to lose.
let scopeFrame,scopeLast=0
function scope(now=performance.now()){
  cancelAnimationFrame(scopeFrame)
  if($('player').hidden||desk.hidden)return
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  let more=true
  if(still||now-scopeLast>=33){
    scopeLast=now
    more=skyline($('scope'),still?null:radio.levels(),getComputedStyle(desk).getPropertyValue('--tone'))||desk.classList.contains('playing')
  }
  if(more&&!still)scopeFrame=requestAnimationFrame(scope)
}
$('seek').oninput=e=>radio.scrub(e.target.valueAsNumber)
$('play').onclick=radio.toggle
$('previous').onclick=()=>radio.step(-1)
$('next').onclick=()=>radio.step(1)
function level(){
  $('volume').style.setProperty('--at',$('volume').value/$('volume').max)
  rain.volume($('volume').valueAsNumber/60)
}
$('volume').addEventListener('input',level)
level()
function soundLabel(){
  const muted=$('audio').muted
  $('sound').setAttribute('aria-pressed',String(muted))
  $('sound').querySelector('span').textContent=muted?text('Unmute','Bunyikan'):text('Mute','Bisukan')
}
$('sound').onclick=()=>{$('audio').muted=!$('audio').muted}
$('audio').onvolumechange=()=>{soundLabel();rain.mute($('audio').muted)}
for(const event of ['playing','pause'])$('audio').addEventListener(event,()=>rain.duck(event==='playing'))
function labels(){
  soundLabel()
  document.documentElement.lang=english?'en':'id'
  for(const [el,en] of translations)el.textContent=english?en:el.dataset.id
  $('lang').textContent=english?'ID':'EN'
  $('lang').ariaLabel=english?'Bahasa Indonesia':'English'
  $('volume').ariaLabel=text('Volume','Volume suara')
  $('lamp').lastElementChild.textContent=text(['Bright','Dim','Off'],['Terang','Redup','Mati'])[lamp]
  $('captions').lastElementChild.textContent=subtitles?text('On','Aktif'):text('Off','Mati')
  const canvas=viewer.querySelector('canvas')
  if(canvas)canvas.ariaLabel=text('Apartment 047. Enter to explore, P for portfolio, Esc to return.','Apartemen 047. Enter untuk masuk, P untuk profil, Esc untuk kembali.')
  radio.refresh()
}
function select(id){
  for(const section of pages)section.hidden=section.id!==id
  for(const button of document.querySelectorAll('[data-page]')){
    if(button.dataset.page===id)button.setAttribute('aria-current','page')
    else button.removeAttribute('aria-current')
  }
  $('pages').scrollTop=0
  desk.dataset.tab=id
  if(id==='player')radio.refresh()
}
function reveal(){
  if(stage!==2||!desk.hidden)return
  desk.hidden=false
  $('back').hidden=true
  scope()
  $('pages').focus({preventScroll:true})
}
function dashboard(id='bio'){
  $('boot').hidden=true
  warm()
  select(id)
  if(!desk.hidden)return
  if(stage!==2)origin=Math.max(0,stage)
  if(!camera||failed){
    stage=2
    desk.classList.add('standalone')
    hint('')
    reveal()
  }else if(stage!==2)go('monitor')
}
function go(to){
  if(['bio','work','contact'].includes(to))return dashboard(to)
  if(to==='channel')return nextClip()
  if(to==='radio')return dashboard(onAir?'player':'experience')
  if(to==='lamp' && camera){
    lamp=camera.light()
    labels()
    return
  }
  // The wall switch: everything out for the city, or everything back on.
  if(to==='switch' && camera){
    lamp=camera.light(lamp===2?0:2)
    blip('switch')
    labels()
    hint(lamp===2?text('Lights out. Night City is yours','Lampu mati. Nikmati Night City')+(touch()?'':text(' · L turns them on',' · L untuk menyalakan')):'')
    return
  }
  if(to===2)return dashboard()
  if(!camera||failed){
    desk.hidden=true
    stage=-1
    return
  }
  desk.hidden=true
  // A direct link arrives without a click, and browsers refuse sound before one.
  if(stage===0 && to!==0 && navigator.userActivation?.hasBeenActive!==false)radio.start()
  stage=to==='monitor'?2:to
  if(stage===0)currentVideo?.pause()
  else if(!currentVideo)nextClip()
  else if(currentVideo.paused)currentVideo.play().catch(()=>nextClip())
  viewer.dataset.view=names[stage]
  rain.start()
  rain.place(stage)
  $('back').hidden=stage===0
  viewer.querySelector('canvas').focus({preventScroll:true})
  camera.move(stage)
  radio.refresh()
  hint(stage===1?touch()?text('Tap the chair, the arcade or the light switch','Ketuk kursi, mesin arcade atau saklar lampu'):text('Click the chair to sit · 1–5 change views · L lights','Klik kursi untuk duduk · 1–5 ganti sudut · L lampu'):
    stage!==6?'':touch()?text('Tap to start · hold a side to steer · second finger boosts','Ketuk untuk mulai · tahan sisi layar untuk menyetir · jari kedua untuk ngebut'):
    text('Enter to start · ← → steer · Space boosts','Enter untuk mulai · ← → menyetir · Spasi ngebut'),stage===6?6000:undefined)
}
function back(){
  // The cabinet stands on the desk, so leaving it means sitting back at the computer.
  if(stage>0)go(stage===2?origin:stage===6?5:stage>1?1:0)
}
for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>select(b.dataset.page)
$('back').onclick=back
$('exit').onclick=back
$('lang').onclick=()=>{english=!english;labels()}
$('mute').onclick=radio.toggle
$('captions').onclick=()=>{subtitles=!subtitles;labels()}
$('city').onclick=()=>go(3)
$('channel').onclick=()=>nextClip()
$('lounge').onclick=()=>go(4)
$('deskView').onclick=()=>go(5)
$('lamp').onclick=()=>go('lamp')
$('arcade').onclick=()=>go(6)
$('enter').onclick=()=>go(0)
$('reset').onclick=()=>{camera?.resetRoom();go(1)}
document.addEventListener('keydown',e=>{
  if($('reader').open||!$('boot').hidden)return
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(e.key==='Escape')back()
  if(e.target.matches('input,select,audio'))return
  if(e.key.toLowerCase()==='p')dashboard()
  if(e.key.toLowerCase()==='m'&&onAir)dashboard('player')
  if(e.key.toLowerCase()==='l'&&stage>0&&stage!==2)go('switch')
  if(e.code==='Space'&&stage!==6&&!e.repeat&&!e.target.matches('button,a')){e.preventDefault();radio.toggle()}
})
const clips=import.meta.glob('./tv-*.mp4',{eager:true,import:'default',query:'?url'})
const videos=[$('video'),$('nextVideo')]
let currentVideo
function prepare(video){
  const source=video===videos[0]?'a':'b'
  const choices=Object.entries(clips).filter(([path,url])=>path.startsWith(`./tv-${source}-`) && new URL(url,location.href).href!==video.src)
  const [path,url]=choices[Math.floor(Math.random()*choices.length)]
  video.dataset.clip=Object.keys(clips).sort().indexOf(path)
  video.src=url
}
function nextClip(){
  const previous=currentVideo
  currentVideo=previous===videos[0]?videos[1]:videos[0]
  previous?.pause()
  if(!currentVideo.src)prepare(currentVideo)
  currentVideo.play().catch(error=>{if(stage>0&&error.name!=='AbortError')hint(text('TV playback unavailable','Video TV tidak tersedia'))})
  prepare(currentVideo===videos[0]?videos[1]:videos[0])
}
for(const video of videos)video.onended=()=>{
  if(video!==currentVideo)return
  // A clip that has not arrived must not black out the TV: play this one again and ask for another.
  const next=video===videos[0]?videos[1]:videos[0]
  if(next.readyState>2)return nextClip()
  prepare(next)
  video.play().catch(()=>{})
}
// A request can hang without ever failing. Ask again while not even the header has arrived.
setInterval(()=>{
  if(document.hidden)return
  for(const video of videos){
    if(!video.src||video.readyState)continue
    prepare(video)
    if(video===currentVideo&&stage>0)video.play().catch(()=>{})
  }
},5000)
function fallback(error){
  console.error(error)
  failed=true
  $('lyrics').hidden=true
  $('exit').hidden=true
  camera=null
  viewer.replaceChildren(poster)
  for(const id of ['arcade','city','channel','deskView','lounge','lamp','reset','enter'])$(id).disabled=true
  dashboard()
  desk.classList.add('standalone')
}
labels()
// Off air, the upright monitor lists the stack instead of lyrics.
document.body.classList.toggle('silent',!onAir)
function skills(){
  const lines=['Laravel','PHP','Flutter','Dart','React','TypeScript','MySQL','Firebase','Tailwind','Git'].map((name,i)=>[i,name])
  let at=1
  const show=()=>camera?.caption(text('Tech stack','Keahlian'),true,lines,at,'AFRIZAL   /   047')
  show()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  setInterval(()=>{if(!document.hidden){at=(at+1)%lines.length;show()}},2200)
}
// Loader: windows light up with real progress and the lift climbs to match.
const boot=$('boot'),panes=[]
for(let i=0;i<32;i++){
  const pane=document.createElementNS('http://www.w3.org/2000/svg','rect'),column=i%4,floor=Math.floor(i/4)
  for(const [key,value] of Object.entries({x:[70,90,138,158][column],y:212-floor*19,width:12,height:11}))pane.setAttribute(key,value)
  pane.style.setProperty('--on',['#ffc93c','#ffc93c','#36e3f0','#ff3b4d'][(i*7+floor)%4])
  $('windows').append(pane)
  panes.push(pane)
}
const order=panes.map((pane,i)=>[pane,Math.floor(i/4)*4+(i*5+3)%4]).sort((a,b)=>a[1]-b[1]).map(a=>a[0])
// A #portfolio link still waits for the loader, then flies straight to the monitor.
const direct=location.hash==='#portfolio'
let progress=0,loaded=6,booted=false
addEventListener('loading',e=>{loaded=Math.max(loaded,25+60*e.detail)})
function advance(){
  if(boot.hidden)return
  progress=Math.min(loaded,progress+Math.max(booted?2:.35,(loaded-progress)*(booted?.3:.11)))
  const whole=Math.floor(progress)
  $('percent').textContent=whole
  $('block').setAttribute('aria-valuenow',whole)
  order.forEach((pane,i)=>pane.classList.toggle('on',(i+1)/order.length*100<=progress))
  $('lift').style.transform=`translateY(${-1.33*progress}px)`
  if(progress<100||!booted){requestAnimationFrame(advance);return}
  boot.classList.add('done')
  if(direct){setTimeout(enter,400);return}
  $('start').hidden=false
  $('start').focus({preventScroll:true})
}
requestAnimationFrame(advance)
function enter(){
  boot.classList.add('leave')
  setTimeout(()=>{boot.hidden=true},1000)
  if(direct){
    select('bio')
    go('monitor')
    return
  }
  radio.start()
  rain.start()
  camera.intro()
  viewer.querySelector('canvas').focus({preventScroll:true})
  hint(text('Click the apartment to enter','Klik apartemen untuk masuk'),6000)
}
$('start').onclick=enter
rain.prepare()
import('./camera.js').then(async({start})=>{
  camera=start(viewer,go,fallback,radio.sound,reveal,followLine,blip)
  // Fetched while the loader is up: an idle connection can die before the visitor walks in.
  videos.forEach(prepare)
  stage=0
  viewer.dataset.view=names[0]
  labels()
  if(!onAir)skills()
  desk.classList.remove('standalone')
  await Promise.race([camera.ready,new Promise(done=>setTimeout(done,30000))])
  warm()
  // Start the video decoder now, not in the middle of walking in.
  nextClip()
  currentVideo.addEventListener('playing',()=>{if(stage===0)currentVideo.pause()},{once:true})
  loaded=100
  booted=true
}).catch(fallback)
