const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const root=path.join(__dirname,'..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const check=require('node:assert/strict')
const files=vm.runInNewContext(read('sw.js')+'\nfiles',{self:{}})
check.deepEqual([...files].sort(),['./',...fs.readdirSync(root).filter(f=>f!=='sw.js'&&/\.(html|js|svg|png|webp|mp3|webmanifest)$/.test(f))].sort())
check.equal(JSON.parse(read('manifest.webmanifest')).name,'Labirinto')
const source=read('engine.js')+'\n'+read('game.js')
new vm.Script(source)
const assert=require('assert'),noop=()=>{},localStorage={},navigator={},innerWidth=390,innerHeight=844,window={},requestAnimationFrame=noop
let dummy=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop})
dummy.createImageData=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)});const document={createElement:()=>({getContext:()=>dummy}),getElementById:()=>({getContext:()=>dummy,style:{},lastChild:{style:{}},children:Array.from({length:4},()=>({classList:{toggle:noop}}))}),addEventListener:noop}
eval(source+`
assert.equal(data.difficulty,0)
assert.equal(roster.length,17)
assert.equal(breeds.length,roster.length)
for(let n=1;n<=20;n++){
 start(n)
 for(let i=0;i<3;i++)assert.equal(levelTime(n,i),(60+5*(n-1))*[1,.8,.6][i])
 const visited=new Set([g.p])
 for(const p of visited)for(const q of neighbors(p))if(map[q])visited.add(q)
 assert(visited.has(end))
 assert(!signs[end])
 g.time=0;update(0)
 let prev=pursuit(),count=0
 while(active&&count++<820){
  update(1/60)
  if(!active)break
  let v=pursuit()
  assert(Math.hypot(v.x-prev.x,v.y-prev.y)<.032)
  assert(Math.abs(Math.sin(v.yaw-prev.yaw))<.125)
  assert(map[Math.floor(v.y)*W+Math.floor(v.x)])
  prev=v
 }
 assert(!active&&count>770&&count<785)
}
console.log("60Hz paths continuous across all levels")
`)
