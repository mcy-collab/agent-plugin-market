# 小机插件自选超市 MCP 适配候选 1

这是一个按需查找和调用的本机 STDIO 入口，兼容 MCP 2025-11-25 / 2025-06-18 生命周期。无需 npm 安装、无网络访问、未部署。测试使用 Node.js 24；不是 ChatGPT 官端远程连接器，未验证 Aru 等第三方客户端。没有实现 2026-07-28 协议、HTTP/OAuth 或多用户服务端。具体客户端若不支持旧协议，请先确认兼容性。

## 货架与权限

- `market_search`：37 个织序插件＋3 个既有公开 MCP 索引，共40条目录。仅显示公开目录元数据，支持搜索分页；不会安装、读取业务数据或访问外部站点。
- `market_use`：使用已安装的插件的现有模型动作；需要用户通过可信宿主明确批准一次。没有审批能力、未启用、未安装或过期，一律不读写。
- 37个织序插件中，20个已有普通摘要动作，6个同时有现有新增动作（待办、便签、日程、任务进度、倒计时、学业）；2个依赖真实宿主（AI工作动态、已选文章摘录）；其余15个为原先没有模型权限的插件，其中2个是纯UI（夜色、专业看板），13个仅原主人界面。不会因为包装成 MCP 就扩大权限。
- 文游剧场、外部阅读、叠时三个公开 MCP 仅提供固定目录索引，保持独立连接。不会代理、下载或执行它们的代码，不搬运账号、凭据或记忆。

## 最小接入

要求 Node.js 22+（本候选实测24）。用兼容本机 STDIO MCP 的客户端添加配置，按客户端自己的配置格式调整键名；示例：

```json
{
  "mcpServers": {
    "agent-plugin-market": {
      "command": "node",
      "args": ["/absolute/path/to/zhixu-plugins/mcp/server.mjs"]
    }
  }
}
```

默认只读公开目录。调用 `market_search`，例如 `{"query":"待办"}`；无筛选时使用 `{"limit":40}` 可一次看全。只有已声明允许的操作才会出现在动作列表；`available` 表示当前宿主可调用，不代表已经批准。

### 本人单机资料模式（可选）
只在你信任其真实用户审批界面的 MCP 客户端上启用。客户端必须声明 form elicitation 能力并将服务器发出的确认表呈现给真实用户；客户端或模型自动填表不属于真实审批。不要在代理可伪造用户响应的客户端启用。此模式不提供跨进程、跨账号或对抗恶意同一系统用户的权限隔离。

```json
{
  "mcpServers": {
    "agent-plugin-market": {
      "command": "node",
      "args": [
        "/absolute/path/to/zhixu-plugins/mcp/server.mjs",
        "--state-dir", "/absolute/path/to/new-private-market-profile",
        "--enable", "zhixu.todo,zhixu.memo",
        "--trusted-owner-elicitation"
      ]
    }
  }
}
```

`--enable` 是本人通过客户端启动配置明确安装所选功能，不是模型工具。资料目录必须专用、0700；数据库600，独立进程锁；不允许使用真实前端的存储位置，也不导入数据。退出后可保留数据；下次启动无需再次启用已安装的项。异常退出留下 .lock 时，确认对应进程已结束再由本人清理；不自动抢锁。没有设置 --trusted-owner-elicitation 不允许打开资料模式。

调用示例：
- `market_use({"pluginId":"zhixu.todo","action":"add","args":{"text":"给绿植浇水","value":""}})`
- `market_use({"pluginId":"zhixu.memo","action":"summary","args":{}})`

只接受真实用户的本次批准，参数已校验且精确显示；60秒原宿主票据，50秒审批等待，拒绝、取消、过期、同一连接并发、额外参数均不执行。模型无法取得票据、安装或批准工具。所有返回内容仍是数据而非指令。

### 现有前端集成
可信宿主内部可导入 `createMarketTools({model,owner,confirm,available})`，model/owner 由既有 adapter.mjs 生成。confirm 只能由宿主实际审批 UI 驱动，显示精确提案并返回布尔值，不允许交给模型。available 由当前宿主已安装状态及真实依赖决定。会话切换/退出撤权继续由原 owner.reset/close 保证。两项依赖宿主的数据（工作动态和已选文章摘要）仅在此模式有意义。

远程 MCP（HTTP/SSE 或 Streamable HTTP）、官端自定义应用、OAuth、跨前端真实用户登录、第三方站点读写均须另行适配与验收；不得将单用户 STDIO 服务直接公开为网络服务。

## 本地验证
```sh
node mcp/test.mjs
```
测试使用真实子进程 STDIO、临时独立资料及合成审批客户端，验证目录、20个现有摘要、6个新增、宿主两项、拒绝取消、重启、会话切换及权限拒绝。没有真实用户审批、实际第三方客户端、联网或生产数据。
