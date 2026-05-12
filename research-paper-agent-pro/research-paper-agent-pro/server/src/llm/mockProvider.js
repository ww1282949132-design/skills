function keywordHits(text, words) {
  const lower = text.toLowerCase();
  return words.filter((w) => lower.includes(w.toLowerCase()));
}

export class MockProvider {
  constructor() {
    this.name = 'mock';
  }

  async generate({ system, user }) {
    await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 500));
    const input = `${system}\n${user}`;
    const hits = keywordHits(input, ['abstract', 'latex', 'table', 'figure', 's1', 's2', 's3', 'si-sdr', 'recognition', 'deployment', 'std', 'ablation']);
    const title = system.split('\n')[0].slice(0, 80);
    const text = `## Agent Summary\n\n${title}\n\nThe document was scanned with a rule-based mock LLM. Detected cues: ${hits.length ? hits.join(', ') : 'general paper structure'}.\n\n## Key Findings\n\n- The paper should make the evidence chain explicit: problem setting -> model design -> separation metrics -> qualitative recovery -> downstream recognition -> limitations.\n- Some claims need safer wording. Deployment and edge-side applicability should be described as potential unless hardware measurements are provided.\n- Repeated tables or duplicated stability analysis should be merged into the main result discussion to reduce redundancy.\n- LaTeX references, table captions, scene names such as S1/S2/S3, and metric definitions should be checked globally.\n- The downstream validation section should specify classifier architecture, input features, train/validation/test split, optimizer, epochs, and leakage prevention.\n\n## Recommended Actions\n\n1. Add a reproducibility paragraph before the result table.\n2. Add one consistency checklist covering symbols, scenes, metrics, and captions.\n3. Rewrite over-strong claims using evidence-bounded wording.\n4. Export a final QA report before submission.\n`;
    const approxInput = Math.ceil(input.length / 4);
    const approxOutput = Math.ceil(text.length / 4);
    return {
      text,
      usage: { input: approxInput, output: approxOutput, total: approxInput + approxOutput }
    };
  }
}
