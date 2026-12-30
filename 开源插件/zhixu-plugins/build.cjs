const fs=require('node:fs'),crypto=require('node:crypto')
require('./host.js')
const plugins=Zhixu.find()
const write=(name,obj)=>fs.writeFileSync(name,JSON.stringify(obj,null,2)+'\n')
fs.mkdirSync('packages',{recursive:true})
let hashes={}
for(const {id} of plugins)for(const version of Zhixu.versions(id)){
 const path='packages/'+id+'-'+version+'.json',body=Zhixu.bundle(id,version)
 fs.writeFileSync(path,body)
 hashes[path]=crypto.createHash('sha256').update(body).digest('hex')
}
write('checksums.json',hashes)
write('catalog.json',{schemaVersion:1,catalogId:'zhixu-official',plugins})
fs.copyFileSync('social.js','extension/social.js')
for(let offset=0;offset<plugins.length;offset+=24){
 const name=offset===0?'plugins':'plugins-'+(1+offset/24)
 write('directory/'+name+'.json',{schemaVersion:1,catalogId:'zhixu-personal-market',source:'github',plugins:plugins.slice(offset,offset+24).map(({id,name,description,version})=>({id,name,description,version,kind:'card-template',permissions:[],preview:'仅预览 · 安装须另行确认 '+description}))})
}
// Standalone page with hash-only CSP. No remote scripts or runtime fetch.
const read=f=>fs.readFileSync(f,'utf8')
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'"
const code=['social.js','social-ui.js','daily.js','host.js','ui.js'].map(read).join('\n;'),css=read('style.css')+'\n'+read('social.css')
const html=read('index.html').replace('<link rel=stylesheet href="style.css"><link rel=stylesheet href="social.css">',()=>'<style>'+css+'</style>')
 .replace('<script src="social.js"></script><script src="social-ui.js"></script><script src="daily.js"></script><script src="host.js"></script><script src="ui.js"></script>',()=>'<script>'+code+'</script>')
 .replace("script-src 'self'; style-src 'self'",'script-src '+hash(code)+'; style-src '+hash(css))
fs.writeFileSync('offline.html',html)
// No-install, no-network entry for people who only want to read text.
const readerCode=read('social.js')+'\n;'+read('social-ui.js')+'\n;ZhixuReaderUI.mount(document.querySelector("#app"))'
const readerCss=css+'\nbody{max-width:900px}h1{font-size:34px}header{padding:18px 0}section.social{margin-top:24px}textarea{font-size:16px}'
const localPage='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src '+hash(readerCode)+'; style-src '+hash(readerCss)+'; base-uri \'none\'; form-action \'none\'"><title>织序 · 一键分析</title><style>'+readerCss+'</style><header><b>织序　/　社媒阅读</b><small>●　离线 · 不上传</small></header><h1>读一篇，看重点。</h1><p>粘贴文字，或下方选一份示例，再点「一键分析」。可把多篇内容加入对比。关页后不保留原文。</p><div id="app"></div><script>'+readerCode+'</script></html>'
fs.writeFileSync('read.html',localPage)
