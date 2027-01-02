export type Category =
  | "Generative AI"
  | "Agentic AI"
  | "NLP"
  | "Causal Inference"
  | "Statistical Modeling"
  | "Machine Learning"
  | "Predictive Analysis"
  | "Deep Learning"
  | "Computer Vision"
  | "High Performance Machine Learning"
  | "Cybersecurity"
  | "Internet of Things"
  | "Data Structures & Algorithms"
  | "Web Development"
  | "Data & Cloud"
  | "Reinforcement Learning"
  | "Responsible AI"
  | "Data Visualization"
  | "Databases"
  | "LLM Alignment"
  | "Robotics";

export type Domain = string;

export interface Project {
  name: string;
  emoji: string;
  /** its pixel picture, by name (data/projectIcons.ts); without one the card shows the emoji */
  icon?: string;
  blurb: string;
  // a project can live in more than one category (they overlap)
  categories: Category[];
  domains?: Domain[];
  featured?: boolean;
  // when true, the blurb follows the GitHub repo description live (else the
  // hand-written blurb here is used)
  syncBlurb?: boolean;
  repo: string;
  demo?: string;
  /** its demo no longer runs, whatever its GitHub page and readme say */
  demoOff?: true;
  results?: string; // link to an HTML results dashboard, if there is one
  article?: string; // link to a Substack write-up, if there is one
  tags: string[];
  /**
   * True for the projects hand-written in this file, false for the ones pulled
   * from GitHub and described by their repo blurb. Both belong on the site; only
   * the first kind is work she has chosen to write up, which is what a ranking
   * for a recruiter should lead with.
   */
  curated?: boolean;
  /**
   * A screenshot of the live thing, or a diagram of how it works. Uploaded in
   * the atelier and served from the attachment store, the same way an About
   * entry's certificate is. Shown on the recruiter page, where one picture of a
   * running app argues better than another paragraph.
   */
  image?: { id: string; name: string };
}

const gh = (slug: string) => `https://github.com/rishika1099/${slug}`;

// The featured blooms, in the order they appear on /work: the two live demos
// first, then the deeper technical and statistical work.
export const featuredOrder = [
  "ghost-trials-autopsy",
  "folio-clinical-multimodal-rag",
  "doppelganger-ai-email-assistant",
  "kv-cache-optimization",
  "secure-context-to-llm",
  "colon-cancer-trial-causal-analysis",
];

/** Featured projects first, in featuredOrder (any other featured ones after
 *  them), then everything else in its existing order. Stable, so nothing
 *  outside the featured set moves. */
