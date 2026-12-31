import * as T from 'three'
import {cityWindow} from './skyline.js'
import {breathe,fill,power as airPower} from './air.js'
import {PICK_LAYER,packable} from './pack.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import monitorUrl from './monitor.glb?url'
import softUrl from './soft.glb?url'
import hardUrl from './hard.glb?url'
import {glare,photograph,reflects,shiny} from './neon.js'
import {cabinet} from './arcade.js'
import {dusk,orbit} from './ascii.js'
import {hologram} from './hologram.js'
import ledsUrl from './leds.png?url'
const files=import.meta.glob(['./materials/concrete*.webp','./materials/fabric*.webp','./materials/sofa*.webp'],{eager:true,import:'default',query:'?url'})
const loader=new T.TextureLoader()
T.DefaultLoadingManager.onProgress=(url,done,total)=>dispatchEvent(new CustomEvent('loading',{detail:done/total}))
const surfaces={}
const maps=Object.entries(files).map(async ([path,url])=>{
  const name=path.split('/').pop().split('.')[0]
  const map=await loader.loadAsync(url)
  if(name.endsWith('_diff'))map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  if(name.startsWith('fabric'))map.repeat.set(2,2)
  // Painted for the model's own coordinates, which count from the top.
  if(name.startsWith('sofa'))map.flipY=false
  surfaces[name]=map
})
const models=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const [{scene:display},{scene:soft},{scene:hard},ledStrip]=await Promise.all([models.loadAsync(monitorUrl),models.loadAsync(softUrl),models.loadAsync(hardUrl),new T.ImageLoader().loadAsync(ledsUrl),...maps])
if(!display.getObjectByName('screen')?.isMesh)throw Error('Missing Sculta screen')
const studio=!document.querySelector('#viewer')
// Night grade: filmic shoulder, muted colour and cool shadows, applied inside each material.
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`
vec3 CustomToneMapping(vec3 color){
  color*=toneMappingExposure;
  float level=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(level),color,.88);
  color*=mix(vec3(.8,.96,1.1),vec3(1.),smoothstep(0.,.3,level));
  return clamp((color*(2.51*color+.03))/(color*(2.43*color+.59)+.14),0.,1.);
}`)
// Skip a light's shading where it does not reach.
const direct='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replaceAll(direct,`if(directLight.visible&&dot(geometryNormal,directLight.direction)>0.){${direct}}`)
  .replaceAll('( directLight.visible && receiveShadow )','( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. )')
// Without an explicit gradient the GPU must take every shadow sample, even for skipped lights.
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace('texture( shadowMap, vec4( direction, dp ) )','textureGrad( shadowMap, vec4( direction, dp ), vec3( 0. ), vec3( 0. ) )')
const r=new T.WebGLRenderer({alpha:true,antialias:true,stencil:true,preserveDrawingBuffer:studio})
if(studio)r.setSize(2400,1800,false)
// Resizing later throws the first buffer away, so start at the size the page will use.
else{
  r.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(1800000/(innerWidth*innerHeight))))
  r.setSize(innerWidth,innerHeight,false)
}
r.debug.checkShaderErrors=import.meta.env.DEV
r.toneMapping=T.CustomToneMapping;r.toneMappingExposure=1.27
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,4/3,.1,60)
cam.position.setFromSphericalCoords(18.8,Math.PI/2-.43,.14)
cam.position.y+=.91
cam.lookAt(0,.91,0)
// Building the room in one go freezes the loader, so let the page draw between parts.
const pause=()=>{warm();return new Promise(done=>setTimeout(done))}
await new Promise(done=>setTimeout(done))
const pi=Math.PI,black=0x131928,steel=0x495065,wood=0x555d6b,rust=0x9c4419,orange=0xff813d,ivory=0xffebc3,cyan=0x6aeaff,pink=0xff2661
let seed=42
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function surface(name,color,roughness,strength){
  return new T.MeshStandardMaterial({color,roughness,map:surfaces[name+'_diff']??null,
    normalMap:surfaces[name+'_nor_gl'],normalScale:new T.Vector2(strength,strength),roughnessMap:surfaces[name+'_rough']})
}
// A white picture changes nothing on screen, but lets materials without one share a shader with
// those that have one. Every shader less is a shorter wait.
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
white.needsUpdate=true
export const blank=(material,...slots)=>{for(const slot of slots)material[slot]??=white;return material}
const concrete=surface('concrete_wall_004',0xa4a0b6,.95,.75)
const cloth=color=>surface('fabric_pattern_07',color,1,.46)
const yellow=0xf2d51c,leather=0x2b2c33,enamel=0x2f6a70
// Tileable wear map: fine grain, broad stains, vertical runs.
const grunge=(()=>{
  const n=256,data=new Uint8Array(n*n*4)
  const layer=(cx,cy)=>{
    const grid=Float32Array.from({length:cx*cy},rand)
    const at=(x,y)=>grid[(y%cy)*cx+x%cx]
    return (u,v)=>{
      const x=u*cx,y=v*cy,i=Math.floor(x),j=Math.floor(y)
      const a=T.MathUtils.smoothstep(x-i,0,1),b=T.MathUtils.smoothstep(y-j,0,1)
      return T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),a),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),a),b)
    }
  }
  const broad=[4,8,16,32,64].map(k=>layer(k,k)),runs=[layer(48,3),layer(96,6)],fine=layer(128,128)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i)
    data[k]=255*(.55*fine(u,v)+.45*rand())
    data[k+1]=255*broad.reduce((sum,f,o)=>sum+f(u,v)*.5**(o+1),.016)
    data[k+2]=255*(.6*runs[0](u,v)+.4*runs[1](u,v))
    data[k+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
})()
// Handled edges chip to bare metal and polish up; stains dull the faces.
// Packed props read their size, finish and own coordinates from vertices instead of uniforms.
export function age(material,half=new T.Vector3(),packed=false,wet=0){
  material.userData.half=half
  material.onBeforeCompile=shader=>{
    breathe(shader)
    if(wet)shiny(shader,wet)
    shader.uniforms.grunge={value:grunge}
    shader.uniforms.halfSize={value:half}
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      varying vec3 vSpot;varying vec3 vFace;`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vSpot=position;vFace=normal;
      #ifdef USE_INSTANCING
        vSpot=(instanceMatrix*vec4(position,1.)).xyz;
      #endif`)
    if(packed)shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec3 spotAt,faceAt,halfAt;attribute vec2 finishAt;varying vec3 vHalf;varying vec2 vFinish;`)
      .replace('vSpot=position;vFace=normal;','vSpot=spotAt;vFace=faceAt;vHalf=halfAt;vFinish=finishAt;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D grunge;uniform vec3 halfSize;varying vec3 vSpot;varying vec3 vFace;`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 side=abs(vFace);
      vec2 spot=side.y>max(side.x,side.z)?vSpot.xz:side.x>side.z?vSpot.zy:vSpot.xy;
      vec3 stain=texture2D(grunge,spot*.47+.13).rgb;
      vec3 grain=texture2D(grunge,spot*2.3).rgb;
      float chip=0.;
      if(halfSize.x>0.){
        vec3 d=halfSize-abs(vSpot);
        float edge=min(max(d.x,d.y),min(max(d.y,d.z),max(d.x,d.z)));
        float reach=min(.03,.35*min(halfSize.x,min(halfSize.y,halfSize.z)));
        chip=smoothstep(.5,.62,(1.-smoothstep(0.,reach,edge))*(.35+grain.g*.75));
      }
      float dirt=smoothstep(.42,.72,stain.g*.7+stain.b*.36);
      diffuseColor.rgb*=mix(1.16,.6,dirt)*mix(.9,1.1,grain.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.29,.33),chip*.55);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor*mix(.72,1.4,dirt)+(grain.r-.5)*.14-chip*.16,.08,1.);`)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor=mix(metalnessFactor,1.,chip*.85);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      float relief=grain.g*.0011+grain.r*.00022-chip*.0006;
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
      float area=dot(sx,r1);
      normal=normalize(abs(area)*normal-sign(area)*(dFdx(relief)*r1+dFdy(relief)*r2));`)
    if(packed)shader.fragmentShader=shader.fragmentShader.replace('uniform vec3 halfSize;','varying vec3 vHalf;varying vec2 vFinish;')
      .replaceAll('halfSize','vHalf')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vFinish.y;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vFinish.x;')
  }
  material.customProgramCacheKey=()=>(packed?'aged-packed':'aged')+wet
  return material
}
const carbon=0x20242d
const finishes={[carbon]:[.55,.36],[steel]:[.85,.4],[black]:[.3,.46],[enamel]:[.35,.27],[yellow]:[.1,.42],[leather]:[0,.4,true],[wood]:[.65,.4],[rust]:[0,.38]}
export function paint(color,half){
  const [metalness,roughness,soft]=finishes[color]??[0,.6]
  return age(new T.MeshStandardMaterial({color,metalness,roughness}),soft?undefined:half)
}
age(concrete)
// Pressed carbon composite for worktops and shelving.
const slab=age(new T.MeshStandardMaterial({color:0x363c47,metalness:.5,roughness:.34}),undefined,false,.8)
concrete.envMapIntensity=.3
function mesh(g,c,x,y,z,lit=false,half){
 const m=new T.Mesh(g,c.isMaterial?c:lit?new T.MeshBasicMaterial({color:c}):paint(c,half))
 m.position.set(x,y,z);m.castShadow=!lit;m.receiveShadow=!lit;scene.add(m);return m
}
const box=(c,x,y,z,w,h,d,b=0,lit=false)=>mesh(b?new RoundedBoxGeometry(w,h,d,3,b):new T.BoxGeometry(w,h,d),c,x,y,z,lit,new T.Vector3(w/2,h/2,d/2))
// Batch stationary details per prop so visibility, picking and shadow bounds stay local.
function row(count,part,geometry=new T.BoxGeometry()){
  const batch=new T.InstancedMesh(geometry,age(new T.MeshStandardMaterial({roughness:.5,metalness:.2})),count)
  const matrix=new T.Matrix4(),color=new T.Color()
  for(let i=0;i<count;i++){
    const [tint,x,y,z,w=1,h=1,d=1]=part(i)
    batch.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z))
    batch.setColorAt(i,color.setHex(tint))
  }
  batch.castShadow=batch.receiveShadow=true
  scene.add(batch)
  return batch
}
const neon=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,0,true)
const cyl=(c,x,y,z,a,h,b=a,lit=false)=>mesh(new T.CylinderGeometry(a,b,h,32),c,x,y,z,lit)
function ball(c,x,y,z,a,b,d){const o=mesh(new T.SphereGeometry(1,24,16),c,x,y,z);o.scale.set(a,b,d);return o}
function pipe(c,rad,...pts){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),28,rad,8),c,0,0,0)}
function tex(w,h,fn){const a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'),w,h);const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function print(x,y,z,w,h,map,ang=0){const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z,true);o.rotation.y=ang;return o}
// Gas tube: hot core inside a coloured glow that thickens toward the axis from any angle.
const aura=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'attribute vec3 tint;varying vec3 n,v,c;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);c=tint;gl_Position=projectionMatrix*p;}',
  fragmentShader:`varying vec3 n,v,c;void main(){float g=pow(abs(dot(normalize(n),normalize(v))),3.5);gl_FragColor=vec4(c*g*.36,g*.36);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`})
