# 系统架构说明

## 1. 输入层

用户可以通过两种方式创建项目：

- 上传 `.tex`、`.md`、`.txt`、`.pdf` 等论文文件；
- 手动输入论文标题、摘要、章节片段或任务目标。

MVP 对 `.tex/.md/.txt` 执行文本抽取，对 `.pdf` 保存文件元数据并进入质量检查流程。实际生产版本可以接入 PDF 解析器、OCR 或 LaTeX 编译器。

## 2. 调度层

`TaskQueue` 负责队列状态管理，并根据 `QUEUE_CONCURRENCY` 控制并发执行数量。每个 Job 由多个 Stage 组成，每个 Stage 对应一个 Agent。

状态流转：

```text
queued -> running -> completed
queued -> running -> failed
queued -> running -> cancelled
```

## 3. Agent 层

当前内置六个 Agent：

- Structure Agent：识别章节结构、逻辑链路、缺失论证。
- Translator Agent：面向学术英文进行改写建议。
- LaTeX Agent：检查公式、引用、图表、BibTeX 和编译风险。
- Consistency Agent：检查术语、符号、指标、表格和图题一致性。
- Reviewer Agent：模拟审稿人，从创新性、实验充分性、可信度角度提问。
- Risk Agent：检查投稿风险，如过度声称、缺少控制变量、复现信息不足。

## 4. LLM 层

通过统一接口 `generate()` 调用不同模型：

- `mock`：无需 Key，返回可演示结果。
- `openai-compatible`：调用 OpenAI 兼容 API。

## 5. 输出层

每个 Agent 输出：

- Markdown 报告；
- findings 问题清单；
- score 质量评分；
- artifact 文件路径。

最终任务完成后可导出 zip。
