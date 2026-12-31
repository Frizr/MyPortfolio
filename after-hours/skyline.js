import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A real city behind the glass. The pane marks the stencil, clears depth inside itself, and
// everything here draws only where that mark is set, so the wall can stay a solid box.
const clock={value:0}
const inside=material=>Object.assign(material,{stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc})
const common=`
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  // Smog is painted by view direction: coral burns behind KURO, teal takes both flanks.
  vec3 smog(vec3 p){
    vec2 q=vec2(p.x,p.y-1.55)*22./max(4.,2.-p.z);
    float side=smoothstep(2.,17.,abs(q.x+2.2));
    vec3 low=mix(vec3(.31,.042,.03),vec3(.008,.08,.1),side);
    vec3 high=mix(vec3(.12,.014,.019),vec3(.004,.022,.034),side);
    return mix(low,high,smoothstep(-1.,11.,q.y))*mix(.42,1.,smoothstep(-9.,1.,q.y));
  }
  // Near towers and KURO keep black silhouettes; distance lifts the rest into the smog, thinner
  // near the ground so the view from above keeps its windows and streets.
  vec3 haze(vec3 color,vec3 p){float d=max(0.,-p.z-22.5)*mix(.3,1.,smoothstep(-13.,-1.,p.y));return mix(color,smog(p),1.-exp(-d*.04));}`
const finish='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'

