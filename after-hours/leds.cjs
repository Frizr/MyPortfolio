// Colours for the TV's LED tape: 16×9 per frame, 10 frames a second, one 50-row block per clip
// in file-name order. Run after changing a clip: node after-hours/leds.cjs (needs ffmpeg).
const {execFileSync}=require('node:child_process')
const {readdirSync}=require('node:fs')
const path=require('node:path')
const clips=readdirSync(__dirname).filter(name=>/^tv-.*\.mp4$/.test(name)).sort()
const strip=Buffer.concat(clips.map(name=>{
  const raw=execFileSync('ffmpeg',['-v','error','-i',path.join(__dirname,name),'-vf','fps=10,scale=16:9:flags=area,format=rgb24','-frames:v','50','-f','rawvideo','-'])
  if(raw.length!==50*432)throw new Error(`${name}: ${raw.length/432} frames`)
  return raw
}))
execFileSync('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',`144x${clips.length*50}`,'-i','-',path.join(__dirname,'leds.png')],{input:strip})
console.log(clips.length,'clips')
