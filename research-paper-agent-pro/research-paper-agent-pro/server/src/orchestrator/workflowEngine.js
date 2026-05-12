import fs from 'fs/promises';
import path from 'path';
import archiver from 'archiver';
import { createWriteStream } from 'fs';
import { config } from '../config.js';
import { ensureDir } from '../utils/files.js';
import { agentRegistry, getAgentMeta } from '../agents/registry.js';
import { BaseAgent } from '../agents/baseAgent.js';
import { StructureAgent, TranslatorAgent, LatexAgent, ConsistencyAgent, ReviewerAgent, RiskAgent } from '../agents/specializedAgents.js';

const agentClasses = {
  structure: StructureAgent,
  translator: TranslatorAgent,
  latex: LatexAgent,
  consistency: ConsistencyAgent,
  reviewer: ReviewerAgent,
  risk: RiskAgent
};

export class WorkflowEngine {
  constructor({ db, llm, emit }) {
    this.db = db;
    this.llm = llm;
    this.emit = emit;
  }

  orderAgents(selected) {
    const chosen = new Set(selected);
    const ordered = [];
    const visiting = new Set();
    const visited = new Set();

    const visit = (id) => {
      if (!chosen.has(id) || visited.has(id)) return;
      if (visiting.has(id)) throw new Error(`Circular dependency around ${id}`);
      visiting.add(id);
      const meta = getAgentMeta(id);
      if (!meta) throw new Error(`Unknown agent: ${id}`);
      for (const dep of meta.dependencies || []) {
        if (chosen.has(dep)) visit(dep);
      }
      visiting.delete(id);
      visited.add(id);
      ordered.push(id);
    };

    for (const id of selected) visit(id);
    return ordered;
  }

  async run(jobId) {
    const job = this.db.getJob(jobId);
    if (!job) throw new Error(`Job not found: ${jobId}`);
    const project = this.db.getProject(job.projectId);
    if (!project) throw new Error(`Project not found: ${job.projectId}`);

    const agentIds = this.orderAgents(job.agents?.length ? job.agents : agentRegistry.map((a) => a.id));
    const stages = agentIds.map((id) => ({
      id,
      name: getAgentMeta(id).name,
      status: 'pending',
      startedAt: null,
      completedAt: null,
      attempts: 0,
      error: null
    }));

    await this.db.updateJob(jobId, {
      status: 'running',
      startedAt: new Date().toISOString(),
      currentStage: agentIds[0] || null,
      stages,
      progress: 1
    });
    await this.log(jobId, 'info', `Workflow started with ${agentIds.length} agents.`);

    const context = {
      project,
      job: this.db.getJob(jobId),
      documentText: project.content || '',
      previousSummary: ''
    };

    const results = [];
    for (let index = 0; index < agentIds.length; index++) {
      const id = agentIds[index];
      if (this.db.getJob(jobId)?.status === 'cancelled') {
        await this.log(jobId, 'warn', `Workflow cancelled before ${id}.`, id);
        return this.db.getJob(jobId);
      }
      await this.runStage(jobId, id, context, results, index, agentIds.length);
    }

    const finalJob = this.db.getJob(jobId);
    const metrics = this.aggregateMetrics(finalJob.results || []);
    const exportPath = await this.createExportZip(jobId);
    await this.db.updateJob(jobId, {
      status: 'completed',
      progress: 100,
      currentStage: null,
      metrics,
      exportPath,
      completedAt: new Date().toISOString()
    });
    await this.log(jobId, 'info', `Workflow completed. Export: ${path.basename(exportPath)}`);
    this.emit(jobId, 'job:update', this.db.getJob(jobId));
    return this.db.getJob(jobId);
  }

