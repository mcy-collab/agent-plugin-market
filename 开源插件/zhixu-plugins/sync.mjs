// Host-side only. Trust anchor lives in the local release, never in remote JSON.
import './host.js'
import {readFile,writeFile,rename,unlink,mkdir} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import {join} from 'node:path'
const digest=data=>createHash('sha256').update(data).digest('hex')
const trusted=await readFile(new URL('./catalog.json',import.meta.url))
const official=JSON.parse(trusted)
if(JSON.stringify(official)!==JSON.stringify({schemaVersion:1,catalogId:'zhixu-official',plugins:Zhixu.find()}))throw Error('宿主目录未通过核对')
function endpoint(repository,commit,path){
 if(!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$/.test(repository)||!/^[a-f0-9]{40}$/.test(commit)||/^0+$/.test(commit))throw Error('请由宿主配置固定公开仓库与完整提交号')
 return 'https://raw.githubusercontent.com/'+repository+'/'+commit+'/'+path
}
async function fetchPinned(url,expected,transport){
 const result=await transport(url,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
 if(result.status!==200||result.redirected||result.url&&result.url!==url)throw Error('来源异常')
 let size=0
 const chunks=[]
 for await(const chunk of result.body){
  size+=chunk.length
  if(size>expected.length)throw Error('超出核准长度')
  chunks.push(chunk)
 }
 const bytes=Buffer.concat(chunks)
 if(digest(bytes)!==digest(expected))throw Error('与已审查的宿主版本不符')
 return bytes
}
export function repositoryClient({repository,commit,cache,transport=fetch}){
 const url=endpoint(repository,commit,'catalog.json')
 const target=join(cache,digest(url)+'.json')
 return Object.freeze({
  async refresh(){
   const data=await fetchPinned(url,trusted,transport)
   await mkdir(cache,{recursive:true,mode:0o700})
   const tmp=target+'.'+randomUUID()
   await writeFile(tmp,data,{flag:'wx',mode:0o600})
   try{await rename(tmp,target)}finally{await unlink(tmp).catch(()=>{})}
   return JSON.parse(data)
  },
  async search(query){
   const cached=await readFile(target).catch(()=>null)
   return {source:cached?.equals(trusted)?'verified-cache':'bundled',plugins:Zhixu.find(query)}
  },
  async download(id,version){
   const expected=Buffer.from(Zhixu.bundle(id,version))
   const path='packages/'+id+'-'+JSON.parse(expected).version+'.json'
   return (await fetchPinned(endpoint(repository,commit,path),expected,transport)).toString()
  }
 })
}
