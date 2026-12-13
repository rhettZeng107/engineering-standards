# 跨工作区 AI Coding Harness Eval

> 按 [ADR-039](../decisions/ADR-039-standard-task-workflow.md) 观察真实业务批次。月度复盘复用现有证据，默认只读。专项评测另按委托执行，不自动调用模型、切换档位或启动对比试验。

## 使用入口

- [月度复盘](templates/monthly-workflow-review.md)只读汇总上个自然月的实际交付。
- 单独委托的评估使用[专项流程](templates/run-eval.md)和[报告模板](templates/report-schema.md)。只选择与问题相关、实际存在的题目。
- [E4](tasks/E4-spec-discuss-startup.md) 与 [2026-05-11 基线](reports/2026-05-11-E4-first-baseline.md) 仅供历史追溯。原计划 E1、E2、E3、E5 尚未成为实际题目，不能算作已执行。

## Delivery observation

业务批次关单时在**已有记录中只记一处**。沿用已有 JSON 时填 `task.id`、`task.track`、`task.endedAt` 并将下列指标写入 `qualityMetrics.delivery`。只有 `progress.md` 时，直接用一行替换原来的质量小结，放在对应批次的证据旁，不加代码围栏。短任务无需新建文件，缺统计不阻塞交付。示例数据仅用于说明格式。

```md
- delivery {"id":"orders/42","track":"standard","endedAt":"2026-12-12T17:00:00+08:00","firstAcceptance":false,"productFixCycles":1,"extraRestrictions":1}
```

- `id` 用项目和批次组成的唯一标识，`endedAt` 为实际关闭时间，含时区。以两者去重。同一批次的后续发现更新原记录，保留首次结果及变更依据。按需带 `riskFlags`（如 `["auth","e2e"]`）和 `outcome`。缺结果不推定完成。
- 简单、标准、迁移分开，DB/鉴权和 E2E 是可重叠的观察范围。部署、CI、真实业务验收各自引用实际证据。缺证据留空或省略，零必须有明确依据。

| 字段 | 计量规则 |
|---|---|
| `firstAcceptance` | 首次完整集成验收无需产品返工即通过填布尔 true，有确证产品失败填 false。仅运行部分检查、环境阻塞或不适用分别记 unknown、blocked、not_required。只以 true 和 false 为分母。 |
| `productFixCycles` | 首次集成验收开始后因产品缺陷而修复的轮数。同轮多个症状只算一次，环境重试、需求变化另述。 |
| `omissions` | 对照已确认范围，按缺失的独立业务行为去重。新增需求不计。 |
| `extraRestrictions` | 未获授权新增、收紧、前移或跨流程套用的限制。前后端重复拦截同一行为算一项，已修复也保留发现。 |
| `postDeployDefects` | 该候选部署后发现的独立产品缺陷数。须有 `observedThrough` 截止时间和观察范围证据。0 仅表示截至当时未观察到。历史 `highEscape` 的阶段边界单独保留。 |
| `requirementsAt`、`acceptedCommitAt` | 仅取可靠的需求明确与验收提交时间戳，算自然经过分钟，已知等待另述。不得用文件时间或运行时长估算。 |

汇总读 `byTrack` 和 `riskSlices` 的 `delivery`。展示 `firstAcceptance.pass / eligible`，无分母时 `rate=null`。各数量同时展示 `known` 批次与 `total`，无已知样本时总数为 null。首审和检查重跑次数仅用于历史分析。

先核 `dataQuality` 和 `deliverySources`。缺日期、无效值、冲突记录须追溯。相同批次的交付指标冲突时整组待核。旧文字的 `manualReview` 只列文件和行号，跨月份可重复出现，须核实原始日期、批次和证据，单列且不重复计入。无需改写历史记录。

### 典型行为复核

复用已有验收和最终差异，按实际业务约定选择相关案例，不建立新的产品门槛。

| 场景 | 应保留的行为 |
|---|---|
| 只读参考价缺失或查询失败 | 已约定空态的定标页显示 `--`，原先可用的勾选与提交继续可用。 |
| 送货单与标签分开办理 | 缺标签模板不影响创建、保存或打印送货单。既有包装数量规则和标签打印时点保持。 |
| 普通主档编辑 | 直接保存的主档不附加审批，保留历史单据快照。 |
| 身份不具备操作权限 | 服务端仍拒绝受保护操作。 |
| 外部回执未知 | 不伪造成功或拒绝，只限制真正依赖回执的操作。 |

## 反指标(警示信号)

- 完成率突涨 + 首审全 PASS + 无确定性证据 → 可能 self-gaming,涛哥抽查
- `unknown/not_required/blocked/not_evaluable` 被当作 PASS/0 → 数据污染
- HIGH 逃逸没有观察边界却报 0 → 右删失数据被误判
- Token 跌穿历史低值只在自动采集可比时才作装载缺失信号
- 跨期题目集"答案"被记住 → v1 锁期满后用 v2 题型替换

## 触发频次

| 触发条件 | 跑什么 | 输出 |
|---|---|---|
| 每月工作流复盘 | 汇总上个自然月的业务批次与后续发现 | [月度模板](templates/monthly-workflow-review.md) |
| 出现重复问题或重大逃逸 | 查对应业务证据，在缺陷发生层补针对性回归 | 沿用原任务记录 |
| 明确委托专项评估 | 在指定范围内检查相关样本 | [专项报告](templates/report-schema.md) |

月度复盘先运行确定性聚合器,并显式传入业务时区(马来西亚/中国工作区通常为 `+08:00`):

```bash
node tools/ai-harness/aggregate-run-records.mjs \
  --progress --month <YYYY-MM> \
  --timezone +08:00 \
  <workspace-root> [<workspace-root> ...]
```

先处理输出中的数据质量缺口,再把结构化汇总交给模型做原因归类与规则建议。聚合器不调用模型,因此不会为统计本身增加 Token 成本。

## 反馈回路

- 月度报告对规则只给 `retain/optimize/move_to_mechanism/demote/remove` 建议,不得无人值守改规则。
- 一次只改一组可归因规则,改前保留 baseline,改后运行对应 delta。
- 零事故不能单独证明规则无用;安全、生产破坏、鉴权、不可逆 DB、审计边界需要等强或更强替代机制才允许下沉/删除。
- Reviewer/评测建议按落点处理:
  - 可确定性验证 → hook/lint/CI/script
  - 重复多步流程 → skill/automation
  - 长期跨项目决策 → ADR/standard
  - 项目特化 → 项目 AGENTS/spec

## 参见

- [ADR-021](../decisions/ADR-021-harness-mechanization-lint-eval.md)(主决策)
- `SYSV2/docs/superpowers/specs/2026-05-10-harness-mechanization-lint-eval/spec.md` §7(题目集详细规格)
- `SYSV2/docs/superpowers/plans/2026-05-10-harness-mechanization-lint-eval/plan.md`(执行计划)
