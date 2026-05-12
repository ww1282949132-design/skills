import { config } from '../config.js';
import { MockProvider } from './mockProvider.js';
import { OpenAICompatibleProvider } from './openaiProvider.js';

export function createLlmProvider() {
  if (config.llmProvider === 'openai-compatible' || config.llmProvider === 'openai') {
    return new OpenAICompatibleProvider();
  }
  return new MockProvider();
}
