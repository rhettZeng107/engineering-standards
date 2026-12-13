# 子应用接入业务门户（BP）操作手册

> v2.4 · 2026-12-13 · 适用于 SYS 统一认证下的 BP 嵌入应用。以 MDM 为参考。整体顺序见[发布总纲](subapp-bp-release-pipeline-standard.md)，令牌、会话及部署参数见[统一认证与容器交付手册](mom-oidc-containerized-delivery-guide.md)。

## 0. 接入前提

SYS 负责身份与门户会话。BP 作为 `business-portal-web` 用授权码和 PKCE（S256）取得业务槽令牌，负责选组织、续期与注销。子应用在登记 iframe 内运行，只接收当前业务上下文。管理和审计会话不能用于业务 API。需要独立登录的门户另行登记客户端与回调地址。

本手册按职责列出十步。开发时可以先实现前后端，实际扫描前要能访问同一版本的清单，正式上线前按[发布总纲](subapp-bp-release-pipeline-standard.md)核对部署结果。已有应用沿用有效配置和授权。

## 1. 十步接入清单

### 步骤 1. 登记应用

SYS.3 应用中心登记技术标识 `AppName`、显示名称、门户根、`VirtualPath`、部署目标和 `MenuApiUrl`。技术标识与清单一致，SYS 清单校验忽略大小写，不能据此改变网关路径大小写。存量 `shared_iis`、`external` 是应用中心地址配置值，容器实际部署目标以网关路由和镜像为准。独立来源另核对协议、主机和端口。

### 步骤 2. 生成菜单清单

按[菜单发布说明](subapp-menu-manifest-publish.md)从路由生成 `menu-manifest.json`。确认每个授权标识、菜单层级、终端、显示标记、页面路径与业务操作相符。隐藏动作授权叶无需出现在侧栏。

### 步骤 3. 提供清单 API

后端从本次部署产物读取清单。SYS 按 `MenuApiUrl` 发起服务间请求，按来源白名单准入，响应顶层为 `AppName` 和 `Menus`。不传用户令牌，不将清单端点的匿名例外扩大到业务 API。见附录 C。

### 步骤 4. 扫描预览

在应用中心扫描菜单。`ScanMenus` 与 `MenuScan/Preview` 都只生成待确认快照。查看模块、增改停用及对已有授权的影响，保留同次返回的 `ScanId` 和 `ContentHash`。此时正式菜单未更新。

### 步骤 5. 确认发布与组织范围

初次发布用 `Publish`，普通已下线应用使用 `Republish`。以已确认快照和目标组织发布，核对正式菜单、启用模块、组织范围、授权变更和 `published` 状态。快照失效或数据漂移时重新扫描确认。特殊追加策略、在线例外和重试见[菜单发布说明第 3 节](subapp-menu-manifest-publish.md)。

### 步骤 6. 上线并验证授权

应用中心通过 `GoOnline` 使已发布的应用上线。核对目标用户在当前组织的有效菜单权限和业务权限。以实际用户的 `BpApps` 与 `portalType=bp` 菜单结果检查入口。发布、上线、用户授权与容器运行情况分别验收。排查见附录 J。

### 步骤 7:子应用 axios 拦截器实装 token 信任链

**操作**

- 子应用在任何业务请求前启动 `BpSubAppBridge v1`，等待 BP 下发并 ACK 当前 token/PlantCode 原子上下文；未取得上下文时 fail closed，不发匿名请求。
- 嵌入态 JWT 只保存在内存，不写 localStorage、sessionStorage、cookie、IndexedDB、URL 或日志。
- axios/fetch/upload/download 使用同一认证适配层，从请求发起时的上下文快照构造 `Authorization: Bearer <token>` 与 `X-Plant-Code`。
- 请求同时固化 context identity；旧上下文迟到的 401 不得上报为当前会话错误。
- 401 只向 BP 上报版本化 `subapp-auth-error`。子应用不清 BP token、不跳 BP 登录页、不显示“账号被挤下线”，也不自动重放业务请求。

**完成标志**:
- 对照生产构建和实际请求，确认嵌入页没有令牌持久化与 URL 注入。清理历史存储键的代码不等于仍在写入凭据。
- BP iframe 首次请求必须发生在 `subapp-context-applied` 之后，且使用同一上下文的 token/PlantCode。
- 同一 contextVersion 的 401 至多恢复一次认证上下文；业务 POST/PUT/DELETE 不自动重放。

