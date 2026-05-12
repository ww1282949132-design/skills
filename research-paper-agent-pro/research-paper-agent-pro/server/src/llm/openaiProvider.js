import { config } from '../config.js';

export class OpenAICompatibleProvider {
  constructor() {
    this.name = 'openai-compatible';
  }

  async generate({ system, user, temperature = 0.2 }) {
    if (!config.openaiApiKey) {
      throw new Error('OPENAI_API_KEY is empty. Use LLM_PROVIDER=mock or set an API key.');
    }
    const url = `${config.openaiBaseUrl.replace(/\/$/, '')}/chat/completions`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.openaiApiKey}`
      },
      body: JSON.stringify({
        model: config.openaiModel,
        temperature,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ]
      })
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`LLM request failed: ${response.status} ${body.slice(0, 300)}`);
    }
    const data = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      usage: data.usage || { input: 0, output: 0, total: 0 }
    };
  }
}
