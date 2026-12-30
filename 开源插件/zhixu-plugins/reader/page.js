'use strict'
const session=location.hash.slice(1)||sessionStorage.getItem('local-reader')||''
if(session){sessionStorage.setItem('local-reader',session);history.replaceState(null,'','/')}
const root=document.querySelector('#app'),opts=document.querySelector('#opts')
let view
const checks=ZhixuSocial.sites.slice(0,3).map(name=>{
 const row=document.createElement('label'),control=document.createElement('input')
 control.type='checkbox';control.autocomplete='off';control.checked=false
 row.append(control,name);opts.append(row)
 control.onchange=()=>{if(!control.checked)restart()}
 return control
})
async function read(l,signal){
 const control=checks[l.site]
 if(!control.checked){
  if(!confirm('允许本页读取「'+l.platform+'」的公开链接吗？只向该平台发送链接，可随时关闭。'))throw Error('未授权，没有发送链接。')
  control.checked=true
 }
 let result
 try{
  result=await fetch('/read',{method:'POST',headers:{'Content-Type':'application/json','X-Reader-Session':session},credentials:'omit',redirect:'error',cache:'no-store',signal,body:JSON.stringify({site:l.site,url:l.url})})
 }catch{throw Error('本机阅读器已关闭或请求已中断。请重新打开启动器，原输入仍在。')}
 const data=await result.json()
 if(!result.ok||!data.ok)throw Error(data.message||'平台未返回完整内容。')
 if(signal.aborted||!control.checked)throw Error('已关闭授权，本次结果已丢弃。')
 return data
}
function restart(){view?.dispose();view=ZhixuReaderUI.mount(root,{read})}
document.querySelector('#clear').onclick=()=>{for(const c of checks)c.checked=false;restart()}
window.addEventListener('pagehide',()=>{for(const c of checks)c.checked=false;view?.dispose()})
window.addEventListener('pageshow',e=>{if(e.persisted)restart()})
restart()
