import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function PromptLab() {
  const [prompts, setPrompts] = useState([]);
  const [active, setActive] = useState(null);
  const [content, setContent] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const data = await api.listPrompts();
    setPrompts(data.prompts || []);
    if (!active && data.prompts?.[0]) {
      setActive(data.prompts[0].agentId);
      setContent(data.prompts[0].content);
    }
  }

  useEffect(() => { load(); }, []);

  function choose(p) {
    setActive(p.agentId);
    setContent(p.content);
    setMessage('');
  }

  async function save() {
    await api.updatePrompt(active, content);
    setMessage('已保存提示词覆盖版本。');
    await load();
  }

  return (
    <div className="two-col">
      <section className="panel">
        <h3>Agent 提示词</h3>
        <div className="list">
          {prompts.map((p) => <button key={p.agentId} className={active === p.agentId ? 'list-item selected' : 'list-item'} onClick={() => choose(p)}><strong>{p.agentName}</strong><span>{p.isOverride ? 'custom override' : 'default prompt'}</span></button>)}
        </div>
      </section>
      <section className="panel">
        <h3>Prompt Editor</h3>
        <textarea rows={20} value={content} onChange={(e) => setContent(e.target.value)} />
        <button className="primary" onClick={save}>保存提示词</button>
        {message && <p className="muted">{message}</p>}
      </section>
    </div>
  );
}
