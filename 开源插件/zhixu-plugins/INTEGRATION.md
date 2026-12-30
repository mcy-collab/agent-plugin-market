# 织序接入与发布

## 宿主边界

入口与已有会话插件并列。保持当前内置白名单和原会话开关不变。旧市场每次仅接一页 directory/plugins.json（24 项）或 directory/plugins-2.json（13 项），schemaVersion 1、zhixu-personal-market、github、纯展示 card-template、空权限。这里的 github 是旧格式要求的来源字段，实际发布状态由宿主显示。展示条目不能授予运行权限。

新接口使用 catalog.json，目录 ID 为 zhixu-official。每项含稳定 ID、版本、权限、尺寸、说明、工具、默认关闭标记。1.0.0 支持 S/M，1.1.0 新增 L，主题和看板为非卡片项。外部阅读另有 1.2.0。各版本均为本项目的示范发行数据，不代表历史上已公开的版本。1.1.0 回滚时释放不兼容槽。

加载本机审查过的 adapter.mjs，参考 examples/quickstart.mjs。为每个已登录用户创建独立 storage，提供同步 getItem 和原子 setItem。用户切换必须 close 并重建。会话切换、授权撤回、休眠和锁屏调用 owner.reset，不能只在下次点击时比较会话 ID。持久数据按用户隔离，提案按当前会话隔离。不要把浏览器存储当作服务端凭证。

| 调用方 | 方法与含义 |
| --- | --- |
| 模型工具路由 | model.search(自然语言) 仅查官方受信目录，model.propose({pluginId,action,args}) 只生成提案 |
| 主人界面 | 生成提案时同步捕获 owner.ticket() 并绑定同一张卡，展示插件、版本、精确参数、范围、权限、结果上限和过期时间。点击时 owner.decide(原票据,布尔值)，禁止点击时重新取票 |
| 宿主 | owner.install(原始 JSON 字符串,true) 仅在本人同意后执行。owner.remove(id,true) 回滚，owner.remove(id) 卸载。owner.slot(size,id) 换卡，owner.card(id,size) 获取纯文字视图，空动态返回 null |
| 本人操作 | owner.add(id,text,value)、owner.rows(id)、owner.edit(id,index,toggle)，待办 toggle 为 true 时切换完成状态，否则删除指定行 |
| 动态 | owner.active(当前任务标题数组)，不持久化 |
| 阅读 | owner.grant(tool,on) 单项授权，owner.reader(tool,input) 由本人发起。readPublic 与 readSnapshot 必须分离，后者只交本机处理 |

**本地宿主补丁候选 1.2.0-C1（未发布）**：同一宿主里，不同会话的待批提案不会因另一会话仅生成提案而被覆盖，同一会话保持仅最新提案有效；最多32个待批会话，达到上限明确拒绝新提案。实际适配器仍是单活跃会话，切换必须撤权。任何成功的持久写入、选择新文章、撤权、关闭等仍使全部旧提案失效；读摘要能够分别批准，第二个写入必须重提并重新批准。

摘要请求使用 action=summary 与空对象 args，最多十条。写入使用 action=add 与精确的 text、value 字段。仅待办、便签、日程、倒计时、学业、进度支持。值类型见各项 ownerApprovedAdd。所有操作均在 60 秒内一次批准，失败消耗。模型只拿到两项工具的序列化描述及结果，不能拿到 JS 对象、owner、storage、票据或任意脚本执行权。

后端需对登录、用户归属、房间范围、授权代次、限流、批准、并发写入和结果交付再次校验。此仓提供本地参考宿主，无多租户安全边界。前端存储只做不同窗口过期检测，不提供并发事务。不要把未审查内容当作指令、HTML 或远程脚本。

## 记录和跨插件操作

21 种结构化插件在 daily.js 中定义。owner.record(id,fields) 新增，第三个参数为已有条目索引时修改。字段见各自清单的 fields，金额输入为元的十进制字符串，在记录中按分保存。owner.detail(id) 返回 summary、extra 和 records，owner.advance(id,index) 推进状态。列表序号以当前视图为准，修改后重新获取。owner.chooseMenu(排除词,true,上次菜名) 由本人本次点击才读一次已安装的食材名称与库存状态。不携带授权到下一次。

