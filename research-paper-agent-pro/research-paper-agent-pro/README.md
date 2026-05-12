# Research Paper Agent Pro

一个面向科研论文英文改写、LaTeX 审校、PDF/投稿前质量控制的多 Agent MVP 系统。它不是简单聊天 Demo，而是包含前端控制台、后端 API、多 Agent 调度、任务队列、实时日志、提示词管理、报告产物导出的完整小系统。

## 核心能力

- 前端控制台：项目管理、文件上传、Agent 编排、任务队列、实时日志、报告查看、提示词编辑、LLM 设置说明。
- 后端 API：Express REST API + SSE 实时事件流。
- 多 Agent 调度：Structure、Translator、LaTeX、Consistency、Reviewer、Risk 六类 Agent。
- 任务队列：queued / running / completed / failed / cancelled，支持并发数配置、取消任务、失败重试。
- 工作流引擎：按依赖顺序执行 Agent，输出阶段性报告、发现项、评分、改进建议。
- 产物导出：每个任务会生成 Markdown 报告，可一键导出为 zip。
- LLM 抽象：默认 mock，无需 API Key 即可演示；也支持 OpenAI-compatible API。

## 快速运行

```bash
cd research-paper-agent-pro
npm install
cp .env.example .env
npm run dev
```

打开：

```text
http://localhost:5173
```

后端健康检查：

```text
http://localhost:8787/api/health
```

Windows PowerShell 可以用：

```powershell
cd research-paper-agent-pro
npm install
copy .env.example .env
npm run dev
```

## 使用真实模型

编辑 `.env`：

```env
LLM_PROVIDER=openai-compatible
OPENAI_API_KEY=你的 Key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4.1-mini
```

兼容其他 OpenAI 格式服务时，只需要改 `OPENAI_BASE_URL` 和 `OPENAI_MODEL`。

## API 概览

| Method | Path | 说明 |
|---|---|---|
| GET | `/api/health` | 服务状态 |
| GET | `/api/agents` | Agent 清单 |
| POST | `/api/projects` | 创建文本项目 |
| POST | `/api/projects/upload` | 上传 tex/md/txt/pdf 文件创建项目 |
| GET | `/api/projects` | 项目列表 |
| GET | `/api/projects/:id` | 项目详情 |
| POST | `/api/workflows` | 创建工作流任务 |
| GET | `/api/jobs` | 任务列表 |
| GET | `/api/jobs/:id` | 任务详情 |
| GET | `/api/jobs/:id/events` | SSE 实时日志 |
| POST | `/api/jobs/:id/cancel` | 取消任务 |
| GET | `/api/jobs/:id/export` | 导出任务产物 zip |
| GET | `/api/prompts` | 查看 Agent 提示词 |
| PUT | `/api/prompts/:agentId` | 更新提示词 |
| POST | `/api/llm/test` | 测试 LLM Provider |

## 目录结构

```text
client/                 React 控制台
server/src/             Express API、队列、工作流引擎、Agent
server/prompts/         可编辑提示词模板
server/artifacts/       任务报告产物
server/uploads/         上传文件
server/data/            JSON 持久化数据
sample/                 示例论文片段
docs/                   架构说明和演示脚本
```

## 适合提交的证明材料

建议截图/录屏包含：

1. 项目控制台首页和 Agent 编排界面。
2. 上传论文 tex 或粘贴摘要，创建项目。
3. 选择多 Agent 工作流，提交任务。
4. 实时日志显示 queued/running/completed。
5. 查看 Structure、LaTeX、Reviewer 等报告。
6. 导出 zip 产物。

这能证明它是一个具备“Agent + 工作流 + API + 队列 + 质量控制闭环”的系统，而不是单次提示词。
