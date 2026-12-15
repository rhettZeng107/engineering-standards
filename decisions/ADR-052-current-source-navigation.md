# ADR-052 按任务核对当前代码，停用八维项目地图

- **Status**: Accepted
- **Date**: 2026-12-15
- **Scope**: 跨项目工作流和工作区初始化

## 决策

停止生成、注入、例行读取和刷新八维项目地图，取消相应的时效提醒与完工动作。原有快照仅供历史追溯。此决策取代 [ADR-025](ADR-025-project-map-adaptive-maintenance.md)、[ADR-026](ADR-026-project-map-mechanisms-and-visible-prelude.md) 以及其他决策中依赖这两项的条款。

## 依据与影响

独立仓库持续演进，局部刷新不能保证整份快照与当前分支一致。稳定的仓库职责、入口、构建与验收命令写在最近的 `AGENTS.md`。按[代码导航标准](../standards/provider-neutral-ai-coding-harness-standard.md#code-navigation)核对当前实现和直接消费者。跨服务行为仍需按影响核对契约、数据和运行结果。

架构决策、迁移范围清单、接口契约、验收覆盖和构建工具实际消费的清单继续按各自用途维护。无需另建索引或增加检查步骤。

参考 [OpenAI 的 Codex 最佳实践](https://learn.chatgpt.com/guides/best-practices#make-guidance-reusable-with-agentsmd)。停用八维快照是本团队根据维护成本作出的决定。
