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
// Vision hub are the same colour everywhere on the site.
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

  hub("Web Development", "Web Development", 13, 70, ["React", "Next.js", "TypeScript", "Tailwind", "FastAPI"]),
  hub("Data & Cloud", "Data & Cloud", 38, 70, ["Python", "SQL", "Spark", "Databricks", "Docker", "AWS"]),
  hub("Reinforcement Learning", "Reinforcement Learning", 62, 70, ["Offline RL", "Multi-Armed Bandits", "Thompson Sampling", "Curriculum Learning"]),
  hub("Responsible AI", "Responsible AI", 87, 70, ["Fairness Auditing", "Explainability", "LLM Evaluation", "Red Teaming"]),
  hub("Data Visualization", "Data Visualization", 13, 90, ["Tableau", "Streamlit", "R Shiny"]),
  hub("Databases", "Databases", 38, 90, ["PostgreSQL", "MongoDB", "ChromaDB", "FAISS"]),
  hub("LLM Alignment", "LLM Alignment", 62, 90, ["RLHF", "RLVR"]),
  hub("Robotics", "Robotics", 87, 90, ["MuJoCo", "Hand-Eye Calibration", "Sim-to-Real", "Robot Control"]),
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
