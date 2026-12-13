# BP 子应用接入与迁移自检清单

> 按[发布总纲](../standards/subapp-bp-release-pipeline-standard.md)、[接入手册](../standards/subapp-onboarding-guide.md)与[统一认证手册](../standards/mom-oidc-containerized-delivery-guide.md)执行。首次接入或迁移在编码前填写 Phase 0，验收时补同一份记录。日常改动复用未变化的契约，按实际影响核对。

## Phase 0 · 对照当前实现

| 项目 | 对照依据 | 本应用现状与差异 |
|---|---|---|
| 身份 | SYS 是统一签发方。BP 为业务槽客户端，授权码 + PKCE。独立登录门户另行注册。 | |
| 路由 | 核对 `AppName`、前端目录、路由 base、网关 API 路径与每个菜单 `Path`。按实际部署方式选择路由器。 | |
| 菜单 | 路由源、生成器、清单 API、服务间来源白名单、组织和用户授权。详见[菜单发布说明](../standards/subapp-menu-manifest-publish.md)。 | |
| 宿主 | BP `SubAppHostPool` 只登记当前组织在线应用与授权菜单的交集。双方精确校验消息窗口与来源。 | |
| 桥接 | MDM `bpSubAppBridge` 与 `embeddedAuthContext` 在内存应用上下文。核对真实构建模式和兼容开关。 | |
| 业务 API | 按目标 SYS 的 HTTPS Discovery/JWKS 校验签名、issuer、有效期、`typ=at+jwt`、`aud=business-portal`。不配置共享签名密钥。 | |
| 业务权限 | scope 含 `sys.api`，`portal=business`、`BusinessPortalAccess=true`、非空 `PlantCode`。保留角色、授权码、操作权限和组织数据边界。 | |
| 交付 | 本次提交、实际容器与网关、消费者、验收账号和回退版本。未容器化的存量站点另核对来源及跨域访问。 | |

## 菜单和真实业务链

- [ ] 清单变化时，从 SYS 访问 `MenuApiUrl`，确认响应顶层为 `AppName` 和非空 `Menus`。业务接口仍需认证。
- [ ] 扫描只生成预览。确认差异与组织后，按状态用同一 `ScanId`、`ContentHash` 发布或重新发布，核对正式菜单、上线状态与实际账号授权。
- [ ] 部署态以专用最小权限业务身份从 `/bp/#/login` 登录。凭据由安全来源注入，无人工账号占用或并发互踢。
- [ ] 当前组织的 `BpApps`、授权菜单、实际 iframe 路径与业务 API 一致。嵌入页面无重复外框，多标签、深链和刷新不串页。
- [ ] 子应用先监听再发 `subapp-ready`，应用 `bp-context-sync` 的 `token`、`plantCode`、`contextVersion` 后，用同步消息的 `requestId` 和同一版本回 `subapp-context-applied`。准备与确认均报告能力列表，首笔业务请求在确认后发出。
- [ ] 子应用不接收授权码、ID Token 或 Refresh Token。Access Token 只在内存中使用，iframe URL、子应用存储、Cookie、日志与验收附件无令牌。
- [ ] 真实菜单点击后 `bp-route-sync` 对应正确页面。列表、编辑、上传下载等受影响请求使用同一上下文。验证业务数据和操作结果，有写入时保存并重新打开回读。

## 反例与会话

- [ ] 未受信窗口、错误来源和过期确认被拒绝。切换组织后旧响应和旧 401 不影响新上下文。
- [ ] 无效凭据被拒绝，已认证但无业务权限或越组织访问被拒绝。区分认证阶段与授权阶段，见接入手册附录 M。
- [ ] 当前 401 只上报 `subapp-auth-error`。BP 判活，同版至多恢复一次上下文，不自动重放业务请求。403 不触发登录循环。
- [ ] Standard 档只有已握手的活动 iframe 报告真实操作 `subapp-user-activity`。轮询不续会话。空闲满四小时或注销后不能用旧凭据恢复。收到 `bp-session-clear` 后清空内存、停止请求。

## 验收范围

- [ ] 首次接入或完整迁移在真实 BP 部署或等效环境逐菜单验收，核对实际数据和后端路径。开发代理、页面外壳、HTTP 200 和静态检查均不能单独证明通过。
- [ ] 常规 CI 跑固定基础用例、变更页和关联消费者。共享认证或路由变更按实际影响扩大范围，失败重跑继承未验影响。
- [ ] 独立核对目标提交、运行版本、部署态验收和远端结果。记录未验项及原因，不以历史兼容模式或其他账号的成功代替。