export function byFeaturedOrder<T extends { repo: string; featured?: boolean }>(list: T[]): T[] {
  const rank = (p: T) => {
    if (!p.featured) return Number.MAX_SAFE_INTEGER;
    const i = featuredOrder.indexOf(p.repo.split("/").pop()!.toLowerCase());
    return i === -1 ? featuredOrder.length : i;
  };
  return list
    .map((p, i) => ({ p, i, r: rank(p) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.p);
}

export const projects: Project[] = [
  // ---------------- Featured ----------------
  {
    name: "Ghost Trials Autopsy",
    emoji: "👻",
    blurb:
      "A deep research agent that investigates clinical trials that stopped early: why they stopped, whether results were ever posted, and what the sponsor told investors, with every claim cited and checked.",
    categories: ["Agentic AI", "Generative AI"],
    domains: ["Healthcare"],
    featured: true,
    repo: gh("Ghost-Trials-Autopsy"),
    demo: "https://ghost-trials-autopsy-895402809785.us-central1.run.app/",
    tags: ["Multi-Agent", "Deep Research", "Citations", "Clinical Trials", "Cloud Run"],
  },
  {
    name: "Doppelganger: AI Email Assistant",
    emoji: "🧌",
    blurb:
      "An AI email assistant for Gmail and Outlook that drafts replies in your voice using hybrid retrieval and Graph RAG, never invents links, and picks its drafting strategy with a bandit that learns from your edits.",
    categories: ["Generative AI", "NLP", "Reinforcement Learning", "Web Development"],
    featured: true,
    repo: gh("Doppelganger-AI-Email-Assistant"),
    tags: ["Graph RAG", "Hybrid Retrieval", "Thompson Sampling", "FastAPI", "Chrome Extension"],
  },
  {
    name: "Secure Context for LLMs",
    emoji: "🔐",
    blurb:
      "Privacy-preserving client context for LLMs: tokenization, k-anonymity policies and PII detection, evaluated against re-identification and extraction attacks on real Census microdata. A team project.",
    categories: ["Generative AI", "Cybersecurity", "Responsible AI"],
    domains: ["Finance"],
    featured: true,
    repo: gh("Secure-Context-To-LLM"),
    tags: ["Privacy", "k-Anonymity", "PII Detection", "Red Teaming", "LLM Evaluation"],
  },
  {
    name: "Sentinel Intruder Detection System",
    emoji: "🛡️",
    blurb:
      "An intruder-detection system fusing simulated Wokwi hardware sensors with computer vision (YOLO person + weapon detection, fire, and face recognition), wired to a Streamlit dashboard with real-time email alerts.",
    categories: ["Internet of Things", "Computer Vision"],
    domains: ["Cybersecurity"],
    repo: gh("Sentinel-Intruder-Detection-System"),
    tags: ["YOLO", "Computer Vision", "IoT", "Streamlit", "Python"],
  },
  {
    name: "Folio: Clinical Multimodal RAG",
    emoji: "🩺",
    blurb:
      "A multimodal medical-record companion unifying RAG, document understanding, speech, and vision. Consensus extraction across LLMs hit 85.1% micro-F1 with sub-2s latency.",
    categories: ["Generative AI", "Computer Vision", "Databases"],
    domains: ["Healthcare"],
    featured: true,
    repo: gh("Folio-Clinical-Multimodal-RAG"),
    demo: "https://folio-health.vercel.app",
    tags: ["RAG", "Multimodal", "FastAPI", "React", "MongoDB"],
  },
  {
    name: "KV-Cache Optimization for LLM Inference",
    emoji: "⚡",
    blurb:
      "Benchmarked KIVI quantization, TopK sparsity, SnapKV eviction & MLA on Llama-2-7B with Triton kernels, 4× cache compression, 1.93× faster decode, 3.1× peak throughput.",
    categories: ["High Performance Machine Learning"],
    featured: true,
    repo: gh("KV-Cache-Optimization"),
    article: "https://rishika1099.substack.com/p/kv-cache-optimization",
    tags: ["LLM Systems", "Triton", "Quantization", "HPC"],
  },
  {
    name: "Colon Cancer Trial Causal Analysis",
    emoji: "🧬",
    blurb:
      "Causal re-analysis of the Moertel 1990 trial (n=929): ATE, CATE, mediation, transport. Showed collider bias reversing the effect (HR 0.69 → 1.10).",
    categories: ["Causal Inference", "Statistical Modeling"],
    domains: ["Healthcare"],
    featured: true,
    syncBlurb: true,
    repo: gh("Colon-Cancer-Trial-Causal-Analysis"),
    article: "https://open.substack.com/pub/rishika1099/p/prediction-vs-causation",
    tags: ["Causal Inference", "Biostatistics", "R"],
  },
  {
    name: "Federal Eagle: AI Legal Assistant",
    emoji: "🦅",
    blurb:
      "Describe a situation in plain English and it finds the U.S. federal laws that may apply, explains why, looks for related court cases and drafts a memo. Every quote is checked word for word.",
    categories: ["Agentic AI", "Generative AI"],
    domains: ["Legal"],
    repo: gh("Federal-Eagle-AI-Legal-Assistant"),
    demo: "https://federal-eagle.streamlit.app/",
    tags: ["Multi-Agent", "CrewAI", "RAG"],
  },
  {
    name: "Athlete Training Assistant",
    emoji: "🏅",
    blurb:
      "Helps sports coaches ask questions about their athletes' training data in plain English, then pick exercises that fit each athlete's fatigue, sleep and injuries. Answered 48 of 50 benchmark questions correctly.",
    categories: ["Generative AI", "NLP", "Databases", "Data Visualization"],
    domains: ["Healthcare", "Sports"],
    repo: gh("Athlete-Training-Assistant"),
    demo: "https://athlete-training-assistant-351650350866.us-central1.run.app",
    tags: ["Text-to-SQL", "Retrieval", "ChromaDB", "Claude", "FastAPI", "React"],
  },
  {
    name: "Ruchi: Pantry-to-Plate Intelligence",
    emoji: "🍲",
    blurb:
      "AI food app for video-to-recipe extraction, pantry matching, and personalized health coaching. React + Vite + Framer Motion on Netlify.",
    categories: ["Generative AI", "Web Development"],
    domains: ["Food & Nutrition"],
    repo: gh("Ruchi-Pantry-to-Plate-Intelligence-Platform"),
    demo: "https://ruchi-app.netlify.app",
    tags: ["LLM", "React", "Serverless"],
  },

  // ---------------- The rest ----------------
  {
    name: "ReelChef: Video to Recipe",
    emoji: "🎬",
    blurb:
      "Converts cooking videos into structured recipes via a multi-stage vision-language pipeline: frame extraction, visual understanding, LLM reasoning.",
    categories: ["Generative AI", "Computer Vision"],
    domains: ["Food & Nutrition"],
    repo: gh("Reel-Chef-Video-To-Recipie-Extractor"),
    demo: "https://reel-chef.streamlit.app/",
    tags: ["Vision-Language", "LLM"],
  },
  {
    name: "DSI Course Evaluation",
    emoji: "📚",
    blurb:
      "Student-built dashboard for Columbia MSDS course reviews, live Google-Sheets data, AI-summarized reviews, rankings, and side-by-side comparisons.",
    categories: ["Generative AI", "NLP", "Data Visualization"],
    domains: ["Education"],
    repo: gh("DSI-Course-Evaluation-Website"),
    demo: "https://dsi-course-evaluation.streamlit.app/",
    tags: ["Streamlit", "LLM Summaries"],
  },
  {
    name: "Hey Swiftie: Emotion Verse",
    emoji: "🎶",
    blurb:
      "AI diary turning journal entries into personalized verses + music recs. DistilRoBERTa emotion, K-Means over 867 songs, FAISS RAG, GPT-4o-mini.",
    categories: ["NLP", "Generative AI", "Machine Learning"],
    domains: ["Social Media"],
    repo: gh("Hey-Swiftie-Cluster-Emotion-Verse"),
    demo: "https://dear-diary-love-taylor.vercel.app/",
    tags: ["Emotion AI", "FAISS", "Clustering"],
  },
  {
    name: "Ghost Writer: AI Blog Assistant",
    // not 👻: Ghost Trials Autopsy wears that one
    emoji: "✍️",
    blurb:
      "AI blog-post generator with DALL·E images, SEO-optimized content with customizable tone, length, and generated visuals.",
    categories: ["Generative AI"],
    domains: ["Social Media"],
    repo: gh("Ghost-Writer-AI-Blog-Assistant"),
    demo: "https://ghost-writer-ai.streamlit.app/",
    tags: ["Generative AI", "DALL·E"],
  },
  {
    name: "Dr. Pixel: Medical Image Assistant",
    emoji: "🔬",
    blurb:
      "Educational medical-image analysis with Gemini Vision, upload or camera capture, safe non-diagnostic insights with built-in disclaimers.",
    categories: ["Computer Vision", "Generative AI"],
    domains: ["Healthcare", "Education"],
    repo: gh("Dr-Pixel-Medical-Image-Analysis-Assistant"),
    demo: "https://doctor-pixel.streamlit.app/",
    tags: ["Vision", "Gemini"],
  },
  {
    name: "Analogy Tutor",
    emoji: "💡",
    blurb:
      "Explains technical concepts through personalized analogies based on your interests. Interactive and friendly.",
    categories: ["Generative AI"],
    domains: ["Education"],
    repo: gh("Analogy-Tutor"),
    demo: "https://ai-concept-tutor.streamlit.app/",
    tags: ["LLM", "Education"],
  },
  {
    name: "Safe Start: Child Welfare Prediction",
    emoji: "🧒",
    blurb:
      "ML & predictive analytics framework for identifying high-risk child-welfare cases using NCANDS data.",
    categories: ["Causal Inference", "Predictive Analysis", "Machine Learning", "Data Visualization"],
    domains: ["Public Sector", "Human Rights"],
    repo: gh("Safe-Start-NCANDS-Child-Welfare-Prediction"),
    tags: ["Predictive", "Public Policy"],
  },
  {
    name: "Colorectal Cancer Risk Analysis",
    emoji: "🥗",
    blurb:
      "Visual analysis of how diet and lifestyle contribute to colorectal cancer risk, built in R/Shiny.",
    categories: ["Statistical Modeling", "Data Visualization"],
    domains: ["Healthcare"],
    repo: gh("Colorectal-Cancer-Risk-Analysis"),
    demo: "https://rishika1099.shinyapps.io/colorectal_cancer_risk_analysis/",
    tags: ["R", "Shiny", "EDA"],
  },
  {
    name: "Keratoconus Detection",
    emoji: "👁️",
    blurb: "Automated keratoconus detection using SVM and deep neural networks.",
    categories: ["Computer Vision", "Deep Learning", "Machine Learning"],
    domains: ["Healthcare"],
    repo: gh("Keratoconus-Detection"),
    tags: ["CNN", "Medical Imaging"],
  },
  {
    name: "Kidney Disorder Detection",
    emoji: "🫘",
    blurb:
      "Classifies CT scans into Normal/Cyst/Stone/Tumor via VGG19 & ResNet50 transfer learning, 99.2% accuracy.",
    categories: ["Computer Vision", "Deep Learning"],
    domains: ["Healthcare"],
    repo: gh("Kidney-Disorder-Detection"),
    tags: ["Transfer Learning", "ResNet"],
  },
  {
    name: "Cataract Detection",
    emoji: "🩻",
    blurb: "Automated cataract detection using CNNs and transfer learning.",
    categories: ["Computer Vision", "Deep Learning"],
    domains: ["Healthcare"],
    repo: gh("Cataract-Detection"),
    tags: ["CNN", "Medical Imaging"],
  },
  {
    name: "Traffic Sign Classifier",
    emoji: "🚸",
    blurb:
      "VGG16 transfer learning + fine-tuning on GTSRB, 98% accuracy across 43 classes.",
    categories: ["Computer Vision", "Deep Learning"],
    repo: gh("Traffic-Sign-Classifier"),
    tags: ["VGG16", "Classification"],
  },
  {
    name: "Plant Disease Detection",
    emoji: "🌿",
    blurb:
      "ResNet50 transfer learning across 38 plant-disease classes with training, evaluation, and inference tools.",
    categories: ["Computer Vision", "Deep Learning"],
    domains: ["Agriculture"],
    repo: gh("Plant-Disease-Detection"),
    tags: ["ResNet50", "Agriculture"],
  },
  {
    name: "Car Price Prediction",
    emoji: "🚗",
    blurb:
      "Predicts used-car prices (India), 65.6% R² with XGBoost + Optuna, SHAP explainability across 4 ensembles.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Finance"],
    repo: gh("Car-Price-Prediction"),
    tags: ["XGBoost", "SHAP", "Optuna"],
  },
  {
    name: "Red Wine Quality Prediction",
    emoji: "🍷",
    blurb:
      "Gradient Boosting on physicochemical properties with SHAP, feature importance, and PDPs for interpretability.",
    categories: ["Machine Learning", "Predictive Analysis"],
    domains: ["Food & Nutrition"],
    repo: gh("Red-Wine-Quality-Prediction"),
    tags: ["Gradient Boosting", "SHAP"],
  },
  {
    name: "Loan Status Prediction",
    emoji: "🏦",
    blurb:
      "Production-style pipeline + Gradient Boosting for loan approval with SHAP explanations and an interactive UI.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Finance"],
    repo: gh("Loan-Status-Prediction"),
    tags: ["Pipelines", "SHAP"],
  },
  {
    name: "Fake News Detection",
    emoji: "📰",
    blurb:
      "TF-IDF + Linear SVM on the WELFake dataset with a real-time credibility-prediction interface.",
    categories: ["NLP", "Machine Learning"],
    domains: ["Social Media"],
    repo: gh("Fake-News-Detection"),
    tags: ["NLP", "SVM", "TF-IDF"],
  },
  {
    name: "House Price Prediction",
    emoji: "🏡",
    blurb:
      "XGBoost regression on California housing with an interactive what-if explorer.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Finance"],
    repo: gh("House-Price-Prediction"),
    tags: ["XGBoost", "Regression"],
  },
  {
    name: "Diabetes Risk Prediction",
    emoji: "🩸",
    blurb:
      "Gradient Boosting on clinical indicators with SHAP for global and per-patient explanations.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Healthcare"],
    repo: gh("Diabetes-Risk-Prediction"),
    tags: ["Gradient Boosting", "SHAP"],
  },
  {
    name: "Rock vs. Mine Prediction",
    emoji: "🪨",
    blurb:
      "Classifies sonar signals as rock or mine via cross-validated automated model selection.",
    categories: ["Machine Learning"],
    repo: gh("Rock-Mine-Prediction"),
    tags: ["Classification", "Model Selection"],
  },
  {
    name: "Customer Churn Prediction",
    emoji: "🛍️",
    blurb:
      "Predicts repeat-purchase behavior for food-delivery businesses and surfaces key retention drivers.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Food & Nutrition"],
    repo: gh("Customer-Churn-Prediction"),
    tags: ["Churn", "Retention"],
  },
  {
    name: "Heart Disease Prediction",
    emoji: "❤️",
    blurb:
      "EDA, feature engineering, SMOTE for imbalance, and tuned models exploring heart-disease risk factors.",
    categories: ["Predictive Analysis", "Machine Learning"],
    domains: ["Healthcare"],
    repo: gh("Heart-Disease-Prediction"),
    tags: ["SMOTE", "Tuning"],
  },
  {
    name: "Android Malware Analysis",
    emoji: "🤖",
    blurb:
      "Deep neural networks combining static + dynamic analysis to detect malicious Android apps.",
    categories: ["Cybersecurity", "Deep Learning"],
    domains: ["Cybersecurity"],
    repo: gh("Android-Malware-Analysis"),
    tags: ["Security", "Deep Learning"],
  },
  {
    name: "Blockchain Secure Data Storage",
    emoji: "🔗",
    blurb:
      "Secure storage of encrypted medical/review data using ECDSA signatures, Proof of Work, and hash chaining.",
    categories: ["Cybersecurity"],
    domains: ["Cybersecurity", "Healthcare"],
    repo: gh("Blockchain-Secure-Data-Storage"),
    tags: ["Blockchain", "Cryptography"],
  },
];