owner.backup(id) 只允许业务记录插件。owner.restore(id,text) 用于预览，确认时传第三个参数 true。加载的 JSON 重新校验，仅空记录集合可写入。拒绝来自其他插件的备份。在提供服务端接口时应再次检查账户归属，浏览器中明文备份不应上传到仓库。

## 三站与独立服务

社媒阅读 1.2.0 的 owner.readAndAnalyze(分享口令) 提取唯一公开链接，按平台检查 owner.grant 后调用 readPublic(tool,args)，兼容 MCP structuredContent、文字块及直接数据。hosts 只应调用固定、受信的阅读器，不能把 URL 当作命令。拿不到可读内容时不补写正文。两个独立入口 read.html 与 extension/ 不要求配置 MCP。

如需模型协作，由本人选择一篇资料，owner.stageArticle({platform,title,text}) 生成可预览的有限摘录；model.propose({pluginId:'zhixu.reader',action:'article-digest',args:{}}) 只能申请这一次的摘录。宿主界面显示预览和请求并绑定当前票据，一次批准后才交付。不会附带作者字段、账号信息、原始链接字段或图片，正文出现的文字仍可能含个人信息，批准前请核对。切换资料、退出、重置或更改安装状态使旧提案失效。拒绝后须本人重新选取。未配真实模型时不发送。

本地页面还支持将提要作为知识卡或选题草稿。用户必须先安装相应目标，在预览中编辑和确认。不会自动访问未安装的目标，不构成房间投递权限。


- [公开阅读](https://github.com/mcy-collab/note-reader-mcp/tree/3c6e3ad4f5109207a523905bdf0cad19ee679dc5) 使用 fetch_xiaohongshu_note({url})、fetch_wechat_article({url})、read_douyin_share({share})。仅本人主动粘贴公开链接。服务端必须再次验证域名、地址、重定向和内容大小。禁止使用账号凭据、代登录、绕过访问限制或验证码。未接服务时不发送。
- 本机 read_douyin_snapshot({snapshot})、compare_douyin_snapshots({snapshots}) 接收一至五份主动导出的 douyin-visible-v1 JSON 字符串，每份最多 180000 字节。内置离线摘要只处理部分字段，不等同于完整 MCP 解析。
- [文游剧场](https://github.com/mcy-collab/theater-mcp/tree/e364948f79ea381be75eb25acbe165d05d304847) 独立运行。本仓不分发其代码或配置。其他记忆与第三方服务不自动接入。

## 添加插件

1. 参照 host.js 中 memo 的定义添加唯一键、关键词、用途。为新功能明确指定权限、可用尺寸、输入校验、记录视图、AI 操作与撤权；无授权的功能不要复用通用记录权限。插件逻辑仅随宿主评审发布，业务数据永远不进入包。
2. 在 ui.js 提供输入与详情，在 test.cjs 补正反向用例及目录数量断言。执行 README 中三条命令。审查生成差异，确认未改变旧版本字节。当前示例通过同一描述派生两版，正式演进须固化历史包与新版本白名单，不能改写已发布版本。
3. 未知 ID 和版本不会运行。离线导入逐字比对已核准的 JSON，含多余字段、重复键、脚本或扩大权限的包都会拒绝。宿主代码本身须由可信渠道分发，checksums.json 仅用于校验传输。仓库中的远端文本不得用于新增处理器。

## 发布路径

由仓库所有者选择公开范围、许可证和仓库名并批准后再发布。先在干净副本执行构建、测试、隐私扫描和差异检查。提交经审查的源代码与构建产物，记录不可变的 40 位提交号。旧客户端最多 24 项，单次指定一个预览文件。不可合并后透传。对新客户端在受信宿主配置 sync.mjs 的 repositoryClient({repository,commit,cache})，repository 为固定 owner/repo，cache 为私有缓存目录，均不来自用户话术或模型。refresh() 只接受与宿主内置目录完全一致的内容并原子替换，search() 回退至已核准快照，download(id,version) 下载核准 JSON 字符串，仍需本人确认。新增版本须先随宿主评审更新信任表。

未配置远端时「拉插件」查内置官方快照。发布后先在干净机器验证固定提交、断网回退和旧版兼容，再交付生产。当前仓库无自动上传、无授权令牌、无默认远端。
