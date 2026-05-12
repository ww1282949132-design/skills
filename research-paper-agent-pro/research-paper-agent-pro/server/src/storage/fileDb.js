import path from 'path';
import { nanoid } from 'nanoid';
import { config } from '../config.js';
import { ensureDir, readJson, writeJson } from '../utils/files.js';

const dbFile = path.join(config.dataDir, 'db.json');

const initialState = {
  projects: [],
  jobs: [],
  prompts: {},
  settings: {
    createdAt: new Date().toISOString(),
    version: '0.2.0'
  }
};

export class FileDb {
  constructor() {
    this.state = initialState;
  }

  async init() {
    await ensureDir(config.dataDir);
    this.state = await readJson(dbFile, initialState);
    this.state.projects ||= [];
    this.state.jobs ||= [];
    this.state.prompts ||= {};
    await this.save();
  }

  async save() {
    await writeJson(dbFile, this.state);
  }

  listProjects() {
    return [...this.state.projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getProject(id) {
    return this.state.projects.find((p) => p.id === id);
  }

  async createProject(input) {
    const project = {
      id: nanoid(10),
      title: input.title || 'Untitled Research Paper',
      description: input.description || '',
      sourceType: input.sourceType || 'text',
      content: input.content || '',
      files: input.files || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.state.projects.push(project);
    await this.save();
    return project;
  }

  async deleteProject(id) {
    const before = this.state.projects.length;
    this.state.projects = this.state.projects.filter((p) => p.id !== id);
    await this.save();
    return this.state.projects.length !== before;
  }

  listJobs() {
    return [...this.state.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getJob(id) {
    return this.state.jobs.find((j) => j.id === id);
  }

  async createJob(input) {
    const job = {
      id: nanoid(12),
      projectId: input.projectId,
      title: input.title || 'Research Paper Quality Gate',
      brief: input.brief || '',
      mode: input.mode || 'full-quality-gate',
      agents: input.agents || [],
      options: input.options || {},
      status: 'queued',
      progress: 0,
      currentStage: null,
      stages: [],
      logs: [],
      results: [],
      metrics: {},
      exportPath: null,
      error: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null
    };
    this.state.jobs.push(job);
    await this.save();
    return job;
  }

  async updateJob(id, patch) {
    const job = this.getJob(id);
    if (!job) return null;
    Object.assign(job, patch, { updatedAt: new Date().toISOString() });
    await this.save();
    return job;
  }

  async appendLog(jobId, log) {
    const job = this.getJob(jobId);
    if (!job) return null;
    job.logs.push({
      id: nanoid(8),
      time: new Date().toISOString(),
      level: log.level || 'info',
      message: log.message || '',
      agentId: log.agentId || null
    });
    job.updatedAt = new Date().toISOString();
    await this.save();
    return job;
  }

  getPrompt(agentId) {
    return this.state.prompts[agentId] || null;
  }

  async setPrompt(agentId, content) {
    this.state.prompts[agentId] = { content, updatedAt: new Date().toISOString() };
    await this.save();
    return this.state.prompts[agentId];
  }
}

export const db = new FileDb();
