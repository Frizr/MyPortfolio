import {BufferAttribute,BufferGeometry,FrontSide,Matrix3,Mesh,MeshBasicMaterial,MeshStandardMaterial,Vector3} from 'three'

// Hundreds of small still props cost a draw call and a material each. Fold them into a few
// meshes, carrying colour, finish and edge wear per vertex. The originals stay for clicks only.
export const PICK_LAYER=1

function kind(o){
  const m=o.material
  if(!o.isMesh||o.isInstancedMesh||o.children.length||o.renderOrder||Array.isArray(m))return
  if(m.transparent||m.map||m.side!==FrontSide||m.stencilWrite||!m.colorWrite)return
  if(m.type==='MeshBasicMaterial')return 'lit'+m.toneMapped
  if(m.type==='MeshStandardMaterial'&&m.userData.half&&!m.normalMap&&!m.roughnessMap&&!m.envMap&&m.envMapIntensity===1&&!m.emissive.getHex())return 'solid'
}
function fold(parts,solid){
  let vertices=0,indices=0
  for(const {geometry:g} of parts){
    vertices+=g.attributes.position.count
    indices+=(g.index??g.attributes.position).count
  }
  const make=size=>new Float32Array(vertices*size)
  const position=make(3),color=make(3),index=new Uint32Array(indices)
  const normal=solid&&make(3),spot=solid&&make(3),face=solid&&make(3),half=solid&&make(3),finish=solid&&make(2)
  const p=new Vector3(),n=new Vector3(),turn=new Matrix3()
  let v=0,k=0
  for(const o of parts){
    const {position:at,normal:out}=o.geometry.attributes,m=o.material,list=o.geometry.index
    turn.getNormalMatrix(o.matrixWorld)
    const count=list?list.count:at.count
    for(let i=0;i<count;i++)index[k++]=v+(list?list.getX(i):i)
    for(let i=0;i<at.count;i++,v++){
      p.fromBufferAttribute(at,i)
      if(solid){
        p.toArray(spot,v*3)
        n.fromBufferAttribute(out,i).toArray(face,v*3)
        n.applyMatrix3(turn).normalize().toArray(normal,v*3)
        m.userData.half.toArray(half,v*3)
        finish[v*2]=m.metalness
        finish[v*2+1]=m.roughness
      }
      p.applyMatrix4(o.matrixWorld).toArray(position,v*3)
      m.color.toArray(color,v*3)
    }
  }
  const g=new BufferGeometry()
  const parts3={position,color,...solid&&{normal,spotAt:spot,faceAt:face,halfAt:half}}
  for(const [name,data] of Object.entries(parts3))g.setAttribute(name,new BufferAttribute(data,3))
  if(solid)g.setAttribute('finishAt',new BufferAttribute(finish,2))
  g.setIndex(new BufferAttribute(index,1))
  return g
}
// groups: lists of parts that are shown and hidden together. still: parts that never change.
export function pack(scene,groups,moving,age){
  const solid=age(new MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1}),undefined,true)
  const lit={true:new MeshBasicMaterial({vertexColors:true}),false:new MeshBasicMaterial({vertexColors:true,toneMapped:false})}
  const bins=new Map()
  scene.updateMatrixWorld(true)
  for(const o of scene.children){
    const type=!moving.has(o)&&kind(o)
    if(!type)continue
    const key=[type,groups.findIndex(g=>g.includes(o)),o.castShadow,o.receiveShadow].join()
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  }
  for(const [key,parts] of bins){
    if(parts.length<2)continue
    const [type,group]=key.split(','),whole=new Mesh(fold(parts,type==='solid'),type==='solid'?solid:lit[type.slice(3)])
    whole.castShadow=parts[0].castShadow
    whole.receiveShadow=parts[0].receiveShadow
    whole.visible=parts[0].visible
    whole.raycast=()=>{}
    scene.add(whole)
    groups[group]?.push(whole)
    for(const o of parts){
      o.layers.set(PICK_LAYER)
      o.matrixAutoUpdate=false
    }
  }
}
