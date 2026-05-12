import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function JobBoard({ jobs, selectedJobId, setSelectedJobId, onChanged }) {
  const [liveJob, setLiveJob] = useState(null);

  useEffect(() => {
    if (!selectedJobId) return;
    const es = new EventSource(api.eventSourceUrl(selectedJobId));
    es.addEventListener('snapshot', (e) => setLiveJob(JSON.parse(e.data)));
    es.addEventListener('job:update', (e) => setLiveJob(JSON.parse(e.data)));
    es.addEventListener('job:log', () => onChanged());
    return () => es.close();
  }, [selectedJobId]);

  const job = liveJob || jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="two-col">
      <section className="panel">
        <h3>任务队列</h3>
        <div className="list">
          {jobs.map((j) => (
            <button key={j.id} className={j.id === selectedJobId ? 'list-item selected' : 'list-item'} onClick={() => { setSelectedJobId(j.id); setLiveJob(null); }}>
              <strong>{j.title}</strong>
              <span>{j.status} · {j.progress}% · {new Date(j.createdAt).toLocaleString()}</span>
              <small>{j.agents?.join(' -> ')}</small>
            </button>
          ))}
          {!jobs.length && <p className="muted">暂无任务。</p>}
        </div>
      </section>
      <section className="panel">
        <h3>实时执行详情</h3>
        {!job && <p className="muted">请选择任务。</p>}
        {job && (
          <>
            <div className="progress"><span style={{ width: `${job.progress || 0}%` }} /></div>
            <div className="row"><span className={`status ${job.status}`}>{job.status}</span><span>{job.progress}%</span></div>
            <div className="stage-list">
              {(job.stages || []).map((s) => <div key={s.id} className={`stage ${s.status}`}><b>{s.name}</b><span>{s.status}</span><small>{s.error}</small></div>)}
            </div>
            <h4>Logs</h4>
            <div className="logbox">
              {(job.logs || []).slice().reverse().map((l) => <p key={l.id}><span>{new Date(l.time).toLocaleTimeString()}</span> [{l.level}] {l.agentId ? `${l.agentId}: ` : ''}{l.message}</p>)}
            </div>
            {job.status === 'running' && <button className="danger" onClick={async () => { await api.cancelJob(job.id); onChanged(); }}>取消任务</button>}
          </>
        )}
      </section>
    </div>
  );
}
