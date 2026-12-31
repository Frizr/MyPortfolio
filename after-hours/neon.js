import {CustomBlending,FramebufferTexture,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,Mesh,NoBlending,OneFactor,OneMinusSrcColorFactor,OrthographicCamera,PerspectiveCamera,PlaneGeometry,Scene,ShaderMaterial,Vector2,Vector3,Vector4,WebGLRenderTarget,ZeroFactor} from 'three'

// Wet and polished surfaces answer the neon without drawing the room twice: every tube is a line in
// the shader, and the ray that leaves the surface asks how close it passes. The city is one picture
// of the window, taken while the loader is up.
export const WINDOW={width:5.67,height:2.21,x:0,y:1.71,z:-2.448}
const LINES=14
const lines={from:[],to:[],glow:[]}
for(let i=0;i<LINES;i++){lines.from.push(new Vector4(0,-99,0,.01));lines.to.push(new Vector3(0,-99,.1));lines.glow.push(new Vector3())}
const view=new FramebufferTexture(512,200)
view.minFilter=LinearMipmapLinearFilter
view.magFilter=LinearFilter
view.generateMipmaps=true
const shared={lineFrom:{value:lines.from},lineTo:{value:lines.to},lineGlow:{value:lines.glow},cityView:{value:view}}
let used=0
// Returns the light's colour, so a lamp that dims can dim its reflection too.
export function reflects(color,from,to,power=1,size=.02){
  if(used===LINES)throw Error('Raise LINES in neon.js')
  lines.from[used].set(...from,size)
  lines.to[used].set(...to)
  return lines.glow[used++].set(color.r,color.g,color.b).multiplyScalar(power)
}
export function shiny(shader,strength=1){
  Object.assign(shader.uniforms,shared)
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    uniform vec4 lineFrom[${LINES}];uniform vec3 lineTo[${LINES}],lineGlow[${LINES}];uniform sampler2D cityView;`)
    .replace('#include <opaque_fragment>',`{
      vec3 at=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 n=normalize(mix(nonPerturbedNormal,normal,.45))*mat3(viewMatrix),toward=normalize(at-cameraPosition),ray=reflect(toward,n);
      float blur=.012+roughnessFactor*roughnessFactor*.62;
      vec3 seen=vec3(0.);
      for(int i=0;i<${LINES};i++){
        vec3 a=lineFrom[i].xyz-at,d=lineTo[i]-lineFrom[i].xyz;
        float b=dot(ray,d),c=dot(d,d),s=clamp((b*dot(ray,a)-dot(d,a))/max(c-b*b,1e-4),0.,1.);
        vec3 p=a+s*d;
        float t=max(dot(ray,p),0.),size=lineFrom[i].w+t*blur;
        p-=ray*t;
        seen+=lineGlow[i]*exp(-dot(p,p)/(size*size))*lineFrom[i].w/size;
      }
      if(ray.z<-.02){
        float t=(${WINDOW.z.toFixed(3)}-at.z)/ray.z,soft=t*blur+.02;
        vec2 hit=(at+ray*t).xy-vec2(${WINDOW.x.toFixed(2)},${WINDOW.y.toFixed(2)}),room=vec2(${(WINDOW.width/2).toFixed(3)},${(WINDOW.height/2).toFixed(3)})-abs(hit);
        vec3 far=textureLod(cityView,hit/vec2(${WINDOW.width.toFixed(2)},${WINDOW.height.toFixed(2)})+.5,log2(1.+soft*150.)).rgb;
        seen+=far*far*smoothstep(-soft,soft,room.x)*smoothstep(-soft,soft,room.y)*1.5;
      }
      float facing=1.-saturate(dot(-toward,n));
      outgoingLight+=seen*(.07+.93*facing*facing*facing*facing)*(1.-smoothstep(.25,.75,roughnessFactor))*${strength.toFixed(2)};
    }
    #include <opaque_fragment>`)
}

const screen=new OrthographicCamera(-1,1,1,-1,0,1)
const quad=new Mesh(new PlaneGeometry(2,2))
quad.frustumCulled=false
const flat=new Scene()
flat.add(quad)
const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const pass=(fragmentShader,uniforms,more)=>new ShaderMaterial({vertexShader,fragmentShader:'varying vec2 v;uniform sampler2D map;uniform vec2 texel;'+fragmentShader,
  uniforms:{map:{value:null},texel:{value:new Vector2()},...uniforms},depthTest:false,depthWrite:false,blending:NoBlending,toneMapped:false,...more})