function gas(color,rad,...pts){
  const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),false,'catmullrom',.02),steps=pts.length*8
  const core=mesh(new T.TubeGeometry(curve,steps,rad,8),new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.1).multiplyScalar(1.45)}),0,0,0,true)
  const sheath=new T.TubeGeometry(curve,steps,rad*7,12),tint=new T.Color(color).toArray()
  sheath.setAttribute('tint',new T.Float32BufferAttribute(Array.from({length:sheath.attributes.position.count},()=>tint).flat(),3))
  mesh(sheath,aura,0,0,0,true)
  return core
}
const halo=tex(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff48');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(x,y,z,color,w,h,opacity=.5){const s=new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s)}
// Lamps that move, follow the TV, cast shadows or mirror sharply in the wet floor stay live;
// the rest wait here for the air map.
const still=[]
function lamp(x,y,z,c,n,d,shadow=false){const l=new T.PointLight(c,n,d,1.8);l.position.set(x,y,z);l.castShadow=shadow;const size=studio?1024:512;l.shadow.mapSize.set(size,size);l.shadow.bias=-.0004;l.shadow.normalBias=.012;l.shadow.radius=4;if(shadow||c===0xff2a1c)scene.add(l);else still.push(l)}
// A tube lights what is beside it: still lamps along its length cost nothing once they are in the
// air map, and the same line shows up in the wet floor. off: how far the lamps stand from the wall.
function wash(color,from,to,power,reach=1.7,off=[0,0,0],mirror=2.4){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),n=Math.max(1,Math.round(a.distanceTo(b)/.65))
  for(let i=0;i<n;i++){const p=a.clone().lerp(b,(i+.5)/n);lamp(p.x+off[0],p.y+off[1],p.z+off[2],color,power,reach)}
  return mirror&&reflects(new T.Color(color),from,to,mirror)
}
// Parts modelled in Blender, named <group>-<palette colour>. They join the packed props like any box.
const palette={black,steel,rust,orange,yellow,enamel,carbon,pink}
export function fit(group,place=new T.Matrix4(),home=scene){
  return hard.children.filter(o=>o.name.startsWith(group+'-')).map(o=>{
    o.updateMatrix()
    const shape=new T.BufferGeometry()
    // Unpack the compressed numbers; pack.js reads plain floats.
    for(const name of ['position','normal']){
      const from=o.geometry.attributes[name],to=new Float32Array(from.count*3)
      for(let i=0;i<from.count;i++)to.set([from.getX(i),from.getY(i),from.getZ(i)],i*3)
      shape.setAttribute(name,new T.BufferAttribute(to,3))
    }
    shape.setIndex([...o.geometry.index.array])
    shape.applyMatrix4(o.matrix).applyMatrix4(place)
    const part=new T.Mesh(shape,paint(palette[o.name.split('-')[1]]))
    part.castShadow=part.receiveShadow=true
    home.add(part)
    return part
  })
}
let reflect
// Night-city surroundings for reflections: red and cyan signage outside, one warm lamp inside.
{
  const night=new T.Scene(),panel=(color,power,x,y,z,w,h)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}))
    m.position.set(x,y,z);m.lookAt(0,0,0);night.add(m)
  }
  night.background=new T.Color(0x0a1020)
  panel(0xff2f22,4.2,-1.6,1.2,-5,2.2,3);panel(0x38c8cf,4.6,2.6,1.6,-5,2,3.4)
  panel(0xff9a4a,9,-5,2.4,-1,.6,2.6);panel(0xffb52e,3,-4,.3,4,2.6,.5)
  panel(0x59e4ff,5,4.5,.2,3.5,2.6,.4);panel(0x8ea6ff,2.2,0,5.5,1,3,.5)
  panel(0xffc27a,2.5,5,2.6,0,.4,2)
  // First pass only starts the shaders; the picture follows once they are linked in the background.
  const pmrem=new T.PMREMGenerator(r),draw=r.render
  r.render=(...view)=>r.compile(...view)
  const target=pmrem.fromScene(night,.02)
  r.render=draw
  reflect=()=>{
    pmrem._allocateTarget=()=>target
    pmrem.fromScene(night,.02)
    pmrem.dispose()
  }
  scene.environment=target.texture
  scene.environmentIntensity=.52
  // A per-material intensity only applies when the map is set on the material itself.
  concrete.envMap=scene.environment
}
const ambience=new T.HemisphereLight(0x9dbccb,0x37343a,.32)
scene.add(ambience)
lamp(-2.28,1.48,-1.49,0xff8836,5,4.4,true);lamp(1.3,2.05,-2.06,0x3bbcc4,3.1,5,true)
lamp(-.3,1.6,-2.25,0xff2a1c,1.9,4);lamp(.32,1.29,-1.57,0xff923e,1.25,2.2)
lamp(3,1,1.3,0xff3a1f,1.3,3)
lamp(.44,.46,-1.98,0xff2a1c,.7,3.33)
const key=new T.DirectionalLight(0x9ebdff,.5);key.position.set(4,7,4);scene.add(key)
const spill=new T.PointLight(0x649aff,0,2.8,1.7)
spill.position.set(2.51,1.52,-.48)
const sweep=new T.PointLight(0x63cfff,1,4.6,1.7)
sweep.position.set(0,1.24,-1.15)
scene.add(spill,sweep)
// Shaders take longer than the room. With every live light in place, each new material can start
// compiling on other threads while the next part is built.
export const solid=age(new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1}),undefined,true)
const started=new Set()
export function warm(){
  const fresh=[]
  scene.traverse(o=>{
    if(!o.material||started.has(o)||!o.layers.isEnabled(0))return
    started.add(o)
    if(!packable(o))fresh.push(o)
  })
  r.compile({traverse:f=>fresh.forEach(f),traverseVisible(){}},cam,scene)
}
{
  const one=new T.BufferGeometry()
  one.setAttribute('color',new T.Float32BufferAttribute(3,3))
  const first=new T.Mesh(one,solid)
  first.receiveShadow=true
  r.compile(first,cam,scene)
}
// Solid under the apartment, then dissolves into the page's night so no edge or horizon shows.
const roof=new T.MeshStandardMaterial({color:0x232c42,roughness:.6,envMap:scene.environment,envMapIntensity:.14})
roof.onBeforeCompile=shader=>{
  breathe(shader)
  shader.uniforms.grunge={value:grunge}
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vSpot;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position.xy;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D grunge;varying vec2 vSpot;')
    .replace('#include <color_fragment>',`#include <color_fragment>
    float grit=texture2D(grunge,vSpot*.9).r;
    float water=smoothstep(.36,.68,texture2D(grunge,vSpot*vec2(.27,.19)+.31).g*.75+texture2D(grunge,vSpot*.71).g*.25);
    diffuseColor.rgb*=mix(.75+grit*.6,.62,water);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.66+.2*grit,.24,water);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 ripple=texture2D(grunge,vSpot*1.7).rg-.5;
    normal=normalize(normal+vec3(ripple,0.)*mix(.3,.07,water));`)
  shiny(shader,.9)
}
const deck=new T.PlaneGeometry(30,30,60,60)
const vertices=deck.attributes.position,shading=[]
for(let i=0;i<vertices.count;i++){
  const radius=Math.hypot(vertices.getX(i),vertices.getY(i))
  const value=1-.94*T.MathUtils.smoothstep(radius,4.8,12)
  shading.push(value,value,value,1-T.MathUtils.smootherstep(radius,5,12.5))
}
deck.setAttribute('color',new T.Float32BufferAttribute(shading,4))
// Leave out the outskirts that are fully transparent anyway.
{
  const all=[...deck.index.array],seen=[]
  for(let i=0;i<all.length;i+=3)if([0,1,2].some(n=>shading[all[i+n]*4+3]>0))seen.push(all[i],all[i+1],all[i+2])
  deck.setIndex(seen)
}
roof.vertexColors=roof.transparent=true
roof.emissive.setHex(0x060b16)
const ground=mesh(deck,roof,0,-.46,0)
ground.rotation.x=-pi/2
ground.renderOrder=-1
ground.userData.pickable=true
const apron=mesh(new T.PlaneGeometry(11,10),new T.MeshBasicMaterial({map:halo,color:0x01020d,transparent:true,depthWrite:false}),0,-.45,0,true)
apron.rotation.x=-pi/2
for(const side of [-1,1]){
  for(const z of [-2.99,2.99]){
    cyl(steel,side*3.54,-.29,z,.083,.34)
    cyl(orange,side*3.54,-.15,z,.086,.052,.086,true)
    glow(side*3.54,-.13,z,orange,.61,.45,.45)
  }
}
for(const z of [-3.28,-3.52])pipe(steel,.095,[-4.6,-.36,z],[-2,-.36,z],[2,-.36,z],[3.4,-.36,z])
box(black,0,-.24,0,6.32,.43,5.3,.06)
box(steel,0,-.075,0,6.25,.09,5.23,.015)
const deckplate=age(new T.MeshStandardMaterial({metalness:.16,roughness:.27,map:tex(1536,1280,(c,w,h)=>{
  c.fillStyle='#2f3237';c.fillRect(0,0,w,h)
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    const x=i*w/5,y=j*h/5,a=w/5,b=h/5,kind=(i*7+j*3)%6
    c.fillStyle=['#3a3d42','#313439','#36393d','#2c2f34','#403f3f','#33363a'][kind];c.fillRect(x+3,y+3,a-6,b-6)
    if(kind===3){c.fillStyle='#212428';for(let q=0;q<11;q++)for(let k=0;k<10;k++){c.save();c.translate(x+28+q*25,y+24+k*23);c.rotate((q+k)%2?.78:-.78);c.fillRect(-8,-2.5,16,5);c.restore()}}
    if(kind===1){c.strokeStyle='#25282d';c.lineWidth=3;c.strokeRect(x+26,y+26,a-52,b-52)}
    c.strokeStyle='#62666d';c.lineWidth=1.5;c.beginPath();c.moveTo(x+4,y+b-4);c.lineTo(x+4,y+4);c.lineTo(x+a-4,y+4);c.stroke()
    c.fillStyle='#15171b';for(const u of [15,a-15])for(const v of [15,b-15]){c.beginPath();c.arc(x+u,y+v,4.5,0,7);c.fill()}
  }
  c.strokeStyle='#0a0b0e';c.lineWidth=6
  for(let i=0;i<=5;i++){c.beginPath();c.moveTo(i*w/5,0);c.lineTo(i*w/5,h);c.moveTo(0,i*h/5);c.lineTo(w,i*h/5);c.stroke()}
  c.fillStyle='#c9b32a';c.font='900 120px Arial';c.fillText('047',960,1190);c.fillRect(960,1212,212,8)
})}),undefined,false,1)
deckplate.envMap=scene.environment
deckplate.envMapIntensity=.2
box(deckplate,0,-.015,0,6,.03,5)
row(12,i=>[steel,-2.86+i*.52,-.245,2.65],new RoundedBoxGeometry(.5,.25,.03,1,.012))
row(42,i=>[black,-2.94+i*.064,-.25,2.67,.03,.145,.02])
neon(cyan,3.163,-.15,-.55,.012,.022,3.75)
await pause()
// The front fascia and wayfinding belong to the roof, not the camera.
box(steel,0,-.09,2.73,3.76,.78,.19,.055)
print(0,-.08,2.833,3.67,.705,tex(1536,296,c=>{
  c.fillStyle='#0b1323';c.fillRect(0,0,1536,296)
  c.shadowColor=c.strokeStyle='#47eaff';c.shadowBlur=24;c.lineWidth=8
  c.strokeRect(22,22,1492,252);c.lineWidth=3;c.strokeRect(38,38,1460,220)
  c.font='italic 900 162px Arial';c.textAlign='center';c.lineWidth=5
  c.shadowColor='#ff1673';c.shadowBlur=27;c.strokeStyle='#ff459a'
  for(let i=0;i<3;i++)c.strokeText('AFTER HOURS',768,183,1370)
  c.strokeStyle='#ffe2ef';c.lineWidth=2;c.strokeText('AFTER HOURS',768,183,1370)
  c.fillStyle='#aafaff';c.font='bold 42px monospace';c.fillText('A P A R T M E N T   /   0 4 7',768,238)
}))
for(const [x,color] of [[-2.65,0xff298e],[2.65,0x28dbff]]){
  lamp(x,.31,3.43,color,3.4,3.95)
  const pool=mesh(new T.PlaneGeometry(6,5),new T.MeshBasicMaterial({color,map:halo,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending}),x,-.421,3.32,true)
  pool.rotation.x=-pi/2
}
const signature=print(1.38,-.395,3.99,3.59,1.26,tex(1280,450,c=>{
  c.fillStyle='#fff4df';c.font='bold 102px Arial';c.fillText('Afrizal Rizky Setyawan',16,151,1248)
  c.fillStyle='#a0f3ff';c.font='60px monospace';c.fillText('Full-Stack Developer',20,257)
  c.fillStyle='#f6e3ce';c.fillText('Surabaya, Indonesia',20,348)
}))
signature.rotation.x=-pi/2
signature.material.transparent=true
signature.material.depthWrite=false
signature.renderOrder=2
signature.userData.page='bio'
const directory=[]
cyl(steel,-3.29,.61,3.01,.042,2.13)
cyl(black,-3.29,-.39,3.01,.22,.12)
const boardShape=new T.Shape([[-.8,.235],[.8,.235],[.8,-.125],[.69,-.235],[-.8,-.235]].map(v=>new T.Vector2(...v)))
const boardBody=new T.ExtrudeGeometry(boardShape,{depth:.07,bevelSize:.012,bevelThickness:.012,bevelSegments:2})
for(const [i,page,label,kanji,note,color,shift,swing] of [
  [0,'work','PROJECTS','作','作品 // SELECTED WORK','#ff2b3f',0,.05],[1,'bio','ABOUT ME','人','人物 // PROFILE','#25e4f2',.11,-.035],[2,'contact','CV / CONTACT','履','履歴 // HIRE ME','#fcd512',-.05,.02]]){
  const y=1.36-i*.52,x=-3.17+shift
  const body=mesh(boardBody,black,x,y,3.0);body.rotation.y=swing
  const sign=print(x+Math.sin(swing)*.089,y,3.0+.089*Math.cos(swing),1.57,.44,tex(1256,352,(c,w,h)=>{
    const edge=()=>{c.beginPath();c.moveTo(6,6);c.lineTo(w-6,6);c.lineTo(w-6,h-96);c.lineTo(w-96,h-6);c.lineTo(6,h-6);c.closePath()}
    edge();c.clip()
    c.fillStyle='#06080d';c.fillRect(0,0,w,h)
    c.fillStyle='#ffffff09';for(let k=0;k<h;k+=8)c.fillRect(0,k,w,3)
    c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.lineTo(262,0);c.lineTo(206,h);c.lineTo(0,h);c.fill()
    c.fillStyle='#07080c';c.font='900 178px "Yu Gothic","Noto Sans JP",sans-serif';c.textAlign='center';c.fillText(kanji,112,236)
    c.textAlign='left';c.font='bold 30px monospace';c.fillText('0'+(i+1),22,h-24)
    c.font='italic 900 138px Arial';c.shadowColor=c.fillStyle=color
    for(const blur of [46,20]){c.shadowBlur=blur;c.fillText(label,288,196,690)}
    c.shadowBlur=0;c.fillStyle='#ffffffb8';c.fillText(label,288,196,690)
    c.fillStyle=color;c.globalAlpha=.85;c.font='bold 38px "Yu Gothic",monospace';c.fillText(note,284,276,660)
    for(let k=0;k<3;k++){c.globalAlpha=1-k*.31;c.beginPath();const a=1016+k*62;c.moveTo(a,96);c.lineTo(a+30,96);c.lineTo(a+76,164);c.lineTo(a+30,232);c.lineTo(a,232);c.lineTo(a+46,164);c.fill()}
    c.globalAlpha=1;c.shadowColor=c.strokeStyle=color;c.shadowBlur=22;c.lineWidth=9;edge();c.stroke();c.stroke()
  }),swing)
  sign.material.transparent=true
  sign.userData.page=page
  directory.push(sign)
  for(const dx of [-.74,.74])cyl(steel,x+dx,y+.262,3.035,.016,.03)
  glow(x,y,2.96,color,2.5,1.15,.2)
}
box(concrete,-3.07,1.48,0,.17,3.1,5.24)
for(let i=0;i<10;i++)box(black,-2.98,1.49,-2.47+i*.5,.04,2.95,.015)
box(concrete,0,1.49,-2.55,6.24,3.08,.18)
await pause()
// Fixed exterior service facade; both walls stay in place throughout the orbit.
for(const y of [.22,.36,2.64,2.78]){
  pipe(steel,.045,[-3.22,y,2.5],[-3.22,y,-2.4],[-3.1,y,-2.71],[2.97,y,-2.71])
}
for(const z of [-2.24,-.64,.86,2.31])box(black,-3.18,1.49,z,.11,3,.07)
for(const x of [-2.9,-1.5,.5,2.93])box(black,x,1.49,-2.68,.08,3,.12)
for(const x of [-2.25,-.59]){
  box(steel,x,1.52,-2.82,1.28,1.07,.41,.043)
  cyl(black,x,1.52,-3.04,.443,.04).rotation.x=pi/2
  for(let i=-6;i<=6;i++)box(steel,x,1.52+i*.068,-3.08,.92,.018,.022)
  cyl(steel,x,1.52,-3.09,.09,.035).rotation.x=pi/2
}
const plaque=tex(800,320,c=>{
  c.fillStyle='#101321';c.fillRect(0,0,800,320)
  c.fillStyle='#ffac70';c.font='bold 174px monospace';c.fillText('047',42,196)
  c.font='bold 49px monospace';c.fillText('AFTER HOURS',425,120)
  c.fillStyle='#85e9ff';c.fillText('RESIDENTIAL',425,184)
  for(let i=0;i<34;i++)c.fillRect(46+i*21,253,11,16)
})
print(1.71,1.55,-2.67,2.17,.87,plaque,pi)
box(black,-3.24,1.55,.18,.07,1.06,2.56)
print(-3.28,1.55,.18,2.5,1,plaque,-pi/2)
neon(cyan,-3.21,2.22,.18,.035,.025,2.55)
neon(orange,1.71,2.13,-2.71,2.18,.033,.03)
lamp(-3.84,1.78,.16,0x53dfff,1.35,2.3)

