// A dedicated single-owner LOCAL profile. No browser/production data import.
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {connect} from '../adapter.mjs'
const KEY='zhixu.market.local.v1'
function check(x,m){if(!x)throw Error(m)}
export function openProfile(dir,enable=[]){
 check(dir&&path.isAbsolute(dir),'--state-dir 必须是独立的绝对路径')
 const allowed=new Set(globalThis.Zhixu.find('').filter(p=>p.agentCall&& !['zhixu.activity','zhixu.reader'].includes(p.id)).map(p=>p.id))
 for(const id of enable)check(allowed.has(id),'不支持单机 MCP 启用的 ID: '+id)
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const stat=fs.lstatSync(dir)
 check(stat.isDirectory()&&!stat.isSymbolicLink()&&(stat.mode&0o077)===0,'请使用私人目录（0700）')
 const marker=path.join(dir,'market-profile-v1'),state=path.join(dir,'records.json'),lock=path.join(dir,'.lock')
 // Reject unrelated directories instead of touching existing records.
 if(!fs.existsSync(marker)){
  check(fs.readdirSync(dir).length===0,'拒绝复用非空目录，请创建新的 MCP 独立资料目录')
  fs.writeFileSync(marker,'market-profile-v1\n',{flag:'wx',mode:0o600})
 }else{
  const m=fs.lstatSync(marker)
  check(m.isFile()&&!m.isSymbolicLink()&&(m.mode&0o077)===0&&fs.readFileSync(marker,'utf8')==='market-profile-v1\n','独立资料目录标记不符')
  check(fs.readdirSync(dir).every(x=>[path.basename(marker),path.basename(state),'.lock'].includes(x)),'资料目录含未知文件，停止；请人工检查')
 }
 fs.mkdirSync(lock,{mode:0o700}) // exclusive process lock; never remove another process's lock
 let owner
 let closed=false
 function close(){if(closed)return;closed=true;try{owner?.close()}finally{fs.rmdirSync(lock)}}
 try{
  const storage={
   getItem(k){
    check(k===KEY,'未知存储键')
    if(!fs.existsSync(state))return null
    const f=fs.lstatSync(state)
    check(f.isFile()&&!f.isSymbolicLink()&&(f.mode&0o077)===0&&f.size<=10000000,'本地资料文件异常')
    return fs.readFileSync(state,'utf8')
   },
   setItem(k,v){
    check(k===KEY&&Buffer.byteLength(v)<=10000000,'本地资料超过限制')
    const temp=path.join(dir,'.tmp-'+randomUUID())
    try{fs.writeFileSync(temp,v,{flag:'wx',mode:0o600});fs.renameSync(temp,state)}
    finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
   }
  }
  const bound=connect({storage,ownerScope:()=>dir,ownerAuthenticated:()=>!closed,sessionId:()=> 'main'})
  owner=bound.owner
  for(const id of new Set(enable))if(!owner.state().apps[id])owner.install(globalThis.Zhixu.bundle(id),true)
  return {...bound,available:p=>allowed.has(p.id)&&Boolean(owner.state().apps[p.id]),close}
 }catch(e){close();throw e}
}
