export const agentRegistry = [
  {
    id: 'structure',
    name: 'Structure Agent',
    role: '章节结构与逻辑链路审查',
    description: '识别摘要、引言、方法、实验、结论之间的逻辑断点和缺失论证。',
    dependencies: []
  },
  {
    id: 'translator',
    name: 'Academic Translator Agent',
    role: '学术英文改写与术语统一',
    description: '将中文/弱英文表达改写为更规范的论文英文，并输出术语表。',
    dependencies: ['structure']
  },
  {
    id: 'latex',
    name: 'LaTeX QA Agent',
    role: 'LaTeX、公式、图表、引用审校',
    description: '检查公式变量、图表编号、引用缺失、BibTeX、编译风险。',
    dependencies: ['structure']
  },
  {
    id: 'consistency',
    name: 'Consistency Agent',
    role: '全局一致性检查',
    description: '检查术语、指标、场景编号、表格数据和图题是否前后一致。',
    dependencies: ['structure', 'translator', 'latex']
  },
  {
    id: 'reviewer',
    name: 'Reviewer Simulation Agent',
    role: '审稿人式批判与问题清单',
    description: '模拟审稿人，从创新性、实验充分性、可信度、复现性角度提出问题。',
    dependencies: ['structure', 'consistency']
  },
  {
    id: 'risk',
    name: 'Submission Risk Agent',
    role: '投稿风险与过度声称检查',
    description: '检查过度声称、数据泄漏风险、控制变量不足、部署表述风险。',
    dependencies: ['reviewer']
  }
];

export function getAgentMeta(agentId) {
  return agentRegistry.find((a) => a.id === agentId);
}

export const workflowPresets = {
  'quick-scan': ['structure', 'latex', 'reviewer'],
  'translation-pack': ['structure', 'translator', 'consistency'],
  'full-quality-gate': ['structure', 'translator', 'latex', 'consistency', 'reviewer', 'risk']
};
