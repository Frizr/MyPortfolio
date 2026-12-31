import {ClampToEdgeWrapping,Data3DTexture,DataUtils,HalfFloatType,LinearFilter,MeshStandardMaterial,RGBAFormat,ShaderChunk,Vector3} from 'three'

// Still lights are added up once into a 3D map of the air: per colour channel, how much light
// passes each point and from where. Shaders read the map instead of looping over every lamp.
const low=new Vector3(-6.7,-.62,-2.8),high=new Vector3(6.7,3.24,7.5),size=[96,28,74]
const span=high.clone().sub(low),cells=size[0]*size[1]*size[2]
const maps=[0,1,2].map(()=>{
  const map=new Data3DTexture(new Uint16Array(cells*4),...size)
  map.format=RGBAFormat
  map.type=HalfFloatType
  map.minFilter=map.magFilter=LinearFilter
  map.wrapS=map.wrapT=map.wrapR=ClampToEdgeWrapping
  return map
})
// power: turns the whole map down at once, so the light switch never waits for a new one.
export const power={value:1}
const uniforms={airR:{value:maps[0]},airG:{value:maps[1]},airB:{value:maps[2]},airPower:power}
export function breathe(shader){Object.assign(shader.uniforms,uniforms)}
MeshStandardMaterial.prototype.onBeforeCompile=breathe

const vec=v=>`vec3(${v.toArray().map(n=>n.toFixed(4)).join(',')})`
ShaderChunk.lights_pars_begin+=`
#ifdef STANDARD
  uniform mediump sampler3D airR,airG,airB;
  uniform float airPower;
#endif`
ShaderChunk.lights_fragment_begin+=`
#ifdef STANDARD
{
  mat3 toView=mat3(viewMatrix);
  vec3 airAt=(cameraPosition+geometryPosition*toView-${vec(low)})/${vec(span)};
  vec3 n=geometryNormal*toView,v=geometryViewDir*toView;
  float alpha=pow2(max(material.roughness,.045)),nv=saturate(dot(n,v));
  vec4 red=textureLod(airR,airAt,0.)*airPower,green=textureLod(airG,airAt,0.)*airPower,blue=textureLod(airB,airAt,0.)*airPower;
  vec3 total=vec3(red.w,green.w,blue.w),beam=vec3(length(red.xyz),length(green.xyz),length(blue.xyz));
  vec3 pull=red.xyz+green.xyz+blue.xyz+n*1e-5,l=normalize(pull),h=normalize(l+v);
  float nl=saturate(dot(n,l));
  vec3 f=F_Schlick(material.specularColorBlended,material.specularF90,saturate(dot(v,h)));
  // One lamp is exact. Where several overlap, colours keep their own side in the matte part,
  // light without a common direction is soft fill, and the gloss follows the strongest pull.
  vec3 lit=max(vec3(0.),vec3(dot(n,red.xyz),dot(n,green.xyz),dot(n,blue.xyz)));
  vec3 gloss=max(vec3(0.),vec3(dot(l,red.xyz),dot(l,green.xyz),dot(l,blue.xyz)))*nl;
  reflectedLight.directSpecular+=gloss*f*V_GGX_SmithCorrelated(alpha,nl,nv)*D_GGX(alpha,saturate(dot(n,h)))*material.multiScatteringCompensation;
  reflectedLight.directDiffuse+=(lit+.25*max(vec3(0.),total-beam))*(1.-f)*RECIPROCAL_PI*material.diffuseContribution;
}
#endif`

// steady: lamps that never change. dimmed: lamps that follow the room's light switch.
export function fill(steady,dimmed){
  const pour=lights=>{
    const out=new Float32Array(cells*12)
    for(const {position:p,color,intensity,distance:reach,decay} of lights){
      const tint=[color.r*intensity,color.g*intensity,color.b*intensity]
      const from=[],to=[]
      ;['x','y','z'].forEach((axis,i)=>{
        const at=n=>(n-low[axis])/span[axis]*size[i]-.5
        from[i]=Math.max(0,Math.floor(at(p[axis]-reach)))
        to[i]=Math.min(size[i]-1,Math.ceil(at(p[axis]+reach)))
      })
      for(let k=from[2];k<=to[2];k++)for(let j=from[1];j<=to[1];j++)for(let i=from[0];i<=to[0];i++){
        const x=p.x-low.x-(i+.5)/size[0]*span.x,y=p.y-low.y-(j+.5)/size[1]*span.y,z=p.z-low.z-(k+.5)/size[2]*span.z
        const d=Math.sqrt(x*x+y*y+z*z)
        if(d>=reach)continue
        const edge=1-(d/reach)**4,power=edge*edge/Math.max(d**decay,.01),cell=((k*size[1]+j)*size[0]+i)*12
        for(let c=0;c<3;c++){
          const light=tint[c]*power,ray=light/Math.max(d,1e-4)
          out[cell+c*4]+=x*ray
          out[cell+c*4+1]+=y*ray
          out[cell+c*4+2]+=z*ray
          out[cell+c*4+3]+=light
        }
      }
    }
    return out
  }
  const base=pour(steady),lamps=pour(dimmed)
  return amount=>{
    for(let i=0;i<cells;i++)for(let c=0;c<3;c++)for(let n=0;n<4;n++){
      const at=i*12+c*4+n,value=base[at]+lamps[at]*amount
      maps[c].image.data[i*4+n]=value?DataUtils.toHalfFloat(value):0
    }
    for(const map of maps)map.needsUpdate=true
  }
}
