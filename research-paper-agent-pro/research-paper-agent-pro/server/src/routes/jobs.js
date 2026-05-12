import express from 'express';
import path from 'path';
import { z } from 'zod';
import { db } from '../storage/fileDb.js';
import { agentRegistry, workflowPresets } from '../agents/registry.js';

export function createJobsRouter(queue) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json({ jobs: db.listJobs(), queue: { running: queue.running.size, waiting: queue.queue.length } });
  });

  router.post('/workflows', async (req, res, next) => {
    try {
      const schema = z.object({
        projectId: z.string(),
        title: z.string().optional(),
        brief: z.string().optional(),
        mode: z.string().default('full-quality-gate'),
        agents: z.array(z.string()).optional(),
        options: z.object({ temperature: z.number().optional() }).optional()
      });
      const input = schema.parse(req.body);
      const project = db.getProject(input.projectId);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      const agents = input.agents?.length ? input.agents : (workflowPresets[input.mode] || workflowPresets['full-quality-gate']);
      const job = await db.createJob({ ...input, agents });
      queue.enqueue(job.id);
      res.status(201).json({ job });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', (req, res) => {
    const job = db.getJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    res.json({ job });
  });

  router.post('/:id/cancel', async (req, res, next) => {
    try {
      const job = db.getJob(req.params.id);
      if (!job) return res.status(404).json({ error: 'Job not found' });
      const updated = await queue.cancel(req.params.id);
      res.json({ job: updated });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/events', (req, res) => {
    const job = db.getJob(req.params.id);
    if (!job) return res.status(404).end();
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    const unsubscribe = queue.subscribe(req.params.id, res);
    req.on('close', unsubscribe);
  });

  router.get('/:id/export', (req, res) => {
    const job = db.getJob(req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (!job.exportPath) return res.status(400).json({ error: 'Export is not ready yet' });
    res.download(job.exportPath, path.basename(job.exportPath));
  });

  router.get('/meta/agents/list', (_req, res) => {
    res.json({ agents: agentRegistry, presets: workflowPresets });
  });

  return router;
}
