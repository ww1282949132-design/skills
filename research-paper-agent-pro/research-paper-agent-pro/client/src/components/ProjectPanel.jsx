import React, { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { api } from '../api.js';

export default function ProjectPanel({ projects, selectedProjectId, setSelectedProjectId, onChanged }) {
  const [title, setTitle] = useState('DSI-Net paper QA project');
  const [content, setContent] = useState('');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  async function createTextProject() {
    setBusy(true);
    try {
      await api.createProject({ title, content });
      setContent('');
      await onChanged();
    } finally { setBusy(false); }
  }

  async function uploadProject() {
    if (!files.length) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      for (const f of files) fd.append('files', f);
      await api.uploadProject(fd);
      setFiles([]);
      await onChanged();
    } finally { setBusy(false); }
  }

  return (
    <div className="two-col">
      <section className="panel">
        <h3>创建论文项目</h3>
        <label>项目标题</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
        <label>粘贴论文片段 / 摘要 / LaTeX</label>
        <textarea rows={12} value={content} onChange={(e) => setContent(e.target.value)} placeholder="粘贴 main.tex 片段、摘要或需要审校的章节..." />
        <div className="row">
          <button className="primary" disabled={busy || !content.trim()} onClick={createTextProject}>创建文本项目</button>
        </div>
        <hr />
        <label>上传文件，最多 5 个，每个 20MB</label>
        <input type="file" multiple accept=".tex,.txt,.md,.pdf,.bib" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        <button className="secondary" disabled={busy || !files.length} onClick={uploadProject}><UploadCloud size={16} /> 上传并创建项目</button>
      </section>

      <section className="panel">
        <h3>项目列表</h3>
        <div className="list">
          {projects.map((p) => (
            <button key={p.id} className={p.id === selectedProjectId ? 'list-item selected' : 'list-item'} onClick={() => setSelectedProjectId(p.id)}>
              <strong>{p.title}</strong>
              <span>{p.sourceType} · {new Date(p.createdAt).toLocaleString()}</span>
              <small>{p.files?.length ? `${p.files.length} files` : `${p.content?.length || 0} chars`}</small>
            </button>
          ))}
          {!projects.length && <p className="muted">暂无项目。</p>}
        </div>
      </section>
    </div>
  );
}
