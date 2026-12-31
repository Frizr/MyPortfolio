import * as T from 'three'
import {kuroRun} from './kuro-run.js'

// The cabinet on the desk. Blender supplies the shell and the wheel; this adds everything that
// glows, and the picture tube with the game on it.
export const spot=new T.Vector3(2.375,.838,-1.7),turn=-.6
const home=new T.Matrix4().makeRotationY(turn).setPosition(spot)
const tilt=Math.atan2(.058,.265),glassAt=new T.Vector3(0,.297,.056)
export const face=glassAt.clone().applyMatrix4(home)
export const facing=new T.Vector3(0,Math.sin(tilt),Math.cos(tilt)).applyAxisAngle(new T.Vector3(0,1,0),turn)
export const SCREEN=[.262,.3]

const KEY='kuro-run'
function record(){try{return Math.max(0,Number(localStorage.getItem(KEY))||0)}catch{return 0}}

// tools: the room's own helpers, so the cabinet wears the same materials as everything else.
export function cabinet({scene,fit,tex,gas,neon,glow,lamp,moving},onScore){
  const parts=fit('arcade',home)
  const put=(o,at,x=0,y=0)=>{
    o.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,0)).setPosition(at.x,at.y,at.z).premultiply(home))
    scene.add(o)
    parts.push(o)
    return o
  }
  const world=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(home).toArray()
  let ear=()=>{}
  const game=kuroRun(record(),{say:name=>ear(name),finish(score,best){
    if(!best)return
    try{localStorage.setItem(KEY,score)}catch{}
    onScore(score)
  }})
  const picture=new T.CanvasTexture(game.canvas)
  picture.colorSpace=T.SRGBColorSpace
  picture.generateMipmaps=false
  picture.minFilter=T.LinearFilter
  // Slightly domed glass; scan lines and phosphor stripes fade out before they could shimmer.
  const dome=new T.PlaneGeometry(...SCREEN,12,14),p=dome.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,.013*(1-(p.getX(i)/.131)**2*.5-(p.getY(i)/.15)**2*.5))
  const tube=put(new T.Mesh(dome,new T.ShaderMaterial({uniforms:{map:{value:picture}},
    vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*vec3(position.xy*1.6,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:`varying vec2 v;varying vec3 n,e;uniform sampler2D map;
      void main(){
        vec2 q=v-.5;q*=1.+dot(q,q)*.1;
        vec2 at=q+.5,edge=smoothstep(.5,.482,abs(q));
        vec3 c=texture2D(map,at).rgb;
        float bleed=.0022;
        c.r=mix(c.r,texture2D(map,at+vec2(bleed,0.)).r,.7);c.b=mix(c.b,texture2D(map,at-vec2(bleed,0.)).b,.7);
        float rows=at.y*240.,cols=at.x*200.;
        c*=1.-.3*(.5+.5*cos(rows*6.2832))*smoothstep(.6,.2,fwidth(rows));
        c*=mix(vec3(1.),.8+.4*vec3(step(fract(cols),.34),step(.33,fract(cols))*step(fract(cols),.67),step(.66,fract(cols))),smoothstep(.34,.12,fwidth(cols)));
        c*=(1.-dot(q,q)*.9)*edge.x*edge.y;
        c=c*1.25+.006+vec3(.5,.7,.9)*.05*pow(1.-abs(dot(normalize(n),normalize(e))),2.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})),glassAt,-tilt)
  tube.castShadow=tube.receiveShadow=false
  const lit=(map,w,h,power=1)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color:new T.Color().setScalar(power)}))
  put(lit(tex(1024,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a0420');g.addColorStop(.62,'#b0142c');g.addColorStop(1,'#ff7a2a');c.fillStyle=g;c.fillRect(0,0,w,h)
    c.fillStyle='#ffd23a';c.beginPath();c.arc(w*.79,h*.7,86,0,7);c.fill()
    c.fillStyle='#1a0420';for(let i=0;i<5;i++)c.fillRect(w*.68,h*(.5+i*.11),260,4+i*2.4)
    for(let i=0;i<26;i++){const t=[60,96,44,120,72,84][i*5%6];c.fillRect(i*41,h-t*.62,34,t)}
    c.font='italic 900 176px Arial';c.lineJoin='round';c.lineWidth=20;c.strokeStyle='#12040c';c.strokeText('KURO RUN',38,186,700)
    c.fillStyle='#fff3d8';c.fillText('KURO RUN',38,186,700);c.fillStyle='#36e3f0';c.fillRect(40,206,560,8)
  }),.372,.094,1.5),new T.Vector3(0,.523,.1035),-.157)
  put(lit(tex(512,128,(c,w,h)=>{
    c.fillStyle='#07070c';c.fillRect(0,0,w,h);c.fillStyle='#fcee0a';c.font='bold 34px monospace'
    c.fillText('STEER  ◄ ►',24,54);c.fillStyle='#36e3f0';c.fillText('BOOST  SPACE',250,54);c.fillStyle='#ff4055';c.fillText('1 PLAYER / NO COINS',74,104)
  }),.2,.05,.9),new T.Vector3(0,.056,.2106)).visible=false
  // Printed flanks: the road and the tower, cut to the side panel.
  for(const side of [-1,1]){
    const art=new T.Mesh(new T.PlaneGeometry(.3,.4),new T.MeshStandardMaterial({roughness:.45,metalness:.1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:tex(384,512,(c,w,h)=>{
      c.beginPath();c.moveTo(0,30);c.lineTo(w*.72,30);c.lineTo(w,h);c.lineTo(0,h);c.clip()
      if(side<0){c.translate(w,0);c.scale(-1,1)}
      const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#230618');g.addColorStop(.55,'#c41f2f');g.addColorStop(.56,'#0a0710');g.addColorStop(1,'#0a0710');c.fillStyle=g;c.fillRect(0,0,w,h)
      c.strokeStyle='#ff3d7a';c.lineWidth=5;for(let i=-6;i<=6;i++){c.beginPath();c.moveTo(w/2,h*.55);c.lineTo(w/2+i*120,h);c.stroke()}
      c.strokeStyle='#36e3f0';c.lineWidth=3;for(let i=1;i<7;i++){const y=h*.55+i*i*6.2;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
      c.fillStyle='#12040c';c.fillRect(w*.4,h*.2,w*.2,h*.36);c.fillStyle='#ffcf4a';c.font='900 38px Arial';c.fillText('KURO',w*.36,h*.18)
    })}))
    put(art,new T.Vector3(side*.2075,.29,-.035),0,side*Math.PI/2)
    // Lit T-moulding runs along the front edge of each side.
    gas(side<0?0xff2f6e:0x23dcf0,.0032,...[[.215,.05],[.213,.086],[.1,.152],[.08,.168],[.022,.43],[.095,.474],[.11,.568]].map(([z,y])=>world(side*.2,y,z+.004)))
  }
  neon(0xfcee0a,...world(-.1,.056,.2195),.004,.02,.004);neon(0xfcee0a,...world(.1,.056,.2195),.004,.02,.004)
  glow(...world(0,.52,.13),0xff5a3a,.62,.32,.2)
  lamp(...world(0,.3,.34),0xff4a5e,.34,1.1)
  lamp(...world(0,.62,.3),0xff7a3a,.2,.9)
  // The wheel turns with the driver.
  const wheel=new T.Group(),straight=new T.Quaternion(),spin=new T.Quaternion(),axis=new T.Vector3(0,0,1)
  wheel.applyMatrix4(new T.Matrix4().makeRotationX(-.62).setPosition(0,.154,.17).premultiply(home).scale(new T.Vector3(.84,.84,.84)))
  straight.copy(wheel.quaternion)
  scene.add(wheel)
  const pieces=fit('wheel',new T.Matrix4(),wheel)
  for(const o of [...parts,...pieces])o.userData.action='arcade'
  moving.add(tube)
  let shown=-1
  return {game,
    listen(fn){ear=fn},
    // Idle, the demo runs at a third of the rate; nobody across the room can tell.
    animate(dt,now,input,playing,still){
      if(!playing&&now-shown<.05)return
      const step=Math.min(.05,playing?dt:now-shown)
      shown=now
      if(!still||playing)game.update(step,input)
      wheel.quaternion.copy(straight).multiply(spin.setFromAxisAngle(axis,-game.lean()*1.1))
      game.draw()
      picture.needsUpdate=true
    }}
}
