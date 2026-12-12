// Match explicit terms and close wording variants, never infer an unlisted skill.
const variants: Record<string, string[]> = {
  "causal inference": ["causal", "propensity", "IPTW"],
  experimentation: ["experiment", "experiments", "experimental"],
  "a/b testing": ["A/B test", "A/B tests", "A/B testing"],
  "statistical modeling": ["statistical", "regression"],
  "predictive modeling": ["predictive", "forecast", "forecasting"],
  explainability: ["explainability", "explainable", "SHAP"],
  "fairness auditing": ["fairness", "bias audit"],
  "model training": ["training", "trained"],
  evaluation: ["evaluation", "evaluated", "eval", "benchmark", "benchmarked"],
  "evaluation harnesses": ["evaluation", "eval", "harness", "benchmark"],
  "inference optimisation": ["inference", "decoding", "KV-cache"],
  quantisation: ["quantisation", "quantization", "quantized"],
  pipelines: ["pipeline", "pipelines"],
  deployment: ["deployment", "deployed"],
  testing: ["testing", "tests", "test suite"],
  "llm systems": ["LLM", "LLMs", "language model", "language models"],
  "llm products": ["LLM", "LLMs", "language model", "language models"],
  "agent orchestration": ["orchestration", "multi-agent", "agents"],
  "workflow automation": ["automation", "automated", "Blue Prism"],
  "power platform": ["Power BI", "Power Apps", "Power Automate"],
  "context engineering": ["context engineering", "context layer", "context minimization"],
  nlp: ["NLP", "natural language"],
  rag: ["RAG", "retrieval-augmented"],
};

export function matchesSkill(text: string, skill: string): boolean {
  const plain = text.replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
  return [skill, ...(variants[skill.toLowerCase()] ?? [])].some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[ -]+/g, "[\\s-]+");
    return new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "iu").test(plain);
  });
}
