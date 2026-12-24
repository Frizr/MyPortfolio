import {AdditiveBlending,BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Mesh,ShaderMaterial} from 'three'

// A pocket projector's picture: a city block in voxels, turning above the lens with two cars in
// the air. All of it is one mesh, drawn twice so the far side never shows through the near side.
const SIZE=15,VOXEL=.0128
const seeded=seed=>()=>(seed=seed*16807%2147483647)/2147483647

function city(){
  const random=seeded(47),filled=new Map(),key=(x,y,z)=>x+','+y+','+z
  const put=(x,y,z,color,fly=0)=>filled.set(key(x,y,z)+(fly?'f'+fly:''),{x,y,z,color,fly})
  const centre=(SIZE-1)/2
  for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++)put(x,0,z,x%5===2||z%5===2?0xff3f9e:0x0c5f78)
  // Plots between the streets; the middle one carries the tower.
  for(const [x0,z0,w,d,tall] of [[0,0,2,2,6],[3,0,4,2,9],[8,0,4,2,5],[13,0,2,2,10],[0,3,2,4,8],[3,3,4,4,17],[8,3,4,4,11],[13,3,2,4,4],[0,8,2,4,4],[3,8,4,4,7],[8,8,4,4,5],[13,8,2,4,8],[0,13,2,2,9],[3,13,4,2,3],[8,13,4,2,7],[13,13,2,2,3]])
    for(let y=1;y<=tall;y++){
      const inset=tall>9&&y>tall-4?1:0
      for(let x=x0+inset;x<x0+w-inset;x++)for(let z=z0+inset;z<z0+d-inset;z++){
        const roof=y===tall||(tall>9&&y===tall-4),lit=random()
        put(x,y,z,roof?0x7ff3ff:y%2?0x1287a6:lit<.2?0xffa04a:lit<.3?0xff3f9e:0x1ba7c4)
      }
    }
  // Mast, beacon and a sign down the side of the tower.
  for(let y=18;y<21;y++)put(4,y,4,y===20?0xff4050:0x7ff3ff)
  for(let y=6;y<13;y++)put(7,y,5,y%2?0xff3f9e:0xffd0ea)
  for(const fly of [1,2])for(let i=0;i<3;i++)put(i-1,0,0,i===2?0xfff0d0:fly===1?0xffb020:0x7ff3ff,fly)
  const position=[],normal=[],color=[],flight=[],index=[],tint=new Color()
  const sides=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
  for(const v of filled.values()){
    tint.set(v.color)
    for(const n of sides){
      if(!v.fly&&filled.has(key(v.x+n[0],v.y+n[1],v.z+n[2])))continue
      const a=n.findIndex(Boolean),b=(a+1)%3,c=(a+2)%3,at=position.length/3
      const middle=v.fly?[v.x,v.y,v.z]:[v.x-centre,v.y,v.z-centre]
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const p=[...middle]
        // A little air between neighbours keeps every voxel countable.
        p[a]+=n[a]*.45;p[b]+=s*.45;p[c]+=t*.45
        position.push(...p.map(q=>q*VOXEL));normal.push(...n);color.push(tint.r,tint.g,tint.b);flight.push(v.fly)
      }
      index.push(...(n[a]>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]).map(i=>at+i))
    }
  }
  const g=new BufferGeometry()
  for(const [name,list,size] of [['position',position,3],['normal',normal,3],['tint',color,3],['flight',flight,1]])g.setAttribute(name,new Float32BufferAttribute(list,size))
  g.setIndex(index)
  g.computeBoundingSphere()
  g.boundingSphere.radius*=1.3
  return g
}
const vertexShader=`invariant gl_Position;
  attribute vec3 tint;attribute float flight;uniform float time;
  varying vec3 c,n,eye;varying float h;
  vec3 spin(vec3 p,float a){return vec3(p.x*cos(a)+p.z*sin(a),p.y,p.z*cos(a)-p.x*sin(a));}
  void main(){
    vec3 p=position,m=normal;
    if(flight>.5){
      // Cars circle the tower in opposite lanes.
      float way=flight>1.5?-1.:1.,a=time*way*(flight>1.5?.9:.62)+flight*2.;
      p=spin(vec3(p.x*way,p.y,p.z*way)+vec3(0.,(flight>1.5?.155:.105)+.004*sin(time*2.+flight),.083),a);m=spin(m,a);
    }
    float turn=time*.22+.5;
    p=spin(p,turn);m=spin(m,turn);
    // Now and then one slice loses sync for a moment.
    float beat=floor(time*9.),slip=step(.965,fract(sin(beat*12.9898)*43758.5453));
    float slice=smoothstep(.022,0.,abs(p.y-.23*fract(sin(beat*78.233)*43758.5453)));
    p.x+=slip*slice*.022;
    c=tint;h=position.y+(flight>.5?.12:0.);
    vec4 q=modelViewMatrix*vec4(p,1.);
    eye=-q.xyz;n=normalMatrix*m;
    gl_Position=projectionMatrix*q;
  }`
export function hologram(time){
  const block=city(),uniforms={time}
  const depth=new Mesh(block,new ShaderMaterial({uniforms,vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',colorWrite:false}))
  const light=new Mesh(block,new ShaderMaterial({uniforms,vertexShader,transparent:true,depthWrite:false,blending:AdditiveBlending,
    fragmentShader:`varying vec3 c,n,eye;varying float h;uniform float time;
      void main(){
        float facing=abs(dot(normalize(n),normalize(eye)));
        float lines=.78+.22*sin(h*1500.-time*7.);
        // A bright layer climbs through the block, the way a volumetric display draws it.
        float sweep=smoothstep(.02,0.,abs(h-fract(time*.16)*.34));
        float flicker=.94+.06*sin(time*31.)*sin(time*17.);
        vec3 lit=c*(.55+.75*pow(1.-facing,1.5)+.35*max(n.y,0.))*lines+vec3(.25,.8,.9)*sweep*.45;
        gl_FragColor=vec4(lit*flicker*1.15,1.);
        #include <colorspace_fragment>
      }`}))
  const beam=new Mesh(new CylinderGeometry(.108,.02,.1,40,1,true),new ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float time;
      void main(){
        float rays=.6+.4*sin(v.x*113.+time*1.3)*sin(v.x*63.-time*.9);
        gl_FragColor=vec4(vec3(.12,.62,.78)*rays*mix(.75,.12,v.y),1.);
        #include <colorspace_fragment>
      }`}))
  // Its own place in the queue also keeps pack() from folding it into other meshes.
  depth.renderOrder=3;light.renderOrder=4;beam.renderOrder=5
  return {block:[depth,light],beam}
}
