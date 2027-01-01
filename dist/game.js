const $=id=>document.getElementById(id),[world,hud,pad,overlay,page,version,pause,sound,fx]=['world','hud','pad','overlay','page','version','pause','sound','fx'].map($)
const ctx=world.getContext('2d'),fc=fx.getContext('2d'),MAX=20
let data={level:1},g,active=false,map,W,H,end,dir=-1,delay=0,enemyDelay=0,last=0,particles=[],ac,clips={},mode,mem=true
try{data=JSON.parse(localStorage.lab1||'null')||data}catch{}
const difficulties=['Fácil','Avançado','Especialista']
data.difficulty??=0
const levelTime=(n,d=data.difficulty)=>(12+n-1)*(5-d)
const beast=document.createElement('img')
beast.src='beast.webp'
const releaseVersion='1.7.0'
const credits='Labirinto · v'+releaseVersion+' · Helder Ferreira'
const roster=['Monstro verde','Espírito da floresta','Sentinela de alarme','Palhaço diabólico','Máscara de bronze','Demónio de lava','Rato dos esgotos','Mineiro perdido','Caçador de prémios','Corvo encapuzado','Gato feroz','Iéti das cavernas','Morcego violeta','Boneca de corda','Lagarto espinhoso','Rainha das aranhas','Lobisomem']
if(!Number.isInteger(data.chaser)||!roster[data.chaser])data.chaser=0
const hunters=document.createElement('img')
hunters.src='chasers.webp'
function creature(c,x,y,size,portrait=false){
 const index=data.chaser,src=index?hunters:beast
 if(!src.naturalWidth||src.complete===false)return sprite(c,monster,x,y,size)
 const unit=src.naturalWidth/(index?4:1),slot=index?index-1:0
 const [cx,cy,span]=portrait?headshots[index]:[.5,.5,1]
 c.save();c.imageSmoothingEnabled=true
 c.drawImage(src,(slot%4+cx-span/2)*unit,(Math.floor(slot/4)+cy-span/2)*unit,unit*span,unit*span,x,y,size,size)
 c.restore()
}
function tabs(settings=false){
 return '<nav class="tabs" aria-label="Navegação"><button aria-pressed="'+!settings+'" onclick="menu()">Jogar</button><button aria-pressed="'+settings+'" onclick="settingsMenu()">Definições</button></nav>'
}
function settingsMenu(){
 world.hidden=true
 const rows=roster.map((name,i)=>'<label><input type="radio" name="chaser" value="'+i+'" '+(i===data.chaser?'checked':'')+' onchange="selectChaser('+i+')"><span>'+name+'</span></label>').join('')
 screen('settings',tabs(true)+'<h1>Quem te persegue?</h1><div class="selectMonster"><div id="roster" role="radiogroup" aria-label="Monstro">'+rows+'</div><figure><canvas id="portrait" width="360" height="360"></canvas><figcaption id="selectedName"></figcaption></figure></div><button id="refresh" onclick="forceUpdate()">Procurar atualizações</button><p id="updateStatus" role="status"></p><footer>'+credits+'</footer>')
 previewChaser()
 const row=$('roster').querySelector('input:checked').parentElement
 $('roster').scrollTop=row.offsetTop-Math.max(0,($('roster').clientHeight-row.clientHeight)/2)
}
function selectChaser(i){
 data.chaser=i;save();previewChaser()
 if(!mem)$('updateStatus').textContent='Não foi possível guardar a escolha neste dispositivo.'
}
function previewChaser(){
 const canvas=$('portrait')
 if(!canvas)return
 const c=canvas.getContext('2d')
 c.clearRect(0,0,360,360);creature(c,0,0,360,true)
 $('selectedName').textContent=roster[data.chaser]
}
for(const img of [beast,hunters])img.onload=()=>{if(mode==='settings')previewChaser()}
async function forceUpdate(){
 const status=$('updateStatus'),button=$('refresh')
 if(button.disabled)return
 save();button.disabled=true
 status.textContent='A procurar atualizações…'
 try{
  if(navigator.onLine===false)throw Error()
  if(!navigator.serviceWorker){location.reload();return}
  const sw=navigator.serviceWorker
  const reg=await sw.getRegistration()||await sw.register('./sw.js',{updateViaCache:'none'})
  await reg.update()
  const worker=reg.installing||reg.waiting
  if(worker){
   status.textContent='A instalar a atualização…'
   await new Promise((resolve,reject)=>{
    const watch=()=>{
     if(worker.state==='activated')resolve()
     if(worker.state==='redundant')reject(Error())
    }
    worker.addEventListener('statechange',watch);watch()
   })
   location.reload();return
  }
  status.textContent='Já tens a versão mais recente.'
 }catch{
  status.textContent=navigator.onLine===false?'Sem ligação à Internet. Tenta novamente mais tarde.':'Não foi possível verificar a atualização. Tenta novamente.'
 }finally{button.disabled=false}
}
const headshots=[
 [.5,.31,.62],[.54,.26,.45],[.54,.22,.44],[.50,.29,.53],[.58,.23,.46],
 [.5,.31,.60],[.52,.34,.63],[.53,.27,.54],[.49,.24,.46],[.50,.24,.46],
 [.55,.46,.58],[.52,.30,.58],[.52,.32,.61],[.48,.27,.52],[.56,.40,.65],
 [.51,.47,.68],[.52,.30,.58]
]
function picker(){
 const n=data.run?.n??data.level
 return '<div class="choices" role="group" aria-label="Dificuldade">'+difficulties.map((label,i)=>'<button aria-pressed="'+(data.difficulty===i)+'" onclick="choose('+i+')">'+label+'<small>'+levelTime(n,i)+' s</small></button>').join('')+'</div>'
}
function choose(i){
 const run=data.run
 data.difficulty=i
 if(run){
  const next=levelTime(run.n)
  run.time=run.time/run.limit*next
  run.limit=next
 }
 save()
 if(mode==='pause')pauseMenu()
 else if(mode==='levels')levels()
 else menu()
}
if(data.run){
 const run=data.run,limit=levelTime(run.n)
 if(run.time>0&&!run.monster)run.time=Math.min(limit,run.time+limit-(run.limit??limit-30))
 run.limit=limit
}
function save(){try{localStorage.lab1=JSON.stringify(data)}catch{mem=false}}
function unlockAudio(){
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)()
 for(let n of ['win','lose','music'])fetch(n+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{clips[n]=b;if(n==='music')music()}).catch(()=>{})}
 ac.resume()
}
let source,theme
function tension(){
 if(!theme||!g)return
 theme.playbackRate.setTargetAtTime(g.monster ? 1.3 : 1,ac.currentTime,.25)
}
function music(){
 if(!active||data.mute||!clips.music){theme?.stop();theme=null;return}
 if(theme)return tension()
 const gain=ac.createGain()
 gain.gain.value=.42
 theme=ac.createBufferSource()
 theme.buffer=clips.music;theme.loop=true
 theme.connect(gain);gain.connect(ac.destination);theme.start();tension()
}