**失败排查**:
- 首屏先 401 后 200 → 检查 v1 iframe 初始 URL 是否仍夹带 legacy token，或业务 App 是否早于 v1 ACK render。
- 切组织后偶发误下线 → 检查请求是否固化 context identity，以及旧 401 是否错误命中新上下文。
- 所有请求 401 → 先查 `WWW-Authenticate`、JWT issuer/audience/signature/lifetime，再查 BP registry 与上下文 ACK；不要笼统归因“后端未启动”。

---

### 步骤 8:子应用 v1 消息桥与路由同步

**操作(当前默认,强制)**

- 子应用先注册 `message` listener，再发送 `subapp-ready`；消息必须使用 v1 envelope，并按消息 schema 校验 protocol/version/type/appName/requestId/payload。
- 接收消息必须同时校验 `event.source === window.parent` 与 exact allowed origin；BP 侧也必须绑定登记 iframe 的 contentWindow 与 origin。
- `bp-context-sync` 原子应用 token/PlantCode/contextVersion 后回 `subapp-context-applied` ACK；未 ACK 不得开始业务请求。
- `bp-route-sync` 只更新子应用内部路由；`bp-session-clear` 清空内存上下文并阻止后续请求。
- Standard档业务用户在活动iframe内继续作业时，子应用以`subapp-user-activity`报告真实键盘/鼠标操作；必须绑定当前已应用的contextVersion和受信父源，不得用后台轮询、API响应或页面自动刷新报告活动。Token Refresh只由BP负责。
- 路由器类型可按部署选择；BrowserRouter 的 basename 必须对齐实际虚拟目录。iframe 初次 src 只含页面路径和业务 query，不含 JWT。
- legacy 无版本消息仅允许在受控双栈迁移期开启；新应用禁止以 Wujie props、URL hash token 或 localStorage 作为终态。

**完成标志**:
- 首次接入或完整迁移逐菜单验证，日常变更按影响范围验证，BP 点击后切到对应业务页面
- 子应用内部跳转(如 `purchase/index` → `purchase/edit/123`)正常
- 切组织 → 新 token/PlantCode 同一 contextVersion 原子生效，旧请求不得污染新页面

**失败排查**:
- **点每个菜单都同一页** → 检查 `bp-route-sync` listener 与实际 basename
- 子应用首页 404 → SubApp.VirtualPath 与子应用路由 base 不一致
- 切组织数据不变 → 检查 `bp-context-sync` ACK、contextVersion 和请求快照

---

### 步骤 9:子应用 dev 调试

> 独立 dev 模式可使用专用测试凭据，但不得把 BP 生产 JWT 复制到子应用 localStorage；嵌入联调按附录 O 走内存协议。

**操作**

- 子应用独立端口启动 `pnpm dev`(如 :3000)
- 两种 dev 模式:
  - **A 独立模式**:浏览器直接访问子应用；通过开发专用内存 provider/测试登录 API 取得短期测试 token，不复用或持久化 BP 生产 JWT
  - **B 嵌入模式**:BP proxy/虚拟目录加载 dev 子应用，完整执行 v1 ready/context/ACK/route/auth-error
- 推荐 A 模式做 UI 联调,B 模式做端到端流程联调

**完成标志**:
- A 模式:开发凭据只在当前进程内存存在，页面功能可用
- B 模式:BP 加载子应用 dev 版，v1 ACK、路由、组织切换和 401 判活正常

**失败排查**:
- B 模式加载失败 → 检查 dev server CORS、BP allowed origin 与 iframe source/origin 绑定
- A 模式接口 401 → 检查开发 token 生命周期和后端签名/issuer/audience，不把 token 写入 localStorage 规避

---

### 步骤 10. 验证用户实际能做的业务