const pi=Math.PI
export function cityWindow(scene,tex,halo,width,height,x,y,z){
  let seed=2077
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const pane=new T.PlaneGeometry(width,height)
  // Shrunk about eye level: indoors the skyline keeps its size, outside it reads as a compact model.
  const city=new T.Group(),scale=.3
  scene.add(city)
  function put(object,order=12){
    object.renderOrder=order
    object.frustumCulled=false
    object.raycast=()=>{}
    city.add(object)
    return object
  }
  // Fixed pieces with one material become one mesh; each keeps its colour in its vertices.
  function whole(parts,material,order){
    return put(new T.Mesh(mergeGeometries(parts.map(({geometry,position,rotation,tint})=>{
      const shape=geometry.clone().applyMatrix4(new T.Matrix4().makeRotationFromEuler(rotation).setPosition(position))
      if(tint)shape.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:shape.attributes.position.count},()=>tint.toArray()).flat(),3))
      return shape
    })),inside(material)),order)
  }
  function part(list,geometry,tint){
    const o=Object.assign(new T.Object3D(),{geometry,tint:tint&&new T.Color(tint)})
    list.push(o)
    return o
  }
  const plates=[],bleeds=[],strips=[],rails=[]
  function layer(material,order){
    const mesh=put(new T.Mesh(pane,material),order)
    mesh.position.set(x,y,z)
    scene.add(mesh)
  }
  layer(new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp}),10)
  layer(inside(new T.ShaderMaterial({colorWrite:false,depthFunc:T.AlwaysDepth,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);gl_FragDepth=1.;}'})),11)
  layer(inside(new T.MeshBasicMaterial({colorWrite:false,depthFunc:T.AlwaysDepth})),20)

  const sky=put(new T.Mesh(new T.PlaneGeometry(640,300),inside(new T.ShaderMaterial({
    vertexShader:'uniform mat4 toCity;varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=(toCity*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 p;${common}
      void main(){
        vec3 c=smog(p)*1.1;
        gl_FragColor=vec4(c,1.);${finish}
      }`}))))
  sky.position.set(0,0,-96)

  // Towers: one instanced draw, facades generated per fragment.
  const towers=[],avenue=6.6
  const add=(x,z,w,d,top,style=rand())=>towers.push([x,z,w,d,top,style,rand()])
  // Landmark: stepped KURO headquarters.
  for(const [cx,w,d,top] of [[-3,8.2,5,-2.2],[-3,6,4.5,2.6],[-3.1,4.4,3.8,5.3],[-4.1,1.5,2.6,7.4],[-1.9,1.3,2.4,6.5]])add(cx,-20,w,d,top,.9)
  add(-4.4,-20,.07,.07,9.2,.5);add(-1.7,-20,.07,.07,8,.5)
  // Amber-finned tower on the right flank.
  add(11.5,-24,5,4,8.5,.1)
  // Every sign below is bolted to one of these.
  add(3,-14,2.7,3,2.5,.7);add(10.5,-16.4,3.8,3.2,3.3,.6);add(-8.8,-13.5,3.6,3.2,3.1,.3)
  add(-3,-13.4,4.2,2.2,-4.7,.85);add(-15,-24.7,5.4,3.2,4,.5)
  const fixed=towers.slice()
  // The avenue stays open: from above it is the canyon that shows how deep the city goes.
  const blocked=(cx,cz,w,d)=>(cx+w/2>avenue-2.3 && cx-w/2<avenue+2.3) || fixed.some(([a,b,c,e])=>Math.abs(cx-a)<(w+c)/2+.25 && Math.abs(cz-b)<(d+e)/2+.25)
  for(const [row,step,low,high] of [[-13.5,3.4,-12,-3],[-19,3.9,-12,1],[-26,4.4,-13,5],[-34,5,-14,8],[-44,5.8,-14,11],[-56,7,-13,14],[-71,8,-11,18]]){
    for(let cx=-62;cx<=62;cx+=step*(1+rand()*.35)){
      const side=Math.min(1,Math.abs(cx)/16)
      const spot=[cx+rand(),row-rand()*1.5,step*(.55+rand()*.3),step*(.5+rand()*.35)]
      const top=low+(high-low)*rand()**1.3+side*(row>-20?4:2)
      if(!blocked(...spot))add(...spot,top)
    }
  }
  const base=-20
  const block=new T.InstancedMesh(new T.BoxGeometry(1,1,1),inside(new T.ShaderMaterial({
    uniforms:{seconds:clock},
    vertexShader:`uniform mat4 toCity;attribute vec2 kind;varying vec3 p,n,local;varying vec2 id;varying vec3 size;
      void main(){
        id=kind;n=normal;local=position;
        size=vec3(length(instanceMatrix[0]),length(instanceMatrix[1]),length(instanceMatrix[2]));
        vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=(toCity*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`varying vec3 p,n,local;varying vec2 id;varying vec3 size;uniform float seconds;${common}
      void main(){
        bool kuro=id.x>.88 && id.x<.92 && size.y>20.;
        vec3 tone=mix(vec3(.004,.008,.018),vec3(.009,.016,.032),id.y);
        vec3 accent=kuro?vec3(1.,.02,.012):id.y<.42?vec3(.05,.72,1.):id.y<.64?vec3(1.,.05,.42):id.y<.82?vec3(.42,.16,1.):vec3(1.,.45,.07);
        vec3 c;
        if(n.y>.5){
          vec2 cell=fract(p.xz*1.7+id*7.);
          float unit=step(.3,cell.x)*step(.35,cell.y)*step(.6,hash(floor(p.xz*1.7+id*7.)));
          c=tone*(1.2+unit*2.)+smog(p)*.07;
          vec2 rim=.5-abs(local.xz);
          c+=accent*(kuro?1.8:step(.42,id.x)*1.15)*smoothstep(.11,.0,min(rim.x*size.x,rim.y*size.z));
        }else{
          float across=abs(n.x)>.5?p.z:p.x;
          float along=abs(n.x)>.5?local.z*size.z:local.x*size.x;
          float span=abs(n.x)>.5?size.z:size.x;
          vec2 grid=id.x<.4?vec2(.17,.23):vec2(.21,.2);
          vec2 q=vec2(along,p.y)/grid,cell=floor(q),f=fract(q),soft=fwidth(q);
          float detail=1.-smoothstep(.5,1.4,max(soft.x,soft.y));
          float h=hash(cell+id*91.),level=.12+.75*pow(hash(vec2(cell.y,id.y*57.)),1.6);
          float lit=step(kuro?.93:.6,h);
          float shape=smoothstep(.22-soft.x,.22+soft.x,f.x)*(1.-smoothstep(.7-soft.x,.7+soft.x,f.x))*smoothstep(.36-soft.y,.36+soft.y,f.y)*(1.-smoothstep(.68-soft.y,.68+soft.y,f.y));
          float pick=hash(cell.yx+id*3.);
          vec3 lamp=pick<.4?vec3(.34,.83,1.):pick<.72?vec3(1.,.62,.3):vec3(.1,.5,.95);
          if(kuro)lamp=vec3(1.,.3,.2);
          c=tone+mix(lamp*.035*level*2.,lamp*lit*shape*level*1.15,detail);
          // Recessed spine, corner piers and maintenance decks break up the slab.
          float edge=.5*span-abs(along),part=along/span+.5;
          c*=mix(.35,1.,smoothstep(.17,.19,part))*mix(.25,1.,smoothstep(.05,.1,edge));
          float deck=smoothstep(.09,.06,abs(fract((p.y+id.y*9.)/3.1)-.5)*3.1);
          c=mix(c,tone*.6,deck);
          c*=abs(n.x)>.5?.55:1.;
          float crown=.5*size.y-local.y*size.y;
          if(kuro){
            c+=accent*(smoothstep(.1,.05,edge)*1.7+smoothstep(.12,.06,crown)*2.);
            float bars=smoothstep(.05,.02,abs(fract(along/.42)-.5)*.42)*step(abs(along),span*.36)*step(1.7,crown);
            c+=accent*bars*(.35+.65*hash(vec2(floor(along/.42),7.)))*step(size.x,8.5)*step(4.,size.x);
          }else{
            // A trio of vertical tubes near the top of selected towers.
            float tubes=0.;for(int i=0;i<3;i++)tubes+=smoothstep(.035,.012,abs(part*span-.12-float(i)*.13));
            c+=accent*tubes*step(.55,id.x)*step(crown,4.5)*step(.15,crown)*1.5;
            // Tubes trace the edges of about half the towers; a few wear a full crown band.
            c+=accent*step(.42,id.x)*smoothstep(.075,.03,edge)*step(crown,2.+id.y*9.)*1.35;
            c+=accent*step(.42,id.x)*smoothstep(.09,.04,crown)*1.5;
            float belt=abs(crown-1.1-id.y);
            c+=accent.gbr*step(.72,id.x)*(smoothstep(.05,.02,belt)*1.3+smoothstep(.45,.0,belt)*.1);
            // Light from those tubes runs down the wet facade.
            c+=accent*step(.42,id.x)*exp(-crown*.5)*.05;
            if(id.x>.095 && id.x<.105)c+=vec3(1.,.42,.06)*smoothstep(.07,.03,abs(fract(along/.55)-.5)*.55)*step(crown,6.)*step(.3,crown)*1.5;
          }
          c+=mix(vec3(.5,.05,.04),vec3(.02,.3,.36),smoothstep(3.,15.,abs(p.x+3.)))*exp(-(p.y+20.)*.24)*.7;
        }
        gl_FragColor=vec4(haze(c,p),1.);${finish}
      }`})),towers.length)
  const kind=[],matrix=new T.Matrix4()
  towers.forEach(([cx,cz,w,d,top,style,tint],i)=>{
    block.setMatrixAt(i,matrix.makeScale(w,top-base,d).setPosition(cx,(top+base)/2,cz))
    kind.push(style,tint)
  })
  block.geometry.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(kind),2))
  put(block)

  // Lit streets seen from above between the towers.
  const street=put(new T.Mesh(new T.PlaneGeometry(200,100),inside(new T.ShaderMaterial({uniforms:{seconds:clock},
    vertexShader:'uniform mat4 toCity;varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=(toCity*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 p;uniform float seconds;${common}
      void main(){
        float n=hash(floor(p.xz*5.));
        vec3 c=mix(vec3(.12,.02,.025),vec3(.01,.06,.09),smoothstep(3.,16.,abs(p.x+3.)))+vec3(1.,.45,.2)*step(.93,n)*.45;
        // The avenue: dark asphalt, neon kerbs, cross streets and two streams of traffic.
        float across=p.x-6.6,road=1.-smoothstep(2.35,2.45,abs(across));
        float lane=floor((across+2.1)/.7),way=across<0.?1.:-1.;
        float run=p.z*.32+way*seconds*(.5+.12*lane)+lane*3.7,car=hash(vec2(floor(run),lane));
        float beam=step(.45,car)*smoothstep(.0,.55,fract(run*way))*smoothstep(1.,.8,fract(run*way));
        beam*=smoothstep(.3,.05,abs(fract((across+2.1)/.7)-.5));
        vec3 glow=across<0.?vec3(1.,.06,.05):vec3(1.,.82,.55);
        vec3 drive=vec3(.012,.014,.022)+glow*beam*1.5+glow*.05;
        drive+=mix(vec3(1.,.1,.25),vec3(.1,.8,1.),step(0.,across))*smoothstep(.16,.04,abs(abs(across)-2.25))*1.1;
        c=mix(c,drive,road);
        c+=vec3(1.,.42,.14)*smoothstep(.9,.0,abs(fract(p.z/13.)-.5)*13.)*.3;
        gl_FragColor=vec4(mix(c,haze(c,p),mix(.5,.16,road)),1.);${finish}
      }`}))))
  street.rotation.x=-Math.PI/2;street.position.set(0,base+.1,-52)

  // Signs are physical panels bolted to facades, each with a soft halo in the smog.
  function sign(w,h,cx,cy,cz,color,draw,turn=0,power=1.5){
    const map=tex(Math.round(512*Math.min(1,w/h)),Math.round(512*Math.min(1,h/w)),draw)
    const frame=part(plates,new T.BoxGeometry(w+.16,h+.16,.22),0x05070c)
    const face=put(new T.Mesh(new T.PlaneGeometry(w,h),inside(new T.MeshBasicMaterial({map,color:new T.Color().setScalar(power)}))))
    face.userData.redraw=draw
    const bleed=part(bleeds,new T.PlaneGeometry(w*2.6+1,h*2.2+1),new T.Color(color).multiplyScalar(.16))
    for(const [o,depth] of [[frame,-.13],[face,0],[bleed,.05]]){
      o.rotation.y=turn;o.position.set(cx+Math.sin(turn)*depth,cy,cz+Math.cos(turn)*depth)
    }
    return face
  }
  const label=(back,front,font,text,lx,ly)=>(c,w,h)=>{c.fillStyle=back;c.fillRect(0,0,w,h);c.fillStyle=front;c.font=font;c.fillText(text,lx,ly,w-2*lx)}
  // KURO signs its tower twice: the crown faces the room, the podium faces the diorama above.
  // Under the name runs the best score from the cabinet on the desk.
  let best=0
  const crown=[[3.1,4.25,-17.95],[4.3,-4.2,-17.3]].map(([w,cy,cz])=>sign(w,w/2,-3.05,cy,cz,'#ff1f3d',(c,w,h)=>{
    c.fillStyle='#12050a';c.fillRect(0,0,w,h);c.fillStyle='#ff2b45'
    const lift=best?26:0
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(168+i*62,96-lift);c.lineTo(208+i*62,20-lift*.5);c.lineTo(248+i*62,20-lift*.5);c.lineTo(208+i*62,96-lift);c.fill()}
    c.fillStyle='#fff1ee';c.font='900 112px Arial';c.fillText('KURO',98,220-lift*1.7)
    if(best){c.fillStyle='#ffd23a';c.font='bold 54px monospace';c.fillText('HI '+String(best).padStart(6,'0'),98,236,316)}
  }))
  function boast(score){
    best=score
    for(const {material:{map},userData:{redraw}} of crown){redraw(map.image.getContext('2d'),map.image.width,map.image.height);map.needsUpdate=true}
  }
  sign(1.05,4.4,-7.7,.6,-11.7,'#ff1c5a',(c,w,h)=>{
    c.fillStyle='#e01450';c.fillRect(0,0,w,h);c.fillStyle='#fff0d0';c.font='900 100px sans-serif'
    ;[...'夜光電力'].forEach((g,i)=>c.fillText(g,(w-100)/2,112+i*118))
  })
  sign(2.3,2.9,3,.6,-12.3,'#22d4ff',(c,w,h)=>{
    c.fillStyle='#3cd8f2';c.fillRect(0,0,w,h);c.fillStyle='#0a1024';c.font='900 300px Arial';c.fillText('09',30,290,w-60)
    c.font='bold 56px monospace';c.fillText('SECTOR',36,378);for(let i=0;i<15;i++)c.fillRect(38+i*22,410,12,62)
  },0,1.2)
  sign(3.4,1.35,10.5,2.1,-14.6,'#ff4a24',label('#e23a1c','#14060a','italic 900 170px Arial','VOLT',46,166),0,1.1)
  sign(2.6,1.5,-3,-5.9,-12.1,'#ffb02e',label('#201205','#ffb640','900 130px sans-serif','拉麺 24H',26,200),0,1.4)
  sign(1.3,2.9,-9.4,-4.6,-11.7,'#31ffd0',(c,w,h)=>{c.fillStyle='#04231f';c.fillRect(0,0,w,h);c.fillStyle='#4dffd8';c.font='900 120px sans-serif';[...'義体店'].forEach((g,i)=>c.fillText(g,(w-120)/2,140+i*145))})
  sign(3.4,1.7,10.5,-3.4,-14.6,'#ffc414',label('#171103','#ffd22e','italic 900 120px Arial','NITE ICE',20,170),0,1.3)
  sign(4.2,2.2,-15,.6,-22.9,'#2fd8ff',label('#061a26','#6fe6ff','900 110px Arial','ORBITAL',26,170),0,1.3)

  // LED walls: coarse pixels up close, a moving picture from the room.
  const led=(w,h,cx,cy,cz,kind,color)=>{
    part(plates,new T.BoxGeometry(w+.2,h+.2,.25),0x04050a).position.set(cx,cy,cz-.15)
    part(bleeds,new T.PlaneGeometry(w*2.5+1,h*1.9+1),new T.Color(color).multiplyScalar(.2)).position.set(cx,cy,cz+.05)
    put(new T.Mesh(new T.PlaneGeometry(w,h),inside(new T.ShaderMaterial({uniforms:{seconds:clock,size:{value:new T.Vector3(w,h,kind)}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float seconds;uniform vec3 size;${common}
        void main(){
          vec2 grid=size.xy*26.,q=(floor(v*grid)+.5)/grid,f=fract(v*grid)-.5;
          vec2 p=(q-.5)*size.xy/min(size.x,size.y)*2.;
          float t=seconds;vec3 c;
          if(size.z<.5){
            // KURO's eye: looks around, blinks, never closes for long.
            vec2 look=vec2(sin(floor(t*.45)*2.4),cos(floor(t*.45)*3.1)*.5)*.26;
            float blink=smoothstep(.0,.07,abs(fract(t*.19)-.5)),lid=(1.-p.x*p.x*.78)*.86*blink;
            float open=smoothstep(.03,-.03,abs(p.y)-max(lid,0.)),r=length(p-look),a=atan(p.y-look.y,p.x-look.x);
            c=mix(vec3(.2,.0,.05),vec3(.55,.02,.12),q.y);
            vec3 iris=mix(vec3(1.,.72,.1),vec3(1.,.08,.1),smoothstep(.16,.5,r))*(.65+.35*sin(a*22.+sin(r*30.)*2.));
            c=mix(c,vec3(1.,.8,.76)*.9,open);
            c=mix(c,iris*1.3,open*smoothstep(.52,.49,r));
            c=mix(c,vec3(.02,.0,.01),open*smoothstep(.2,.17,r));
            c+=open*smoothstep(.09,.05,length(p-look-vec2(.13,.16)));
            c+=vec3(1.,.1,.16)*smoothstep(.06,.02,abs(abs(p.y)-max(lid,0.)))*step(abs(p.x),1.13)*.9;
          }else{
            // Night tram advert: bars of colour sliding past a sun.
            float sun=length(p-vec2(0.,.35+.05*sin(t*.4)));
            c=mix(vec3(.02,.05,.2),vec3(.35,.02,.36),q.y);
            c=mix(c,mix(vec3(1.,.2,.45),vec3(1.,.8,.2),smoothstep(-.3,.9,p.y)),smoothstep(.62,.58,sun)*step(.22,fract(p.y*5.-t*.25)+step(.35,p.y)));
            float lane=floor(q.y*14.),run=fract(q.x*.7+t*(.12+.2*hash(vec2(lane,3.)))*(mod(lane,2.)*2.-1.)+hash(vec2(lane,7.)));
            c=mix(c,hash(vec2(lane,9.))<.5?vec3(.1,.9,1.):vec3(1.,.15,.5),step(q.y,.4)*step(run,.35)*(.35+.65*run/.35));
          }
          float near=1.-smoothstep(.35,.9,max(fwidth(v.x)*grid.x,fwidth(v.y)*grid.y));
          c*=mix(.82,smoothstep(.5,.28,max(abs(f.x),abs(f.y)))*1.35,near);
          gl_FragColor=vec4(c*1.25,1.);${finish}
        }`})))).position.set(cx,cy,cz)
  }
  led(2.05,2.7,-9.65,1.35,-11.75,0,'#ff2348')
  led(3.3,1.9,10.5,-.35,-14.62,1,'#8b3dff')
  const bulbs=tex(1024,64,c=>{c.fillStyle='#05070d';c.fillRect(0,0,1024,64);c.fillStyle='#ff1c30';c.fillRect(0,4,1024,9);c.fillStyle='#ffc79a';for(let i=0;i<46;i++)c.fillRect(8+i*22,31,12,11)})
  for(const [cy,w,d] of [[1.7,6.7,5.1],[-1,6.7,5.1],[-2.7,9,5.7],[-7.5,9,5.7],[-12,9,5.7]]){
    const deck=part(plates,new T.BoxGeometry(w,.42,d),0x04060b);deck.position.set(-3,cy,-20)
    for(const [turn,len,ox,oz] of [[0,w,0,d/2+.03],[pi/2,d,w/2+.03,0],[-pi/2,d,-w/2-.03,0]]){
      const o=part(strips,new T.PlaneGeometry(len,.42),new T.Color().setScalar(1.6));o.position.set(-3+ox,cy,-20+oz);o.rotation.y=turn
    }
  }
  // Skybridges cross the avenue at falling heights, so its depth can be read from above.
  for(const [cy,cz] of [[-5.6,-28],[-10.5,-39],[-14.5,-53]]){
    const deck=part(plates,new T.BoxGeometry(5.6,.9,1.3),0x0a0d18);deck.position.set(avenue,cy,cz)
    const strip=part(strips,new T.PlaneGeometry(5.6,.42),new T.Color().setScalar(1.3));strip.position.set(avenue,cy,cz+.7)
  }
  whole(plates,new T.MeshBasicMaterial({vertexColors:true}))
  whole(strips,new T.MeshBasicMaterial({map:bulbs,vertexColors:true}))
  whole(bleeds,new T.MeshBasicMaterial({map:halo,vertexColors:true,blending:T.AdditiveBlending,depthWrite:false}),13)
  // Hologram over the plaza: slow rotating rings.
  const holo=[0,1,2].map(i=>put(new T.Mesh(new T.TorusGeometry(1.5-i*.36,.025,6,60),inside(new T.MeshBasicMaterial({color:new T.Color(i===1?0xff3524:0x37d8ff).multiplyScalar(1.4),blending:T.AdditiveBlending,depthWrite:false}))),13))
  holo.forEach(o=>o.position.set(avenue,-3.2,-17.5))

  // Elevated line with a passing train.
  const dark=inside(new T.ShaderMaterial({
    vertexShader:'uniform mat4 toCity;varying vec3 p,n;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);p=(toCity*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 p,n;${common}
      void main(){vec3 c=vec3(.03,.04,.06)*(1.+n.y)+vec3(.02,.4,.55)*step(.5,n.z)*step(-2.82,p.y)*step(p.y,-2.76);gl_FragColor=vec4(haze(c,p),1.);${finish}}`}))
  const line=new T.Group();line.rotation.y=.04
  const rail=(w,h,d,cx,cy,cz)=>{part(rails,new T.BoxGeometry(w,h,d)).position.set(cx,cy,cz)}
  rail(66,.34,.9,0,-2.9,-10.4);for(let i=-4;i<=4;i++){rail(.5,17,.5,i*7.5,-11.5,-10.4);rail(1.2,.4,.9,i*7.5,-3.25,-10.4)}
  city.add(line)
  line.add(whole(rails,dark))
  const train=new T.Mesh(new T.BoxGeometry(17,.72,.62),inside(new T.ShaderMaterial({
    vertexShader:'uniform mat4 toCity;varying vec3 q,n,p;void main(){q=position;n=normal;vec4 w=modelMatrix*vec4(position,1.);p=(toCity*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 q,n,p;${common}
      void main(){
        float car=fract(q.x/2.83+.5),pane=fract(q.x*2.6);
        float w=step(.06,car)*step(car,.94)*step(.16,pane)*step(.02,q.y)*step(q.y,.24)*step(.5,abs(n.z));
        vec3 c=vec3(.018,.022,.034)*(1.+n.y*.5)+vec3(.02,.4,.55)*step(.5,n.y)*step(.44,abs(q.z/.62))+mix(vec3(1.,.72,.42),vec3(.6,.9,1.),step(.5,hash(floor(q.xx*2.6))))*w*1.5+vec3(1.,.08,.1)*step(abs(q.y+.2),.03)*1.2;
        gl_FragColor=vec4(haze(c,p),1.);${finish}
      }`})))
  train.renderOrder=12;train.raycast=()=>{};train.frustumCulled=false;line.add(train)

  // Air traffic: lanes crossing the view, and lanes running away down the avenues.
  const count=210,lanes=[[0,-2.8,-15.6,1],[0,.9,-16.6,-1],[0,3.6,-29,1],[0,-6,-11.7,-1],[0,6.4,-39,-1],[1,-4.2,5.6,1],[1,-1.4,7.6,-1],[1,-9,5.4,1],[1,-9,7.8,-1],[1,-18,5.6,1],[1,-18,7.6,-1]]
  const route=[]
  for(let i=0;i<count;i++){const [axis,a,b,way]=lanes[i%lanes.length];route.push(axis,a+(rand()-.5)*.5,b+(rand()-.5)*.7,way*(.7+rand()*.5))}
  const cars=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));cars.instanceCount=count
  cars.setAttribute('route',new T.InstancedBufferAttribute(new Float32Array(route),4))
  cars.setAttribute('start',new T.InstancedBufferAttribute(Float32Array.from({length:count},rand),1))
  put(new T.Mesh(cars,inside(new T.ShaderMaterial({uniforms:{seconds:clock},blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`uniform mat4 toCity;attribute vec4 route;attribute float start;uniform float seconds;varying vec2 v;varying vec3 tint;
      void main(){
        v=uv;float s=fract(start+seconds*route.w*.022)*2.-1.;
        bool away=route.x>.5;
        vec3 p=away?vec3(route.z,route.y,-42.+s*31.):vec3(s*44.,route.y,route.z);
        bool head=away?route.w>0.:mod(start*97.,1.)>.5;
        tint=head?vec3(1.,.86,.68):vec3(1.,.09,.06);
        vec4 view=viewMatrix*modelMatrix*vec4(p,1.);
        view.xy+=position.xy*(away?vec2(.34,.2):vec2(1.1,.16))*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 v;varying vec3 tint;
      void main(){vec2 d=(v-.5)*2.;float g=max(0.,1.-length(d));gl_FragColor=vec4(tint*(g*g*1.3+pow(g,9.)*4.),g);${finish}}`}))),14)

  // Falling rain between the glass and the first towers.
  const drops=520,where=new Float32Array(drops*6)
  for(let i=0;i<drops;i++){const a=(rand()-.5)*34,b=rand()*24,c=-9-rand()*rand()*20;where.set([a,b,c,a+.03,b-.55,c],i*6)}
  const wet=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(where,3))
  put(new T.LineSegments(wet,inside(new T.ShaderMaterial({uniforms:{seconds:clock},blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`uniform mat4 toCity;uniform float seconds;varying float fade;
      void main(){vec3 p=position;float top=mod(p.y-seconds*13.+400.*24.,24.);p.y=top-13.;fade=.2/(1.+max(0.,-p.z-9.)*.12);
      gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
    fragmentShader:'varying float fade;void main(){gl_FragColor=vec4(vec3(.55,.75,.9)*fade,1.);}'}))),14)

  // The pane itself: beads, running trails and a faint interior reflection.
  const rain=tex(1024,512,c=>{
    for(let i=0;i<1500;i++){
      const a=rand()*1024,b=rand()*512,r=.6+rand()**6*3.4
      c.fillStyle='#02101c90';c.beginPath();c.ellipse(a,b+r*.4,r,r*1.25,0,0,7);c.fill()
      c.fillStyle='#d9f4ff9c';c.beginPath();c.ellipse(a-r*.2,b-r*.35,r*.55,r*.5,0,0,7);c.fill()
    }
    for(let i=0;i<70;i++){const a=rand()*1024,b=rand()*512,g=c.createLinearGradient(0,b,0,b+90);g.addColorStop(0,'#bfe8ff00');g.addColorStop(1,'#bfe8ff55');c.fillStyle=g;c.fillRect(a,b,1.6,90)}
  })
  const glass=new T.Mesh(pane,new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{rain:{value:rain},offset:{value:new T.Vector2()},finger:{value:new T.Vector2(-1,-1)},seconds:clock},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D rain;uniform vec2 finger;uniform float seconds;
      void main(){
        vec4 still=texture2D(rain,v*vec2(1.6,1.25));
        vec4 run=texture2D(rain,v*vec2(2.3,.9)+vec2(.37,seconds*.045));
        float wet=smoothstep(.03,.095,length((v-finger)*vec2(2.55,1.)));
        vec3 c=mix(still.rgb,run.rgb,run.a);
        float a=max(still.a*.5,run.a*.42)*wet;
        gl_FragColor=vec4(mix(vec3(.03,.07,.1),c,a/(a+.04)),a+.04);
        #include <colorspace_fragment>
      }`}))
  glass.position.set(x,y,z+.002)
  glass.userData.pickable=true
  scene.add(glass)
  // One fixed model for every view: only the camera moves, so outside, inside and close-up agree.
  city.scale.setScalar(scale)
  city.position.set(0,1.6,.2).multiplyScalar(1-scale)
  city.updateMatrixWorld(true)
  const toCity={value:city.matrixWorld.clone().invert()}
  city.traverse(o=>{if(o.material?.isShaderMaterial)o.material.uniforms.toCity=toCity})
  function animate(t){
    clock.value=t
    train.position.set(((t*5.5+38)%130)-65,-2.35,-10.4)
    holo.forEach((o,i)=>o.rotation.set(t*.3+i,t*.42*(i%2?-1:1)+i*.8,0))
  }
  animate(0)
  return {glass,animate,boast}
}