function play(n){if(data.mute||!clips[n])return;source=ac.createBufferSource();source.buffer=clips[n];source.connect(ac.destination);source.start()}
function speaker(){sound.innerHTML='<svg viewBox="0 0 24 24" fill="#ffda46"><path d="M2 9H6L12 4V20L6 15H2Z"/><path stroke="#ffda46" fill="none" stroke-width="2" stroke-linecap="round" d="'+(data.mute?'M16 9L22 15M22 9L16 15':'M15 8Q19 12 15 16M19 5Q26 12 19 19')+'"/></svg>';sound.ariaLabel=data.mute?'Ativar som':'Desativar som'}
sound.onclick=()=>{unlockAudio();data.mute=!data.mute;if(data.mute)source?.stop();save();speaker();music()}
function title(){
 let letters={L:[24,24,24,24,24,24,31],A:[14,27,27,31,27,27,27],B:[30,27,27,30,27,27,30],I:[15,6,6,6,6,6,15],R:[30,27,27,30,28,30,27],N:[51,59,59,63,55,55,51],T:[63,63,12,12,12,12,12],O:[14,27,27,27,27,27,14]}
 let x=0,d=''
 for(let l of 'LABIRINTO'){let w=Math.max(...letters[l]).toString(2).length
 letters[l].forEach((row,y)=>{for(let i=0;i<w;i++)if(row&(1<<(w-i-1)))d+='M'+(x+i)+' '+y+'h1v1h-1Z'});x+=w+1}
 return '<svg id="title" aria-label="Labirinto" viewBox="-1 -1 '+(x+1)+' 10"><defs><linearGradient id="gold" x2="0" y2="100%"><stop stop-color="#fff5a2"/><stop offset=".18" stop-color="#ffe242"/><stop offset=".56" stop-color="#ffd52b"/><stop offset=".57" stop-color="#ffbf13"/><stop offset="1" stop-color="#ffa50d"/></linearGradient><path id="letters" d="'+d+'"/></defs><g stroke="#1b0e05" stroke-width="1.25"><use href="#letters" y="1"/><use href="#letters"/></g><use href="#letters" y=".72" fill="#a84609"/><use href="#letters" fill="url(#gold)" stroke="url(#gold)" stroke-width=".04"/></svg>'
}
function screen(name,html){
 active=false;music();dir=-1;mode=name;if(world.hidden)$('scene').hidden=true;overlay.hidden=false;overlay.dataset&&(overlay.dataset.mode=name);overlay.className=name==='home'?'home':'dark';version.hidden=!['home','menu','levels'].includes(name);pause.hidden=pad.hidden=hud.hidden=true
 page.innerHTML=name==='home'?html:'<div class="panel">'+(name==='menu'?tabs():'')+(['menu','pause','levels'].includes(name)?picker():'')+html+'</div>'
}
function btn(label,action,p=false){return '<button '+(p?'class="primary" ':'')+'onclick="'+action+'">'+label+'</button>'}
function home(){world.hidden=true;screen('home','<img class="logo" src="maze.svg" alt="">'+title()+btn('Começar','menu();unlockAudio()',true))}
function menu(){
 world.hidden=true;save()
 screen('menu','<h1>Labirinto</h1><p>Encontra a porta verde antes que o monstro te apanhe. '+(data.top?'Usa as setas para andar.':'Desliza para cima ou para baixo para andar e para os lados para virar.')+'</p>'+(!mem?'<p>Não é possível guardar o progresso.</p>':'')+btn(data.run?'Continuar · '+data.run.n:'Nível '+data.level,'start()',true)+btn('Escolher nível','levels()')+btn('Voltar','home()'))
}
function levels(){
 let html='<h1>Escolhe o nível</h1><div id="grid">'
 for(let i=1;i<=MAX;i++)html+=i<=data.level?btn(i,'start('+i+')'):'<button disabled aria-label="Nível '+i+' bloqueado"><svg width="16" viewBox="0 0 16 19"><path d="M4 9V6a4 4 0 0 1 8 0V9" stroke="white" fill="none" stroke-width="2"/><rect fill="white" x="1" y="8" width="14" height="10" rx="2"/></svg></button>'
 screen('levels',html+'</div><p>Ao escolheres um nível, começas uma nova partida.</p>'+btn('Voltar','menu()'))
}
function neighbors(p){return [p-W,p-1,p+W,p+1]}
function maze(n){
 W=15+2*Math.floor(n/2);H=15+2*Math.floor((n-1)/2)
 let seed=n*9781+[0,0,3,16,0,0,18,21,14,5,0,0,3,2,3,10,7,6,17,9,14][n],rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 map=Array(W*H).fill(0)
 let stack=[W+1],best=0
 map[W+1]=1
 while(stack.length){let p=stack.at(-1),options=neighbors(p).filter(q=>map[q]===0&&map[2*q-p]===0&&q%W&&q%W!==W-1)
 if(stack.length>best){best=stack.length;end=p}
 if(!options.length){stack.pop();continue}
 let q=options[Math.floor(rand()*options.length)],r=2*q-p
 map[q]=map[r]=1;stack.push(r)}
}
// One saved seed per run keeps all landmarks in place after a restart of the app.
let webs,signs,wet,lamps,dim,noticeUntil=0,portraits
const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
function furnish(){
 g.seed??=Math.floor(Math.random()*4294967296)
 g.tried??=[]
 let seed=g.seed
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 webs=[];signs=[];wet=new Uint8Array(map.length);lamps=new Uint8Array(map.length);dim=new Float32Array(map.length).fill(1);noticeUntil=0
 const cells=[W+1],parent={[W+1]:0}
 for(const p of cells)for(const q of neighbors(p))if(map[q]&&parent[q]===undefined){parent[q]=p;cells.push(q)}
 const route=new Set()
 for(let p=end;p;p=parent[p])route.add(p)
 scatter(cells.slice(2).filter(p=>p!==end),Math.ceil(cells.length/13),p=>{
  const walls=neighbors(p).filter(q=>!map[q])
  if(walls.length)webs[p]={wall:!map[2*p-parent[p]]?2*p-parent[p]:walls[Math.floor(random()*walls.length)],flip:random()<.5}
 })
 const bends=cells.filter(p=>p!==end&&p!==W+1&&!map[2*p-parent[p]])
 function scatter(pool,count,put){
  pool=pool.slice()
  while(count-->0&&pool.length){
   const p=pool.splice(Math.floor(random()*pool.length),1)[0]
   put(p)
  }
 }
 function mount(p,kind){
  const wall=2*p-parent[p]
  signs[p]={kind,wall}
  if(kind>0){lamps[p]=1;lamps[parent[p]]=1}
 }
 // Ensure the main route contains both surprises. Other clues appear in side passages.
 for(const main of [true,false]){
  const pool=bends.filter(p=>route.has(p)===main)
  scatter(pool,Math.ceil(pool.length/9),p=>mount(p,-1))
  scatter(pool.filter(p=>!signs[p]),Math.ceil(pool.length/5),p=>mount(p,1+Math.floor(random()*3)))
  const floors=cells.filter(p=>route.has(p)===main&&p!==end&&p!==W+1&&!signs[p])
  for(const kind of [1,2])scatter(floors.filter(p=>!wet[p]),Math.ceil(floors.length/22),p=>wet[p]=kind)
 }
 // Preserve the saved path, door and puddle positions. Shuffle the remaining wall space.
 const deck=[],types=[17,33,37,41,33,37,1,17,42,37]
 let typeIndex=0,tag=0,pane=0
 const order=[0,1,2,3]
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]]
  }
  return items
 }
 const tags=shuffle(order.slice()),windows=shuffle(order.slice())
 function portraitIndex(){
  if(!deck.length)deck.push(...shuffle(Array.from({length:16},(_,i)=>i)))
  return deck.pop()
 }
 leaks=cells.filter(p=>wet[p]===1)
 scenery=new Uint8Array(map.length)
 for(const p of cells){
  if(p===end||p===W+1)continue
  const roll=random()
  scenery[p]=roll<.12?1:roll<.21?2:roll<.31?3:roll<.36?4:0
 }
 const empty=cells.filter(p=>p!==end&&p!==W+1&&!signs[p]&&neighbors(p).some(q=>!map[q]))
 // Prefer turns, then use a side wall in a straight corridor.
 for(const main of [true,false]){
  const pool=empty.filter(p=>route.has(p)===main)
  const turns=shuffle(pool.filter(p=>!map[2*p-parent[p]]))
  const sides=shuffle(pool.filter(p=>map[2*p-parent[p]]))
  const count=Math.ceil(pool.length*.34)
  const pick=shuffle(turns.slice(0,Math.ceil(count*.55)).concat(sides)).slice(0,count)
  for(const p of pick){
   const ahead=2*p-parent[p],walls=neighbors(p).filter(q=>!map[q])
   const wall=!map[ahead]?ahead:walls[Math.floor(random()*walls.length)]
   let kind=types[typeIndex++%types.length]
   if(kind===33)kind+=tags[tag++%4]
   if(kind===37)kind+=windows[pane++%4]
   signs[p]={kind,wall}
  }
 }
 for(const p of cells){
  const art=signs[p]
  if(!art||art.kind<0)continue
  if(art.kind<=3)art.kind=1+portraitIndex()
  else if(art.kind===17)art.kind+=portraitIndex()
 }
 shadeCorridors(cells,parent,random)
}
let leaks=[],scenery,ambient,gradX,gradY
function shadeCorridors(cells,parent,random){
 // Distance along the path keeps the light continuous through corners and junctions.
 const distance=new Uint16Array(map.length),bands=new Float32Array(map.length).fill(1)
 for(const p of cells)distance[p]=distance[parent[p]]+1
 const length=distance[end]
 for(let start=10+Math.floor(random()*6);start<length-11;start+=23+Math.floor(random()*9)){
  const span=Math.min(4+Math.floor(random()*4),length-start-9)
  for(let i=0;i<span+6&&start+i<length-3;i++){
   const blend=Math.min(1,(i+1)/4,(span+6-i)/4)
   bands[start+i]=1-.45*blend
  }
 }
 ambient=new Float32Array(map.length).fill(1)
 gradX=new Float32Array(map.length);gradY=new Float32Array(map.length)
 for(const p of cells)ambient[p]=bands[distance[p]]
 dim.set(ambient)
 for(const p of cells){
  const at=q=>map[q]?ambient[q]:ambient[p]
  gradX[p]=(at(p+1)-at(p-1))/256
  gradY[p]=(at(p+W)-at(p-W))/256
 }
}
const gallery=document.createElement('img')
gallery.src='gallery.webp'
function pictures(){
 if(portraits||gallery.complete===false||!gallery.naturalWidth)return
 const size=256
 portraits=Array.from({length:44},(_,i)=>{
  const tile=document.createElement('canvas');tile.width=tile.height=size
  const c=tile.getContext('2d')
  c.drawImage(gallery,(i%8)*size,Math.floor(i/8)*size,size,size,0,0,size,size)
  return {tile,pix:c.getImageData(0,0,size,size).data}
 })
}
function puddles(){
 decor.pools=[null,...[1,2].map(kind=>{
  const tile=document.createElement('canvas');tile.width=tile.height=128
  const c=tile.getContext('2d'),im=c.createImageData(128,128),pix=im.data
  pix.set(decor.pix)
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const a=(x-64)/51,b=(y-64)/40,angle=Math.atan2(b,a)
   const r=Math.hypot(a,b)+.09*Math.sin(5*angle+kind)+.055*Math.cos(8*angle)+.025*Math.sin(13*angle)
   const i=(128*y+x)*4
   if(r>1.04)continue
   const grit=((Math.imul(x^y*333,2654435761)>>>27)-16)
   const rim=r>.94,glint=(r>.88&&r<.93&&b<0)||(Math.abs(a+.15+.04*Math.sin(y*1.7))<.32&&Math.abs(b+.25)<.2)
   const color=kind===1?(glint?[196,230,240]:[48,123,160]):[87+grit,48+grit*.7,22+grit*.4]
   for(let j=0;j<3;j++)pix[i+j]=rim?pix[i+j]*.44:kind===1?pix[i+j]*.18+color[j]*.82:color[j]*((r>.84&&b<0)?1.5:1)
  }
  c.putImageData(im,0,0)
  return {tile,pix}
 })]
}
function lighting(){
 const t=performance.now()/1000
 for(let p=0;p<lamps.length;p++)if(lamps[p]){
  const phase=(t+Math.floor(p/3)*.74)%4.8
  const flicker=still ? .84 : (phase<.19||phase>.52&&phase<.68) ? .56 : (phase>2.9&&phase<3.22) ? .72 : 1
  dim[p]=Math.max(.5,ambient[p]*flicker)
 }
}
const silk=new Uint8Array(128*128)
for(let y=0;y<128;y++)for(let x=0;x<128;x++){
 const a=Math.atan2(y,x)*5.1,r=Math.hypot(x,y),bend=1+.09*Math.sin(Math.PI*(a%1))
 if(r<120/bend){
  const spoke=Math.abs(a-Math.round(a))*r<3
  const loop=Math.abs((r*bend+3*Math.sin(a*2))%17-8)<.8
  if(spoke||loop)silk[y*128+x]=spoke?255:224
 }
}
function notice(){
 if(performance.now()>noticeUntil)return
 const x=world.width/2,y=world.height*.54
 ctx.save();ctx.fillStyle='#210d09ec';ctx.fillRect(x-91,y-21,182,42)
 ctx.fillStyle='#ffdc8a';ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillText('Porta falsa!',x,y+6);ctx.restore()
}

