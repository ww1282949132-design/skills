import EventEmitter from 'events';
import { config } from '../config.js';
import { WorkflowEngine } from '../orchestrator/workflowEngine.js';

export class TaskQueue extends EventEmitter {
  constructor({ db, llm }) {
    super();
    this.db = db;
    this.llm = llm;
    this.queue = [];
    this.running = new Set();
    this.subscribers = new Map();
  }

  enqueue(jobId) {
    if (!this.queue.includes(jobId) && !this.running.has(jobId)) {
      this.queue.push(jobId);
      this.emitJob(jobId, 'job:queued', this.db.getJob(jobId));
      this.pump();
    }
  }

  async cancel(jobId) {
    this.queue = this.queue.filter((id) => id !== jobId);
    const job = await this.db.updateJob(jobId, { status: 'cancelled', completedAt: new Date().toISOString() });
    this.emitJob(jobId, 'job:update', job);
    return job;
  }

  subscribe(jobId, res) {
    if (!this.subscribers.has(jobId)) this.subscribers.set(jobId, new Set());
    this.subscribers.get(jobId).add(res);
    res.write(`event: snapshot\ndata: ${JSON.stringify(this.db.getJob(jobId))}\n\n`);
    return () => {
      this.subscribers.get(jobId)?.delete(res);
    };
  }

  emitJob(jobId, event, payload) {
    this.emit(event, { jobId, payload });
    const sinks = this.subscribers.get(jobId) || [];
    for (const res of sinks) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  }

  pump() {
    while (this.running.size < config.queueConcurrency && this.queue.length > 0) {
      const jobId = this.queue.shift();
      this.running.add(jobId);
      this.execute(jobId).finally(() => {
        this.running.delete(jobId);
        this.pump();
      });
    }
  }

  async execute(jobId) {
    const engine = new WorkflowEngine({
      db: this.db,
      llm: this.llm,
      emit: (id, event, payload) => this.emitJob(id, event, payload)
    });
    try {
      await engine.run(jobId);
    } catch (err) {
      await this.db.updateJob(jobId, { status: 'failed', error: err.message, completedAt: new Date().toISOString() });
      this.emitJob(jobId, 'job:update', this.db.getJob(jobId));
    }
  }
}