export const {glass,animate:animateCity,boast}=cityWindow(scene,tex,halo,5.67,2.21,0,1.71,-2.448)
for(const x of [-2.85,-1.34,.28,1.92,2.85])box(black,x,1.71,-2.4,.07,2.36,.13)
for(const y of [.55,2.86])box(steel,0,y,-2.39,5.84,.095,.25)
for(let i=0;i<5;i++)box(steel,0,2.77-i*.047,-2.32,5.68,.023,.13).rotation.x=.23
for(let i=0;i<4;i++)pipe(i===2?wood:steel,.036,[-2.86,2.62+i*.085,2.5],[-2.86,2.62+i*.085,-1.7],[-2.78,2.6+i*.085,-2.17],[-2.32,2.59+i*.085,-2.2])
for(const z of [-1.7,0,1.96,2.46])box(black,-2.85,2.74,z,.17,.45,.065)
const posterTime={value:0}
for(const z of [-.66,.18]){box(black,-2.9,1.74,z,.075,1.08,.77)
// Keeps the seeded order for everything placed after the posters.
for(let i=0;i<42;i++)rand()
const poster=print(-2.855,1.74,z,.69,1,null,pi/2)
poster.material=(z<0?dusk:orbit)(tex,posterTime)
if(z<0)poster.userData.action='radio'}
// Lounge
const loungeStart=scene.children.length
box(black,-1.54,.012,.26,2.47,.022,2.96,.01)
const weave=cloth(0xffffff)
weave.map=tex(512,614,(c,w,h)=>{
  c.fillStyle='#2a2b31';c.fillRect(0,0,w,h)
  c.fillStyle='#8c2a26';c.font='900 330px sans-serif';c.fillText('夜',88,410)
  c.fillStyle='#8d8874';c.font='bold 23px monospace';c.fillText('AFTER HOURS / UNIT 047',28,46)
  c.fillText('02:17',28,588);c.fillRect(28,60,456,3)
  for(let i=0;i<26;i++){
    const x=rand()*w,y=rand()*h,q=20+rand()*85,g=c.createRadialGradient(x,y,0,x,y,q)
    g.addColorStop(0,i%4?'#08080ba0':'#4a463c4d');g.addColorStop(1,'#08080b00');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)
  }
  for(let i=0;i<15000;i++){c.fillStyle=i%2?'#ffffff0d':'#00000038';c.fillRect(rand()*w,rand()*h,4,2)}
})
const rug=mesh(new T.PlaneGeometry(2.41,2.9),weave,-1.54,.0245,.26)
rug.rotation.x=-pi/2
await pause()
// Couch: transit seating rebuilt at home. Cushions, blanket and frame are sewn, draped and bent in
// Blender (blender/build.py) and share one painted sheet; the lit edge under the seat stays here.
const hide=new T.MeshStandardMaterial({map:surfaces.sofa_diff,normalMap:surfaces.sofa_nor_gl,roughnessMap:surfaces.sofa_rough,aoMap:surfaces.sofa_rough,normalScale:new T.Vector2(1,-1)})
function sewn(name,material=hide){
  const o=soft.getObjectByName(name)
  o.material=material
  o.castShadow=o.receiveShadow=true
  o.applyMatrix4(new T.Matrix4())
  scene.add(o)
  return o
}
fit('sofa')
sewn('soft');sewn('throw').material=Object.assign(hide.clone(),{side:T.DoubleSide})
const pvc=sewn('pvc',new T.MeshStandardMaterial({map:white,color:0x37d3ea,transparent:true,opacity:.42,roughness:.07,metalness:.05,emissive:0x0b5a68,emissiveIntensity:.35}))
pvc.castShadow=false
gas(0xff3a1c,.008,[-1.76,.135,-.8],[-1.76,.135,1.24])
wash(0xff3a1c,[-1.76,.135,-.8],[-1.76,.135,1.24],.2,1.1,[.16,-.02,0])
// Table: a gutted equipment case with its status display still running under smoked glass.
box(black,-1,.205,.15,.46,.33,.9,.018);box(steel,-1,.405,.15,.64,.05,1.16,.012)
mesh(new T.BoxGeometry(.54,.012,1.04),blank(new T.MeshStandardMaterial({color:0x07090d,roughness:.09,metalness:.3}),'map','emissiveMap'),-1,.436,.15)
const readout=mesh(new T.PlaneGeometry(.5,1),new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending,map:tex(256,512,(c,w,h)=>{
  c.strokeStyle='#3d8f96';c.lineWidth=1.5
  for(let i=0;i<34;i++)c.strokeRect(20+Math.floor(rand()*8)*27,30+Math.floor(rand()*15)*30,14+rand()*44,12+rand()*50)
  c.strokeStyle='#e0632a';c.lineWidth=4;c.beginPath();c.moveTo(30,470);c.lineTo(96,400);c.lineTo(96,250);c.lineTo(190,170);c.lineTo(190,50);c.stroke()
})}),-1,.4435,.15,true)
readout.rotation.x=-pi/2
for(const x of [-1.29,-.71])for(const z of [-.38,.68])cyl(black,x,.432,z,.014,.012)
row(9,i=>[steel,-.768,.12+i*.026,.15,.01,.01,.62])
// Braindance wreath with its shards; calls run on implants, so no handset.
const wreath=mesh(new T.TorusGeometry(.098,.013,12,44,pi*1.55),steel,-.95,.475,.33);wreath.rotation.set(-pi/2,0,.9)
for(let i=0;i<6;i++){const a=.9+i*.9;box(black,-.95+Math.cos(a)*.098,.478,.33-Math.sin(a)*.098,.036,.03,.036,.007);neon(i%2?pink:cyan,-.95+Math.cos(a)*.098,.4945,.33-Math.sin(a)*.098,.013,.003,.013)}
pipe(black,.005,[-.86,.47,.36],[-.8,.455,.45],[-.815,.456,.5],[-.85,.468,.54])
// The wreath feeds a pocket projector: puck, lens ring, three emitter claws and the city it plays.
{
  const x=-.905,z=.555
  mesh(new T.CylinderGeometry(.07,.082,.026,6),black,x,.457,z)
  cyl(steel,x,.474,z,.052,.01);cyl(cyan,x,.48,z,.034,.004,.034,true);cyl(black,x,.483,z,.022,.005)
  for(let i=0;i<3;i++){
    const a=pi/6+i*pi*2/3,u=x+Math.sin(a)*.066,w=z+Math.cos(a)*.066
    const claw=box(steel,u,.487,w,.014,.046,.014,.003);claw.rotation.set(Math.cos(a)*.35,0,-Math.sin(a)*.35)
    neon(i?cyan:pink,u+Math.sin(a)*.008,.511,w+Math.cos(a)*.008,.009,.005,.009)
  }
  neon(orange,x-.03,.4635,z+.068,.012,.004,.004)
  const {block,beam}=hologram(posterTime)
  for(const part of block){part.position.set(x,.592,z);scene.add(part)}
  beam.position.set(x,.535,z);scene.add(beam)
  glow(x,.66,z,cyan,.46,.46,.16)
}
for(let i=0;i<3;i++){const o=box([rust,black,steel][i],-1.17+i*.012,.45+i*.0075,.52-i*.05,.075,.007,.034);o.rotation.y=.4+i*.5}
cyl(0x30343b,-.98,.52,-.09,.058,.153);cyl(black,-.98,.599,-.09,.049,.004)
const steam=Array.from({length:9},()=>{
  glow(-.98,.61,-.09,ivory,.078,.125,.07)
  return scene.children.at(-1)
})
scene.children.slice(loungeStart).forEach(o=>o.userData.action='sofa')
const shadeStart=scene.children.length
await pause()
// Work light: one caged sodium tube in a salvaged rail. Index 2 is the tube that cycleLamp dims.
box(black,-2.37,.03,-1.47,.34,.06,.34,.012)
box(black,-2.41,1.02,-1.51,.075,1.94,.075,.008)
cyl(0xff8a3c,-2.34,1.25,-1.44,.019,1.16,.019,true)
for(const y of [.66,1.84]){box(steel,-2.365,y,-1.465,.1,.055,.1,.008);cyl(black,-2.34,y,-1.44,.034,.09)}
for(let i=0;i<7;i++)mesh(new T.TorusGeometry(.048,.0035,6,20),steel,-2.34,.79+i*.155,-1.44).rotation.x=pi/2
for(const [dx,dz] of [[.048,0],[0,.048],[-.03,.036]])cyl(steel,-2.34+dx,1.25,-1.44+dz,.0035,1.1)
box(yellow,-2.37,.46,-1.469,.05,.12,.008)
pipe(black,.012,[-2.41,1.99,-1.51],[-2.46,2.2,-1.56],[-2.62,2.05,-1.7],[-2.88,1.24,-1.95])
pipe(black,.012,[-2.41,.1,-1.54],[-2.5,.03,-1.75],[-2.85,.04,-1.98],[-2.92,.75,-1.98])
glow(-2.3,1.25,-1.4,orange,1.15,2.5,.42)
const floorLamp=scene.children.slice(shadeStart)
floorLamp.forEach(o=>o.userData.action='lamp')
const leaves=[],breeze={value:0}
// Every leaf turns about its own stem in the vertex shader, so one mesh holds a whole kind.
function sway(material){
  material.onBeforeCompile=shader=>{
    breathe(shader)
    shader.uniforms.breeze=breeze
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 stem;attribute float turn;uniform float breeze;
      vec3 swing(vec3 v,vec3 a,float r){return v*cos(r)+cross(a,v)*sin(r)+a*dot(a,v)*(1.-cos(r));}`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 hingeAxis=vec3(sin(stem.w),0.,cos(stem.w));
      float bend=.03*sin(breeze*1.1+turn*.7)+.012*sin(breeze*2.3+turn);
      objectNormal=swing(objectNormal,hingeAxis,bend);`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=stem.xyz+swing(position-stem.xyz,hingeAxis,bend);')
  }
  return material
}
// Engineered cuttings in sealed hydroponic tubes: dark blades, luminous sap, their own grow light.
const veins=tex(128,256,c=>{
  c.fillStyle='#000';c.fillRect(0,0,128,256)
  c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(64,256);c.lineTo(64,0);c.stroke()
  for(let i=0;i<13;i++)for(const x of [6,122]){
    c.globalAlpha=.25+rand()*.6;c.lineWidth=1.6
    c.beginPath();c.moveTo(64,20*i+18);c.quadraticCurveTo((64+x)/2,20*i+8,x,20*i-18);c.stroke()
  }
  for(let i=0;i<70;i++){c.globalAlpha=rand();c.fillStyle='#fff';c.fillRect(rand()*128,rand()*256,2,2)}
})
const saps=[0x25d9b0,0xd9368a]
const skins=saps.map(sap=>new T.MeshStandardMaterial({color:0x0f2626,roughness:.28,emissive:sap,emissiveMap:veins,emissiveIntensity:1.7,side:T.DoubleSide})).map(sway)
const tube=new T.MeshStandardMaterial({map:white,color:0xa9d6dc,transparent:true,opacity:.14,roughness:.06,metalness:.2,depthWrite:false})
function plant(x,y,z,s,kind=0){
  const a=.2*s,h=.98*s,sap=saps[kind]
  cyl(black,x,y+.07*s,z,1.12*a,.14*s,1.2*a);cyl(steel,x,y+.15*s,z,1.05*a,.022*s)
  cyl(black,x,y+h,z,1.08*a,.08*s);cyl(steel,x,y+h-.05*s,z,1.02*a,.016*s)
  cyl(kind?0xff9fd0:0xc8fff0,x,y+h-.061*s,z,.66*a,.006*s,.66*a,true)
  for(let i=0;i<3;i++)cyl(steel,x+Math.sin(i*2.094+.5)*a*1.03,y+h/2,z+Math.cos(i*2.094+.5)*a*1.03,.007*s,h-.1*s)
  const glassTube=mesh(new T.CylinderGeometry(a,a,h-.2*s,32,1,true),tube,x,y+h/2+.05*s,z)
  const feed=mesh(new T.CylinderGeometry(.95*a,.95*a,.13*s,32),new T.MeshStandardMaterial({map:white,color:0x0a1a1c,emissive:sap,emissiveIntensity:.13,transparent:true,opacity:.72,roughness:.08}),x,y+.226*s,z)
  glassTube.castShadow=feed.castShadow=false
  neon(sap,x,y+.07*s,z+1.18*a,.07*s,.012*s,.006);neon(sap,x+1.18*a,y+.07*s,z,.006,.012*s,.07*s)
  pipe(black,.009*s,[x-.8*a,y+h,z-.8*a],[x-1.5*a,y+.8*h,z-1.2*a],[x-1.4*a,y+.3*h,z-1.2*a],[x-1.05*a,y+.07*s,z-.6*a])
  for(let i=0;i<19;i++){
    const leaf=new T.PlaneGeometry(1,1,4,12),p=leaf.attributes.position
    const tall=.3+rand()*.34,spread=.04+i*.0065
    for(let j=0;j<p.count;j++){
      const u=p.getX(j),t=p.getY(j)+.5,width=.125*Math.sin(t*pi)**.8
      p.setXYZ(j,u*width,tall*t-spread*.5*t**4,spread*t**1.5-Math.abs(u)*width*.5)
    }
    leaf.computeVertexNormals()
    const blade=mesh(leaf,skins[kind],x,y+.27*s,z)
    blade.rotation.y=i*2.39;blade.scale.setScalar(s)
    leaves.push(blade)
  }
  glow(x,y+.55*s,z,sap,1.1*s,1.6*s,.2)
}
plant(-1.69,0,-1.99,1.27)
for(let i=0;i<4;i++)box(wood,-2.32,.13+i*.362,2.03,1.32,.05,.44)
for(const x of [-2.95,-1.69])box(black,x,.63,2.03,.062,1.23,.45)
await pause()
// Salvaged data rack: blade servers, shard library, cells and a crash helmet.
for(let i=0;i<4;i++){
  box(black,-2.32,.2+i*.077,2.03,1.2,.066,.38,.006)
  box(steel,-2.86,.2+i*.077,2.228,.03,.05,.012);box(steel,-1.78,.2+i*.077,2.228,.03,.05,.012)
}
row(56,i=>[steel,-2.78+(i%14)*.042,.2+Math.floor(i/14)*.077,2.224,.027,.036,.006])
const lamps=new T.InstancedMesh(new T.BoxGeometry(.011,.011,.006),new T.MeshBasicMaterial(),48)
for(let i=0;i<48;i++){
  lamps.setMatrixAt(i,new T.Matrix4().setPosition(-2.13+(i%12)*.024,.2+Math.floor(i/12)*.077,2.225))
  lamps.setColorAt(i,new T.Color([0x37ffb0,0x37ffb0,cyan,0xff7a2a,0x0c1a1c][Math.floor(rand()*5)]).multiplyScalar(1.7))
}
scene.add(lamps)
row(26,i=>[[black,0x2b3038,rust,0x1d3b42][Math.floor(rand()*4)],-2.86+i*.043,.645,2.06,.033,.25,.24])
const spines=new T.InstancedMesh(new T.BoxGeometry(.012,.13,.004),new T.MeshBasicMaterial(),26)
for(let i=0;i<26;i++){
  spines.setMatrixAt(i,new T.Matrix4().setPosition(-2.86+i*.043,.66+rand()*.03,2.183))
  spines.setColorAt(i,new T.Color([cyan,pink,0xffa23a,0x8a6bff,0x37ffb0][Math.floor(rand()*5)]).multiplyScalar(rand()>.3?1.2:.25))
}
scene.add(spines)
for(let i=0;i<4;i++){cyl(black,-2.83+i*.11,1.01,2.08,.043,.2);cyl(i%3?0x37ffb0:0xff7a2a,-2.83+i*.11,1.01,2.08,.0445,.07,.0445,true);cyl(steel,-2.83+i*.11,1.12,2.08,.03,.02)}
box(rust,-2.26,1.005,2.06,.24,.19,.28,.012);box(steel,-2.26,1.0,2.204,.07,.05,.01)
ball(0x23262d,-1.92,1.02,2.06,.12,.125,.14);const visor=ball(0x05070a,-1.92,1.02,2.095,.108,.06,.122);visor.material.roughness=.06;visor.material.emissive.setHex(0x7a1030)
gas(0xff1a2c,.006,[-2.94,.505,2.262],[-1.7,.505,2.262]);gas(cyan,.006,[-2.94,.867,2.262],[-1.7,.867,2.262])
wash(0xff1a2c,[-2.94,.505,2.262],[-1.7,.505,2.262],.16,1.1,[0,0,.12],0);wash(cyan,[-2.94,.867,2.262],[-1.7,.867,2.262],.16,1.1,[0,0,.12],0)
// Each growth is a different species with its own life support.
function fungus(x,y,z,s){
  const flesh=new T.MeshStandardMaterial({color:0x5a2408,emissive:0xff7a1c,emissiveIntensity:.95,roughness:.3,side:T.DoubleSide})
  cyl(black,x,y+.04*s,z,.26*s,.08*s,.29*s);cyl(0x1a1512,x,y+.085*s,z,.235*s,.02*s)
  const dome=mesh(new T.SphereGeometry(.25*s,28,16,0,pi*2,0,pi/2),tube,x,y+.1*s,z);dome.scale.y=2;dome.castShadow=false
  mesh(new T.TorusGeometry(.252*s,.013*s,8,40),steel,x,y+.1*s,z).rotation.x=pi/2
  for(let i=0;i<9;i++){
    const a=i*2.4,r=(.03+i*.018)*s,h=(.36-i*.026)*s,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r
    pipe(0xb9a58c,.009*s,[cx,y+.09*s,cz],[cx+.012*s,y+.09*s+h*.6,cz],[cx,y+.09*s+h,cz])
    const cap=mesh(new T.SphereGeometry((.068-i*.0035)*s,20,10,0,pi*2,0,pi*.55),flesh,cx,y+.075*s+h,cz)
    cap.scale.y=.75
  }
  glow(x,y+.33*s,z,0xff7a1c,.9*s,.9*s,.32)
}
function crops(x,y,z){
  for(const dx of [-.25,.25])box(steel,x+dx,y+.2,z,.016,.4,.016)
  box(black,x,y+.04,z,.56,.08,.24,.008);box(black,x,y+.4,z,.56,.03,.13,.006)
  gas(0xff4fd0,.006,[x-.23,y+.377,z],[x+.23,y+.377,z])
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const leaf=new T.PlaneGeometry(.07,.13,3,6),q=leaf.attributes.position
    for(let k=0;k<q.count;k++){const t=q.getY(k)/.13+.5;q.setXYZ(k,q.getX(k)*Math.sin((.12+t*.8)*pi),t*.11*(1-t*.25),t*t*.075+Math.sin(q.getX(k)*160)*.004*t)}
    leaf.computeVertexNormals()
    const o=mesh(leaf,lettuce[i%2],x-.19+i*.127,y+.08,z);o.rotation.y=j*.785+i;leaves.push(o)
  }
  neon(0x37ffb0,x-.2,y+.04,z+.122,.05,.012,.004)
}
const lettuce=[0x3f8f4a,0x7a2c66].map(color=>new T.MeshStandardMaterial({color,roughness:.45,side:T.DoubleSide,emissive:color,emissiveIntensity:.12,emissiveMap:white})).map(sway)
function fibre(x,y,z){
  box(black,x,y+.03,z,.17,.06,.17,.008)
  for(let i=0;i<3;i++)pipe([steel,black,rust][i],.008,[x+Math.cos(i*2.1)*.02,y+.05,z+Math.sin(i*2.1)*.02],[x+.02-i*.02,y+.11,z+.02],[x+Math.cos(i*2.1+2)*.02,y+.17,z+Math.sin(i*2.1+2)*.02])
  const tips=new T.InstancedMesh(new T.SphereGeometry(.0052,6,5),new T.MeshBasicMaterial(),90),strands=[]
  for(let i=0;i<90;i++){
    const a=i*2.4,r=.025+.085*Math.sqrt(i/90),h=.3-.75*r+rand()*.02,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r
    tips.setMatrixAt(i,new T.Matrix4().setPosition(cx,y+h,cz));tips.setColorAt(i,new T.Color(i%3?0x9a7bff:0x4fe0ff).multiplyScalar(1.6))
    strands.push(x,y+.16,z,x+(cx-x)*.6,y+h*.94,z+(cz-z)*.6,x+(cx-x)*.6,y+h*.94,z+(cz-z)*.6,cx,y+h,cz)
  }
  scene.add(tips)
  scene.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(strands,3)),new T.LineBasicMaterial({color:0x4a3f8c})))
  glow(x,y+.25,z,0x8a6bff,.42,.36,.3)
}
fungus(-2.66,1.24,2.03,.82)
await pause()
// Desk
box(slab,1.365,.777,-1.76,2.68,.095,.88,.026).userData.action='desk'
fit('desk').forEach(o=>o.userData.action='desk')
box(black,2.32,.39,-1.8,.58,.76,.7,.024)
for(let j=0;j<3;j++)box(steel,2.32,.16+j*.225,-1.44,.52,.205,.025,.015)
const monitors=[]
function monitor(x,y,w,h,ang){
if(ang===0){display.traverse(o=>{if(!o.isMesh)return;blank(o.material,'map','emissiveMap');if(o.name!=='screen')o.material.color.multiplyScalar(.3)});display.position.set(x,.825,-1.96);scene.add(display)}
else box(black,x,y,-1.96,w,h,.064,.022).rotation.y=ang
const panel=print(x+Math.sin(ang)*.035,y,-1.96+Math.cos(ang)*.035,w-.033,h-.033,tex(800,Math.round(800*h/w),(c,W,H)=>{
c.fillStyle='#0a1834';c.fillRect(0,0,W,H);c.fillStyle='#224c6b';c.fillRect(0,0,W,H*.06)
for(let i=0;i<32;i++){let u=50+(i%6)*13;for(let j=0;j<5;j++){c.fillStyle=['#ff7693','#4aeaff','#91abdd','#e9bb73'][Math.floor(rand()*4)];const l=rand()*W*.16;c.fillRect(u,H*(.1+i*.026),l,H*.013);u+=l+12}}
}),ang)
panel.material.toneMapped=false
monitors.push(panel)
if(ang!==0){box(steel,x,1.05,-2.03,.07,.46,.075);box(black,x,.837,-1.95,.3,.022,.19)}}
monitor(1.056,1.34,1.01,.523,0);monitor(1.831,1.365,.425,.706,-.35)
box(black,1.056,1.617,-1.96,.126,.041,.044,.009)
cyl(steel,1.056,1.617,-1.934,.015,.014).rotation.x=pi/2
cyl(black,1.056,1.617,-1.925,.011,.007).rotation.x=pi/2
neon(cyan,1.095,1.617,-1.937,.006,.005,.003)
neon(cyan,1.51,1.086,-1.929,.021,.003,.003)
for(let i=0;i<5;i++)box(steel,1.37+i*.023,1.077,-1.944,.016,.005,.012)
for(const x of [1.056,1.831])pipe(black,.006,[x,1.21,-2.008],[x-.105,.94,-2.09],[x-.04,.84,-2.14],[2.2,.84,-2.14])
// Wall-mounted TV, on the interior-only side of the cutaway.
const tvStart=scene.children.length
// LED tape around the panel: a 16×9 copy of the current video frame colours every point of the edge.
// The copies are made ahead of time by leds.cjs; reading them back from a playing video stalls the GPU.
const LED=[16,9],cells=LED[0]*LED[1]
const sample=document.createElement('canvas')
sample.width=ledStrip.width;sample.height=ledStrip.height
const pixels=sample.getContext('2d',{willReadFrequently:true})
pixels.drawImage(ledStrip,0,0)
const strip=pixels.getImageData(0,0,sample.width,sample.height).data
const wanted=new Float32Array(cells*3).fill(.12),shownLight=new Float32Array(cells*3).fill(.12)
const ledMap=new T.DataTexture(new Uint8Array(cells*4).fill(255),...LED)
ledMap.magFilter=ledMap.minFilter=T.LinearFilter
const backlight=mesh(new T.PlaneGeometry(3.3,2.7),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{colours:{value:ledMap}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D colours;
    void main(){
      vec2 p=(v-.5)*vec2(3.3,2.7),size=vec2(.85,.489),q=abs(p)-size;
      float d=length(max(q,0.));
      // Neighbouring diodes blend further the more the light has travelled.
      vec2 at=p/size*.5+.5;
      vec3 c=vec3(0.);
      for(int i=-2;i<=2;i++)c+=texture2D(colours,clamp(at+vec2(float(i))*vec2(.02+d*.3),.03,.97)).rgb;
      c*=.2;c*=c;
      float along=abs(p.x)-size.x>abs(p.y)-size.y?p.y:p.x;
      float bead=.72+.28*smoothstep(.3,.12,abs(fract(along/.034)-.5));
      float tape=smoothstep(.024,.012,abs(d-.022))*bead;
      vec2 border=1.-smoothstep(.2,.5,abs(v-.5));
      float wash=(exp(-d*4.6)*.42+exp(-d*13.)*.6)*border.x*border.y;
      gl_FragColor=vec4(c*wash*1.5+(c*2.6+c.gbr*.05)*tape,1.);
      #include <colorspace_fragment>
    }`}),2.89,1.56,-.48,true)
backlight.rotation.y=-pi/2
const tint=new T.Color()
let lastSample=-1,lastLight=0
function illuminateTV(t){
  if(!tv.visible){spill.intensity=0;return}
  const video=videoMaterial.map.image
  const now=performance.now()
  if(video.readyState>=2 && now-lastSample>90){
    const row=video.dataset.clip*50+Math.min(49,Math.floor(video.currentTime*10)),start=row*cells*4
    for(let i=0;i<cells;i++){
      const [r,g,b]=[strip[start+i*4]/255,strip[start+i*4+1]/255,strip[start+i*4+2]/255]
      const grey=.3*r+.59*g+.11*b,peak=Math.max(r,g,b),chroma=peak?(peak-Math.min(r,g,b))/peak:0
      // Push the hue and hold back neutrals, so pale scenes tint the wall instead of whitening it.
      const level=.34+.66*T.MathUtils.smoothstep(chroma,.04,.32),row=(LED[1]-1-Math.floor(i/LED[0]))*LED[0]+i%LED[0]
      ;[r,g,b].forEach((value,k)=>{wanted[row*3+k]=T.MathUtils.clamp((grey+(value-grey)*2.3)*level*1.25,0,1)})
    }
    lastSample=now
  }
  // Reduced motion eases over half a second instead of flashing on cuts.
  const ease=1-Math.exp(-Math.min(now-lastLight,100)/(t?70:600)),bytes=ledMap.image.data
  let sum=[0,0,0]
  for(let i=0;i<cells;i++)for(let k=0;k<3;k++){
    const value=shownLight[i*3+k]+=(wanted[i*3+k]-shownLight[i*3+k])*ease
    bytes[i*4+k]=value*255
    sum[k]+=value*value/cells
  }
  ledMap.needsUpdate=true
  lastLight=now
  tint.setRGB(...sum)
  const peak=Math.max(.02,...sum)
  spill.color.copy(tint).multiplyScalar(1/peak)
  spill.intensity=1.5*Math.min(1,peak*2.2)*(tv.userData.shown??1)
}
box(black,2.91,1.56,-.48,.105,.978,1.7,.026)
const tv=print(2.855,1.56,-.48,1.64,.9225,tex(1280,720,()=>{}),-pi/2)
const videoMaterial=tv.material
videoMaterial.toneMapped=false
videoMaterial.map.dispose()
const clipMaps=new Map()
tv.material=new T.MeshBasicMaterial({color:0x05070b})
export function showClip(video){
  if(!clipMaps.has(video)){
    const map=new T.VideoTexture(video)
    map.colorSpace=T.SRGBColorSpace
    clipMaps.set(video,map)
  }
  videoMaterial.map=clipMaps.get(video)
  tv.material=videoMaterial
}
neon(orange,2.854,1.084,.23,.004,.005,.027)
box(black,2.91,.985,-.48,.116,.085,1.21,.021)
for(const z of [-.82,-.741])pipe(black,.009,[2.94,1.15,z],[2.94,.72,z+.04],[2.96,.15,z-.02],[2.96,.1,-1.66])
export const television=scene.children.slice(tvStart)
television.forEach(o=>{o.visible=false;o.userData.action='tv'})
let scrollLyrics,lastLines,lastCue
export function broadcast(track,playing,lines=[],cue=-1,reduced=false,head='DUSK FM   /   104.7'){
  const map=monitors[1].material.map,{width:w,height:h}=map.image,c=map.image.getContext('2d')
  const wash=c.createRadialGradient(60,180,0,200,300,h)
  wash.addColorStop(0,track.startsWith('Watson')?'#a34432':'#485897')
  wash.addColorStop(.64,'#291e37');wash.addColorStop(1,'#100f1a')
  const rows=[]
  c.font='bold 70px Arial'
  let y=0
  for(let i=Math.max(0,cue-3);i<=Math.min(lines.length-1,cue+3);i++){
    const words=['']
    for(const word of (lines[i][1]||'· · ·').split(' ')){
      const next=(words.at(-1)+' '+word).trim()
      if(c.measureText(next).width>w-112)words.push(word)
      else words[words.length-1]=next
    }
    rows.push({i,words,y})
    y+=words.length*82+62
  }
  const center=i=>{const r=rows.find(r=>r.i===i);return r?r.y+(r.words.length-1)*41:0}
  const slide=!reduced && lastLines===lines && lastCue>=0 && lastCue+1===cue
  const start=performance.now()
  lastLines=lines;lastCue=cue
  scrollLyrics=()=>{
    const k=slide?Math.min(1,(performance.now()-start)/520):1
    const rest=(1-k)**3
    c.fillStyle=wash;c.fillRect(0,0,w,h)
    c.fillStyle='#ffecd8';c.font='bold 34px monospace'
    c.fillText(head,56,90)
    c.font='bold 49px Arial';c.fillText(track.split(' · ')[0],56,172,w-112)
    c.fillRect(56,220,w-112,2)
    c.save();c.beginPath();c.rect(0,260,w,h-310);c.clip()
    c.font='bold 70px Arial';c.fillStyle='#fff8ed'
    if(!playing||!lines.length)c.fillText(playing?'♫':'Ⅱ',56,h*.56)
    else for(const {i,words,y} of rows){
      const top=h*.56+y-center(cue)+(center(cue)-center(cue-1))*rest
      c.globalAlpha=.32+.68*Math.max(0,1-Math.abs(i-cue+rest))
      words.forEach((word,j)=>c.fillText(word,56,top+j*82,w-112))
    }
    c.restore();map.needsUpdate=true
    if(k===1)scrollLyrics=null
  }
  scrollLyrics()
}
broadcast('Watson · Petite Meller',false)
box(black,1.12,.835,-1.55,1.09,.014,.384,.006)
row(80,i=>[(i%16)%5?steel:ivory,.78+(i%16)*.032,.863,-1.63+Math.floor(i/16)*.032],
  new RoundedBoxGeometry(.029,.031,.029,1,.004)).userData.action='desk'
ball(steel,1.412,.865,-1.54,.052,.037,.071)
// The tower moved under the desk; the cabinet has its old place.
const pc=[.56,.335,-1.8]
box(black,...pc,.3,.63,.5,.02);box(0x0a0c12,pc[0],pc[1],pc[2]+.252,.262,.59,.008,.004)
const fans=[]
for(let i=0;i<3;i++){
  const o=mesh(new T.TorusGeometry(.082,.0075,8,40),i===1?pink:cyan,pc[0],pc[1]-.19+i*.19,pc[2]+.262,true)
  glow(pc[0],o.position.y,pc[2]+.285,i===1?pink:cyan,.36,.33,.3)
  const rotor=cyl(steel,pc[0],o.position.y,pc[2]+.264,.019,.009)
  rotor.rotation.x=pi/2
  for(let j=0;j<7;j++){
    const blade=ball(steel,0,0,0,.016,.003,.033),a=j*pi*2/7
    rotor.add(blade)
    blade.position.set(Math.sin(a)*.043,0,Math.cos(a)*.043)
    blade.rotation.y=a+.46
  }
  fans.push(rotor)
}
lamp(pc[0],pc[1],pc[2]+.4,0x58c8ff,.3,1.1)
const deskStart=scene.children.length
cyl(black,.283,.85,-1.77,.115,.045);pipe(steel,.017,[.283,.85,-1.77],[.14,1.26,-1.77],[.407,1.51,-1.78])
cyl(black,.431,1.477,-1.78,.072,.129,.142);cyl(ivory,.431,1.404,-1.78,.128,.018,.128,true);glow(.43,1.376,-1.68,orange,.91,.89)
const deskLamp=scene.children.slice(deskStart)
deskLamp.forEach(o=>o.userData.action='lamp')
await pause()
// Office chair
const chairStart=scene.children.length
fit('chair')
sewn('chairsoft')
print(1.41,1.294,-.355,.17,.042,tex(256,64,c=>{c.fillStyle='#131928';c.fillRect(0,0,256,64);c.fillStyle='#f2d51c';c.font='900 italic 54px Arial';c.fillText('KURO',40,51)})).rotation.x=.13
export const chair=scene.children.slice(chairStart)
chair.forEach(o=>o.userData.action='desk')
// Refrigerated drinks cabinet. The door pivots into the aisle, away from the TV.
const fridgeStart=scene.children.length
box(black,2.49,.13,1.52,.8,.26,1.01,.04)
box(enamel,2.84,1.04,1.52,.123,1.72,1.03,.04)
box(black,2.493,1.06,2.04,.667,1.52,.025,.01)
box(steel,2.493,1.06,2.056,.602,1.45,.012)
row(10,i=>[black,2.49,.49+i*.047,2.069,.478,.024,.02])
print(2.49,1.42,2.069,.49,.45,tex(384,352,c=>{
  c.fillStyle='#172630';c.fillRect(0,0,384,352)
  c.fillStyle='#ff8048';c.font='900 italic 116px Arial';c.fillText('NITE',44,130)
  c.fillStyle='#b3ebe3';c.fillText('ICE',44,240)
  c.fillRect(44,271,292,9);c.font='bold 24px monospace';c.fillText('COLD STORAGE   047',44,319)
}))
row(10,i=>[black,2.911,.43+i*.118,1.52,.012,.043,.8])
neon(orange,2.92,1.68,1.52,.014,.016,.8)
for(const z of [1.05,1.99])box(enamel,2.48,1.04,z,.81,1.72,.09,.034)
for(const y of [.25,1.85])box(enamel,2.48,y,1.52,.82,.134,1.03,.036)
for(let i=0;i<6;i++)box(steel,2.083,.052+i*.024,1.52,.02,.01,.85)
for(let i=0;i<4;i++){
  const y=.36+i*.35
  box(steel,2.46,y,1.52,.65,.024,.84)
  neon(cyan,2.128,y,1.52,.008,.009,.82)
  for(let j=0;j<5;j++){
    const z=1.21+j*.154
    cyl([0xc94238,0xe6a43a,0x198695,0xc4d6ca][(j+i)%4],2.28,y+.129,z,.062,.227)
    cyl(steel,2.28,y+.248,z,.06,.012)
    cyl(ivory,2.28,y+.17,z,.063,.024)
  }
}

const hinge=new T.Group()
hinge.position.set(2.064,1.04,1.99)
scene.add(hinge)
const doorStart=scene.children.length
box(enamel,2.049,1.04,1.52,.107,1.61,.968,.04)
box(black,1.988,1.044,1.52,.028,1.48,.844,.014)
box(0x9f422d,1.96,.88,1.52,.047,1.09,.806,.019)
for(let i=0;i<7;i++)box(black,1.928,.49+i*.038,1.54,.014,.016,.51)
box(steel,1.896,1.07,1.168,.068,.55,.047,.017)
for(const y of [.82,1.32])box(steel,1.93,y,1.168,.103,.053,.047)
print(1.967,1.603,1.52,.78,.242,tex(640,192,c=>{
  c.fillStyle='#10212c';c.fillRect(0,0,640,192)
  c.fillStyle='#83fff1';c.font='bold 80px monospace';c.fillText('04°C',35,121)
  c.fillStyle='#ffb76a';c.font='bold 49px monospace';c.fillText('NITE ICE',350,89)
  c.fillRect(350,113,236,6)
}),-pi/2)
neon(orange,1.927,1.36,1.593,.01,.012,.57)
scene.children.slice(fridgeStart).forEach(o=>o.userData.action='fridge')
for(const part of scene.children.slice(doorStart))hinge.attach(part)
let doorTarget=0,doorTime=0
export function toggleFridge(reduced){
  doorTarget=doorTarget?0:1.49
  doorTime=performance.now()
  if(reduced)hinge.rotation.y=doorTarget
}
crops(2.48,1.919,1.52)
await pause()
// Ceiling service runs, recessed panels and a record shelf below the screen.
const overhead=scene.children.length,panels=[]
for(const x of [-2.52,-2.32,2.46])pipe(steel,.064,[x,2.81,-2.42],[x,2.81,0],[x,2.81,2.44])
for(const z of [-1.65,-.56,.53,1.62]){
  box(concrete,0,2.963,z,3.92,.074,1.04)
  for(const x of [-1.9,1.9]){
    box(black,x,2.875,z,.18,.1,1.04)
    panels.push(neon(x<0?0xffbd81:0xb1ebff,x,2.82,z,.052,.01,.88))
  }
}
const panelShine=[-1.9,1.9].map(x=>reflects(new T.Color(x<0?0xffbd81:0xb1ebff),[x,2.82,-2.1],[x,2.82,2.1],1.6,.03)),panelBase=panelShine.map(o=>o.clone())
box(steel,0,2.87,.3,1.17,.12,.78,.035)
for(let i=0;i<12;i++)box(black,0,2.804,.01+i*.052,1,.021,.029)
box(slab,2.754,.64,-.42,.416,.063,1.61,.02)
for(let i=0;i<3;i++){
  box(black,2.75,.735+i*.098,-.72,.33,.088,.5,.008)
  neon([cyan,0x37ffb0,orange][i],2.583,.735+i*.098,-.53,.004,.01,.05);neon(0x9fb4c8,2.583,.735+i*.098,-.78,.004,.022,.17)
}
box(rust,2.75,.73,-.28,.26,.11,.22,.01)
fibre(2.74,.674,.17)
for(const z of [.56,2.23])box(steel,2.948,1.37,z,.056,2.62,.075)
for(let i=0;i<9;i++)box(slab,-2.86+i*.216,1.6,2.435,.148,2.6,.057)
export const interior=scene.children.slice(overhead)
interior.forEach(o=>o.visible=false)
glow(-.4,1.96,-2.19,pink,3,2,.32);glow(1.28,2,-2.22,cyan,3,2,.35)
for(const [x,z,w,d,y] of [[-2.2,.2,1.95,3.9,.029],[-1,.15,1.6,1.8,.03],[1.4,-.76,1.56,1.35,.004],[2.36,1.43,1.59,2.49,.004],[-1.69,-1.99,1.26,1,.004],[2.3,-1.8,1.48,1.67,.004],[-2.3,2.04,2.2,1,.004]]){
 const sh=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:0x030310,transparent:true,opacity:.94,depthWrite:false}),x,y,z,true);sh.rotation.x=-pi/2
}
lamp(-1.86,1.53,-.48,0xff8f44,1.95,2.9)

glow(-2.06,1.92,-1,orange,1.95,1.95,.54)
const warmth=[...scene.children,...still].filter(o=>o.isPointLight && [0xff8836,0xff8f44,0xff722b,0xff923e].includes(o.color.getHex()))
const halos=[floorLamp.at(-1),deskLamp.at(-1),scene.children.at(-1)]
for(const o of warmth)o.userData.base=o.intensity
for(const o of halos)o.userData.base=o.material.opacity
let brightness=0,poured=0,pour
const circuit=[]
// The window frame's strips belong to camera.js; it hands them over here.
export function wire(part){moving.add(part);circuit.push({part,lit:part.material.emissive.clone()})}
const dim=[.85,.29,0]
export function cycleLamp(){return setLamp((brightness+1)%3)}
export function setLamp(mode){brightness=mode;thrown=performance.now();return mode}
let thrown=-9e3,mood=1,moodAt=0
let lastFrame=0
export function animateRoom(t,signal=0){
  const now=performance.now()
  hinge.rotation.y+=(doorTarget-hinge.rotation.y)*(1-Math.exp(-10*(now-doorTime)/1000))
  doorTime=now
  scrollLyrics?.()
  animateCity(t)
  // Lamps go out at once; eyes need a moment, then the city comes up brighter than before.
  const since=now-thrown,wantedMood=brightness===2?0:1
  mood=t?mood+(wantedMood-mood)*(1-Math.exp(-Math.min(now-moodAt,100)/420)):wantedMood
  moodAt=now
  r.toneMappingExposure=T.MathUtils.lerp(1.62,1.27,mood)
  ambience.intensity=T.MathUtils.lerp(.07,.32,mood)
  airPower.value=T.MathUtils.lerp(.3,1,mood)
  scene.environmentIntensity=T.MathUtils.lerp(.2,.52,mood)
  // Old tubes stutter before they catch.
  const strike=t&&wantedMood&&since<620?(since<90||since>210&&since<300||since>430?1:.08):1
  const amount=dim[brightness]*(.965+.035*Math.cos(t*.72))*strike
  const power=[1,.34,.012][brightness]*strike
  panels.forEach((o,i)=>o.material.color.setHex(i%2?0xb1ebff:0xffbd81).multiplyScalar(power))
  panelShine.forEach((o,i)=>o.copy(panelBase[i]).multiplyScalar(power))
  for(const {part,core,sheath,lit,shine,full} of circuit){
    if(part){part.material.emissive.copy(lit).multiplyScalar(power);continue}
    core.material.color.copy(lit).multiplyScalar(power)
    shine.copy(full).multiplyScalar(power)
    sheath.visible=power>.3
  }
  handle.rotation.x+=((brightness===2?2.1:.55)-handle.rotation.x)*(t?1-Math.exp(-Math.min(now-lastFrame,100)/45):1)
  lastFrame=now
  if(poured!==brightness){poured=brightness;pour?.(dim[brightness])}
  for(const light of warmth)light.intensity=light.userData.base*amount
  for(const halo of halos)halo.material.opacity=halo.userData.base*amount
  floorLamp[2].material.color.setHex(0xff8a3c).multiplyScalar(.06+amount)
  deskLamp[3].material.color.setHex(ivory).multiplyScalar(.04+amount)
  breeze.value=posterTime.value=t
  fans.forEach((o,i)=>o.rotation.y=t*(2.9+i*.33))
  steam.forEach((o,i)=>{
    const u=(t*.42+i/steam.length)%1
    o.position.set(-.98+Math.sin(u*8+t*1.3)*.045,.61+u*.34,-.09+Math.cos(u*7+t)*.026)
    o.material.opacity=.105*Math.sin(u*pi)
    o.scale.x=.052+.085*u
  })
  sweep.position.x=2.68*Math.sin(t*.32)
  sweep.intensity=1.4+signal*.42
  dial.material.color.setHex(cyan).multiplyScalar(hover==='radio'?2:.2+signal)
  illuminateTV(t)
  for(const sign of directory)sign.material.color.setScalar(hover===sign.userData.page?2.3:1.35)
  monitors.forEach(o=>o.material.color.setScalar(hover==='monitor'?1.28:1))
}
await pause()
// Initialized after the desk and radio are assembled.
// Desk wiring, tabletop radio and a clock on the shelf.
pipe(black,.012,[2.15,.88,-1.75],[2,.84,-1.53],[1.68,.85,-1.43],[1.65,.8,-1.29],[1.63,.4,-1.29],[1.77,.27,-1.59])
const radioStart=scene.children.length
export const radio=box(rust,.31,.953,-1.49,.425,.25,.167,.02)
box(black,.31,.953,-1.405,.397,.221,.01,.008)
row(14,i=>[steel,.138+i*.013,.953,-1.397,.005,.181,.009])
print(.409,1.009,-1.398,.156,.063,tex(320,128,c=>{
  c.fillStyle='#ffab57';c.fillRect(0,0,320,128);c.fillStyle='#351918';c.font='bold 79px monospace';c.fillText('104.7',36,94)
}))
for(const x of [.368,.451])cyl(steel,x,.912,-1.39,.031,.035).rotation.x=pi/2
pipe(steel,.003,[.15,1.07,-1.53],[.11,1.21,-1.53],[.055,1.38,-1.53])
scene.children.slice(radioStart).forEach(o=>o.userData.action='radio')
const dial=neon(cyan,.409,.966,-1.396,.137,.004,.003)
let hover=''
export function highlight(action){hover=action}
box(black,-2.02,1.344,2.07,.51,.198,.19,.026)
print(-2.02,1.345,2.169,.46,.15,tex(400,130,c=>{
 c.fillStyle='#10121a';c.fillRect(0,0,400,130);c.fillStyle='#ff9455';c.font='bold 116px monospace';c.fillText('02:17',20,106)
}))
for(let i=0;i<5;i++)box(i%2?wood:steel,-2.74+i*.18,1.27,2.24,.12,.035,.016)
// Printed and stained layers; transparent, so they never intercept a click.
function decal(x,y,z,w,h,ang,pw,ph,draw,opacity=.9){
  const m=mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex(pw,ph,draw),transparent:true,opacity,roughness:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z)
  m.rotation.y=ang;m.castShadow=false
  return m
}
function scuff(c,w,h,n){
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<n;i++){c.fillStyle=`rgba(0,0,0,${.3+rand()*.7})`;c.beginPath();c.ellipse(rand()*w,rand()*h,1+rand()*rand()*13,1+rand()*5,rand()*3,0,7);c.fill()}
  c.globalCompositeOperation='source-over'
}
const hazard=(c,w,h)=>{
  c.fillStyle='#f2d51c';c.fillRect(0,0,w,h);c.fillStyle='#10131c'
  for(let x=-h;x<w;x+=h*1.1){c.beginPath();c.moveTo(x,h);c.lineTo(x+h,0);c.lineTo(x+h*1.55,0);c.lineTo(x+h*.55,h);c.fill()}
  scuff(c,w,h,170)
}
const runs=(c,w,h)=>{
  for(let i=0;i<60;i++){
    const x=rand()*w,l=h*(.2+rand()*.8),g=c.createLinearGradient(0,0,0,l)
    g.addColorStop(0,'#05060bb0');g.addColorStop(1,'#05060b00');c.fillStyle=g;c.fillRect(x,0,2+rand()*15,l)
  }
}
for(const x of [-2.49,2.51])decal(x,-.245,2.672,1.12,.2,0,900,160,hazard)
decal(0,2.33,-2.645,6.1,1.3,pi,1024,256,runs,.85)
decal(-3.158,2.33,0,5.1,1.3,-pi/2,1024,256,runs,.85)
await pause()
// Tube sign on the lounge wall, standing off a scuffed backing plate.
box(black,-2.945,1.83,1.42,.03,.86,1.36,.01)
const script=print(-2.9,1.83,1.42,1.3,.82,tex(1024,646,(c,w,h)=>{
  c.lineJoin=c.lineCap='round';c.textAlign='center'
  for(const [text,font,y,color] of [['眠らない街','900 172px sans-serif',250,'#ff1f33'],['NO SLEEP','italic 900 168px Arial',510,'#ffae00']]){
    c.font=font;c.strokeStyle=color;c.shadowColor=color
    c.lineWidth=15;for(const blur of [38,14]){c.shadowBlur=blur;c.strokeText(text,w/2,y,w-90)}
    c.shadowBlur=0;c.lineWidth=4;c.strokeStyle='#ffffff48';c.strokeText(text,w/2,y,w-90)
  }
}),pi/2)
Object.assign(script.material,{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
script.material.color.setScalar(1.25)
lamp(-2.5,1.85,1.42,0xff3a26,1.5,2.7)
reflects(new T.Color(0xff2436),[-2.9,2.0,.95],[-2.9,2.0,1.9],2.2,.07);reflects(new T.Color(0xffae00),[-2.9,1.62,.95],[-2.9,1.62,1.9],1.8,.06)
for(const [color,rad,from,to,power,reach,off,mirror] of [
  [0xff1a2c,.011,[-2.86,2.93,-2.28],[2.86,2.93,-2.28],.28,2,[0,-.14,.16],2.6],
  [0x18b7d8,.007,[.2,.05,-2.33],[2.88,.05,-2.33],.24,1.3,[0,.08,.16],2],
  [cyan,.01,[.06,.735,-1.35],[2.66,.735,-1.35],.34,1.4,[0,-.12,.12],2.6],
  [0xffb81c,.007,[-2.92,.05,-.98],[-2.92,.05,1.42],.26,1.2,[.12,.08,0],1.8],
  // The left wall carries the room's strongest colour pair: magenta over the posters, violet at the corner.
  [0xff2a86,.011,[-2.86,2.5,-1.55],[-2.86,2.5,1.05],.62,2.3,[.2,-.1,0],2.6],
]){
  const core=gas(color,rad,from,to),shine=wash(color,from,to,power,reach,off,mirror)
  // The tube over the window is on the house lights: with them off, nothing frames the city.
  if(rad===.011&&from[2]===to[2])circuit.push({core,sheath:scene.children.at(-1),lit:core.material.color.clone(),shine,full:shine.clone()})
}
// This one hangs under the shelf on the side wall, so it leaves with the wall in the cutaway.
const underShelf=scene.children.length
gas(0xff5a1f,.008,[2.93,.62,-1.18],[2.93,.62,.34])
wash(0xff5a1f,[2.93,.62,-1.18],[2.93,.62,.34],.3,1.4,[-.14,-.12,0],2)
interior.push(...scene.children.slice(underShelf))
interior.forEach(o=>o.visible=false)
for(const [z,color] of [[-2.31,0x7a4dff],[2.44,0xff1a2c]]){gas(color,.009,[-2.94,.12,z],[-2.94,2.9,z]);wash(color,[-2.94,.12,z],[-2.94,2.9,z],.26,1.5,[.16,0,z<0?.14:-.14],1.8)}
decal(-.12,2.1,-2.647,.9,.9,pi,512,512,(c,w,h)=>{
  c.fillStyle='#f2d51c';c.beginPath();c.moveTo(256,30);c.lineTo(490,440);c.lineTo(22,440);c.fill()
  c.fillStyle='#10131c';c.font='900 250px Arial';c.fillText('!',216,390)
  c.fillStyle='#f2d51c';c.font='bold 46px monospace';c.fillText('HIGH VOLTAGE',90,498);scuff(c,w,h,260)
})
decal(2.49,.76,2.072,.62,.13,0,620,130,hazard)
decal(2.31,1.12,2.073,.2,.2,0,200,200,(c,w,h)=>{
  c.fillStyle='#ff3f9e';c.beginPath();c.arc(100,100,92,0,7);c.fill();c.fillStyle='#fff';c.font='900 92px sans-serif';c.fillText('夜',54,134);scuff(c,w,h,40)
}).rotation.z=.2
decal(2.63,1.1,2.073,.26,.13,0,260,130,(c,w,h)=>{
  c.fillStyle='#e9eef2';c.fillRect(0,0,w,h);c.fillStyle='#10131c'
  for(let i=0;i<34;i++)c.fillRect(14+i*7,14,1+rand()*4,68);c.font='bold 26px monospace';c.fillText('047-NC-2217',34,114);scuff(c,w,h,40)
}).rotation.z=-.08
// Late-night clutter: takeaway box, energy cans, data shards.
const clutter=scene.children.length
box(0xa79c86,-1.16,.505,.02,.12,.12,.1,.006).rotation.y=.5
box(0x7a1f22,-1.16,.505,.02,.123,.045,.103,.004).rotation.y=.5
for(const s of [0,1])pipe(wood,.004,[-1.17+s*.02,.53,.02],[-1.14+s*.03,.62,.0],[-1.1+s*.035,.7,-.03])
for(const [x,z,color] of [[-.83,.06,yellow],[-1.12,.42,0x1f4d54]]){cyl(color,x,.503,z,.032,.115);cyl(steel,x,.563,z,.028,.006)}
scene.children.slice(clutter).forEach(o=>o.userData.action='sofa')
for(const [x,z,color] of [[.6,-1.6,yellow],[.67,-1.52,pink]]){cyl(color,x,.883,z,.031,.115);cyl(steel,x,.943,z,.027,.006)}
row(5,i=>[[pink,cyan,yellow,orange,ivory][i],1.78+i*.012,.834+i*.007,-1.42+i*.01,.1,.006,.045])
const shifting=new Set()
export const arcade=cabinet({scene,fit,tex,gas,neon,glow,lamp,moving:shifting},digits=>boast(digits))
boast(arcade.game.best)
await pause()
// Service loom along the left wall and power box beside the window.
for(let i=0;i<5;i++)pipe([black,black,0x7a2118,black,0x8a7a1c][i],.011,[-2.94,2.55-i*.02,2.4],[-2.93,2.3-i*.03,1.95],[-2.93,2.36-i*.026,1.2],[-2.94,2.55-i*.02,.7])
// Main switch: throw it and only the neon and the city are left.
const wall=new T.Matrix4().makeRotationY(pi/2).scale(new T.Vector3(1.55,1.55,1.55)).setPosition(-2.975,1.3,-1.92)
const breaker=fit('switch',wall),handle=new T.Group()
handle.applyMatrix4(new T.Matrix4().makeTranslation(0,-.002,.05).premultiply(wall))
scene.add(handle)
breaker.push(...fit('handle',new T.Matrix4(),handle))
const plate=print(-2.905,1.075,-1.92,.2,.075,tex(320,120,(c,w,h)=>{c.fillStyle='#0b0d13';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#fcee0a';c.lineWidth=5;c.strokeRect(5,5,w-10,h-10);c.font='900 62px Arial';c.fillText('LIGHTS',26,82,268)}),pi/2)
breaker.push(plate)
for(const o of breaker)o.userData.action='switch'
// The neon sign spills onto the wet street.
const mirror=mesh(new T.PlaneGeometry(6.4,3),new T.MeshBasicMaterial({map:halo,color:0xff2f8e,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending}),0,-.415,3.5,true)
mirror.rotation.x=-pi/2
await pause()
{
  const dimmed=still.filter(o=>warmth.includes(o))
  for(const o of dimmed){o.intensity=o.userData.base;warmth.splice(warmth.indexOf(o),1)}
  pour=fill(still.filter(o=>!dimmed.includes(o)),dimmed)
  pour(dim[0])
}
reflect()
animateRoom(0)
const spillOver=glare(r)
// One finished picture: the room, then the light that spills over its edges.
export function show(camera){r.render(scene,camera);spillOver()}
export const snapshot=()=>photograph(r,scene)
export {r as renderer,scene,monitors}
// Parts that turn, sway or change colour, so they keep their own mesh.
export const moving=new Set([...shifting,...panels,...circuit.flatMap(o=>[o.core,o.sheath]),...fans,...steam,...directory,...monitors,...halos,floorLamp[2],deskLamp[3],dial,tv])
for(const material of new Set(leaves.map(o=>o.material))){
  const parts=leaves.filter(o=>o.material===material)
  const whole=new T.Mesh(mergeGeometries(parts.map(o=>{
    o.updateMatrix()
    const shape=o.geometry.clone().applyMatrix4(o.matrix),count=shape.attributes.position.count
    const {x,y,z}=o.position,stem=[x,y,z,o.rotation.y]
    shape.setAttribute('stem',new T.Float32BufferAttribute(Array.from({length:count},()=>stem).flat(),4))
    shape.setAttribute('turn',new T.Float32BufferAttribute(new Array(count).fill(leaves.indexOf(o)),1))
    return shape
  })),material)
  whole.castShadow=whole.receiveShadow=true
  whole.raycast=()=>{}
  scene.add(whole)
  for(const o of parts)o.layers.set(PICK_LAYER)
}
if(studio){
r.render(scene,cam)
// Bake the soft highlight pass into the fallback still.
const output=document.createElement('canvas')
output.width=2400;output.height=1800
const ctx=output.getContext('2d')
ctx.fillStyle='#060b16';ctx.fillRect(0,0,2400,1800);ctx.drawImage(r.domElement,0,0)
const highlights=document.createElement('canvas')
highlights.width=1200;highlights.height=900
const light=highlights.getContext('2d')
light.filter='contrast(190%) brightness(88%)';light.drawImage(output,0,0,1200,900)
ctx.globalCompositeOperation='screen'
for(const radius of [12,48]){
 ctx.filter=`blur(${radius}px)`;ctx.globalAlpha=.32;ctx.drawImage(highlights,0,0,2400,1800)
}
document.body.append(output)
r.dispose()
}
