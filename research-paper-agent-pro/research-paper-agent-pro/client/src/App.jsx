import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Bot, FileText, Gauge, GitBranch, Layers, PlayCircle, Settings, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from './api.js';
import ProjectPanel from './components/ProjectPanel.jsx';
import WorkflowCanvas from './components/WorkflowCanvas.jsx';
import JobBoard from './components/JobBoard.jsx';
import AgentReport from './components/AgentReport.jsx';
import PromptLab from './components/PromptLab.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: Gauge },
  { id: 'projects', label: 'Projects', icon: FileText },
  { id: 'workflow', label: 'Workflow', icon: GitBranch },
  { id: 'jobs', label: 'Queue', icon: Activity },
  { id: 'reports', label: 'Reports', icon: ShieldCheck },
  { id: 'prompts', label: 'Prompt Lab', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings }
];

export default function App() {
  const [active, setActive] = useState('dashboard');
  const [health, setHealth] = useState(null);
  const [agents, setAgents] = useState([]);
  const [presets, setPresets] = useState({});
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [error, setError] = useState('');

  async function refreshAll() {
    try {
      const [h, a, p, j] = await Promise.all([api.health(), api.agents(), api.listProjects(), api.listJobs()]);
      setHealth(h);
      setAgents(a.agents || []);
      setPresets(a.presets || {});
      setProjects(p.projects || []);
      setJobs(j.jobs || []);
      if (!selectedProjectId && p.projects?.[0]) setSelectedProjectId(p.projects[0].id);
      if (!selectedJobId && j.jobs?.[0]) setSelectedJobId(j.jobs[0].id);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refreshAll();
    const t = setInterval(refreshAll, 4000);
    return () => clearInterval(t);
  }, []);

  const selectedProject = useMemo(() => projects.find((p) => p.id === selectedProjectId), [projects, selectedProjectId]);
  const selectedJob = useMemo(() => jobs.find((j) => j.id === selectedJobId), [jobs, selectedJobId]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Layers size={22} /></div>
          <div>
            <h1>Paper Agent Pro</h1>
            <p>Multi-Agent QA Console</p>
          </div>
        </div>
        <nav>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} className={active === tab.id ? 'nav-item active' : 'nav-item'} onClick={() => setActive(tab.id)}>
                <Icon size={18} /> {tab.label}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <span className="pill">{health?.provider || 'mock'}</span>
          <span className="muted">API {health?.ok ? 'online' : 'offline'}</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h2>科研论文多 Agent 审校与投稿质量控制系统</h2>
            <p>上传论文片段，编排 Agent，运行队列，输出可导出的质量报告。</p>
          </div>
          <button className="primary" onClick={refreshAll}>刷新状态</button>
        </header>

        {error && <div className="alert">{error}</div>}

        {active === 'dashboard' && (
          <Dashboard health={health} agents={agents} projects={projects} jobs={jobs} setActive={setActive} />
        )}
        {active === 'projects' && (
          <ProjectPanel projects={projects} selectedProjectId={selectedProjectId} setSelectedProjectId={setSelectedProjectId} onChanged={refreshAll} />
        )}
        {active === 'workflow' && (
          <WorkflowCanvas agents={agents} presets={presets} project={selectedProject} onJobCreated={(job) => { setSelectedJobId(job.id); refreshAll(); setActive('jobs'); }} />
        )}
        {active === 'jobs' && (
          <JobBoard jobs={jobs} selectedJobId={selectedJobId} setSelectedJobId={setSelectedJobId} onChanged={refreshAll} />
        )}
        {active === 'reports' && (
          <AgentReport job={selectedJob} refreshAll={refreshAll} />
        )}
        {active === 'prompts' && <PromptLab agents={agents} />}
        {active === 'settings' && <SettingsPanel health={health} />}
      </main>
    </div>
  );
}

function Dashboard({ health, agents, projects, jobs, setActive }) {
  const running = jobs.filter((j) => j.status === 'running').length;
  const completed = jobs.filter((j) => j.status === 'completed').length;
  const cards = [
    { label: 'Agents', value: agents.length, hint: '内置审校角色' },
    { label: 'Projects', value: projects.length, hint: '论文项目' },
    { label: 'Running', value: running, hint: '正在执行' },
    { label: 'Completed', value: completed, hint: '已完成报告' }
  ];
  return (
    <motion.div className="grid" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      {cards.map((card) => <StatCard key={card.label} {...card} />)}
      <section className="panel wide">
        <h3>系统链路</h3>
        <div className="pipeline">
          {['Project Input', 'Queue', 'Structure', 'Translation', 'LaTeX QA', 'Consistency', 'Reviewer', 'Risk Gate', 'Export'].map((x) => <span key={x}>{x}</span>)}
        </div>
      </section>
      <section className="panel">
        <h3>下一步</h3>
        <p>先创建项目，再运行 Full Quality Gate。默认 mock provider 可直接演示，不需要 API Key。</p>
        <button className="primary" onClick={() => setActive('projects')}><PlayCircle size={16} /> 创建项目</button>
      </section>
      <section className="panel">
        <h3>运行状态</h3>
        <pre className="codebox">{JSON.stringify(health, null, 2)}</pre>
      </section>
    </motion.div>
  );
}

function StatCard({ label, value, hint }) {
  return <section className="panel stat"><span>{label}</span><strong>{value}</strong><small>{hint}</small></section>;
}
