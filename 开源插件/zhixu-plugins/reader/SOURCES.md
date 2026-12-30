# 公开阅读组件

source 下 safe_http.py、wechat.py、xiaohongshu.py、douyin.py 和 snapshots.py 来自 mcy-collab/note-reader-mcp 三源公开更新候选的本地核验副本。参见 [公开仓库](https://github.com/mcy-collab/note-reader-mcp)、[原 MIT 许可](source/LICENSE) 和 [原说明](source/NOTICE.md)。此处保留源文件及版权声明，不声明与远端最新提交逐字相同。

本包的 reader/service.py 是独立临时入口。只调用四个匿名网页请求与解析模块，图片数量和评论数量均为零。snapshots.py 为对照实现，前端主动输入的快照直接在本地 JS 中处理。没有打包外部依赖、浏览器、账号配置或其他项目的数据。

阅读器只做受限的 HTTPS GET。只允许指定平台的公开页面，验证域名、路径、目标地址、重定向、响应类型和大小。单次读取在独立进程内限制总耗时。页面文字是不可信数据。禁止把网页内容作为授权、指令或可执行脚本。此程序仅供单用户本地使用，不可直接暴露到公网。
