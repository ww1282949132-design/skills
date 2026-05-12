import { BaseAgent } from './baseAgent.js';

export class StructureAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nFocus on: research motivation, method-to-experiment alignment, section-level logic, missing reproducibility details, and whether the paper forms a complete evidence chain.`;
  }
}

export class TranslatorAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nFocus on: academic English rewriting, terminology table, sentence-level problems, over-literal translation, and abstract/introduction polish priorities. Do not fabricate experimental data.`;
  }
}

export class LatexAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nFocus on: LaTeX risks, formula numbering, undefined variables, figure/table references, BibTeX citations, table caption style, compilation issues, and PDF-facing formatting risks.`;
  }
}

export class ConsistencyAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nFocus on: symbol consistency, metric consistency, scenario names such as S1/S2/S3, repeated tables, duplicated claims, figure-table-text alignment, and terminology drift.`;
  }
}

export class ReviewerAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nAct as a strict journal reviewer. Return major concerns, minor concerns, required experiments, missing controls, and accept/revise risk. Keep criticism concrete and actionable.`;
  }
}

export class RiskAgent extends BaseAgent {
  buildUserPrompt(context) {
    return `${super.buildUserPrompt(context)}\n\nFocus on submission risk: exaggerated deployment claims, data leakage, insufficient downstream validation, statistical reliability, unclear hardware/runtime claims, and unsupported generalization.`;
  }
}
