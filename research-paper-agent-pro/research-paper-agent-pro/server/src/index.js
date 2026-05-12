import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { ensureDir } from './utils/files.js';
import { db } from './storage/fileDb.js';
import { projectsRouter } from './routes/projects.js';
import { createJobsRouter } from './routes/jobs.js';
import { promptsRouter } from './routes/prompts.js';
import { agentRegistry, workflowPresets } from './agents/registry.js';
import { createLlmProvider } from './llm/index.js';
import { TaskQueue } from './queue/taskQueue.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

await ensureDir(config.dataDir);
await ensureDir(config.uploadDir);
await ensureDir(config.artifactDir);
await db.init();

const app = express();
const llm = createLlmProvider();
const queue = new TaskQueue({ db, llm });

app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'research-paper-agent-pro',
    version: '0.2.0',
    provider: llm.name,
    time: new Date().toISOString(),
    queue: { running: queue.running.size, waiting: queue.queue.length }
  });
});

app.get('/api/agents', (_req, res) => {
  res.json({ agents: agentRegistry, presets: workflowPresets });
});

app.post('/api/llm/test', async (_req, res, next) => {
  try {
    const result = await llm.generate({ system: 'You are a test agent.', user: 'Return one short sentence that the provider is working.' });
    res.json({ provider: llm.name, result });
  } catch (err) {
    next(err);
  }
});

app.use('/api/projects', projectsRouter);
app.use('/api/jobs', createJobsRouter(queue));
app.use('/api/prompts', promptsRouter);

if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve(config.projectRoot, 'dist/client');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Research Paper Agent Pro API running on http://localhost:${config.port}`);
});
