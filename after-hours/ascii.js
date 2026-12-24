import {DataTexture,LinearFilter,LinearMipmapLinearFilter,NearestFilter,RGBAFormat,ShaderMaterial,SRGBColorSpace,UnsignedByteType} from 'three'

// Living posters made of characters. A small picture holds one colour per character, the shader
// picks the character from its brightness, so a poster costs one draw call and no upload per frame.
const COLS=46,ROWS=34,WIDE=360,HIGH=520
const RAMP=' .:-=+*ox%#@',TEXT=' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/.-:'
// Alpha tells the shader what a cell is: plain picture, planet or sky, or one letter of small print.
const PICTURE=255,BODY=200

let sheet
function glyphs(tex){
  const all=RAMP+TEXT
  return sheet??=tex(all.length*32,64,c=>{
    c.fillStyle='#000';c.fillRect(0,0,all.length*32,64)
    c.fillStyle='#fff';c.font='bold 50px Consolas,Menlo,"DejaVu Sans Mono",monospace';c.textAlign='center';c.textBaseline='middle'
    ;[...all].forEach((letter,i)=>c.fillText(letter,i*32+16,34,30))
  })
}
function picture(paint,lines){
  const canvas=document.createElement('canvas')
  canvas.width=COLS;canvas.height=ROWS
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.scale(COLS/WIDE,ROWS/HIGH)
  const inBody=paint(c)
  const from=c.getImageData(0,0,COLS,ROWS).data,cells=new Uint8Array(from.length)
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const a=(y*COLS+x)*4,b=((ROWS-1-y)*COLS+x)*4
    for(let i=0;i<3;i++)cells[b+i]=from[a+i]*from[a+3]/255
    // The planet or sky shows wherever nothing was painted in front of it.
    cells[b+3]=from[a+3]<110&&inBody((x+.5)*WIDE/COLS,(y+.5)*HIGH/ROWS)?BODY:PICTURE
  }
  for(const [text,x,y,[r,g,b]] of lines)[...text].forEach((letter,i)=>cells.set([r,g,b,TEXT.indexOf(letter)],((ROWS-1-y)*COLS+x+i)*4))
  const near=new DataTexture(cells,COLS,ROWS,RGBAFormat,UnsignedByteType)
  near.colorSpace=SRGBColorSpace;near.magFilter=near.minFilter=NearestFilter;near.needsUpdate=true
  const far=new DataTexture(cells,COLS,ROWS,RGBAFormat,UnsignedByteType)
  far.colorSpace=SRGBColorSpace;far.magFilter=LinearFilter;far.minFilter=LinearMipmapLinearFilter;far.generateMipmaps=true;far.needsUpdate=true
  return {near,far}
}
function poster(tex,time,{paint,lines,body,street,name,color}){
  // The name stays real lettering, so it reads from across the room.
  const label=tex(512,96,c=>{c.fillStyle='#000';c.fillRect(0,0,512,96);c.fillStyle=color;c.font='900 82px Arial';c.fillText(name,4,78,500)})
  const {near,far}=picture(paint,lines)
  return new ShaderMaterial({
    defines:{...(street&&{STREET:1})},
    uniforms:{near:{value:near},far:{value:far},glyphs:{value:glyphs(tex)},label:{value:label},time,body:{value:body}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform sampler2D near,far,glyphs,label;uniform float time;uniform vec3 body;
      const vec2 grid=vec2(${COLS}.,${ROWS}.);
      float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float noise(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      vec3 heavenly(vec2 at){
        vec2 q0=at*vec2(${WIDE}.,${HIGH}.)-body.xy;
        #ifdef STREET
          // Dusk between the towers, rain falling through it, and the mast's signal spreading out.
          float up=clamp(q0.y/290.,0.,1.),away=length(q0-vec2(0.,150.));
          vec3 sky=mix(vec3(1.,.5,.1),vec3(.85,.04,.22),smoothstep(0.,.5,up))*mix(1.,.16,smoothstep(.25,1.,up));
          float column=floor(at.x*grid.x),lane=hash(vec3(column,3.,7.));
          float rain=step(.6,hash(vec3(column,8.,2.)))*smoothstep(.12,0.,fract(at.y*(1.3+lane)+time*(.35+.5*lane)+lane*9.));
          float wave=smoothstep(.3,.42,abs(fract(away/54.-time*.3)-.5))*smoothstep(150.,60.,away);
          return sky*(1.-.6*wave)+vec3(.3,.7,.85)*rain*smoothstep(.2,.6,up);
        #else
          vec2 p=q0/body.z;
          float r=dot(p,p);
          if(r>1.)return vec3(0.);
          vec3 n=vec3(p,sqrt(1.-r));
          float a=time*.05,light=clamp(dot(n,normalize(vec3(-.5,.3,.72))),0.,1.);
          vec3 q=vec3(n.x*cos(a)+n.z*sin(a),n.y,n.z*cos(a)-n.x*sin(a));
          float land=smoothstep(.5,.58,noise(q*2.6+4.)*.65+noise(q*6.)*.35);
          float cloud=smoothstep(.55,.75,noise(q*vec3(3.,7.,3.)+9.));
          // Cities still burn on the night side.
          float city=land*step(.72,noise(q*19.))*smoothstep(.35,.05,light);
          vec3 day=mix(vec3(.01,.16,.25),vec3(.1,.62,.5),land)+cloud*vec3(.5,.62,.66);
          return day*(light*light*1.25+.05)+city*vec3(1.,.38,.08)+vec3(.02,.42,.5)*pow(1.-n.z,3.)*.8;
        #endif
      }
      void main(){
        vec2 at=v*grid,cell=floor(at),spot=(cell+.5)/grid;
        vec4 one=texture2D(near,spot);
        float code=floor(one.a*255.+.5);
        vec2 dx=dFdx(at),dy=dFdy(at);
        // How many characters fall in one pixel. Past a point only their average colour is left.
        float dense=smoothstep(.3,.75,max(length(dx),length(dy)));
        bool isBody=code==${BODY}.;
        vec3 c=isBody?heavenly(spot):one.rgb;
        float still=hash(vec3(cell,1.)),flick=hash(vec3(cell,floor(time*3.+still*3.)));
        bool letter=code<${TEXT.length}.;
        float level=max(c.r,max(c.g,c.b));
        if(!letter)level*=.86+.28*flick;
        // A slow scan line, as on an old tube.
        float scan=smoothstep(.09,0.,abs(fract(1.-v.y+time*.045)-.5));
        float index=letter?code+${RAMP.length}.:clamp(floor(pow(level,.62)*${RAMP.length}.),0.,${RAMP.length-1}.);
        vec2 tile=vec2(1./${(RAMP+TEXT).length}.,1.);
        vec2 inside=fract(at);
        float ink=textureGrad(glyphs,(vec2(index,0.)+vec2(clamp(inside.x,.03,.97),inside.y))*tile,dx*tile,dy*tile).r;
        vec3 hue=c/max(level,.001);
        vec3 crisp=hue*ink*(.3+1.1*sqrt(clamp(level,0.,1.)))*(1.+scan*.35);
        vec3 soft=(isBody?c:texture2D(far,v).rgb)*.85;
        vec3 paper=vec3(.0045,.006,.013);
        vec2 plate=(v-vec2(.05,.035))/vec2(.9,.112);
        vec3 lettering=plate==clamp(plate,0.,1.)?texture2D(label,plate).rgb*(.82+.18*step(.35,fract(at.y*3.))):vec3(0.);
        gl_FragColor=vec4(paper+mix(crisp,soft,dense)+lettering,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
}
const seeded=seed=>()=>(seed=seed*16807%2147483647)/2147483647
function stars(c,random,count,low){
  for(let i=0;i<count;i++){
    c.fillStyle=`rgb(${['120,190,200','90,96,120','190,160,140'][i%3]})`
    c.fillRect(random()*WIDE,random()*low,3+random()*3,5+random()*5)
  }
}

// Two friends on the moon, watching the home planet turn.
export const orbit=(tex,time)=>poster(tex,time,{
  name:'VOID / 99',color:'#dff6f4',
  body:[180,HIGH-190,142],
  lines:[['AFTER HOURS',2,1,[120,220,226]],['047',41,1,[255,138,72]]],
  paint(c){
    const random=seeded(99)
    c.save();c.beginPath();c.rect(0,0,WIDE,HIGH);c.arc(180,190,146,0,7,true);c.clip('evenodd');stars(c,random,46,330);c.restore()
    const ground=c.createLinearGradient(0,372,0,440)
    ground.addColorStop(0,'#b9c3cc');ground.addColorStop(.3,'#59636f');ground.addColorStop(1,'#141a24')
    c.fillStyle=ground
    c.beginPath();c.moveTo(0,392);c.quadraticCurveTo(180,366,360,388);c.lineTo(360,444);c.lineTo(0,444);c.fill()
    for(let i=0;i<11;i++){c.fillStyle=i%2?'#1d2530':'#8d98a4';c.beginPath();c.ellipse(random()*WIDE,404+random()*32,10+random()*16,3+random()*3,0,0,7);c.fill()}
    for(const [x,coat,edge,hair] of [[132,'#c9560f','#ffb15c','#b8653a'],[222,'#0f7f92','#7ff3ff','#d9e4ee']]){
      // Seen from behind: coat, shoulders lit by the planet, head.
      c.fillStyle=coat;c.beginPath();c.moveTo(x-37,404);c.quadraticCurveTo(x-39,330,x-15,319);c.lineTo(x+15,319);c.quadraticCurveTo(x+39,330,x+37,404);c.fill()
      c.strokeStyle=edge;c.lineWidth=9;c.beginPath();c.moveTo(x-33,372);c.quadraticCurveTo(x-34,334,x-13,323);c.moveTo(x+33,372);c.quadraticCurveTo(x+34,334,x+13,323);c.stroke()
      c.fillStyle=hair;c.beginPath();c.ellipse(x,298,19,23,0,0,7);c.fill()
    }
    return (x,y)=>Math.hypot(x-180,y-190)<142
  }})

// Down an avenue in the rain, with the radio mast on air at the far end.
export const dusk=(tex,time)=>poster(tex,time,{
  name:'DUSK FM',color:'#ffdda7',
  body:[180,HIGH-330,1],street:true,
  lines:[['104.7',2,1,[255,170,110]],['ON AIR',38,1,[255,84,96]]],
  paint(c){
    const random=seeded(1047)
    const w=WIDE/COLS,h=HIGH/ROWS,cell=(x,y,color,wide=1,high=1)=>{c.fillStyle=color;c.fillRect(x*w,y*h,wide*w,high*h)}
    cell(0,21,'#07040d',COLS,8)
    // The wet road mirrors the sky in broken strips, wider towards the viewer.
    for(let y=22;y<29;y++){
      const half=3+(y-22)*2.1,shade=['#ff9a3c','#ff7a35','#f0552f','#d23a35','#a82a3c','#7a1f3e','#501838'][y-22]
      for(let x=Math.ceil(23-half);x<23+half;x++)if(random()<.8)cell(x,y,shade)
      if(y%2)cell(22.5,y,'#fff0c8')
    }
    // Towers stay almost black, so the lit sky draws the avenue.
    for(const [x,wide,y,rim,lights] of [[16,3,15,'#5a2020',['#c9602f']],[27,3,14,'#5a2020',['#c9602f']],[11,5,9.5,'#7a2c22',['#e09a50','#ff5a6a']],[30,5,8,'#7a2c22',['#e09a50','#46e3f2']],[0,11,3,'#94402a',['#ff4f8f','#ffb35c']],[35,11,3,'#94402a',['#46e3f2','#7ab6ff']]]){
      const right=x<23,foot=wide>9?28:wide>4?25:22.5
      cell(x,y,'#07040d',wide,foot-y)
      cell(right?x+wide-1:x,y,rim,1,foot-y)
      for(let j=Math.ceil(y)+1;j<foot-1;j+=2)for(let i=x+(right?1:2);i<x+wide-(right?2:1);i+=2)if(random()<.5)cell(i,j,lights[random()*lights.length|0])
    }
    // Shop signs, a footbridge and the mast against the sky.
    cell(6,8,'#ff2f8e',3,9);cell(37,6,'#2fe0f2',3,10)
    for(let i=0;i<4;i++){cell(7,9+i*2,'#07040d');cell(38,7+i*2,'#07040d')}
    cell(16,19,'#07040d',14,1);for(let i=16;i<30;i+=2)cell(i,19,'#ffe0a0')
    cell(22,11,'#07040d',2,11);cell(21,18,'#07040d',4,4);cell(22,10,'#ffffff',2,1)
    return (x,y)=>y>44&&y<340
  }})
