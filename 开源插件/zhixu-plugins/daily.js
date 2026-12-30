// These handlers ship in the reviewed host, never in catalog downloads.
(function(root){
'use strict'
const pad=n=>String(n).padStart(2,'0')
const day=(d=new Date(Date.now()))=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const now=()=>{const d=new Date(Date.now());return day(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
const datePlus=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)
const span=s=>(Date.parse(s)-Date.parse(day()))/86400000
const due=s=>span(s)<0?'已过 '+(-span(s))+' 天':span(s)===0?'今天':'还有 '+span(s)+' 天'
const price=v=>'¥'+(v/100).toFixed(2)
const sum=(data,fn)=>data.reduce((a,r)=>a+fn(r),0)
const done=n=>n?'✓ ':''
function check(x,msg){if(!x)throw Error(msg)}
const txt=(name,label,max=80,optional=false)=>({name,label,type:'text',max,optional})
const area=(name,label,max=3000)=>({name,label,type:'textarea',max})
const choice=(name,label,values)=>({name,label,type:'select',values})
const num=(name,label,min=1,max=100000,initial=min)=>({name,label,type:'integer',min,max,initial})
const date=(name,label,type='date')=>({name,label,type})
const money=(label='金额（元）',zero=false)=>({name:'amount',label,type:'money',zero})
const sites=['抖音','小红书','微信公众号','哔哩哔哩','微博','微信视频号','快手','知乎','其他']
const zones={'北京':'Asia/Shanghai','东京':'Asia/Tokyo','新加坡':'Asia/Singapore','伦敦':'Europe/London','纽约':'America/New_York','旧金山':'America/Los_Angeles','巴黎':'Europe/Paris','悉尼':'Australia/Sydney','多伦多':'America/Toronto','柏林':'Europe/Berlin','迪拜':'Asia/Dubai','奥克兰':'Pacific/Auckland','协调世界时':'UTC'}
const weekdays=['周一','周二','周三','周四','周五','周六','周日']
const lines=(...parts)=>parts.filter(Boolean).join(' · ')
const total=(rs,name='项')=>rs.length+' '+name
const openSummary=rs=>'待完成 '+rs.filter(r=>!r.done).length+' / '+rs.length
function recurring(r){
 const d=new Date(day()+'T00:00Z'),start=new Date(r.date+'T00:00Z')
 if(r.date>=day())return r.date
 const months=r.period==='每年'?12:1
 const passed=(d.getUTCFullYear()-start.getUTCFullYear())*12+d.getUTCMonth()-start.getUTCMonth()
 function nth(k){
  const year=start.getUTCFullYear(),month=start.getUTCMonth()+months*k
  const last=new Date(Date.UTC(year,month+1,0)).getUTCDate()
  return new Date(Date.UTC(year,month,Math.min(last,start.getUTCDate()))).toISOString().slice(0,10)
 }
 const k=Math.floor(passed/months)
 return nth(k)>=day()?nth(k):nth(k+1)
}
const fees=rs=>sum(rs,r=>r.amount)
const order=k=>(a,b)=>a[k].localeCompare(b[k])
const cycle=(k,states)=>r=>{r[k]=states[(states.indexOf(r[k])+1)%states.length]}
const parcelStates=['待发货','运输中','待取件','已签收']
const contentStates=['灵感','写作中','待发布','已发布']
const tally=r=>r.likes+r.replies+r.saves+r.shares
const toggle={name:r=>r.done?'恢复':'完成',run:r=>{r.done=!r.done}}
const choosePlatform=()=>choice('platform','平台',sites)
const defs={}
function define(key,group,name,description,keywords,fields,view){
 defs[key]={key,group,name,description,keywords,fields,...view}
}
define('pantry','居家','食材库存','按标注日期排序，按份扣减，区分用完与到期。','冰箱 食材 库存 保质期 到期 临期 买了菜',
 [txt('title','食材'),num('qty','数量'),choice('unit','单位',['份','个','盒','袋','瓶','克','千克','包']),date('date','包装标注的到期日')],
 {sort:order('date'), summary:rs=>'有库存 '+rs.filter(r=>r.qty).length+' 种 · 3 天内到期 '+rs.filter(r=>r.qty&&span(r.date)>=0&&span(r.date)<=3).length+' 种',
 line:r=>lines(r.title,r.qty+r.unit,r.date,r.qty?due(r.date):'已用完'),
 action:{name:r=>r.qty?'用掉 1'+r.unit:'已用完',disabled:r=>!r.qty,run:r=>{check(r.qty>0,'库存已为零');r.qty--}}})
define('menu','居家','随机菜单','在自选菜谱中抽一道，也可单次用本机库存筛选。','吃什么 随机菜单 抽菜 晚饭 菜谱 做饭 食谱',
 [txt('title','菜名'),txt('needs','主要食材（用逗号隔开）',200),area('method','做法或备注',1000)],
 {summary:rs=>rs.length?'自选菜谱 '+rs.length+' 道':'内置示例 6 道',line:r=>lines(r.title,r.needs),body:r=>r.method})
define('ledger','账务','家庭记账','以分为单位按月计算收支和分类合计。只手动录入。','家庭记账 收支 花销 账本 开销 账单 财务 支出 收入',
 [txt('title','项目'),choice('type','方向',['支出','收入']),money(),choice('category','分类',['餐饮','出行','居住','购物','学习','娱乐','工作','其他']),date('date','日期')],
 {private:true,sort:(a,b)=>order('date')(b,a),summary:rs=>{
  const month=day().slice(0,7),rows=rs.filter(r=>r.date.startsWith(month)),plus=fees(rows.filter(r=>r.type==='收入')),minus=fees(rows.filter(r=>r.type==='支出'))
  return '本月收入 '+price(plus)+' · 支出 '+price(minus)+' · 结余 '+price(plus-minus)
 },line:r=>lines(r.date,r.category,r.title,r.type+price(r.amount))})
define('parcel','居家','快递取件','按预计日期看包裹，一键切换运输状态。无需快递账号。','快递 包裹 取件 驿站 物流 收货',
 [txt('title','包裹别名'),txt('carrier','快递公司',32,true),txt('tail','运单末四位（选填）',4,true),date('date','预计到达日'),choice('status','状态',parcelStates)],
 {private:true,sort:order('date'),validate:r=>check(!r.tail||/^[0-9A-Za-z]{4}$/.test(r.tail),'只填写末四位，不输入取件码'),
 summary:rs=>'待取件 '+rs.filter(r=>r.status==='待取件').length+' 件 · 未签收 '+rs.filter(r=>r.status!=='已签收').length+' 件',
 line:r=>lines(r.status,r.title,r.carrier,r.tail&&'尾号 '+r.tail,r.date),action:{name:r=>r.status==='已签收'?'重新跟进':'下一状态',run:cycle('status',parcelStates)}})
define('journey','出行','旅行路书','安排各站到达时间、停留时长与预算，识别时间冲突。','旅游 路书 旅行 行程 景点 路线 旅程',
 [txt('title','地点或行程'),date('start','到达时间','datetime-local'),num('mins','停留分钟',1,1440,60),money('预计花费（元）',true),txt('note','备注',200,true)],
 {private:true,sort:order('start'),summary:rs=>{let end=0,count=0;for(const r of rs){const t=Date.parse(r.start);if(t<end)count++;end=Math.max(end,t+r.mins*60000)}return total(rs,'站')+' · 预算 '+price(fees(rs))+' · 时间冲突 '+count+' 处'},
 line:r=>lines(done(r.done)+r.start.replace('T',' '),r.title,r.mins+' 分钟',price(r.amount)),body:r=>r.note,action:toggle})
define('shelf','学习','我的书架','按页码算阅读进度，保留书摘和读后感。','读书 书架 小说 阅读进度 藏书 书签',
 [txt('title','书名'),num('pages','总页数'),num('page','已读页数',0),txt('note','阅读笔记',800,true)],
 {validate:r=>check(r.page<=r.pages,'已读页数不能超过总页数'),summary:rs=>'在读 '+rs.filter(r=>r.page<r.pages).length+' 本 · 读完 '+rs.filter(r=>r.page===r.pages).length+' 本',
 line:r=>lines(r.title,r.page+'/'+r.pages+' 页',Math.floor(r.page/r.pages*100)+'%'),body:r=>r.note,
 action:{name:()=> '读完',disabled:r=>r.page===r.pages,run:r=>{r.page=r.pages}}})
define('pets','居家','宠物照料','安排喂食、梳毛、散步等日常事项，完成后可按天顺延。','宠物 猫咪 狗狗 小狗 喂食 遛狗 铲屎',
 [txt('title','宠物昵称'),txt('task','照料事项'),date('start','下次照料时间','datetime-local'),num('days','重复间隔（天，0 表示单次）',0,365,1)],
 {sort:order('start'),summary:rs=>'今日及以前待办 '+rs.filter(r=>!r.done&&r.start.slice(0,10)<=day()).length+' 项',
 line:r=>lines(done(r.done)+r.title,r.task,r.start.replace('T',' '),r.last&&'上次完成 '+r.last.replace('T',' ')),
 action:{name:r=>r.days?'完成并顺延':toggle.name(r),run:r=>{r.last=now();if(!r.days){toggle.run(r);return}r.start=datePlus(r.start.slice(0,10)<day()?day():r.start.slice(0,10),r.days)+r.start.slice(10)}}})
define('subscription','账务','订阅管家','按原始日期推算下次续费，计算年支出。不会发起扣款。','会员 订阅 自动续费 续订 月费 年费 续费',
 [txt('title','订阅名称'),money('每期金额（元）'),choice('period','周期',['每月','每年']),date('date','首个计费日')],
 {private:true,sort:(a,b)=>recurring(a).localeCompare(recurring(b)),summary:rs=>'启用中的订阅年化合计 '+price(sum(rs.filter(r=>!r.done),r=>r.amount*(r.period==='每年'?1:12))),
 line:r=>lines(r.title,r.period+price(r.amount),r.done?'暂停计算':'预计 '+recurring(r)),
 action:{name:r=>r.done?'恢复计算':'暂停计算',run:toggle.run}})
define('knowledge','学习','知识库','用标题、标签和全文检索卡片，可保留手填来源。','知识库 知识卡 资料 标签 全文检索 学习笔记 摘录 文献',
 [txt('title','条目标题'),txt('tags','标签（逗号隔开）',160,true),area('body','内容',6000),txt('source','来源说明（选填）',300,true)],
 {private:true,summary:rs=>total(rs,'条知识卡'),line:r=>lines(r.title,r.tags),body:r=>r.body+(r.source?'\n来源 · '+r.source:'')})
define('shopping','居家','采购清单','按数量和单价估算购物总额，勾选后显示剩余预算需求。','购物 采购清单 买东西 购物车 超市 买菜清单',
 [txt('title','物品'),num('qty','数量',1,9999),money('预计单价（元）',true)],
 {summary:rs=>'合计 '+price(sum(rs,r=>r.qty*r.amount))+' · 待购 '+price(sum(rs.filter(r=>!r.done),r=>r.qty*r.amount)),
 line:r=>lines(done(r.done)+r.title,'×'+r.qty,price(r.qty*r.amount)),action:{name:r=>r.done?'恢复':'已买',run:toggle.run}})
define('packing','出行','行李清单','按行李类别打包，检查还缺什么。','行李 出门 打包 收纳 出差 旅行清单',
 [txt('title','物品'),choice('category','放在哪里',['随身','背包','行李箱','出门前确认']),num('qty','数量',1,1000)],
 {summary:openSummary,line:r=>lines(done(r.done)+r.title,'×'+r.qty,r.category),action:{name:r=>r.done?'取出':'装好',run:toggle.run}})
define('course','学习','每周课表','按星期和上课时间排序，检查重叠课程。','课表 上课 课程表 每周 课程 校园',
 [txt('title','课程'),choice('weekday','星期',weekdays),date('start','开始','time'),date('end','结束','time'),txt('room','教室',60,true)],
 {validate:r=>check(r.start<r.end,'结束时间须晚于开始时间'),sort:(a,b)=>weekdays.indexOf(a.weekday)-weekdays.indexOf(b.weekday)||order('start')(a,b),
 summary:rs=>{let end='',w='',n=0;for(const r of rs){if(w!==r.weekday){w=r.weekday;end=''}if(r.start<end)n++;if(r.end>end)end=r.end}return '今天 '+rs.filter(r=>r.weekday===weekdays[(new Date(Date.now()).getDay()+6)%7]).length+' 节 · 每周冲突 '+n+' 处'},
 line:r=>lines(r.weekday,r.start+'–'+r.end,r.title,r.room)})
define('grade','学习','成绩试算','按各科得分、满分和权重计算百分制加权均分。','成绩 学分 加权 平均分 考试 分数',
 [txt('title','科目'),num('score','得分',0,10000,80),num('max','满分',1,10000,100),num('weight','权重',1,1000,1)],
 {private:true,validate:r=>check(r.score<=r.max,'得分不能高于满分'),summary:rs=>rs.length?'加权均分 '+(sum(rs,r=>r.score/r.max*r.weight)*100/sum(rs,r=>r.weight)).toFixed(2):'暂无成绩',
 line:r=>lines(r.title,r.score+'/'+r.max,'权重 '+r.weight)})
define('chores','居家','家务轮值','按名单自动轮换下一位，完成后更新下一次日期。','值日 家务 分工 清洁 轮班 打扫',
 [txt('title','家务'),txt('names','轮值别名（逗号隔开）',140),date('date','下次日期'),num('days','间隔天数',1,365,7)],
 {private:true,validate:r=>check(split(r.names).length>0,'请填写至少一个别名'),sort:order('date'),summary:rs=>'到期 '+rs.filter(r=>r.date<=day()).length+' 项',
 line:r=>lines(r.title,r.date,'轮到 '+split(r.names)[r.turn%split(r.names).length]),action:{name:()=> '轮换',run:r=>{r.turn++;r.date=datePlus(r.date,r.days)}}})
define('borrow','居家','借还登记','借出与借入分开记录，标出归还日期。','借出 借入 借还 还书 归还',
 [txt('title','物品'),choice('direction','方向',['借出','借入']),txt('who','对方别名'),date('date','预计归还日期')],
 {private:true,sort:order('date'),summary:rs=>'待归还 '+rs.filter(r=>!r.done).length+' 件 · 已过期 '+rs.filter(r=>!r.done&&r.date<day()).length+' 件',
 line:r=>lines(r.direction,r.title,r.who,r.done?'已归还':r.date+' '+due(r.date)),action:{name:r=>r.done?'恢复':'已归还',run:toggle.run}})
define('warranty','居家','保修台账','记保修截止日期与凭证存放位置，优先显示临期物品。','保修 凭证 维修 电器 质保 过保',
 [txt('title','物品'),date('date','保修截止日'),txt('place','凭证存放位置',180,true)],
 {private:true,sort:order('date'),summary:rs=>'30 天内到期 '+rs.filter(r=>span(r.date)>=0&&span(r.date)<=30).length+' 件',
 line:r=>lines(r.title,r.date,due(r.date)),body:r=>r.place})
define('worldtime','出行','世界时钟','按城市显示当地日期与时间，使用设备自带时区规则。','时差 时区 世界钟 时间 海外 会议时间',
 [txt('title','显示名称'),choice('city','城市',Object.keys(zones))],
 {summary:rs=>total(rs,'个时钟'),line:r=>lines(r.title,new Intl.DateTimeFormat('zh-CN',{timeZone:zones[r.city],month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(Date.now())))})
define('flash','学习','复习卡','问题和答案分开，按掌握情况安排下次复习。','复习 闪卡 背词 单词 记忆卡 错题',
 [txt('title','问题',240),area('answer','答案',1500)],
 {summary:rs=>'今天待复习 '+rs.filter(r=>r.next<=day()).length+' 张',sort:order('next'),
 line:r=>lines(r.title,r.next+' 复习'),body:r=>r.answer,
 action:{name:()=> '记住了',run:r=>{r.next=datePlus(day(),[1,3,7,14,30][Math.min(4,r.turn)]);r.turn++}},
 secondary:{name:()=> '再练',run:r=>{r.turn=0;r.next=day()}}})
define('content','创作','选题排期','从灵感到发布按时间看进度，只做计划，不会代发。','选题 发布排期 创作 小红书运营 抖音运营 内容日历 灵感 自媒体',
 [txt('title','选题'),choosePlatform(),date('start','计划时间','datetime-local'),choice('status','进度',contentStates),{...area('note','目标和素材',600),optional:true}],
 {private:true,sort:order('start'),summary:rs=>'待发布 '+rs.filter(r=>r.status==='待发布').length+' 篇 · 已发布 '+rs.filter(r=>r.status==='已发布').length+' 篇',
 line:r=>lines(r.start.replace('T',' '),r.platform,r.title,r.status),body:r=>r.note,action:{name:r=>r.status==='已发布'?'重新规划':'推进一步',run:cycle('status',contentStates)}})
define('performance','创作','作品复盘','录入作品公开数据，按平台查看互动次数和每百次曝光对应互动。','作品复盘 互动率 数据分析 运营报表 播放量 点赞 收藏',
 [txt('title','作品'),choosePlatform(),num('views','曝光或播放次数',1,1000000000),...['likes','replies','saves','shares'].map((k,i)=>num(k,['赞','评论','收藏','分享'][i]+'（未知请留空）',0,1000000000,'' )).map(x=>({...x,optional:true}))],
 {private:true,summary:rs=>total(rs,'条样本')+' · 互动含赞、评、藏、分享',
 line:r=>lines(r.platform,r.title,r.views+' 次曝光',complete(r)?tally(r)+' 次互动 · 每百次曝光 '+(100*tally(r)/r.views).toFixed(2):'部分互动未知，不计算比率')})
define('script','创作','口播时长','粘贴文稿，按语速与留白估算时长，逐段试算。','文案 口播 脚本 时长 语速 字数 视频 配音',
 [txt('title','脚本名'),area('body','文稿',8000),num('speed','每分钟估算字数',30,800,240),num('pause','额外留白（秒）',0,3600)],
 {private:true,summary:rs=>'估算总时长 '+sum(rs,r=>seconds(r))+' 秒',
 line:r=>lines(r.title,count(r.body)+' 字','约 '+seconds(r)+' 秒'),body:r=>r.body.split(/\n+/).filter(x=>x.trim()).map((p,i)=>'第 '+(i+1)+' 段 · 约 '+Math.ceil(60*count(p)/r.speed)+' 秒\n'+p).join('\n\n')})
const count=t=>Array.from(t.replace(/[\s\p{P}]/gu,'')).length
const seconds=r=>Math.ceil(count(r.body)*60/r.speed)+r.pause
const complete=r=>['likes','replies','saves','shares'].every(k=>Number.isInteger(r[k]))
const split=s=>[...new Set(s.split(/[，,、]+/).map(t=>t.trim()).filter(Boolean))]
const defaults=[
 {title:'番茄炒蛋',needs:'番茄,鸡蛋',method:'家常快炒'},
 {title:'青椒土豆丝',needs:'青椒,土豆',method:'家常快炒'},
 {title:'香菇青菜',needs:'香菇,青菜',method:'清炒'},
 {title:'葱油拌面',needs:'面条,小葱',method:'简易面食'},
 {title:'南瓜小米粥',needs:'小米,南瓜',method:'热粥'},
 {title:'玉米炒豌豆',needs:'玉米,豌豆',method:'家常快炒'}
]
function menu(rows,filter='',pantry=null,previous=''){
 const choices=rows.length?rows:defaults
 const have=pantry&&new Set(pantry.filter(r=>r.qty>0&&r.date>=day()).map(r=>r.title))
 const exclude=split(filter)
 const matches=choices.filter(r=>split(r.needs).length&&(!have||split(r.needs).every(x=>have.has(x)))&&!exclude.some(t=>[r.title,r.needs].some(x=>x.includes(t))))
 check(matches.length,'没有符合条件的菜，请检查名称与库存，或调整排除词。')
 const next=matches.filter(r=>r.title!==previous),pool=next.length?next:matches
 return {...pool[Math.floor(Math.random()*pool.length)],total:matches.length}
}
function record(key,obj,prev={}){
 const d=defs[key],r={}
 check(obj&&Object.getPrototypeOf(obj)===Object.prototype&&Object.keys(obj).every(k=>d.fields.some(f=>f.name===k)),'记录字段不匹配')
 for(const f of d.fields){
  const v=obj[f.name]
  const err='请检查「'+f.label+'」'
  check(typeof v==='string'||typeof v==='number',err)
  const value=String(v).trim()
  if(!value&&f.optional){r[f.name]='';continue}
  check(value.length&&value.length<=(f.max&&['text','textarea'].includes(f.type)?f.max:250)&&!/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value),err)
  switch(f.type){
   case 'money':{
    check(/^\d{1,7}(\.\d{1,2})?$/.test(value),f.label+' 最多七位整数和两位小数')
    const [yuan,fen='']=value.split('.')
    r[f.name]=Number(yuan)*100+Number(fen.padEnd(2,'0'))
    check(f.zero||r[f.name]>0,'金额需大于 0')
    break
   }
   case 'integer':
    check(/^\d+$/.test(value)&&+value>=f.min&&+value<=f.max,err+'，请输入 '+f.min+' 至 '+f.max+' 之间的整数')
    r[f.name]=+value;break
   case 'date':case 'datetime-local':{
    const t=value.slice(0,10)
    check(/^\d{4}-\d\d-\d\d$/.test(t)&&t>='1900-01-01'&&t<='9900-12-31'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().startsWith(t),err)
    if(f.type==='datetime-local')check(/^T([01]\d|2[0-3]):[0-5]\d$/.test(value.slice(10))&&Number.isFinite(Date.parse(value)),err)
    else check(value===t,err)
    r[f.name]=value;break
   }
   case 'time':check(/^([01]\d|2[0-3]):[0-5]\d$/.test(value),err);r[f.name]=value;break
   case 'select':check(f.values.includes(value),err);r[f.name]=value;break
   case 'text':check(!/[\n\r\t]/.test(value),err);r[f.name]=value;break
   case 'textarea':r[f.name]=value;break
   default:throw Error('不支持的字段')
  }
 }
 if(key==='menu')check(split(r.needs).length,'请填写主要食材')
 if(key==='script')check(count(r.body),'请填写实际文稿')
 if(key==='flash'&&prev.title&&prev.title!==r.title)prev={}
 d.validate?.(r)
 return {...r,done:!!prev.done,turn:prev.turn||0,next:prev.next||day(),last:prev.last||''}
}
function input(key,r){
 return Object.fromEntries(defs[key].fields.map(f=>[f.name,f.type==='money'?(r[f.name]/100).toFixed(2):r[f.name]]))
}
function extra(key,rows){
 if(key==='ledger'){
  const hist=new Map()
  for(const r of rows){
   const tag=r.date.slice(0,7)+' · '+r.type+' · '+r.category
   hist.set(tag,(hist.get(tag)||0)+r.amount)
  }
  return [...hist].map(([tag,n])=>tag+' '+price(n))
 }
 if(key==='performance'){
  const results=[]
  for(const site of sites){
   const all=rows.filter(r=>r.platform===site),eligible=all.filter(complete)
   if(!all.length)continue
   const label=site+' · 完整样本 '+eligible.length+'/'+all.length
   results.push(eligible.length?label+' · 每百次曝光 '+(100*sum(eligible,tally)/sum(eligible,r=>r.views)).toFixed(2)+' 次互动':label+' · 缺少数据')
  }
  return results
 }
 return []
}
function sort(key,rs){if(defs[key].sort)rs.sort(defs[key].sort)}
function act(key,r,second=false){
 const action=second?defs[key].secondary:defs[key].action
 check(action&&!action.disabled?.(r),'这个操作不可用')
 action.run(r)
}
function list(key,rs){
 const d=defs[key]
 return rs.map(r=>d.line(r))
}
function detail(key,rs){
 const d=defs[key]
 return {summary:d.summary(rs),extra:extra(key,rs),
  records:rs.map((r,index)=>({index,line:d.line(r),body:d.body?.(r)||'',input:input(key,r),
   action:d.action&&!d.action.disabled?.(r)?d.action.name(r):'',secondary:d.secondary?.name(r)||''}))}
}
const manifests=Object.values(defs).map(d=>({
 id:'zhixu.'+d.key,manifestVersion:1,version:'1.1.0',name:d.name,description:d.description,keywords:d.keywords,
 group:d.group,fields:d.fields,ownerApprovedAdd:null,defaultEnabled:false,
 distribution:{kind:'declarative',containsExecutable:false},permissions:['own.records.readwrite'],
 optionalPermissions:d.key==='menu'?['pantry.names.once']:[],
 privateCard:!!d.private,sizes:['S','M','L'],
 agentCall:d.private?null:{action:'summary',approval:'explicit-owner-one-time',maxResults:10,input:{}}
}))
root.ZhixuDaily=Object.freeze({summary:(k,rs)=>defs[k].summary(rs),manifests,record,input,sort,act,list,detail,menu,day,now})
})(globalThis)