- **E1 接口**。检查当前组织的 `BpApps`、菜单树、角色及业务授权。用有效业务身份验证受保护的 API 及实际数据，区分无效凭据、权限不足、跨组织请求和合法空结果。
- **E2 用户操作**。在真实部署或等效部署中，使用独立业务测试账号从 `/bp/#/login` 进入。选择目标组织，点击实际菜单，在正确的 iframe 验证数据、路由、刷新和业务操作。涉及写入时保存后重新打开回读。本机直访和开发代理只能用于联调。
- **异常与恢复**。验证错误来源或错误窗口消息被拒绝、过期 ACK 不生效、组织切换不串数据、旧 401 不退出新会话、无权限不循环登录、网络错误可识别。验证刷新、注销、空闲失效和业务深链恢复。原性能目标为首次加载小于 3 秒、后续切菜单小于 500 毫秒，按实际部署记录测量条件。
- 首次接入或完整迁移逐菜单核对每页实际请求和结果。常规 CI 执行基础用例、改动页与直接关联项。共享认证、路由或接口变化按消费者扩大范围。验收记录用[接入清单](../templates/subapp-migration-checklist.md)。

## 2. 专项说明

保留既有附录编号供项目引用。早期宿主实现、手工注入凭据、旧消息示例和调试脚本已退出操作手册，历史版本可在 Git 查阅。

### 附录 C. 服务间菜单清单

MDM 的 `MenuController` 从 `wwwroot/menu-manifest.json` 读取生产清单。开发备份仅供开发使用。核对 `SubAppManifestIpAllowlistMiddleware` 保护的实际路径、代理转发后的来源地址与 `SubAppManifest__AllowedIPs__0` 等环境配置。中间件在授权前生效。清单 action 可标记 `[AllowAnonymous]`，受信来源仍须通过白名单。未获准来源拒绝访问，生产文件缺失时查部署产物，不能回退到样本。

### 附录 D. 构建和部署

前后端分别构建时，对照目标环境实际清单和路由版本。部署路径以实际构建模式、容器环境与网关为准。MDM 使用 `.env.container` 的 `/mdmapi/`，不从独立开发端口推断容器路径。扫描、确认和上线分别见步骤 4–6。

### 附录 I. 参考实现

| 位置 | 核对内容 |
|---|---|
| SYS `SysOidcController`、`SysOidcClientSeeder` | 门户客户端、scope、组织和业务准入声明 |
| BP `src/config/oidc.js` | 授权码、续期、真实操作与静默授权 |
| BP `src/layouts/BpLayout.jsx`、`src/components/SubAppHostPool.jsx`、`src/utils/bpSubAppBridge.mjs` | 实际挂载入口、登记、握手、路由、组织切换、401 判活及注销 |
| MDM 前端 `src/utils/bpSubAppBridge.mjs`、`src/utils/embeddedAuthContext.mjs` | 父源确认、上下文应用、ACK、请求头、过时响应与权限错误处理 |
| MDM API `MDMWebApi/Program.cs`、`Authentication/MdmAuthenticationDefaults.cs` | SYS 资源服务器验签、业务槽与工厂声明、独立 Policy |

### 附录 J. BP 入口不可见

先检查 `BpApps` 是否包含当前组织已开通、在线且启用的应用，再检查用户授权、菜单父链、模块启用状态、React 与 PC 标记、导航显示及实际路径。以 `AuthInfoQueryService.BuildBpMenuAsync` 和 `PublishedMenuScope` 为准。侧栏可见不代表 API 有权执行写操作。切组织后应重新加载应用和菜单并确认新的上下文。

### 附录 K. 多标签与页面恢复

- 切换标签后空白或页面回退时，对比当前路由、持久化标签恢复时机和组件挂载记录。检查父容器是否意外卸载 iframe、重建旧标签或把迟到的 ACK 应用于另一个窗口。
- iframe 重载后重新握手。只有当前活动标签接收目标路由和报告真实操作。嵌入布局隐藏重复的导航、应用外框和独立退出入口。
- 在部署环境复现多标签、深链、刷新和切组织，按实际窗口及运行路径确认请求。诊断只记录必要的非敏感事件与版本，不记录凭据。

### 附录 L. 存量跨域 API

同源网关优先。跨域时按实际发请求的前端 origin 配置精确来源，并核对预检允许的动词、`Authorization`、`X-Plant-Code` 等实际请求头。仅在跨域凭据模式需要时启用 `AllowCredentials`，此时不得使用通配来源。用部署态浏览器验证预检和真实业务响应。参见 [MDN 的 CORS 说明](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)。

### 附录 M. 子应用 API 的 SYS OIDC 验签

