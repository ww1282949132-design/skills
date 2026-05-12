import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { config } from '../config.js';
import { db } from '../storage/fileDb.js';
import { agentRegistry } from '../agents/registry.js';

export const promptsRouter = express.Router();

async function readDefault(agentId) {
  try {
    return await fs.readFile(path.join(config.projectRoot, 'server/prompts', `${agentId}.md`), 'utf8');
  } catch {
    return '';
  }
}

promptsRouter.get('/', async (_req, res) => {
  const prompts = [];
  for (const agent of agentRegistry) {
    const override = db.getPrompt(agent.id);
    prompts.push({
      agentId: agent.id,
      agentName: agent.name,
      content: override?.content || await readDefault(agent.id),
      isOverride: Boolean(override),
      updatedAt: override?.updatedAt || null
    });
  }
  res.json({ prompts });
});

promptsRouter.put('/:agentId', async (req, res, next) => {
  try {
    const agentId = req.params.agentId;
    const content = String(req.body.content || '');
    if (!agentRegistry.some((a) => a.id === agentId)) return res.status(404).json({ error: 'Agent not found' });
    const prompt = await db.setPrompt(agentId, content);
    res.json({ prompt });
  } catch (err) {
    next(err);
  }
});