function start(n){
 if(!n&&data.run)g=data.run
 else{n=n||data.level;maze(n);g=data.run={n,p:W+1,time:levelTime(n),limit:levelTime(n),trail:[W+1],monster:0}}
 maze(g.n);furnish();g.face??=neighbors(g.p).findIndex(p=>map[p]);delay=0;enemyDelay=CHASE;if(g.monster)g.next=hunt();save();resume()
}
function resume(){particles=[];fc.clearRect(0,0,fx.width,fx.height);active=true;music();queued=-1;motion=null;steer(-1);delay=0
 pad.children[1].textContent=data.top?'◀':'↶'
 pad.children[3].textContent=data.top?'▶':'↷'
 ;[...pad.children].forEach((el,i)=>el.ariaLabel=(data.top?['Cima','Esquerda','Baixo','Direita']:['Avançar','Virar à esquerda','Recuar','Virar à direita'])[i])
 last=performance.now();world.hidden=false;overlay.hidden=version.hidden=true;pause.hidden=hud.hidden=pad.hidden=false;mode='play';draw()}
function stop(){if(!active)return;save();pauseMenu()}
function pauseMenu(){screen('pause','<h1>Pausa</h1>'+btn('Continuar','resume()',true)+btn(data.top?'Vista na primeira pessoa':'Vista de cima','data.top=!data.top;save();resume()')+btn('Recomeçar','start(g.n)')+btn('Menu','menu()'))}
pause.onclick=hud.onclick=stop
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.onpagehide=stop
function finish(win){
 delete data.run
 if(win){data.level=Math.max(data.level,Math.min(MAX,g.n+1));particles=Array.from({length:190},()=>[Math.random(),-Math.random(),.3+Math.random(),Math.random()*360])}
 save();play(win?'win':'lose')
 screen('result',(win?'':'<canvas style="position:static;width:min(68vw,36vh);height:min(68vw,36vh);margin:auto" width="640" height="640" id="face"></canvas>')+'<h1>'+(win?g.n===MAX?'Completaste o jogo!':'Conseguiste!':'O monstro comeu-te!')+'</h1>'+btn(win&&g.n<MAX?'Nível '+(g.n+1):win?'Jogar de novo':'Tentar de novo','start('+(win?g.n%MAX+1:g.n)+')',true)+btn('Menu','menu()'))
 if(!win)creature($('face').getContext('2d'),0,0,640,true)
}
const WALK=.225,TURN=.26,CHASE=.54
let queued=-1
function pursuit(){
 if(!g.monster)return null
 const a=g.monster,b=g.next||a,t=Math.min(1,Math.max(0,1-enemyDelay/CHASE))
 const i=b%W-a%W,j=Math.floor(b/W)-Math.floor(a/W)
 const yaw=Math.atan2(i,j),prev=g.behind||a,next=g.lookAhead||b
 // Blend the final fifth of one segment with the first fifth of the next.
 const h=.2,corner=t<h?prev:t>1-h?next:0
 let x=a%W+.5+i*t,y=Math.floor(a/W)+.5+j*t,heading=yaw
 if(corner){
  const entering=t<h,base=entering?a:b
  if(corner!==base){
   const u=entering?(t+h)/(2*h):(t-1+h)/(2*h)
   const dx=(corner%W-base%W)*(entering?-1:1)
   const dy=(Math.floor(corner/W)-Math.floor(base/W))*(entering?-1:1)
   const k=h*(entering?(1-u)**2:u*u)*(entering?-1:1)
   x+=k*(dx-i);y+=k*(dy-j)
   const turn=Math.atan2(dx,dy)-yaw
   heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(entering?1-u:u)
  }
 }
 return {x,y,yaw:heading,
  phase:((g.steps||0)+t)*Math.PI*2}
}
function release(){
 // Measure separation along walkable corridors, even if the player doubled back.
 const dist=new Map([[g.p,0]]),queue=[g.p]
 for(const p of queue){
  if(dist.get(p)>=24)continue
  for(const q of neighbors(p))if(map[q]&&!dist.has(q)){
   dist.set(q,dist.get(p)+1);queue.push(q)
  }
 }
 const behind=g.trail.slice().reverse().find(p=>dist.get(p)===24)
 g.monster=behind??queue.reverse().find(p=>p!==end)
 g.next=hunt();enemyDelay=CHASE
 save()
}
function hunt(){
 let queue=[g.p],prev={[g.p]:0}
 for(let i=0;i<queue.length;i++){let p=queue[i];if(p===g.monster){g.lookAhead=prev[prev[p]]||prev[p];return prev[p]}for(let q of neighbors(p))if(map[q]&&prev[q]===undefined){prev[q]=p;queue.push(q)}}
}
function update(dt){
 let old=Math.ceil(g.time);g.time=Math.max(0,g.time-dt);delay-=dt
 const released=g.time===0&&!g.monster
 if(released)release()
 if(delay<=0&&queued>=0){steer(queued);queued=-1}
 if(dir>=0&&delay<=0){
 let step=data.top?dir:(g.face+dir)%4,q=neighbors(g.p)[step]
 if(!data.top&&dir%2){
  let turn=dir===1?1:-1
  g.face=(g.face+turn+4)%4
  motion={turn,from:g.p};delay=TURN;steer(-1);save()
 }else if(map[q]){motion={turn:0,from:g.p};g.p=q
  if(signs[q]?.kind===-1){
   if(!g.tried.includes(q))g.tried.push(q)
   noticeUntil=performance.now()+1450
  }
  g.trail.push(q);if(g.trail.length>800)g.trail.shift();delay=WALK;save()}}
 if(g.monster===g.p)return finish(false)
 if(g.p===end)return finish(true)
 if(g.monster&&!released&&(enemyDelay-=dt)<=0){
  g.behind=g.monster;g.steps=(g.steps||0)+1;g.monster=g.next
  if(g.monster===g.p)return finish(false)
  enemyDelay+=CHASE;g.next=hunt();save()
 }
 if(old!==Math.ceil(g.time)){save();tension()}
}
function steer(i){dir=i;[...pad.children].forEach((e,j)=>e.classList.toggle('on',i===j))}
function push(i){if(!active)return;if(delay>0){if(!data.top&&i%2)queued=i;else steer(i);return}steer(i);update(0)}
;[...pad.children].forEach((el,i)=>el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);push(i)})
let origin
world.onpointerdown=e=>{world.setPointerCapture(e.pointerId);origin=[e.clientX,e.clientY]}
world.onpointermove=e=>{if(!origin)return;let x=e.clientX-origin[0],y=e.clientY-origin[1];if(Math.hypot(x,y)<32)return;let i=Math.abs(x)>Math.abs(y)?x>0?3:1:y>0?2:0;if(i!==dir)push(i);if(!data.top&&i%2){origin=null;return}origin=[e.clientX,e.clientY]}
window.onpointerup=window.onpointercancel=()=>{origin=null;steer(-1)}
window.onkeydown=e=>{if(e.repeat)return;if(e.key==='Escape')return active?stop():mode==='pause'&&resume();let i=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].indexOf(e.key);if(i>=0)push(i)}
window.onkeyup=()=>steer(-1)
const boy=[
'.....kkkkkk.....',
'...kkttttttkk...',
'..kttttttttttk..',
'.ktttttcccccck..',
'kcccccckkkkkkk..',
'.kkkkkkhhsssskk.',
'..khhhsssksskpk.',
'..ksshssskssksk.',
'...khhsssssssk..',
'..krrrooooookk..',
'.krrrkodddodok..',
'.krrrkoydddyok..',
'..krkssddddssk..',
'...kkkddkkddk...',
'...khhhk.khhhk..',
'...kkkkk.kkkkk..']
const monster=[
'..g..gg..g..g...',
'.glggllgglgglg..',
'ggllllllgllllgg.',
'.gllkkkllkkkllgg',
'gllkwwwkkwwwklg.',
'.glkwkkwwkkwklgg',
'gglkwkkwwkkwklg.',
'.gllwwwllwwwllgg',
'ggkllllllllllkg.',
'.gkwwkkkkkkwwkg.',
'ggkkwkwwwwkwkkgg',
'.ggkkkkrrkkkkgg.',
'gggkwwrrrrwwkggg',
'.gggkkwwwwkkggg.',
'..ggggkkkkgggg..',
'...g.gggggg.g...']
function sprite(c,rows,x,y,size){
 const colors={k:'#211209',g:'#489215',l:'#a5df20',w:'#fffde6',r:'#d32d1d',h:'#743618',t:'#21d4cc',c:'#007885',s:'#ffb06b',o:'#ff7421',d:'#194976',y:'#ffdf4a'}
 c.save();c.translate(x,y);c.scale(size/16,size/16)
 rows.forEach((row,j)=>[...row].forEach((a,i)=>{if(colors[a]){c.fillStyle=colors[a];c.fillRect(i,j,1.04,1.04)}}));c.restore()
}
function resize(){for(let c of [world,fx]){c.width=Math.round(window.visualViewport?.width||innerWidth);c.height=Math.round(window.visualViewport?.height||innerHeight)}if(g)draw()}
window.visualViewport?.addEventListener("resize",resize)
window.addEventListener?.("orientationchange",()=>{steer(-1);origin=null;setTimeout(resize,300)})
window.onresize=resize
const palettes=[
 ['ffcb3e','c78e32'],['79c8ef','708ea6'],['e97963','a65939'],['85cda5','57857c'],
 ['bb96ef','846aa5'],['ffa55e','aa7044'],['66d7d1','57928d'],['ed91bd','9b5b79'],
 ['abc66d','77754a'],['8498e6','59678e'],['e5d6b7','a69781'],['cf637b','855967'],
 ['62b4a0','486e63'],['c8a179','906342'],['86a8b7','667785'],['e6b24e','ad7737'],
 ['ac79c6','725875'],['aad8d9','71939b'],['cd7552','8c5141'],['bd4148','7d353f']
]
let decor
function decorate(n){
 if(decor?.n===n)return
 const rgb=hex=>hex.match(/../g).map(x=>parseInt(x,16))
 const [wall,base]=palettes[n-1].map(rgb)
 const tile=document.createElement('canvas');tile.width=tile.height=128
 const c=tile.getContext('2d'),img=c.createImageData(128,128),pix=img.data
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const a=x%32,b=y%32,u=x%64,v=y%64,m=Math.abs(a-16),l=Math.abs(b-16)
  const grain=(Math.imul(x*233^y*71^x*y,2654435761)>>>28)
  let k=.85+grain*.012
  switch(n){
   case 2:k*=a<2||b<2? .45:((x^y)&32)? .72:1.26;break
   case 3:k*=b<3||(x+(y&32))%64<3?1.45:.93;break
   case 4:k*=u<3||v<3? .45:1+.16*Math.sin(x*.17+Math.sin(y*.19));break
   case 5:k*=m+l<12?1.27:m+l<15? .54:.91;break
   case 6:k*=b<2||x<2? .42:1+.13*Math.cos(y*1.57+Math.sin(x*.098));break
   case 7:k*=x%16<2||y%16<2?1.4:.75+.11*((x>>4 ^ y>>4)%5);break
   case 8:k*=(y+Math.abs(u-32))%32<13? .65:1.18;break
   case 9:k*=((x^y)&32?a:b)%8<2? .56:1.12;break
   case 10:k*=m*m+l*l<48? .32:a<2||b<2?1.23:.97;break
   case 11:k*=Math.cos((x+y)*Math.PI/32+Math.sin(x*Math.PI/16))>.9? .61:1.13;break
   case 12:k*=Math.min(m,l)<3? .5:Math.max(m,l)>13?1.18:.92;break
   case 13:k*=Math.abs(Math.hypot(u-32,v-32)-22)<4?1.47:.86;break
   case 14:k*=((x+y)%64<3||(x-y+128)%64<3)? .41:1+.12*Math.sin((x-y)*.7854);break
   case 15:k*=u<3||v<3? .46:Math.hypot(Math.abs(u-32)-24,Math.abs(v-32)-24)<4?1.55:.91;break
   case 16:k*=a<3||b<3? .48:Math.abs(m-l)<3?1.26:.9;break
   case 17:k*=Math.max(m,l)%8<3? .65:1.25;break
   case 18:k*=Math.abs(b-16-9*Math.sin(x*Math.PI/32))<4? .61:1.1;break
   case 19:k*=((y+(x&32))%64<4||a<3)? .46:1+.17*Math.sin((x+y)*.3927);break
   case 20:k*=u<4||v<4? .26:Math.abs(u-32)+Math.abs(v-32)<14?1.8:1;break
  }
  const i=(128*y+x)*4
  for(let j=0;j<3;j++)pix[i+j]=base[j]*k
  pix[i+3]=255
 }
 c.putImageData(img,0,0)
 const tint=k=>'rgb('+wall.map(v=>Math.round(v*k)).join(',')+')'
 decor={n,tile,pix,wall,bright:tint(1.16),solid:tint(1),dark:tint(.68),edge:tint(.4)}
}

