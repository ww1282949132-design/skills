import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');

export const config = {
  projectRoot,
  port: Number(process.env.PORT || 8787),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  dataDir: path.resolve(projectRoot, process.env.DATA_DIR || 'server/data'),
  uploadDir: path.resolve(projectRoot, process.env.UPLOAD_DIR || 'server/uploads'),
  artifactDir: path.resolve(projectRoot, process.env.ARTIFACT_DIR || 'server/artifacts'),
  queueConcurrency: Number(process.env.QUEUE_CONCURRENCY || 2),
  maxAgentRetries: Number(process.env.MAX_AGENT_RETRIES || 1),
  llmProvider: process.env.LLM_PROVIDER || 'mock',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  llmTemperature: Number(process.env.LLM_TEMPERATURE || 0.2)
};