- 通过目标环境的 HTTPS Discovery/JWKS 获取公钥，核对签名、issuer、有效期、`typ=at+jwt`、`aud=business-portal`。不分发共享签名密钥，不给新应用添加旧令牌回退。
- 校验 scope 含 `sys.api`、`portal=business`、`BusinessPortalAccess=true`、非空 `PlantCode`。声明名大小写准确。显式提交的组织与授权上下文一致，后端保留原业务权限和数据范围校验。
- 凭据无效为 401，已认证但业务权限不足为 403。MDM 在 `OnTokenValidated` 内检查业务槽、scope 和工厂声明，缺失时认证失败。排错按各资源服务器实际执行阶段判断。日志不输出访问令牌、Cookie 或 Authorization 头。

### 附录 N. 子应用 i18n locale 自托管(中英混杂防坑)

> 2026-06-18 TPM 沉淀。子应用 `i18next-http-backend` 的 `loadPath` 必须指**自己 base**(`import.meta.env.BASE_URL`,如 `/sub-tpm/`)+ **自带 locale 文件**(`public/plugins/i18next/locales/{zh-CN,en-US}/<ns>.json` 随 build 进 dist)。

**反模式**:loadPath 指 BP 门户 `/Static` —— 门户**不服务**任何子应用 locale,返 SPA fallback HTML(非 JSON)→ i18next 解析失败 → **所有 `t()` key 裸显**(硬编码中文部分正常 = 中英混杂)。TPM 首落地即栽于此(状态过滤 `common.all`/`enable`/`disable` 裸显)。

**验收**:部署后 `curl <base>/plugins/i18next/locales/zh-CN/<ns>.json` 必须 `content-type: application/json`(返 `text/html` = 没服务到);SPA `web.config` rewrite 须 `{REQUEST_FILENAME} IsFile negate=true` 放行真实文件 + `.json` MIME。E2E 加 i18n 视觉校验(截图核中文 value,ADR-024 ⑥;Playwright 跨 iframe 读文本不可靠)。详 `frontend-i18n-standard` §4.1 + §6.5。

---

### 附录 O. BpSubAppBridge v1 与单身份多运行时发布标准

> 本附录是生产嵌入的当前标准。认证桥决策依据见 ADR-047，应用家族多运行时发布依据见 ADR-048。BP 的存量兼容开关不证明某个应用使用旧协议。核对目标应用的 bridgeVersion、构建配置和实际握手。

#### O.1 token 与组织上下文

- BP 是业务槽 OIDC Access Token 的管理方，Refresh Token 只保留在 BP 当前页面内存；嵌入子应用只在内存保存当前上下文，不写 localStorage、sessionStorage、cookie、IndexedDB 或 URL，且永不接收 Refresh Token。
- 业务 Token 必须符合 ADR-049：签名 JWS `typ=at+jwt`、audience=`business-portal`、scope 含 `sys.api`，并携带 `portal=business`、`BusinessPortalAccess=true`、`PlantCode` 及 Token V2 追踪 claim。可选人员字段不得伪造。
- 子应用后端通过 Discovery/JWKS 验证 JWT 签名、issuer、audience、type、lifetime、scope、门户职责与非空 `PlantCode`；显式 `X-Plant-Code` 与 claim 不一致时返回 403。
- 组织切换时 token 与 PlantCode 必须作为同一个原子上下文发送；子应用不得把新 token 与旧 PlantCode 拼接使用。

#### O.2 v1 握手与消息边界

消息信封包含 `protocol="bp-subapp"`、数字 `version=1`、`type`、技术标识 `appName`（BP 规范化后发送，例如 `mdm`）、`requestId` 和对象 `payload`。子应用向 BP 发送的 V1 消息使用 UUID。BP 的路由同步和会话清理消息允许空字符串 `requestId`。双方都核对窗口和精确来源。

| 方向与消息 | 处理方式 |
|---|---|
| 子 → BP · `subapp-ready` | 先注册监听，报告 `capabilities` 和非负整数 `lastContextVersion`，首次无上下文时为 0。 |
| BP → 子 · `bp-context-sync` | BP 用新的 `requestId` 发送 `token`、`plantCode`、`contextVersion` 和 `reason`。MDM 支持 `initial`、`token-refresh`、`organization-switch`、`auth-recovery` 四种原因。注意消息中的 `plantCode` 与令牌声明 `PlantCode` 大小写不同。 |
| 子 → BP · `subapp-context-applied` | 原子应用后回传同步消息的 `requestId`，携带同一正整数 `contextVersion`、`status="applied"` 和 `capabilities`。过期或不匹配的确认不生效。 |
| BP → 子 · `bp-route-sync`、`bp-session-clear` | 前者按 `subPath` 导航，后者清理上下文、停止新请求并隔离旧响应。 |
| 子 → BP · `subapp-auth-error` | 当前请求遇到 401 时报告 `reason="http-401"`、数字 `status=401` 和请求当时的 `contextVersion`。不得携带令牌。 |

