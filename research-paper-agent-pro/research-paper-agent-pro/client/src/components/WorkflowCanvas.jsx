import React, { useMemo, useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { api } from '../api.js';

export default function WorkflowCanvas({ agents, presets, project, onJobCreated }) {
  const [mode, setMode] = useState('full-quality-gate');
  const [selected, setSelected] = useState([]);
  const [brief, setBrief] = useState('请对论文进行投稿前质量控制，重点检查英文表达、LaTeX、公式变量、图表引用、实验充分性和过度声称。');
  const [temperature, setTemperature] = useState(0.2);
  const [busy, setBusy] = useState(false);

  const activeAgents = useMemo(() => selected.length ? selected : (presets[mode] || []), [selected, presets, mode]);

  function toggle(id) {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  async function runWorkflow() {
    if (!project) return;
    setBusy(true);
    try {
      const { job } = await api.createWorkflow({ projectId: project.id, mode, agents: selected, brief, options: { temperature: Number(temperature) } });
      onJobCreated(job);
    } finally { setBusy(false); }
  }

  return (
    <div className="two-col wide-left">
      <section className="panel">
        <h3>Agent 编排</h3>
        {!project && <div className="alert">请先创建或选择一个项目。</div>}
        {project && <p className="muted">当前项目：{project.title}</p>}
        <label>工作流预设</label>
        <select value={mode} onChange={(e) => { setMode(e.target.value); setSelected([]); }}>
          {Object.keys(presets).map((key) => <option key={key} value={key}>{key}</option>)}
        </select>
        <label>任务要求</label>
        <textarea rows={5} value={brief} onChange={(e) => setBrief(e.target.value)} />
        <label>Temperature: {temperature}</label>
        <input type="range" min="0" max="1" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} />
        <button className="primary" disabled={busy || !project} onClick={runWorkflow}><PlayCircle size={16} /> Run Workflow</button>
      </section>

      <section className="panel">
        <h3>Agent DAG</h3>
        <div className="agent-grid">
          {agents.map((a) => (
            <button key={a.id} className={activeAgents.includes(a.id) ? 'agent-card active-agent' : 'agent-card'} onClick={() => toggle(a.id)}>
              <strong>{a.name}</strong>
              <span>{a.role}</span>
              <small>deps: {a.dependencies?.join(', ') || 'none'}</small>
            </button>
          ))}
        </div>
        <p className="muted">不手动选择时使用预设；手动选择后会按依赖自动排序。</p>
      </section>
    </div>
  );
}
