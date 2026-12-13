# BP 子应用菜单发布

> 2026-12-13 · SYS 应用中心。本文说明菜单从路由源到用户可见的过程。[发布总纲](subapp-bp-release-pipeline-standard.md)负责发布顺序，[接入手册](subapp-onboarding-guide.md)负责用户认证和 iframe 通信。

**扫描只保存待确认快照。确认发布才更新正式菜单。** 应用已发布、已在 BP 上线、当前组织已开通、当前用户有权访问，分别核对。后端业务授权仍由业务 API 执行。

## 1. 准备菜单清单

1. 以应用路由和菜单定义为源。MDM 的 `src/routes.config.mjs` 经 `scripts/generate-manifest.mjs` 生成 `menu-manifest.json`。核对前端构建产物与目标 API 实际读取的文件版本。独立仓构建时，生成脚本向相邻目录写文件不代表后端镜像已经更新。
2. MDM 生成器输出 `dist/menu-manifest.json`、后端 `wwwroot/menu-manifest.json` 与开发备份 `wwwroot/menu-manifest.dev.json`。多级菜单递归映射 `Children`。同一应用多个运行时按接入手册附录 O.3 提供一个完整的聚合清单。
3. 从 SYS 服务端实际访问注册的 `MenuApiUrl`，核对原始 JSON 顶层 `AppName` 和非空 `Menus`。MDM 示例为 `/mdmapi/Menu/manifest`。该端点按服务间来源白名单准入，不携带操作员的 BP 令牌。白名单范围仅覆盖清单端点，业务 API 仍按 SYS OIDC 与自身 Policy 授权。
4. 采用统一响应包装的框架要豁免该端点，例如 Furion 项目的 `[NonUnify]`。检查是否被包进 `data`、是否返回网关登录页或错误的静态文件。源站、代理和容器的实际调用来源需要对得上。未经允许的来源返回 403 时，不要给整个网段放行。

## 2. 字段和差异

| 项目 | 现行含义 |
|---|---|
| `AppName` | 技术标识与 SYS 登记值一致，SYS 规范化时忽略大小写。MDM 的清单使用 `MDM`。显示名和 URL 路径分别维护。 |
| `RootName` | 可选门户根名称。应用中心指定的 `PortalRootName` 优先。按实际清单检查根和父子关系，避免重复创建门户根。 |
| `Code`、`Name`、`Path`、`Icon`、`Children` | `Code` 对应授权标识 `AuthTag`，在清单内不分大小写查重。叶子 `Path` 对应页面路由，组节点按层级组织。保留已有授权标识，避免改名变成删旧建新。 |
| `Name2` | 省略时已有菜单保留原层级名称，新菜单回退到 `Name`。 |
| `IsPcMenu`、`IsAppMenu`、`BMenuShow` | PC、移动端和菜单展示分开处理。隐藏的动作授权叶可参与授权，不要求显示在 BP 侧栏。 |
| `ExistingMenuPolicy` | 缺省按标准差异同步，清单遗漏可能停用旧菜单、撤销关联授权。已约定的 `preserve-module-and-node-kind-v1` 保留原模块和节点类型，`append-only-preserve-existing-v1` 保留已有项、只追加。沿用应用既有策略，按预览确认影响。 |

## 3. 在 SYS.3 应用中心操作

| 操作 | 输入与结果 | 核对内容 |
|---|---|---|
| 扫描菜单 | `ScanMenus` 或 `MenuScan/Preview` 提交 `SubAppId`，生成预览和 `ScanId`、`ContentHash`。再次扫描会取代之前待确认的快照。 | 检查新增、变更、停用、模块、授权影响和组织范围。此时正式菜单没有变化。 |
| 确认发布 | 草稿用 `Publish`，已下线应用用 `Republish`。提交 `Id`、已确认的 `ScanId`、`ContentHash` 和 `PlantCodes`。 | 后端校验快照并在事务内同步菜单、模块、组织范围及相关授权。有效集团组织由服务端并入，按实际回读确认。成功后通常为 `published`。 |
| 上线和授权 | `GoOnline` 使已发布应用进入 `online` 并启用。核对组织开通范围和实际业务用户的有效授权。 | BP 当前组织的 `BpApps`、`portalType=bp` 菜单树和目标用户入口一致。上线操作不部署容器，也不会自动赋予所有用户业务权限。 |

- 在线应用的一般菜单变更按下线、重新扫描确认、重新发布、上线处理，安排好影响窗口。SYS 中针对指定工单隐藏权限的在线追加特例不适用于普通菜单。
- 快照过期、清单变化、应用配置变化或正式菜单与授权基线漂移时，重新扫描并查看差异。同一已应用快照的同范围重试可回读原结果，不能更换组织范围重用。
- 不手工增改 `SYS_AuthInfo` 替代发布。已批准的跨应用复用叶保留归属、路由和授权边界，按该项目既有专门方案处理，不假设扫描会自动创建跨应用授权。

## 4. 验收与排查

- 扫描失败先查来源白名单、实际部署的文件、响应包装、应用标识与重复菜单码。不能用未获准的 CI 主机直接请求所得结果代替 SYS 调用。
- 扫描成功但菜单未变，核对是否已用同一快照确认发布。发布成功但 BP 不可见，核对上线、启用、组织、授权、模块、父链、终端和显示标记。不要通过手工补派生列或扩大个人权限排错。
- 从真实 BP 进入授权页面，核对正确运行目录、业务数据与操作权限。另验未授权的入口和接口，排除控制台菜单误入 BP。验收范围按[接入清单](../templates/subapp-migration-checklist.md)区分首次接入与日常变更。
- 排查可从 SYS 的 `SubAppController`、`SubAppMenuPublicationService`、`SubAppManifestNormalizer`、`AuthInfoQueryService.BuildBpMenuAsync` 和 `SubAppMenuPublicationServiceTests` 入手。
