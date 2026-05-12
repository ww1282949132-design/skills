import fs from 'fs/promises';
import path from 'path';

export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

export async function readTextIfPossible(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (['.txt', '.md', '.tex', '.bib', '.json', '.csv'].includes(ext)) {
    return await fs.readFile(filePath, 'utf8');
  }
  if (ext === '.pdf') {
    const stat = await fs.stat(filePath);
    return `[PDF uploaded: ${path.basename(filePath)}, size=${stat.size} bytes. MVP stores metadata; production version can connect a PDF parser.]`;
  }
  return `[Unsupported file type for text extraction: ${ext}]`;
}

export function safeName(name) {
  return String(name || 'file').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120);
}

export async function writeJson(filePath, value) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, JSON.stringify(value, null, 2), 'utf8');
}

export async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function appendJsonLine(filePath, item) {
  await ensureDir(path.dirname(filePath));
  await fs.appendFile(filePath, JSON.stringify(item) + '\n', 'utf8');
}
