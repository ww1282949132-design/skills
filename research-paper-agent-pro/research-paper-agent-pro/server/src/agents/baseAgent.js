import fs from 'fs/promises';
import path from 'path';
import { config } from '../config.js';
import { ensureDir } from '../utils/files.js';

export class BaseAgent {
  constructor({ id, name, llm, prompt, db }) {
    this.id = id;
    this.name = name;
    this.llm = llm;
    this.prompt = prompt;
    this.db = db;
  }

  buildSystemPrompt() {
    return this.prompt || `You are ${this.name}. Return a concise academic paper QA report.`;
  }

  buildUserPrompt(context) {
    return [
      `Project title: ${context.project.title}`,
      `Task brief: ${context.job.brief || 'No extra brief.'}`,
      `Document excerpt:\n${context.documentText.slice(0, 12000)}`,
      `Previous agent results:\n${context.previousSummary || 'None'}`
    ].join('\n\n');
  }

  async run(context) {
    const startedAt = Date.now();
    const response = await this.llm.generate({
      system: this.buildSystemPrompt(),
      user: this.buildUserPrompt(context),
      temperature: context.job.options.temperature ?? config.llmTemperature
    });

    const findings = this.extractFindings(response.text);
    const score = this.score(findings, response.text);
    const artifactName = `${context.job.id}_${this.id}_report.md`;
    const artifactPath = path.join(config.artifactDir, artifactName);
    await ensureDir(config.artifactDir);
    await fs.writeFile(artifactPath, this.renderReport(context, response.text, findings, score), 'utf8');

    return {
      agentId: this.id,
      agentName: this.name,
      text: response.text,
      findings,
      score,
      tokenUsage: response.usage || { input: 0, output: 0, total: 0 },
      artifactName,
      artifactPath,
      elapsedMs: Date.now() - startedAt
    };
  }

  extractFindings(text) {
    const lines = String(text).split('\n');
    const bullets = lines
      .filter((line) => /^\s*[-*\d.)]+\s+/.test(line))
      .map((line) => line.replace(/^\s*[-*\d.)]+\s+/, '').trim())
      .filter(Boolean)
      .slice(0, 12);
    if (bullets.length) return bullets.map((message, idx) => ({ id: `${this.id}-${idx + 1}`, severity: idx < 2 ? 'high' : 'medium', message }));
    return [{ id: `${this.id}-1`, severity: 'medium', message: 'No structured bullets returned; review the narrative report.' }];
  }

  score(findings, text) {
    const high = findings.filter((f) => f.severity === 'high').length;
    const medium = findings.filter((f) => f.severity === 'medium').length;
    const base = 86 - high * 6 - medium * 2 - Math.min(10, Math.floor(String(text).length / 3000));
    return Math.max(50, Math.min(95, base));
  }

  renderReport(context, text, findings, score) {
    return `# ${this.name} Report\n\n` +
      `- Job: ${context.job.id}\n` +
      `- Project: ${context.project.title}\n` +
      `- Score: ${score}/100\n` +
      `- Generated at: ${new Date().toISOString()}\n\n` +
      `## Findings\n\n` +
      findings.map((f) => `- **${f.severity}**: ${f.message}`).join('\n') +
      `\n\n## Detailed Report\n\n${text}\n`;
  }
}