// Take the picture of the window. Everything on this side of the glass is cut off by the near plane,
// and drawing to the page's own canvas keeps the shaders the ones the room already uses.
export function photograph(renderer,scene){
  const eye=3.1,near=eye-.12,k=near/eye,cam=new PerspectiveCamera()
  cam.position.set(WINDOW.x,1.6,WINDOW.z+eye)
  const down=(WINDOW.y-WINDOW.height/2-1.6)*k,up=(WINDOW.y+WINDOW.height/2-1.6)*k,side=WINDOW.width/2*k
  cam.projectionMatrix.makePerspective(-side,side,up,down,near,150,renderer.coordinateSystem)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  cam.updateMatrixWorld()
  const ratio=renderer.getPixelRatio(),size=renderer.getSize(new Vector2())
  renderer.setViewport(0,0,512/ratio,200/ratio)
  renderer.render(scene,cam)
  renderer.copyFramebufferToTexture(view,new Vector2())
  const gl=renderer.getContext()
  renderer.state.bindTexture(gl.TEXTURE_2D,renderer.properties.get(view).__webglTexture)
  gl.generateMipmap(gl.TEXTURE_2D)
  renderer.state.unbindTexture()
  renderer.setViewport(0,0,size.x,size.y)
}

// Light that spills over the edge of a tube, sign or screen. Works on a copy a quarter the size,
// so its cost hardly grows with the page.
export function glare(renderer){
  const levels=[0,1,2,3].map(()=>new WebGLRenderTarget(4,4,{type:HalfFloatType,depthBuffer:false}))
  const pick=pass(`void main(){
    vec3 c=vec3(0.);
    for(int i=0;i<4;i++){
      vec3 s=texture2D(map,v+texel*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb;
      float top=max(s.r,max(s.g,s.b)),low=min(s.r,min(s.g,s.b));
      // Coloured light blooms freely; white print on a screen has to stay readable.
      c+=s*smoothstep(.66,1.,top)*mix(.16,1.,smoothstep(.15,.7,(top-low)/max(top,.01)));
    }
    gl_FragColor=vec4(c*.25,1.);}`)
  const shrink=pass(`void main(){
    vec3 c=texture2D(map,v).rgb*4.;
    for(int i=0;i<4;i++)c+=texture2D(map,v+texel*vec2(i%2==0?-1.:1.,i<2?-1.:1.)).rgb;
    gl_FragColor=vec4(c*.125,1.);}`)
  const widen=pass(`uniform sampler2D sharp;void main(){
    vec3 c=vec3(0.);
    for(int i=0;i<4;i++){c+=texture2D(map,v+texel*vec2(i%2==0?-.5:.5,i<2?-.5:.5)).rgb*2.;c+=texture2D(map,v+texel*(i<2?vec2(i==0?-1.:1.,0.):vec2(0.,i==2?-1.:1.))).rgb;}
    gl_FragColor=vec4(texture2D(sharp,v).rgb*.55+c/12.*.9,1.);}`,{sharp:{value:null}})
  const lay=pass('uniform float power;void main(){gl_FragColor=vec4(min(texture2D(map,v).rgb*power,1.),0.);}',{power:{value:.62}},
    // Screen blend: brightens without clipping, and leaves the page's transparency alone.
    {transparent:true,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneMinusSrcColorFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
  const soft=levels.slice(0,3).map(()=>new WebGLRenderTarget(4,4,{type:HalfFloatType,depthBuffer:false}))
  let copy,size=new Vector2()
  function run(material,map,target){
    material.uniforms.map.value=map
    material.uniforms.texel.value.set(1/map.image.width,1/map.image.height)
    quad.material=material
    renderer.setRenderTarget(target)
    renderer.render(flat,screen)
  }
  return ()=>{
    renderer.getDrawingBufferSize(size)
    if(!copy||copy.image.width!==size.x||copy.image.height!==size.y){
      copy?.dispose()
      copy=new FramebufferTexture(size.x,size.y)
      copy.minFilter=copy.magFilter=LinearFilter
      levels.forEach((o,i)=>o.setSize(Math.max(1,size.x>>i+2),Math.max(1,size.y>>i+2)))
      soft.forEach((o,i)=>o.setSize(Math.max(1,size.x>>i+2),Math.max(1,size.y>>i+2)))
    }
    renderer.copyFramebufferToTexture(copy)
    const clear=renderer.autoClear
    renderer.autoClear=false
    run(pick,copy,levels[0])
    for(let i=1;i<4;i++)run(shrink,levels[i-1].texture,levels[i])
    for(let i=2;i>=0;i--){
      widen.uniforms.sharp.value=levels[i].texture
      run(widen,i===2?levels[3].texture:soft[i+1].texture,soft[i])
    }
    run(lay,soft[0].texture,null)
    renderer.autoClear=clear
  }
}
