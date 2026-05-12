import express from 'express';
import multer from 'multer';
import path from 'path';
import { nanoid } from 'nanoid';
import { config } from '../config.js';
import { db } from '../storage/fileDb.js';
import { ensureDir, readTextIfPossible, safeName } from '../utils/files.js';

export const projectsRouter = express.Router();

await ensureDir(config.uploadDir);
const storage = multer.diskStorage({
  destination: async (_req, _file, cb) => {
    await ensureDir(config.uploadDir);
    cb(null, config.uploadDir);
  },
  filename: (_req, file, cb) => cb(null, `${Date.now()}_${nanoid(6)}_${safeName(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024, files: 5 } });

projectsRouter.get('/', (_req, res) => {
  res.json({ projects: db.listProjects() });
});

projectsRouter.post('/', async (req, res, next) => {
  try {
    const project = await db.createProject({
      title: req.body.title,
      description: req.body.description,
      content: req.body.content,
      sourceType: 'text'
    });
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

projectsRouter.post('/upload', upload.array('files', 5), async (req, res, next) => {
  try {
    const files = [];
    const chunks = [];
    for (const file of req.files || []) {
      const text = await readTextIfPossible(file.path);
      files.push({
        originalName: file.originalname,
        storedName: path.basename(file.path),
        mimetype: file.mimetype,
        size: file.size,
        path: file.path
      });
      chunks.push(`\n\n--- FILE: ${file.originalname} ---\n\n${text}`);
    }
    const project = await db.createProject({
      title: req.body.title || files[0]?.originalName || 'Uploaded Paper Project',
      description: req.body.description || '',
      sourceType: 'upload',
      content: chunks.join('\n'),
      files
    });
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

projectsRouter.get('/:id', (req, res) => {
  const project = db.getProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json({ project });
});

projectsRouter.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await db.deleteProject(req.params.id);
    res.json({ deleted });
  } catch (err) {
    next(err);
  }
});
