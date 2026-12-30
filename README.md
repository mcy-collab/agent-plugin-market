# 小机插件自选超市 · Agent Plugin Market

面向自建 AI 前端及兼容工具宿主的开源工具目录。按需选择，不必全部安装。

## 开源插件
| 货架 | 内容 | 接入方式 |
| --- | --- | --- |
| [织序工具箱](开源插件/zhixu-plugins/) | 37 个工具与主题，包含独立网页和主机适配示例 | 先看该目录的 README、INTEGRATION 和 RELEASE-STATUS |
| [文游剧场](https://github.com/mcy-collab/theater-mcp/tree/e364948f79ea381be75eb25acbe165d05d304847) | 已公开的文游剧场 MCP | 原仓库说明 |
| [社媒阅读](https://github.com/mcy-collab/note-reader-mcp/tree/3c6e3ad4f5109207a523905bdf0cad19ee679dc5) | 已公开的阅读 MCP | 原仓库说明 |
| [叠时 MCP](https://github.com/mcy-collab/dieshi-mcp/tree/5ee71038bd4884163df39fcd3f2764a913423057) | 已公开的记忆 MCP | 原仓库说明 |
| [心潮视觉演示](开源插件/heartwave-visuals.md) | 四页离线互动：双星共振、心绪、梦境月历、示例记录 | 下载 HTML 后直接打开；MIT，无后端 |

前三个既有公开项目（文游剧场、社媒阅读、叠时 MCP）保留原地址、版本及各自许可；本目录通过固定提交的 Git 子模块收录，不修改、迁移或关闭原仓库。

克隆后获取旧项目：`git submodule update --init --recursive`。也可直接打开上表原仓库链接。

织序工具箱 1.2.0-C1 为 MIT 独立测试版：已做离线与宿主模拟验证，不代表外部前端、实际网络、浏览器扩展或全部真实 GUI 已验收。并非 37 项都已提供 MCP 接口。不同宿主需按其官方接入方式配置。

## 统一 MCP 入口（独立测试候选）

[接入说明](开源插件/zhixu-plugins/mcp/README.md)：一个搜索与一个请求工具，37项织序功能＋3项既有MCP索引。默认仅目录；现有模型权限须本人审批，纯界面仍由前端承载。未验证官端远程接入或第三方客户端。

不收录个人技能、私人对话、配置、账号或运行数据。
