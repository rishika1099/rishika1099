import { categoryStyle, type Category } from "@/data/projects";
import { richToText } from "@/lib/richHtml";

type Cluster = {
  label: string;
  /** the canonical Category name, when this hub is one of the site's tags */
  tag?: Category;
  emoji: string;
  color: string;
  x: number; // % of the canvas
  y: number;
  skills: string[];
};

// Hubs that are project tags take their colour and face from the same table the
// chips on a project card use, so a "Computer Vision" pill and the Computer
// Vision hub are the same colour everywhere on the site. Other skills carry their own tint.
const hub = (tag: Category, label: string, x: number, y: number, skills: string[]): Cluster => ({
  label,
  tag,
  emoji: categoryStyle[tag].emoji,
  color: categoryStyle[tag].color,
  x,
  y,
  skills,
});

const defaults: Cluster[] = [
  hub("Generative AI", "Generative AI", 13, 10, ["RAG", "Embeddings", "Fine-tuning", "Prompting", "LangChain", "Graph RAG", "Hybrid Retrieval", "Multimodal AI"]),
  hub("Agentic AI", "Agentic AI", 38, 10, ["Multi-Agent", "Tool Use", "Planning", "Orchestration"]),
  hub("NLP", "NLP", 62, 10, ["Text Classification", "Transformers", "Embeddings", "TF-IDF"]),
  hub("Causal Inference", "Causal Inference", 87, 10, ["ATE / CATE", "Mediation", "Counterfactuals", "DoWhy"]),

  hub("High Performance Machine Learning", "High Performance ML", 13, 30, ["Quantization", "Sparsity", "GPU Inference", "Triton", "KV Cache Optimization", "Inference Benchmarking"]),
  hub("Deep Learning", "Deep Learning", 38, 30, ["Neural Networks", "Transfer Learning", "PyTorch", "TensorFlow", "CNNs", "ResNet"]),
  hub("Machine Learning", "Machine Learning", 62, 30, ["Regression", "Classification", "Unsupervised Learning", "scikit-learn", "XGBoost", "SHAP", "Feature Engineering", "Hyperparameter Tuning", "Optuna", "SMOTE"]),
  hub("Statistical Modeling", "Statistical Modeling", 87, 30, ["Hypothesis Testing", "A/B Testing", "Bayesian", "R"]),

  hub("Computer Vision", "Computer Vision", 13, 50, ["Image Classification", "Object Detection", "OpenCV", "YOLO"]),
  hub("Predictive Analysis", "Predictive Analysis", 38, 50, ["Forecasting", "Time Series", "Risk Scoring"]),
  hub("Internet of Things", "Internet of Things", 62, 50, ["Sensors", "Edge Devices", "Wokwi", "Real-time Alerts"]),
  hub("Cybersecurity", "Cybersecurity", 87, 50, ["Anomaly Detection", "Malware Analysis", "Cryptography"]),

  { label: "Web Development", emoji: "🌐", color: "#bfe0e3", x: 13, y: 70, skills: ["React", "Next.js", "TypeScript", "Tailwind", "FastAPI"] },
  { label: "Data & Cloud", emoji: "☁️", color: "#f8d4bd", x: 38, y: 70, skills: ["Python", "SQL", "Spark", "Databricks", "Docker", "AWS"] },
  { label: "Reinforcement Learning", emoji: "🎮", color: "#c5ead6", x: 62, y: 70, skills: ["Offline RL", "Multi-Armed Bandits", "Thompson Sampling", "Curriculum Learning"] },
  { label: "Responsible AI", emoji: "🛡️", color: "#f8caca", x: 87, y: 70, skills: ["Fairness Auditing", "Explainability", "LLM Evaluation", "Red Teaming"] },
  { label: "Data Visualization", emoji: "📊", color: "#f9dfa9", x: 23, y: 90, skills: ["Tableau", "Streamlit", "R Shiny"] },
  { label: "Databases", emoji: "🗄️", color: "#c5def9", x: 50, y: 90, skills: ["PostgreSQL", "MongoDB", "ChromaDB", "FAISS"] },
  { label: "LLM Alignment", emoji: "🧭", color: "#e2caf5", x: 77, y: 90, skills: ["RLHF", "RLVR"] },
];

const keyFor = (label: string) => "about.skills." + label.toLowerCase().replace(/[^a-z]+/g, "-");

export const skillCopy = Object.fromEntries(defaults.flatMap(({ label, skills }) => [
  [keyFor(label), { page: "about", label: label + " heading", text: label }],
  [keyFor(label) + ".items", { page: "about", label: label + " skills (comma separated)", text: skills.join(", ") }],
]));

export function skillClusters(copy: Record<string, string>) {
  return defaults.map(c => {
    const key = keyFor(c.label);
    const items = richToText(copy[key + ".items"] || "", 1200);
    return {
      ...c,
      id: c.tag ?? c.label,
      label: richToText(copy[key] || "", 60) || c.label,
      skills: items ? [...new Set(items.split(/[,\n]/).map(s => s.trim()).filter(Boolean))] : c.skills,
    };
  });
}

export type SkillCluster = ReturnType<typeof skillClusters>[number];