准备与确认两条消息中的 `capabilities` 均须包含 `auth`、`organization`、`route`、`auth-error`。支持未保存状态查询的应用可另声明 `dirty-state`。消息字段以 BP 的 `validateChildBridgeMessage` 和子应用对应接收端为准。

- iframe registry 必须同时满足：当前组织 BpApps 在线、菜单/AuthTag 已授权、`appName` 匹配、消息 `event.source + event.origin` 都命中。仅校验 origin 不足以信任消息。
- `contextVersion` 只在 token/PlantCode 元组变化时递增。请求发起时固化完整 context identity；旧上下文的迟到 401 不得影响新上下文。
- 同一 contextVersion 最多恢复并重发一次认证上下文，绝不自动重放原业务请求。子应用 401 只上报 `subapp-auth-error`；BP 先调用自身会话判活，再决定刷新上下文、给出提示或清理会话，禁止子应用直接把用户“挤下线”。
- Standard档四小时业务空闲只由真实操作滑动。`subapp-user-activity`为子→BP v1信封，payload仅含当前正整数`contextVersion`，不含Token/PlantCode；子应用仅在`bp-context-sync`已应用、父源exact allowlist命中时发送，BP只接受已登记且活动的iframe `event.source + event.origin`及与已ACK上下文相同的版本。定时轮询、API响应、Token定时刷新和预加载iframe均不得延长业务空闲会话。BP负责向SYS报告活动和更新Access；子应用不得接收Refresh Token。
- 已有旧协议消费者的迁移顺序：子应用双栈 → BP 双栈 → 真实 iframe 验证 v1 ACK/401/组织切换 → 按应用退出兼容 → 全部消费者核清后再关闭共享兼容开关。任一步都必须可回滚。

#### O.3 单 AppName 多模块、多运行时

- 只有同时满足以下边界的模块才合并为一个业务家族：授权命名空间一致、审计责任主体一致、租户/组织语义一致、业务负责人及生命周期一致、合规分级一致。任一边界不同，即使业务相关也必须拆成独立 `AppName`；仅“独立发布”本身不构成拆分理由。
- 一个已确认的业务家族在授权和应用中心中保持一个稳定 `AppName`、一个 `SYS_SubApp` 和一个门户根；不同后端或虚拟目录不等于不同子应用身份。
- 每个一级模块可以有独立前端虚拟目录和独立业务后端。BP 依据菜单 AuthTag/运行时映射选择 iframe base；tab/registry key 必须包含实际运行时路径，避免同名内部路由串页。
- 应用中心 `MenuApiUrl` 只指向一个原子聚合 manifest。组件 manifest 可作为内部输入，但不得分别发布成多个门户根。
- 聚合器必须 fail closed：任一组件不可达、`AppName` 不一致、菜单为空或 Code 冲突即返回 503；不得发布半份菜单。跨组件 AuthTag 全局唯一。
- 聚合端只负责菜单结构，不代理其他模块的业务 API。各业务后端独立验 JWT、CORS 和 PlantCode，并独立构建、部署、回滚。
- 组件 manifest、聚合器和 BP 运行时映射必须支持当前版 N 与上一版 N-1。正向顺序：组件后端/虚拟目录 → 聚合 manifest → BP 运行时映射 → SYS 扫描/重发布/上线 → 按既有模块权限补新模块授权 → 真实 BP iframe E2E。
- 回滚顺序：停止新扫描/发布 → 恢复上一版菜单快照或重发 N-1 manifest → 恢复 BP N-1 运行时映射 → 回退聚合器 → 回退组件。任何阶段不得让半份菜单继续在线。

