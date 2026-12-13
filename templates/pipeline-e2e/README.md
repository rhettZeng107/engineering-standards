# pipeline-e2e 模板 — 部署后 E2E 验证(跨项目复用)

> 标准:`standards/cicd-e2e-in-pipeline-standard.md` · 决策:ADR-024(修订)
> 由来:SYSV2 MDM pipeline-e2e + SRMV2 部署 10.8 踩坑(dev render OK 但 prod build 崩 10 菜单)沉淀。

## 用法(新前端仓 4 步)

1. **拷骨架**:把本目录拷到前端仓根 `pipeline-e2e/`。
2. **改 spec**:
   - 纯壳子验证 → 留 `tests/critical-boot.spec.ts`(开箱即用,配 `E2E_ROOT_PATH`)。
   - 每个业务模块的真实页面用例必须带 `@module:<name>`；模块名与目录/影响映射完全一致。
   - 全菜单 `critical-render-walk` 仅供手工或周期性专项，不进入常规提交门禁。
3. **配影响映射**:复制 `tier-config.example.json` 为 `pipeline-e2e/tier-config.json`，共享组件、service、router/routes.config 必须显式映射到直接消费模块；未知影响让 CI 失败并补映射，不准回退全菜单。
4. **接入部署后验证**。按[现行 Gitea Actions 标准](../../standards/gitea-actions-onprem-container-cicd-standard.md)绑定同一提交和部署目标，运行定向 E2E。尚未迁移的 ADO 流水线使用 `templates/azure-pipelines-e2e-stage.snippet.yml`。

## 验证什么(断言)

| 检查 | 防的坑 |
|---|---|
| 无致命 JS 错(`is not a function`/读 undefined) | 共享 Table dataSource 收非数组 → 崩整页 |
| 无 ErrorBoundary 兜底页 | 页面级崩溃 |
| `#root` 有子节点 + body 非白屏 | SPA 没 mount / 白屏 |
| 无资源 5xx / 无 .js/.css 返 text/html | IIS SPA fallback hash 残留 / MIME 错配 |

## 关键纪律(否则白做)

- **必须打部署 prod 环境**(`E2E_TARGET` 指部署 URL),**不是 dev server**:dev 掩盖 prod-only 崩溃。
- 常规提交只跑 `@floor + @module:<本次修改及关联项>`；全菜单巡检是独立专项，不作为本批验收结果。
- pipeline 跑这套的 stage `continueOnError: false`,**CRASH 即阻断 deploy 视为失败**。
- Windows 自托管 agent 装 `npx playwright install chromium --with-deps`。

## env 参数

| env | 含义 | 例 |
|---|---|---|
| `E2E_TARGET` | 部署前端 URL | `http://172.21.10.8:8005`(external)/ `http://172.21.10.8:8002/srm`(shared_iis) |
| `E2E_ROOT_PATH` | critical-boot 子路径 | `/`(根)/ `/srm/`(子应用) |
| `E2E_API` | 后端 API 根(登录用) | `http://172.21.10.8:5029` |
| `E2E_ROUTES` | render-walk 路由(逗号分隔) | `/dashboard,/ppm,/otd,...` |
| `E2E_HASH_ROUTER` | HashRouter?默认 true | `false`=BrowserRouter |
| `E2E_USER`/`E2E_PWD`/`E2E_PLANT` | 登录凭据 | — |
| `E2E_JWT_KEY` | 模式 B 自签 key(严禁硬编码,走 Variable Group) | — |