export const categories: Category[] = [
  "Generative AI",
  "Agentic AI",
  "NLP",
  "Causal Inference",
  "Statistical Modeling",
  "Machine Learning",
  "Predictive Analysis",
  "Deep Learning",
  "Computer Vision",
  "High Performance Machine Learning",
  "Cybersecurity",
  "Internet of Things",
  "Data Structures & Algorithms",
  "Web Development",
  "Data & Cloud",
  "Reinforcement Learning",
  "Responsible AI",
  "Data Visualization",
  "Databases",
  "LLM Alignment",
  "Robotics",
];

export const domains: Domain[] = [
  "Healthcare",
  "Education",
  "Public Sector",
  "Legal",
  "Human Rights",
  "Finance",
  "Cybersecurity",
  "Agriculture",
  "Food & Nutrition",
  "Social Media",
  "Sports",
  "Climate",
  "Accessibility",
];

// Soft pastel chip colors (paired with dark text for readability).
// Each technical area gets a face and a tint, so a card, a section heading and
// the patch menu all identify an area the same way. Pastels in the same family
// as domainColor, kept light enough for ink text to stay readable on them.
export const categoryStyle: Record<Category, { emoji: string; color: string }> = {
  "Generative AI": { emoji: "✨", color: "#e5d4f7" },
  "Agentic AI": { emoji: "🤖", color: "#d7d2f7" },
  NLP: { emoji: "💬", color: "#cfe4fa" },
  "Causal Inference": { emoji: "🧬", color: "#c9e8d8" },
  "Statistical Modeling": { emoji: "📊", color: "#bfe4e0" },
  "Machine Learning": { emoji: "🌼", color: "#fae2c2" },
  "Predictive Analysis": { emoji: "🔮", color: "#f8d9ea" },
  "Deep Learning": { emoji: "🧠", color: "#f7cfc9" },
  "Computer Vision": { emoji: "👁️", color: "#cfdcf7" },
  "High Performance Machine Learning": { emoji: "⚡", color: "#e2d6f2" },
  Cybersecurity: { emoji: "🔐", color: "#d4d7dd" },
  "Data Structures & Algorithms": { emoji: "🧩", color: "#dbe7c4" },
  "Web Development": { emoji: "🌐", color: "#bfe0e3" },
  "Data & Cloud": { emoji: "☁️", color: "#f8d4bd" },
  "Reinforcement Learning": { emoji: "🎮", color: "#c5ead6" },
  "Responsible AI": { emoji: "🛡️", color: "#f8caca" },
  "Data Visualization": { emoji: "📊", color: "#f9dfa9" },
  "Databases": { emoji: "🗄️", color: "#c5def9" },
  Robotics: { emoji: "🦾", color: "#bce5da" },
  "LLM Alignment": { emoji: "🧭", color: "#e2caf5" },
  "Internet of Things": { emoji: "📡", color: "#c7e6e8" },
};

// A face for each domain too, so the domain menu reads like the patch menu.
export const domainEmoji: Record<Domain, string> = {
  Healthcare: "🩺",
  Education: "🎓",
  "Public Sector": "🏛️",
  Legal: "⚖️",
  "Human Rights": "🕊️",
  Finance: "🏦",
  Cybersecurity: "🔐",
  Agriculture: "🌾",
  "Food & Nutrition": "🍲",
  "Social Media": "📱",
  Sports: "🏅",
  Climate: "🌍",
  Accessibility: "♿",
};

export const domainColor: Record<Domain, string> = {
  Healthcare: "#f6c9d5",
  Education: "#c5e0f5",
  "Public Sector": "#ddcbb8",
  Legal: "#ccd3f2",
  "Human Rights": "#e0cdf2",
  Finance: "#bfe3d2",
  Cybersecurity: "#d4d7dd",
  Agriculture: "#d9eab0",
  "Food & Nutrition": "#f8d4bd",
  "Social Media": "#f0c8e8",
  Sports: "#bfe0e8",
  Climate: "#c9e8d8",
  Accessibility: "#e2d6f2",
};