function draw(){
 decorate(g.n);if(!decor.pools)puddles();pictures();lighting()
 const w=world.width,h=world.height,s=Math.round(Math.max(38,Math.min(w/10,h/10,84))),cx=Math.floor(w/2),cy=Math.floor(h*(h>540?.44:.5)),px=g.p%W,py=Math.floor(g.p/W)
 let time=Math.ceil(g.time),label='<span>Nível '+g.n+'<small>'+difficulties[data.difficulty]+' ▾</small></span><b>'+(g.monster?'Foge!':String(Math.floor(time/60)).padStart(2,'0')+':'+String(time%60).padStart(2,'0'))+'</b>'
 if(hud.innerHTML!==label)hud.innerHTML=label
 hud.lastChild.style.color=time<30?'#ff7850':'#ffda46'
 if(!data.top)return corridor(w,h)
 $('scene').hidden=true
 function box(x,y,a,b,color){ctx.fillStyle=color;ctx.fillRect(x,y,a,b)}
 box(0,0,w,h,decor.edge)
 let seen=new Set(g.trail)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 let x=cx+(i-px)*s-Math.floor(s/2),y=cy+(j-py)*s-Math.floor(s/2),p=j*W+i
 if(x<-s||y<-s||x>w||y>h)continue
 ctx.save();ctx.translate(x,y);ctx.scale(s/32,s/32)
 if(!map[p]){
 let edge=!j||map[p-W],front=j===H-1||map[p+W]
 box(0,0,32,32,decor.bright)
 for(let a=0;a<32;a+=8)for(let b=0;b<32;b+=12){
 box(a+3,b,2,7,decor.solid);box(a+1,b+2,6,3,decor.solid);box(a+3,b+2,2,3,decor.solid)}
 if(edge){box(0,0,32,2,decor.bright);box(0,2,32,1,decor.dark)}
 if(!i||map[p-1])box(0,0,2,32,decor.edge)
 if(i===W-1||map[p+1])box(30,0,2,32,decor.edge)
 if(front){box(0,21,32,11,decor.dark);box(0,21,32,2,decor.bright);box(0,29,32,3,decor.edge);for(let a=3;a<32;a+=8)box(a,23,2,6,decor.dark)}
 }else{
 ctx.drawImage(wet[p]?decor.pools[wet[p]].tile:decor.tile,0,0,32,32)
 const art=signs[p]
 if(art?.kind>0&&portraits){
  const off=art.wall-p
  ctx.drawImage(portraits[art.kind-1].tile,off===-1?-12:off===1?24:6,off===-W?-12:off===W?24:6,20,20)
 }
 if(dim[p]<1)box(0,0,32,32,'rgba(0,0,0,'+(1-dim[p])+')')
 if(!map[p-W])box(0,0,32,5,'#00000044')
 if(!map[p-1])box(0,0,3,32,'#00000033')
 if(seen.has(p))box(14,14,4,4,'#ffe690')
 if(p===end||art?.kind===-1){box(4,0,24,32,'#183412');box(7,2,18,28,'#56dc52');box(10,6,12,22,'#157342');box(18,16,3,3,'#fff5b0');box(6,0,20,4,'#edffad');if(g.tried.includes(p))box(4,12,24,5,'#ff4326')}
 }
 ctx.restore()
 }
 const hunter=pursuit()
 if(hunter)creature(ctx,cx+(hunter.x-px-1)*s,cy+(hunter.y-py-1)*s,s)
 let grad=ctx.createRadialGradient(cx,cy,s*1.8,cx,cy,Math.max(w,h)*.63)
 grad.addColorStop(0,'#00000000');grad.addColorStop(1,g.monster?'#770000e6':'#170b00ec');box(0,0,w,h,grad)
 sprite(ctx,boy,cx-s*.5,cy-s*.57+(dir>=0&&delay>.08?-2:0),s);miniMap(w,h,-Math.PI/2)
}
let motion,frame,depth
const surface=document.createElement('canvas'),paint=surface.getContext('2d')
function dripPhase(p,now){
 return (now+p*.731)%(1.9+(p%7)*.21)
}
function corridor(width,height){
 const now=performance.now()/1000
 const plaster=portraits?.[42].pix,vent=portraits?.[43].pix
 const m=pursuit()
 const portion=motion?Math.max(0,delay)/(motion.turn?TURN:WALK):0
 const ease=motion?.turn?portion*portion*(3-2*portion):portion
 const previous=motion?.from??g.p
 const cameraAngle=-(g.face+1-(motion?.turn||0)*ease)*Math.PI/2
 const cameraX=g.p%W+.5+(previous%W-g.p%W)*ease
 const cameraY=Math.floor(g.p/W)+.5+(Math.floor(previous/W)-Math.floor(g.p/W))*ease
 const focal=Math.min(width*.86,Math.max(width*.45,height*.49))
 const horizon=height*(.47+(motion?.turn?0:Math.sin(ease*Math.PI)*.008))
 if(typeof accelerated==='function'&&accelerated(width,height,cameraX,cameraY,cameraAngle,focal,horizon,now,m)){
  finishScene(width,height,cameraAngle);return
 }
 $('scene').hidden=true
 const scale=Math.min(1,570/Math.max(width,height)),w=Math.round(width*scale),h=Math.round(height*scale)
 if(!frame||frame.width!==w||frame.height!==h){
  surface.width=w;surface.height=h;frame=paint.createImageData(w,h);depth=new Float32Array(w)
 }
 const pixels=frame.data,turn=motion?.turn||0,from=motion?.from??g.p
 let t=motion?Math.max(0,delay)/(turn ? TURN : WALK):0
 if(turn)t=t*t*(3-2*t)
 const x=g.p%W+.5+(from%W-g.p%W)*t,y=Math.floor(g.p/W)+.5+(Math.floor(from/W)-Math.floor(g.p/W))*t
 const angle=-(g.face+1-turn*t)*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle)
 const f=Math.min(w*.86,Math.max(w*.45,h*.49)),mid=Math.floor(h*.47+(turn?0:Math.sin(t*Math.PI)*h*.008))
 function ink(i,r,b,c,k){pixels[i]=r*k;pixels[i+1]=b*k;pixels[i+2]=c*k;pixels[i+3]=255}
 // Cast the ceiling and carpet a horizontal scanline at a time.
 for(let j=0;j<h;j++){
  const floor=j>=mid,d=f*(floor ? .43 : .57)/Math.max(.5,Math.abs(j-mid)),shade=1/(1+.08*d*d)
  let u=x+d*(dx+dy*w/(2*f)),v=y+d*(dy-dx*w/(2*f))
  for(let i=0;i<w;i++,u-=dy*d/f,v+=dx*d/f){
   let a=(u*128|0)&127,b=(v*128|0)&127,id=4*(j*w+i),grain=(Math.imul(a*233^b*71^a*b,2654435761)>>>28)
   const cell=Math.floor(v)*W+Math.floor(u),lightingScale=ambient[cell]<1?Math.max(.5,dim[cell]+gradX[cell]*(a-64)+gradY[cell]*(b-64)):dim[cell]||1
   if(floor){
    const idx=(b*128+a)*4,tex=wet[cell]?decor.pools[wet[cell]].pix:decor.pix
    let floorLight=shade*lightingScale
    if(a<10||a>117||b<10||b>117)floorLight*=.94
    ink(id,tex[idx],tex[idx+1],tex[idx+2],floorLight)
    if(wet[cell]===1&&!still){
     const phase=dripPhase(cell,now)-.72
     if(phase>0&&phase<.75){
      const radius=Math.hypot(a-64,b-64)
      if(Math.abs(radius-phase*43)<1.5||Math.abs(radius-phase*43+7)<1)
       ink(id,161,223,248,shade*lightingScale*(1.22-.68*phase))
     }
    }
   }else{
    let light=Math.abs(a-64)<37&&Math.abs(b-64)<29&&(lamps[cell]||(Math.floor(u)+Math.floor(v))%2===0)
    if(wet[cell]===1){
     let r=(a-64)**2+(b-64)**2+grain*35
     ink(id,158,135,90,shade*lightingScale*(r<620?.31:r<1570?.63:1.14))
    }else if(vent&&scenery[cell]===1){
     const off=(b*512+a*2)*4
     ink(id,vent[off],vent[off+1],vent[off+2],shade*lightingScale)
    }else if(light){
     const border=Math.abs(a-64)>32||Math.abs(b-64)>24
     const slat=Math.abs(b-64)<3
     ink(id,255,255,224,Math.min(1.1,shade*2.7)*lightingScale**2*(border?.37:slat?.74:1))
    }
    else ink(id,218,191,126,lightingScale*shade*((a<3||b<3)?.38:.8+grain*.01))
   }
  }
 }
 for(let i=0;i<w;i++){
  const slope=(i-w/2)/f,rx=dx-dy*slope,ry=dy+dx*slope,sx=rx<0?-1:1,sy=ry<0?-1:1
  let mx=Math.floor(x),my=Math.floor(y),ax=Math.abs(1/rx),ay=Math.abs(1/ry)
  let tx=(sx<0?x-mx:mx+1-x)*ax,ty=(sy<0?y-my:my+1-y)*ay,d,side,prev
  do{
   prev=my*W+mx
   if(tx<ty){side=0;mx+=sx;d=tx;tx+=ax}else{side=1;my+=sy;d=ty;ty+=ay}
  }while(map[my*W+mx])
  depth[i]=d
  const edge=side?x+d*rx:y+d*ry,u=edge-Math.floor(edge),size=f/d,top=mid-.57*size
  const hit=my*W+mx,art=signs[prev],mounted=art?.wall===hit,web=webs[prev],fake=mounted&&art.kind===-1
  const portrait=mounted&&art.kind>0&&portraits&&portraits[art.kind-1]
  const kind=art?.kind||0,tag=kind>=33&&kind<=36,wide=kind>=37&&kind<=40
  const closePoster=kind>16&&kind<=32&&width>height&&!map[2*prev-hit]
  const sizeX=closePoster ? .28:wide?.9:tag||kind===42?.8:kind===41?.4:kind>16?.5:.58
  const sizeY=closePoster ? .32:wide?.68:kind===41?.5:kind===42?.78:.6
  const local=(u-.5)/sizeX+.5
  const col=Math.floor((side?sy>0:sx<0)?(1-local)*255:local*255)
  const textureX=((u*255|0)+prev*43)&255
  const torn=fake&&g.tried.includes(prev),silkX=web?.wall===hit?Math.floor((web.flip?1-u:u)*320):-1
  const wallLight=Math.max(.5,dim[prev]+(u-.5)*128*(side?gradX[prev]:gradY[prev]))
  const shade=wallLight*(side ? .87 : 1.04)/(1+.058*d*d),door=(prev===end||fake)&&u>.19&&u<.81
  for(let j=Math.max(0,Math.floor(top));j<Math.min(h,top+size);j++){
   const v=(j-top)/size,id=(j*w+i)*4
   const row=(v-(closePoster ? .60:.46))/sizeY+.5
   const artHere=portrait&&local>=0&&local<1&&row>=0&&row<1
   const offset=(((row*256)|0)*256+col)*4
   if(artHere&&!tag&&kind!==42){
    const pic=portrait.pix
    ink(id,pic[offset],pic[offset+1],pic[offset+2],wide?Math.max(.56,shade*1.25):shade*1.18)
   }else if(door&&v>.12){
    if(torn&&Math.abs(Math.abs(u-.5)-Math.abs(v-.58)*.7)<.045){ink(id,240,40,18,shade);continue}
    let rim=u<.23||u>.77||v<.16,handle=(u-.69)**2+(v-.58)**2<.00075
    if(handle)ink(id,255,238,93,1)
    else if(rim)ink(id,16,56,30,shade)
    else if(v<.25&&u>.32&&u<.68)ink(id,173,255,159,1)
    else ink(id,32,211,89,Math.max(.48,shade)*(u<.28||u>.72||v>.94?.72:1))
   }else if(v>.925||v<.035)ink(id,decor.wall[0]*.4,decor.wall[1]*.35,decor.wall[2]*.32,shade*(v<.94&&v>.92?1.52:1))
   else{
    let a=Math.abs((u*7)%1-.5),b=Math.abs((v*5)%1-.5),r=a+b
    let pattern=Math.abs(r-.5)<.055||r<.13||(a<.065&&b<.3)||(b<.06&&a<.22)
    let k=shade*(.84+.19*Math.sin(v*Math.PI))*(pattern?.76:1)*(.97+((u*512|0)^(v*512|0))%7*.009)
    if(plaster){
     const age=plaster[((v*255|0)*256+textureX)*4]/255
     k*=.19+age*.91
    }
    if(v>.86)k*=1-(v-.86)*4
    if(scenery[prev]===2&&v<.116)k*=v<.065?.46:v<.082?1.26:.7
    if(scenery[prev]===3&&v>.69&&v<.72)k*=v<.70?1.25:.48
    ink(id,decor.wall[0],decor.wall[1],decor.wall[2],k)
    if(artHere&&(tag||kind===42)){
     const pic=portrait.pix,alpha=Math.min(1,(249-Math.min(pic[offset],pic[offset+1],pic[offset+2]))/(tag?60:135))
     if(alpha>0)for(let c=0;c<3;c++)pixels[id+c]=pixels[id+c]*(1-alpha)+pic[offset+c]*alpha*shade
    }
   }
   if(silkX>=0&&silkX<128&&v>=0&&v<.4){
    const wi=Math.floor(v*320)*128+silkX,coverage=silk[wi]/255
    if(silk[wi-258])for(let c=0;c<3;c++)pixels[id+c]*=.42
    if(coverage)for(let c=0;c<3;c++)pixels[id+c]=pixels[id+c]*(1-coverage)+coverage*255*Math.sqrt(shade)
   }
  }
 }
 // Drops accelerate from the ceiling to the puddle. Test each column against the nearest wall.
 if(!still)for(const p of leaks){
  const phase=dripPhase(p,now)
  if(phase>.72)continue
  const a=p%W+.5-x,b=Math.floor(p/W)+.5-y,z=a*dx+b*dy
  if(z<.22||z>6)continue
  const px=Math.round(w/2+f*(b*dx-a*dy)/z),py=Math.round(mid+f*((phase/.72)**2-.57)/z)
  const radius=Math.max(1,Math.min(4,Math.round(.011*f/z))),len=Math.max(3,Math.round((.025+.05*phase)*f/z))
  for(let i=Math.max(0,px-radius);i<=Math.min(w-1,px+radius);i++){
   if(depth[i]<z)continue
   for(let j=Math.max(0,py-len);j<=Math.min(h-1,py);j++){
    const t=(py-j)/len
    if(Math.abs(i-px)>radius*(1-t*t))continue
    ink(4*(j*w+i),162,224,255,i===px?1.45:i<px?.91:.48)
   }
  }
 }
 paint.putImageData(frame,0,0)
 ctx.imageSmoothingEnabled=false;ctx.drawImage(surface,0,0,width,height)
 const sx=width/w,sy=height/h
 if(g.monster){
  let a=m.x-x,b=m.y-y,z=a*dx+b*dy
  if(z>.05){
   let size=.87*f/z,left=w/2+f*(b*dx-a*dy)/z-size/2
   ctx.save();ctx.beginPath()
   for(let i=Math.max(0,Math.floor(left));i<Math.min(w,left+size);i++)if(depth[i]>z)ctx.rect(i*sx,0,sx+1,height)
   ctx.clip();creature(ctx,left*sx,(mid-size*(.5+.014*Math.sin(m.phase*2)))*sy,size*sx);ctx.restore()
  }
 }
 finishScene(width,height,angle)
}
function finishScene(width,height,angle){
 let shade=ctx.createRadialGradient(width/2,height*.47,width*.12,width/2,height*.47,Math.hypot(width,height)*.58)
 shade.addColorStop(0,'#00000000');shade.addColorStop(1,g.monster?'#9c0700dc':'#190a00c9')
 ctx.fillStyle=shade;ctx.fillRect(0,0,width,height)
 miniMap(width,height,angle)
}
function miniMap(width,height,angle){
 const wide=width>height,limit=Math.min(286,width*(wide ? .31 : .46),height*(wide ? .49 : .34))
 const unit=limit/Math.max(W,H),mw=Math.round(unit*W),mh=Math.round(unit*H)
 const x=wide?Math.max(24,width*.065,(pause.offsetLeft||0)+6):width-mw-16,y=wide?Math.min(84,height-mh-26):Math.max(84,Math.min(126,height*.15))
 const seen=new Set(g.trail)
 ctx.save();ctx.translate(Math.round(x),Math.round(y))
 ctx.fillStyle='#160c05ed';ctx.fillRect(-4,-4,mw+8,mh+8)
 ctx.strokeStyle='#ffdc6bbb';ctx.lineWidth=2;ctx.strokeRect(-4,-4,mw+8,mh+8)
 for(let p=0;p<map.length;p++)if(map[p]){
  const i=p%W,j=Math.floor(p/W)
  ctx.fillStyle=seen.has(p)?'#ae8040':'#ffe19b'
  ctx.fillRect(Math.round(i*unit),Math.round(j*unit),Math.round((i+1)*unit)-Math.round(i*unit),Math.round((j+1)*unit)-Math.round(j*unit))
 }
 const X=p=>(p%W+.5)*unit,Y=p=>(Math.floor(p/W)+.5)*unit
 const r=Math.max(4,unit*.54)
 ctx.fillStyle='#42ff75';ctx.fillRect(X(end)-r,Y(end)-r,2*r,2*r)
 ctx.strokeStyle='#00521f';ctx.strokeRect(X(end)-r,Y(end)-r,2*r,2*r)
 if(g.monster){
  const m=pursuit(),mx=m.x*unit,my=m.y*unit
  ctx.beginPath();ctx.arc(mx,my,r+4+2*Math.sin(performance.now()/135),0,2*Math.PI)
  ctx.fillStyle='#ff281c88';ctx.fill()
  ctx.beginPath();ctx.arc(mx,my,r+1,0,2*Math.PI);ctx.fillStyle='#ff2415';ctx.fill()
  ctx.strokeStyle='#fff4c9';ctx.lineWidth=1.5;ctx.stroke()
 }
 const s=Math.max(6,unit*.86)
 ctx.translate(X(g.p),Y(g.p));ctx.rotate(angle);ctx.beginPath();ctx.moveTo(s,0);ctx.lineTo(-s*.65,-s*.64);ctx.lineTo(-s*.65,s*.64);ctx.closePath()
 ctx.strokeStyle='#10231e';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#38fff2';ctx.fill();ctx.restore()
}

function tick(t){
 let dt=Math.min(.25,(t-last)/1000);last=t
 if(active){update(Math.max(0,dt));draw();if(active)notice()}
 if(particles.length){fc.clearRect(0,0,fx.width,fx.height)
 particles=particles.filter(a=>{a[1]+=dt*a[2];fc.fillStyle='hsl('+a[3]+' 95% 58%)';fc.fillRect(a[0]*fx.width+Math.sin(t/200+a[3])*18,a[1]*fx.height,8,12*Math.cos(t/100+a[3]));return a[1]<1.1})}
 requestAnimationFrame(tick)
}
resize();speaker();home();requestAnimationFrame(tick)
if('serviceWorker' in navigator){
 let controlled=!!navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(controlled){save();location.reload()}controlled=true})
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})
}
async function checkOffline(){
 try{
 const cache=await caches.open('lab-1.7.0')
 const list=await cache.keys()
 if(list.length===17&&navigator.serviceWorker.controller){
 version.textContent='v1.7.0 · Disponível offline'
 return
 }
 }catch{}
 version.textContent='v1.7.0 · Sem cópia offline'
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.ready.then(checkOffline)
 navigator.serviceWorker.addEventListener('controllerchange',checkOffline)
}
