import React, { useState } from 'react';
import { api } from '../api.js';

export default function SettingsPanel({ health }) {
  const [result, setResult] = useState(null);
  async function test() {
    const data = await api.testLlm();
    setResult(data);
  }
  return (
    <div className="two-col">
      <section className="panel">
        <h3>Provider 状态</h3>
        <pre className="codebox">{JSON.stringify(health, null, 2)}</pre>
        <button className="secondary" onClick={test}>测试 LLM Provider</button>
        {result && <pre className="codebox">{JSON.stringify(result, null, 2)}</pre>}
      </section>
      <section className="panel">
        <h3>.env 配置说明</h3>
        <pre className="codebox">{`LLM_PROVIDER=mock
# 或者
LLM_PROVIDER=openai-compatible
OPENAI_API_KEY=your-key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4.1-mini
QUEUE_CONCURRENCY=2`}</pre>
        <p className="muted">默认 mock 模式适合录屏和展示。接真实模型后，报告会由真实 LLM 生成。</p>
      </section>
    </div>
  );
}
