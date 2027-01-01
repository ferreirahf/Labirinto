// Coordinates are in maze tiles, with Y pointing up. All geometry shares the same depth buffer.
const vertexSource=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv0;
layout(location=2) in vec4 info;
layout(location=3) in vec4 extra;
uniform vec4 eye, lens;
out vec2 uv;
out vec3 pos;
flat out vec4 a;out vec4 b;
void main(){
 vec2 d=position.xz-eye.xy;
 float z=dot(d,eye.zw);
 float x=dot(d,vec2(-eye.w,eye.z));
 gl_Position=vec4(x*lens.x,(position.y-.43)*lens.y+lens.z*z,z*1.003-.075,z);
 uv=uv0;pos=position;a=info;b=extra;
}`
const fragmentSource=`#version 300 es
precision highp float;
in vec2 uv;
in vec3 pos;
flat in vec4 a;in vec4 b;
uniform vec4 eye,lens,foe;
uniform vec3 paint;
uniform sampler2D atlas,tiles,skin;
out vec4 pixel;
float noise(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 art(float n,vec2 q){
 return texture(atlas,(vec2(mod(n,8.),floor(n/8.))+clamp(q,.009,.991))/vec2(8.,6.)).rgb;
}
float rect(vec2 p,vec2 size){return step(max(abs(p.x)-size.x,abs(p.y)-size.y),0.);}
void main(){
 float dist=length(pos.xz-eye.xy), fog=1./(1.+.046*dist*dist);
 vec3 col=vec3(0.);
 vec2 q=uv-.5;
 float t=lens.w;
 if(a.x>3.5){
  vec3 n=normalize(b.xyz),v=normalize(vec3(eye.x,.43,eye.y)-pos);
  vec3 light=normalize(vec3(-.25,1.,.22)+v*.42);
  float dif=max(0.,dot(n,light));
  float spec=pow(max(0.,dot(n,normalize(light+v))),24.);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 base=a.yzw;
  if(a.x>5.5){
   vec4 face=texture(skin,uv);
   base=mix(base,face.rgb,face.a*b.w);
  }else{
   float grit=noise(floor(uv*vec2(310.,150.)));
   base*=.80+.27*grit+.115*sin(uv.x*184.+2.*sin(uv.y*21.));
  }
  col=base*(vec3(.46,.45,.48)+vec3(.81,.75,.61)*dif)+vec3(.33,.25,.16)*spec+vec3(.52,.39,.19)*rim;
  if(a.x>4.5&&a.x<5.5)col=base*1.5;
  col*=max(.63,foe.z)*max(.48,fog);
 }else{
  float l=b.x;
  if(b.y>0.){
   float p=mod(t+b.y,4.8);
   l=max(.5,l*((p<.19||(p>.52&&p<.68))?.56:(p>2.9&&p<3.22)?.72:1.));
  }
  float grain=noise(floor(pos.xz*210.));
  float local=1.-.19*dot(q,q);
  float phase=mod(t+round(b.z)*.731,1.9+mod(round(b.z),7.)*.21);
  if(a.x<.5){
   vec2 st=(vec2(mod(a.y,2.),floor(a.y/2.))+clamp(uv,.005,.995))*.5;
   col=texture(tiles,st).rgb*l*local*(.94+.08*grain);
   if(a.y==1.){
    float r=length(q);
    if(r<.28){
     col+=vec3(.08,.14,.17)*(1.-smoothstep(.08,.28,r));
     if(phase>.72&&phase<1.46)col+=vec3(.48)*max(0.,1.-abs(r-(phase-.72)*.32)*130.);
    }
   }
   vec2 delta=pos.xz-foe.xy;
   col*=1.-.72*exp(-dot(delta,delta)*15.);
  }else if(a.x<1.5){
   float r=length(q);
   col=vec3(.83,.74,.54)*(.8+.08*grain);
   if(a.y==1.)col*=.32+.68*smoothstep(.04,.33,r+grain*.035);
   else if(a.z==1.)col=art(43.,uv);
   else if(a.w>.5){
    vec2 h=abs(q);
    col+=.26*exp(-r*r*5.);
    if(h.x<.31&&h.y<.24){
     col=vec3(.22,.18,.12);
     if(h.x<.288&&h.y<.216)col=vec3(.53,.48,.36);
     if(h.x<.27&&h.y<.20&&h.y>.012)col=vec3(1.34,1.31,1.1)*l;
    }
   }
   if(min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))<.009)col*=.46;
   col*=l;
  }else if(a.x<2.5){
   float u=uv.x,v=uv.y;
   float plaster=art(42.,vec2(fract(u+b.z*.168),v)).r;
   vec2 diamond=abs(fract(uv*vec2(7.,5.))-.5);
   float r=diamond.x+diamond.y;
   float pattern=abs(r-.5)<.055||r<.13||(min(diamond.x,diamond.y)<.065&&max(diamond.x,diamond.y)<.3)?.76:1.;
   col=paint*pattern*(.2+.92*plaster)*(.8+.24*sin(v*3.14159))*(.96+.06*noise(floor(uv*420.)));
   if(v>.925||v<.035)col=paint*(v<.94&&v>.92?.61:.32);
   if(a.z==2.&&v<.116)col*=v<.065?.46:v<.082?1.26:.7;
   if(a.z==3.&&v>.69&&v<.72)col*=v<.7?1.25:.48;
   float kind=a.y;
   if(kind<-.5&&abs(q.x)<.31&&v>.12){
    col=vec3(.07,.22,.12);
    if(abs(q.x)<.27&&v>.16)col=vec3(.08,.78,.31)*(.81+.19*cos(q.x*24.));
    if(abs(q.x)<.18&&v>.16&&v<.25)col=vec3(.78,1.25,.67);
    if(length(uv-vec2(.69,.58))<.027)col=vec3(1.,.85,.32);
    if(kind< -1.5&&abs(abs(q.x)-abs(v-.58)*.7)<.045)col=vec3(1.,.18,.06);
   }else if(kind>.5){
    bool smallPoster=kind>16.&&kind<=32.&&b.w>.5&&lens.x<lens.y;
    bool pane=kind>=37.&&kind<=40.,tag=kind>=33.&&kind<=36.;
    vec2 sz=smallPoster?vec2(.28,.32):pane?vec2(.9,.68):vec2(tag||kind==42.?.8:kind==41.?.4:kind>16.?.5:.58,kind==41.?.5:kind==42.?.78:.6);
    vec2 st=(uv-vec2(.5,smallPoster?.60:.46))/sz+.5;
    if(rect(st-.5,vec2(.5))>.5){
     vec3 pic=art(kind-1.,st);
     if(tag||kind==42.)col=mix(col,pic,clamp((.98-min(min(pic.r,pic.g),pic.b))/(tag?.24:.53),0.,1.));
     else col=pic*(pane?1.35:1.18);
    }else if(!tag&&kind!=42.&&rect(st-.52,vec2(.51))>.5)col*=.55;
   }
   if(abs(a.w)>.5){
    vec2 s=vec2(a.w>0.?u:1.-u,v);
    float rad=length(s),theta=atan(s.y,s.x)*5.1;
    if(rad<.35&&(abs(fract(theta+.5)-.5)*rad<.008||fract(rad*(1.+.085*sin(fract(theta)*3.14159))*19.)<.08))col=mix(col,vec3(.9),.77);
   }
   col*=l*(.88+.15*sin(u*3.14159))*(.86+.17*sin(v*3.14159));
  }else col=vec3(.56,.84,1.);
  col*=fog;
 }
 pixel=vec4(col,1.);
}`
// Body, trim, head width, shoulder span, leg length and silhouette for each hunter.
const breeds=[
 [0x536829,0xb6b373,.202,.193,.28,'spines'],
 [0x56493a,0xbba68a,.11,.13,.43,'antlers'],
 [0x633f31,0xc57844,.12,.17,.37,'machine'],
 [0x5a206e,0xe29d3c,.145,.16,.35,'ruff'],
 [0x214537,0xa7854e,.132,.16,.38,'cloak'],
 [0x302a2b,0xff7218,.15,.19,.33,'horns'],
 [0x625751,0xac8273,.158,.17,.31,'ears'],
 [0x645036,0xcb893d,.14,.17,.36,'miner'],
 [0x414832,0x22242a,.13,.18,.37,'armor'],
 [0x242c4d,0x4c5d91,.145,.16,.36,'cloak'],
 [0xad5424,0x35231d,.157,.17,.32,'ears'],
 [0x72baba,0xd4e1d8,.172,.2,.3,'horns'],
 [0x53304f,0xa35080,.135,.14,.31,'wings'],
 [0x24232a,0xd8c6b5,.175,.125,.31,'dress'],
 [0x3e6132,0xa98438,.14,.17,.31,'spines'],
 [0x462441,0x9c6a4c,.15,.14,.26,'spider'],
 [0x544b46,0x96826a,.16,.19,.34,'ears']
]
const PI=Math.PI,cos=Math.cos,sin=Math.sin
const meshes=new Map()
function shell(count,taper){
 const key=count*2+Number(taper)
 if(meshes.has(key))return meshes.get(key)
 const vertices=[],rings=count/2
 function point(i,j){
  const u=i/count,v=j/rings,angle=u*2*PI
  let r=taper?1-v:sin(v*PI),h=taper?v*2-1:-cos(v*PI)
  vertices.push(r*sin(angle),h,r*cos(angle),u,v)
 }
 for(let i=0;i<count;i++)for(let j=0;j<rings;j++){
  point(i,j);point(i+1,j);point(i+1,j+1);point(i,j);point(i+1,j+1);point(i,j+1)
 }
 meshes.set(key,new Float32Array(vertices));return meshes.get(key)
}
function model(out,m,index,phase,yaw){
 const [body,trim,head,span,legs,style]=breeds[index]
 const turn=sin(yaw),front=cos(yaw),sway=sin(phase)*.025,bob=.014*cos(phase*2)
 const hip=legs+bob,shoulder=hip+(style==='spider'?.15:.235),chin=shoulder+head*.55
 let cursor=0
 // Local +Z is forward. Transform each joint into the world coordinate frame.
 function part(x,y,z,rx,ry,rz,color,tilt=0,roll=0,kind=4,taper=false,count=10){
  const mat=shell(count,taper),ct=cos(tilt),st=sin(tilt),cr=cos(roll),sr=sin(roll)
  const red=(color>>16)/255,green=((color>>8)&255)/255,blue=(color&255)/255
  for(let i=0;i<mat.length;i+=5){
   const X=mat[i],Y=mat[i+1],Z=mat[i+2]
   const j=ry*Y*ct-rz*Z*st,lx=x+rx*X*cr-j*sr,ly=y+rx*X*sr+j*cr,lz=z+ry*Y*st+rz*Z*ct
   const nx=X/rx,ny=(taper?.5:Y)/ry,nz=Z/rz,k=ny*ct-nz*st
   const a=nx*cr-k*sr,b=nx*sr+k*cr,d=ny*st+nz*ct
   out[cursor++]=m.x+lx*front+lz*turn;out[cursor++]=ly;out[cursor++]=m.y-lx*turn+lz*front
   out[cursor++]=kind===6?.5+X*.5:mat[i+3];out[cursor++]=kind===6?.5-Y*.5:mat[i+4]
   out[cursor++]=kind;out[cursor++]=red;out[cursor++]=green;out[cursor++]=blue
   out[cursor++]=a*front+d*turn;out[cursor++]=b;out[cursor++]=d*front-a*turn
   out[cursor++]=Math.min(1,Math.max(0,Z*5))
  }
 }
 function bone(p,q,r,color,taper=false,kind=4){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],len=Math.hypot(x,y,z)
  part(p[0]+x*.5,p[1]+y*.5,p[2]+z*.5,r,len*.5+(taper?0:r*.42),r,color,Math.atan2(z,Math.hypot(y,x)),Math.atan2(-x,y),kind,taper,8)
 }
 const bulk=style==='spider'?.14:span*.85
 part(sway*.5,hip+.09,0,bulk*.92,.17,.105,body,.18,0,4,false,16)
 part(sway,shoulder-.034,.035,span*1.1,.135,.135,body,.23,sway,4,false,16)
 part(sway*.45,hip+.022,-.007,bulk,.064,.115,body)
 if(['machine','armor','miner','dress','cloak'].includes(style))part(sway*.45,hip+.042,-.007,bulk*1.05,.021,.12,trim)
 if(style==='ruff'){
  for(let i=0;i<12;i++){
   const k=i*PI/6
   part(sway+.19*cos(k),shoulder+.002,.065+.145*sin(k),.055,.052,.065,i%2?trim:body)
  }
  for(let i=0;i<3;i++)part(0,hip+.05+i*.045,.125,.014,.014,.016,trim)
 }
 if(style==='spines'||style==='horns'||style==='ears'||index===16){
  for(let j=0;j<4;j++)for(let side of [-1,1]){
   const w=.083-j*.009
   part(side*w*.74+sway*.5,shoulder-.06-j*.04,.108-j*.008,w,.041,.045,body,.18,side*.16)
  }
 }
 if(style==='dress'||style==='cloak')part(0,hip+.03,-.05,.21,.23,.16,body,.22,0,4,true,16)
 if(style==='machine'||style==='armor'||style==='miner')for(let j=0;j<3;j++)
  part(sway,shoulder-.055*j,.145-.016*j,.114,.03,.031,trim)
 for(let s of [-1,1]){
  const stride=s*sin(phase),lift=Math.max(0,s*cos(phase)),reach=legs*.62*stride
  const foot=[s*.096,.045+lift*.074,reach],knee=[s*.11,hip*.53+.049*lift,.065+reach*.55]
  if(style!=='spider'){
   bone([s*.07,hip,0],knee,.071,body);bone(knee,foot,.054,body)
   part(...knee,.056,.055,.057,style==="armor"?trim:body)
   part(foot[0],foot[1],foot[2]+.039,.062,.047,.1,body)
   for(let h=-1;h<=1;h++)bone([s*.096+.032*h,foot[1],reach+.105],[s*.096+.038*h,foot[1]-.02,reach+.166],.018,trim,true)
  }
  const arm=[s*span+sway,shoulder,.05],elbow=[s*(span+.09),shoulder-.135,.044-stride*.12]
  const hand=[s*(span+.063),hip+.04-stride*.088,.195-stride*.15]
  part(...arm,.084,.085,.084,style==='armor'?trim:body)
  if([0,5,6,10,11,14,16].includes(index))for(let j=0;j<6;j++){
   const xx=arm[0]+s*(.035+.008*j),yy=arm[1]+.045-j*.02
   bone([xx,yy,.045],[xx+.058*s,yy-.043,.03],.031,body,true)
  }
  bone(arm,elbow,.068,body);bone(elbow,hand,.055,body)
  part(...hand,.052,.075,.05,body)
  for(let finger=-1;finger<=1;finger++){
   const h=[hand[0]+finger*.029,hand[1]-.028,hand[2]+.018]
   bone(h,[h[0]+finger*.017,h[1]-.092,h[2]+.061],.017,trim,true)
  }
  if(style==='spider')for(let j=0;j<4;j++){
   const high=[s*(.22+.04*j),.49+.07*sin(phase+j),.24-j*.17]
   bone([s*.08,hip,0],high,.035,trim)
   bone(high,[s*.39,.013+.08*Math.max(0,s*sin(phase+PI*j)),high[2]+.05*stride],.036,body,true)
  }
  if(style==='wings'||style==='cloak'){
   for(let j=0;j<6;j++)bone([s*.12,shoulder-.034*j,0],[s*(.42-j*.025),shoulder+.235-j*.09+.06*stride,-.21],.046,j%2?body:trim,true)
  }
  if(style==='horns'||style==='antlers'){
   const base=[sway+s*head*.66,chin+.042,.122],tip=[sway+s*head*1.39,chin+.095,.093]
   bone(base,tip,.046,trim);bone(tip,[tip[0]-.028*s,chin+.205,.12],.034,trim,true)
   if(style==='antlers')for(let i=0;i<3;i++)bone([tip[0],tip[1]+i*.026,.098],[tip[0]+s*(.114-.023*i),tip[1]+i*.043+.043,.09],.014,trim,true)
  }
  if(style==='ears'||style==='wings')bone([sway+s*head*.6,chin+.06,.106],[sway+s*head,chin+.195,.052],.056,body,true)
  if(style==='spines'||style==='ruff')for(let j=0;j<5;j++)bone([sway+s*.115,shoulder-.015*j,.01],[sway+s*(.155+.03*j),shoulder+.135-j*.041,-.06],.043,j%2?body:trim,true)
 }
 if(style==='machine')part(sway,chin+.11,.11,.06,.045,.06,0xff2411,0,0,5)
 // A curved face with the selected creature's original portrait as its albedo.
 part(sway,chin,.15,head,head*1.06,head*.86,body,-.045+.05*sin(phase*2),-.07*sin(phase),6,false,32)
 return cursor
}
function createRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const uniforms={}
 for(const name of ['eye','lens','foe','paint','atlas','tiles','skin'])uniforms[name]=gl.getUniformLocation(program,name)
 const textures=['atlas','tiles','skin'].map((name,i)=>{gl.uniform1i(uniforms[name],i);return gl.createTexture()})
 function upload(i,source){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i])
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
 }
 upload(0,gallery)
 function geometry(){
  const vao=gl.createVertexArray(),buffer=gl.createBuffer()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  for(const [i,n,start] of [[0,3,0],[1,2,3],[2,4,5],[3,4,9]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,start*4)
  }
  return {vao,buffer,count:0}
 }
 const mazeGeo=geometry(),bodyGeo=geometry(),dynamic=new Float32Array(13*30000)
 function fill(geo,values,usage){
  gl.bindBuffer(gl.ARRAY_BUFFER,geo.buffer)
  gl.bufferData(gl.ARRAY_BUFFER,values,usage);geo.count=values.length/13
 }
 function draw(geo){
  gl.bindVertexArray(geo.vao);gl.drawArrays(gl.TRIANGLES,0,geo.count)
 }
 let built,attempts,skinId=-1,lowMotion,quality=1,avg=17,check=0
 function build(){
  const arr=[]
  const material=document.createElement('canvas');material.width=material.height=256
  const c=material.getContext('2d')
  for(let i=0;i<3;i++)c.drawImage(i?decor.pools[i].tile:decor.tile,i%2*128,Math.floor(i/2)*128)
  upload(1,material)
  for(let p=0;p<map.length;p++)if(map[p]){
   const x=p%W,z=Math.floor(p/W),a=signs[p],web=webs[p]
   const lamp=lamps[p]&&!still?.01+Math.floor(p/3)*.74:0
   function quad(P,U,V,type,id,d,flag){
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     const X=P[0]+u*U[0]+v*V[0],Z=P[2]+u*U[2]+v*V[2]
     const light=ambient[p]+128*((X-.5)*gradX[p]+(Z-.5)*gradY[p])
     arr.push(x+X,P[1]+u*U[1]+v*V[1],z+Z,u,v,type,id,scenery[p],d,light,lamp,p,flag)
    }
   }
   for(let h of [0,1])quad([0,h,0],[1,0,0],[0,0,1],h,wet[p],lamps[p]||(x+z)%2===0?1:0,0)
   for(const [offset,X,Z,ux,uz] of [[-W,0,0,1,0],[W,1,1,-1,0],[1,1,0,0,1],[-1,0,1,0,-1]]){
    const wall=p+offset
    if(map[wall])continue
    let kind=p===end?-1:a?.wall===wall?a.kind:0
    if(kind===-1&&g.tried.includes(p))kind=-2
    quad([X,1,Z],[ux,0,uz],[0,-1,0],2,kind,web?.wall===wall?(web.flip?-1:1):0,!map[p-offset]?1:0)
   }
  }
  fill(mazeGeo,new Float32Array(arr),gl.STATIC_DRAW)
  built=map;attempts=g.tried.length
 }
 return function render(w,h,x,y,dx,dy,f,mid,now,m){
  if(gl.isContextLost())return false
  if(built!==map||attempts!==g.tried.length)build()
  if(data.chaser!==skinId){
   const face=document.createElement('canvas');face.width=face.height=512
   const zoom=[1.09,1.65,1.18,1.9,1.27,1.32,1.4,1.34,1.24,1.17,1.3,1.58,1.44,1.42,1.3,1.42,1.43][data.chaser]
   const shift=[0,.03,.063,-.032,0,-.045,.01,-.05,-.03,.01,0,-.04,-.055,0,.03,-.045,-.045][data.chaser]
   creature(face.getContext('2d'),256*(1-zoom),256*(1-zoom)+shift*512,512*zoom,true);upload(2,face);skinId=data.chaser
  }
  if(active&&lowMotion&&now-lowMotion<.12){
   avg=.93*avg+70*(now-lowMotion)
   if(++check>=50){
    quality=Math.max(.6,Math.min(1,quality+(avg>26?-.12:avg<19?.06:0)));check=0
   }
  }
  lowMotion=now
  const dpi=Math.min(window.devicePixelRatio||1.5,2,1660/Math.max(w,h))*quality
  const rw=Math.round(w*dpi),rh=Math.round(h*dpi)
  if(rw!==canvas.width||rh!==canvas.height){canvas.width=rw;canvas.height=rh;gl.viewport(0,0,rw,rh)}
  gl.clearColor(.055,.032,.009,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4f(uniforms.eye,x,y,dx,dy)
  gl.uniform4f(uniforms.lens,2*f/w,2*f/h,1-2*mid/h,still?0:now%4096)
  gl.uniform4f(uniforms.foe,m?.x??-10,m?.y??-10,m?ambient[g.monster]:1,0)
  gl.uniform3f(uniforms.paint,...decor.wall.map(v=>v/255))
  draw(mazeGeo)
  let length=0
  if(m&&Math.hypot(m.x-x,m.y-y)<12){
   length=model(dynamic,m,skinId,m.phase,m.yaw)
  }
  if(!still)for(const p of leaks){
   const t=dripPhase(p,now)
   if(t>.72)continue
   const H=1-(t/.72)**2
   for(const [a,b] of [[-1,0],[1,0],[0,1],[-1,0],[1,0],[0,-.35]]){
    dynamic.set([p%W+.5-dy*a*.012,H+b*.048,Math.floor(p/W)+.5+dx*a*.012,0,0,3,0,0,0,1,0,p,0],length);length+=13
   }
  }
  if(length){fill(bodyGeo,dynamic.subarray(0,length),gl.DYNAMIC_DRAW);draw(bodyGeo)}
  return true
 }
}
let renderer
function accelerated(w,h,x,y,angle,f,mid,now,m){
 const canvas=document.getElementById('scene')
 if(!canvas||!canvas.addEventListener||!portraits||!(data.chaser?hunters:beast).naturalWidth)return false
 try{
  if(renderer===undefined){
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer=null;canvas.hidden=true})
   canvas.addEventListener('webglcontextrestored',()=>{renderer=undefined})
   renderer=createRenderer(canvas)
  }
  if(!renderer||!renderer(w,h,x,y,cos(angle),sin(angle),f,mid,now,m))return false
  canvas.hidden=false
  ctx.clearRect(0,0,w,h)
  return true
 }catch(err){
  console.warn('Modo de compatibilidade',err)
  canvas.hidden=true;renderer=null;return false
 }
}
