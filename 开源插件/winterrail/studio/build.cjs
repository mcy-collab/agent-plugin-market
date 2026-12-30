const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const defaults=JSON.parse(read('default.json'));
const audio='data:audio/mpeg;base64,'+fs.readFileSync(path.join(__dirname,'winter.mp3')).toString('base64');
const shell=read('body.html');
const core="const pageMeta="+JSON.stringify(read('head.html'))+";const layout=" +JSON.stringify(shell)+";\ndocument.body.insertAdjacentHTML('afterbegin',layout);\n"+
 ['scenery','setup','paint','sound','trip','cards','game','actions','journey','boarding','maker','init'].map(f=>read(f+'.js')).join('\n');
new Function("'use strict';"+core);
if(/<\/script/i.test(core))throw Error('Unexpected closing tag');
const render=(data={})=>{
 const cfg={...defaults,music:audio,...data};
 return '<!doctype html><html lang="zh-CN"><head>'+read('head.html')+'<style id="design">'+read('base.css')+read('dawn.css')+'</style></head><body><script id="config" type="application/json">'+JSON.stringify(cfg).replaceAll('<','\\u003c')+'</script><script id="engine">\n\'use strict\';\n'+core+'\n</script></body></html>\n'
}
if(require.main===module)fs.writeFileSync(process.argv[2]||'WinterRail-Studio.html',render());
module.exports={render,defaults}
