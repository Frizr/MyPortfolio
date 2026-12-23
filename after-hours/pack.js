import {AdditiveBlending,BufferAttribute,BufferGeometry,Color,FrontSide,Matrix3,Matrix4,Mesh,MeshBasicMaterial,ShaderMaterial} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Hundreds of small still props cost a draw call and a material each. Fold them into a few
// meshes, carrying colour, finish and edge wear per vertex. The originals stay for clicks only.
export const PICK_LAYER=1

function kind(o){
  const m=o.material
  if(!m||!o.layers.isEnabled(0))return
  if(o.isSprite)return m.blending===AdditiveBlending?'glow'+m.map.uuid:undefined
  if(o.isInstancedMesh&&!(m.userData.half&&o.instanceColor))return
  if(!o.isMesh||o.children.length||o.renderOrder||Array.isArray(m))return
  if(m.transparent||m.map||m.side!==FrontSide||m.stencilWrite||!m.colorWrite)return
  if(m.type==='MeshBasicMaterial')return 'lit'+m.toneMapped
  if(m.type==='MeshStandardMaterial'&&m.userData.half&&!m.normalMap&&!m.roughnessMap&&!m.envMap&&m.envMapIntensity===1&&!m.emissive.getHex())return 'solid'
}
// Parts that pack() replaces, so their own materials never reach the screen.
export const packable=o=>!!kind(o)
// Parts that share one material can share one mesh, unless it reads their own coordinates.
function twin(o){
  const m=o.material
  if(!o.isMesh||o.isInstancedMesh||o.children.length||o.renderOrder||Array.isArray(m)||m.userData.half||!o.layers.isEnabled(0))return
  if(!m.transparent||m.blending===AdditiveBlending)return 'twin'+m.uuid
}
function fold(parts,solid){
  let vertices=0,indices=0
  for(const {geometry:g,count:copies=1} of parts){
    vertices+=copies*g.attributes.position.count
    indices+=copies*(g.index??g.attributes.position).count
  }
  const make=size=>new Float32Array(vertices*size)
  const position=make(3),color=make(3),index=new Uint32Array(indices)
  const normal=solid&&make(3),spot=solid&&make(3),face=solid&&make(3),half=solid&&make(3),finish=solid&&make(2)
  // Plain arrays: this runs over every corner of the room while the visitor waits.
  const turn=new Matrix3(),one=new Matrix4(),place=new Matrix4(),tint=new Color()
  let v=0,k=0
  for(const o of parts)for(let copy=0;copy<(o.count??1);copy++){
    const m=o.material,list=o.geometry.index?.array,batch=o.isInstancedMesh
    const at=o.geometry.attributes.position.array,out=solid&&o.geometry.attributes.normal.array
    place.copy(o.matrix)
    tint.copy(m.color)
    if(batch){
      o.getMatrixAt(copy,one)
      place.multiply(one)
      tint.multiply(new Color().fromBufferAttribute(o.instanceColor,copy))
    }
    const e=place.elements,l=one.elements,t=turn.getNormalMatrix(place).elements,h=m.userData.half
    const corners=at.length/3,count=list?list.length:corners
    for(let i=0;i<count;i++)index[k++]=v+(list?list[i]:i)
    for(let i=0;i<corners;i++,v++){
      const a=i*3,b=v*3,x=at[a],y=at[a+1],z=at[a+2]
      position[b]=e[0]*x+e[4]*y+e[8]*z+e[12]
      position[b+1]=e[1]*x+e[5]*y+e[9]*z+e[13]
      position[b+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
      color[b]=tint.r;color[b+1]=tint.g;color[b+2]=tint.b
      if(!solid)continue
      spot[b]=batch?l[0]*x+l[4]*y+l[8]*z+l[12]:x
      spot[b+1]=batch?l[1]*x+l[5]*y+l[9]*z+l[13]:y
      spot[b+2]=batch?l[2]*x+l[6]*y+l[10]*z+l[14]:z
      const nx=face[b]=out[a],ny=face[b+1]=out[a+1],nz=face[b+2]=out[a+2]
      const p=t[0]*nx+t[3]*ny+t[6]*nz,q=t[1]*nx+t[4]*ny+t[7]*nz,r=t[2]*nx+t[5]*ny+t[8]*nz
      const size=1/(Math.sqrt(p*p+q*q+r*r)||1)
      normal[b]=p*size;normal[b+1]=q*size;normal[b+2]=r*size
      half[b]=h.x;half[b+1]=h.y;half[b+2]=h.z
      finish[v*2]=m.metalness
      finish[v*2+1]=m.roughness
    }
  }
  const g=new BufferGeometry()
  const parts3={position,color,...solid&&{normal,spotAt:spot,faceAt:face,halfAt:half}}
  for(const [name,data] of Object.entries(parts3))g.setAttribute(name,new BufferAttribute(data,3))
  if(solid)g.setAttribute('finishAt',new BufferAttribute(finish,2))
  g.setIndex(new BufferAttribute(index,1))
  return g
}
// Soft lights face the camera in the vertex shader, so all of them fit in one mesh.
function flares(parts){
  const centre=[],corner=[],tint=[],index=[]
  parts.forEach((o,i)=>{
    const {color,opacity}=o.material,{x,y}=o.scale
    for(const [a,b] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
      centre.push(...o.position)
      corner.push(a*x,b*y,a+.5,b+.5)
      tint.push(color.r,color.g,color.b,opacity)
    }
    index.push(...[0,1,2,0,2,3].map(n=>n+4*i))
  })
  const g=new BufferGeometry()
  for(const [name,data,size] of [['position',centre,3],['corner',corner,4],['tint',tint,4]])g.setAttribute(name,new BufferAttribute(new Float32Array(data),size))
  g.setIndex(index)
  const whole=new Mesh(g,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{map:{value:parts[0].material.map}},
    vertexShader:`attribute vec4 corner,tint;varying vec2 at;varying vec4 light;
      void main(){at=corner.zw;light=tint;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=corner.xy;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D map;varying vec2 at;varying vec4 light;
      void main(){
        gl_FragColor=light*texture2D(map,at);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}))
  whole.frustumCulled=false
  whole.renderOrder=1
  return whole
}
// groups: lists of parts that are shown and hidden together. moving: parts that change.
export function pack(scene,groups,moving,solid){
  const lit={true:new MeshBasicMaterial({vertexColors:true}),false:new MeshBasicMaterial({vertexColors:true,toneMapped:false})}
  // Drawn first, depth only: hidden surfaces are then rejected before their costly shading.
  const outline=new MeshBasicMaterial({colorWrite:false})
  scene.updateMatrixWorld(true)
  // Parts of a door or rotor are still relative to it, so they fold inside it.
  for(const home of [scene,...scene.children.filter(o=>o.children.length)]){
    const bins=new Map()
    for(const o of home.children){
      const type=!moving.has(o)&&(kind(o)??twin(o))
      if(!type)continue
      const key=[type,groups.findIndex(g=>g.includes(o)),o.castShadow,o.receiveShadow].join()
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(o)
    }
    for(const [key,parts] of bins){
      if(parts.length<2)continue
      const [type,group]=key.split(',')
      let whole
      if(type.startsWith('glow'))whole=flares(parts)
      else if(type.startsWith('twin')){
        const shape=mergeGeometries(parts.map(o=>o.geometry.clone().applyMatrix4(o.matrix)))
        if(!shape)continue
        whole=new Mesh(shape,parts[0].material)
      }else whole=new Mesh(fold(parts,type==='solid'),type==='solid'?solid:lit[type.slice(3)])
      const added=[whole]
      whole.castShadow=parts[0].castShadow
      whole.receiveShadow=parts[0].receiveShadow
      if(type==='solid'&&home===scene){
        const first=new Mesh(whole.geometry,outline)
        first.renderOrder=-5
        added.push(first)
      }
      for(const o of added){
        o.visible=parts[0].visible
        o.raycast=()=>{}
        home.add(o)
        groups[group]?.push(o)
      }
      for(const o of parts){
        o.layers.set(PICK_LAYER)
        o.matrixAutoUpdate=false
      }
    }
  }
}
