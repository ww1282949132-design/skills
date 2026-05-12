import React from 'react';
import { api } from '../api.js';

export default function AgentReport({ job }) {
  if (!job) return <section className="panel"><h3>报告</h3><p className="muted">请选择一个任务。</p></section>;
  return (
    <div className="report-layout">
      <section className="panel report-head">
        <h3>{job.title}</h3>
        <div className="metric-row">
          <Metric label="Status" value={job.status} />
          <Metric label="Avg Score" value={job.metrics?.avgScore ?? '-'} />
          <Metric label="Findings" value={job.metrics?.findingCount ?? 0} />
          <Metric label="Tokens" value={job.metrics?.totalTokens ?? 0} />
        </div>
        {job.exportPath && <a className="primary linkbtn" href={api.exportUrl(job.id)}>导出报告 zip</a>}
      </section>
      {(job.results || []).map((r) => (
        <section className="panel" key={r.agentId}>
          <div className="report-title"><h3>{r.agentName}</h3><span className="score">{r.score}/100</span></div>
          <h4>Findings</h4>
          <ul className="findings">{(r.findings || []).map((f) => <li key={f.id} className={f.severity}><b>{f.severity}</b>{f.message}</li>)}</ul>
          <h4>Detailed Report</h4>
          <pre className="report-text">{r.text}</pre>
        </section>
      ))}
      {!job.results?.length && <section className="panel"><p className="muted">任务尚未产生报告。</p></section>}
    </div>
  );
}

function Metric({ label, value }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong></div>;
}