  async runStage(jobId, agentId, context, results, index, total) {
    const meta = getAgentMeta(agentId);
    const AgentClass = agentClasses[agentId] || BaseAgent;
    const promptOverride = this.db.getPrompt(agentId)?.content;
    const prompt = promptOverride || await this.loadDefaultPrompt(agentId);
    const agent = new AgentClass({ id: agentId, name: meta.name, llm: this.llm, prompt, db: this.db });

    const maxAttempts = config.maxAgentRetries + 1;
    let attempt = 0;
    let lastError = null;

    while (attempt < maxAttempts) {
      attempt += 1;
      await this.patchStage(jobId, agentId, { status: 'running', startedAt: new Date().toISOString(), attempts: attempt });
      await this.db.updateJob(jobId, { currentStage: agentId, progress: Math.round((index / total) * 100) });
      await this.log(jobId, 'info', `${meta.name} running, attempt ${attempt}/${maxAttempts}.`, agentId);
      try {
        const result = await agent.run({
          ...context,
          job: this.db.getJob(jobId),
          previousSummary: results.map((r) => `## ${r.agentName}\nScore: ${r.score}\n${r.findings.map((f) => `- ${f.message}`).join('\n')}`).join('\n\n')
        });
        results.push(result);
        const job = this.db.getJob(jobId);
        await this.db.updateJob(jobId, {
          results: [...(job.results || []), result],
          progress: Math.round(((index + 1) / total) * 100)
        });
        await this.patchStage(jobId, agentId, { status: 'completed', completedAt: new Date().toISOString(), error: null });
        await this.log(jobId, 'info', `${meta.name} completed with score ${result.score}.`, agentId);
        this.emit(jobId, 'job:update', this.db.getJob(jobId));
        return result;
      } catch (err) {
        lastError = err;
        await this.patchStage(jobId, agentId, { status: 'failed', error: err.message });
        await this.log(jobId, 'error', `${meta.name} failed: ${err.message}`, agentId);
        if (attempt >= maxAttempts) break;
        await this.log(jobId, 'warn', `${meta.name} retrying...`, agentId);
      }
    }

    await this.db.updateJob(jobId, { status: 'failed', error: lastError?.message || 'Unknown agent failure', completedAt: new Date().toISOString() });
    this.emit(jobId, 'job:update', this.db.getJob(jobId));
    throw lastError;
  }

  async patchStage(jobId, agentId, patch) {
    const job = this.db.getJob(jobId);
    const stages = (job.stages || []).map((stage) => stage.id === agentId ? { ...stage, ...patch } : stage);
    await this.db.updateJob(jobId, { stages });
    this.emit(jobId, 'job:update', this.db.getJob(jobId));
  }

  async log(jobId, level, message, agentId = null) {
    await this.db.appendLog(jobId, { level, message, agentId });
    this.emit(jobId, 'job:log', this.db.getJob(jobId)?.logs?.at(-1));
  }

  async loadDefaultPrompt(agentId) {
    try {
      return await fs.readFile(path.join(config.projectRoot, 'server/prompts', `${agentId}.md`), 'utf8');
    } catch {
      return `You are ${agentId} agent. Return a structured report.`;
    }
  }

  aggregateMetrics(results) {
    const scores = results.map((r) => r.score).filter(Number.isFinite);
    const totalTokens = results.reduce((sum, r) => sum + (r.tokenUsage?.total || 0), 0);
    const findings = results.reduce((sum, r) => sum + (r.findings?.length || 0), 0);
    return {
      agentCount: results.length,
      avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      totalTokens,
      findingCount: findings,
      highRiskCount: results.flatMap((r) => r.findings || []).filter((f) => f.severity === 'high').length
    };
  }

  async createExportZip(jobId) {
    await ensureDir(config.artifactDir);
    const job = this.db.getJob(jobId);
    const exportPath = path.join(config.artifactDir, `${jobId}_export.zip`);
    await new Promise((resolve, reject) => {
      const output = createWriteStream(exportPath);
      const archive = archiver('zip', { zlib: { level: 9 } });
      output.on('close', resolve);
      archive.on('error', reject);
      archive.pipe(output);
      archive.append(JSON.stringify(job, null, 2), { name: 'job.json' });
      archive.append(this.renderExecutiveSummary(job), { name: 'executive-summary.md' });
      for (const result of job.results || []) {
        if (result.artifactPath) archive.file(result.artifactPath, { name: `reports/${result.artifactName}` });
      }
      archive.finalize();
    });
    return exportPath;
  }

  renderExecutiveSummary(job) {
    return `# Executive Summary\n\n` +
      `- Job: ${job.id}\n` +
      `- Status: ${job.status}\n` +
      `- Average Score: ${job.metrics?.avgScore ?? 'N/A'}\n` +
      `- Findings: ${job.metrics?.findingCount ?? 0}\n` +
      `- Total Tokens: ${job.metrics?.totalTokens ?? 0}\n\n` +
      (job.results || []).map((r) => `## ${r.agentName}\n\nScore: ${r.score}/100\n\n${(r.findings || []).map((f) => `- **${f.severity}** ${f.message}`).join('\n')}\n`).join('\n');
  }
}