APS 历史案例（2026-07-15）：`AppName=aps`、门户根“APS高级计划排程”；5041 聚合“计划排程”与“库存分析”两个模块，页面分别运行于 `/aps` 与 `/aps-inventory`，业务 API 分别落到 5041 与 5042。2026-07-15 在 BP 9999 组织实测计划四个主数据页面命中 5041、库存物料页面命中 5042，均为 200，iframe URL 无 JWT，未发生跨后端串线；该证据是功能 happy-path，不等同于 O.4 全协议门禁完成。

#### O.4 发布验收硬门

> 上述 APS 案例仅代表当时的功能验证。当前验收应覆盖下列业务场景及步骤 10 的异常和恢复路径。

- DB：同一 `AppName` 只有一个 active/online `SYS_SubApp`；按组织、用户和展示标记核对清单与可见菜单；授权仅复制给已有家族模块权限的账号/组织组合，不默认扩大范围。
- API：使用同一枚 plant-scoped BP JWT，分别访问每个业务后端的 `[Authorize]` 端点并断言 200；无 token 401，PlantCode 不一致 403。
- Browser：隔离浏览器从 BP 登录目标组织，按步骤 10 确定菜单范围，跨运行时另核对每个受影响模块的真实叶子页；断言 iframe path 指向正确虚拟目录、业务请求命中正确后端、无 4xx/5xx、无 console/page error、未跳回登录页。
- CI身份：部署态E2E使用专用业务账号并从Gitea Secret注入凭据；存在单活动会话限制时不得与本地E2E或人工验收共用账号并发登录。账号的门户准入、组织、菜单和业务权限须从SYS真理源回读，不能把脚本里的账号名当作授权证据。
- 业务空闲：从小写`/bp/#/login`进入；在受信活动iframe真实操作时验`subapp-user-activity`使SYS业务活动端点成功，轮询不触发；无活动满4小时及主动注销后旧Access/Refresh/静默授权均不能复活业务槽。跨门户账号不得串槽。
- 构建/发布：多运行时发布时，确认本次变更的组件、聚合器与 BP 映射均已按依赖就绪。不得绕过现有 CI 门禁，完整交付以目标版本通过真实菜单验收为准。

---

## 3. 历史与变更

| 日期 | 版本 | 内容 |
|---|---|---|
| 2026-09-14 至 09-16 | 2.1–2.3 | SYS OIDC、业务空闲续会话、CI 专用身份与容器交付。更早的实现见 Git 历史。 |
| 2026-12-13 | 2.4 | 按 SYS 快照发布、BP 真实挂载路径和 MDM 业务鉴权核对，移除过期接入示例。 |

## 4. 关联资源

- [ADR-002:四层文档结构](../decisions/ADR-002-four-layer-doc-structure.md) — Spec / Plan / Tasks / ADR 边界
- [ADR-007:鉴权 4 条刚性](../decisions/ADR-007-auth-4-rigidity.md) — `[Authorize]` / Policy / 权限码 / SSO token
- [ADR-008:端到端交付 8 项核对](../decisions/ADR-008-end-to-end-8-checks.md) — 技术契约 4 + 业务连通 4
- [ADR-047:BP 子应用认证桥 v1](../decisions/ADR-047-bp-subapp-bridge-v1.md) — token/组织上下文、401 判活与 N/N-1 协议迁移
- [ADR-048:应用家族单身份多运行时发布](../decisions/ADR-048-app-family-multi-runtime-publishing.md) — AppName 合并边界、原子 manifest 与发布回滚
- [ADR-049:MOM 子应用统一 OIDC 与容器化交付](../decisions/ADR-049-mom-oidc-containerized-delivery.md) — 资源服务器、JYInfo 退出、10.28 容器与10.31网关标准
- [ADR-051:MOM三门户独立登录与业务空闲续会话](../decisions/ADR-051-mom-portal-session-and-idle-renewal.md) — BP四小时真实操作、短期Access和有界Refresh续作
- [MOM OIDC 统一认证与容器化部署详细手册](mom-oidc-containerized-delivery-guide.md) — TPM/MES/AIOS 等产品组执行入口
- SYSV2 项目 ADR-006 说明清单端点的服务间访问边界。
- [frontend-ui-v2-standard.md](frontend-ui-v2-standard.md) — 子应用现行页面工程标准；明暗主题、紧凑四工具列表、状态风险色和独立业务页逐页验收。antd 5 + ProTable 基础细则见 [frontend-ui-standard.md](frontend-ui-standard.md)
- [doc-conventions.md](doc-conventions.md) — spec/plan/ADR 命名约定
