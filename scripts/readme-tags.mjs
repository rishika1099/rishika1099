// Shared by the scripts that fill in the profile README.

const BADGE = {
  "Machine Learning": "Machine_Learning-F57C00",
  "Deep Learning": "Deep_Learning-D84315",
  "Computer Vision": "Computer_Vision-1E88E5",
  "Generative AI": "Generative_AI-8E24AA",
  "Agentic AI": "Agentic_AI-5E35B1",
  NLP: "NLP-039BE5",
  RAG: "RAG-00ACC1",
  "Causal Inference": "Causal_Inference-43A047",
  "Statistical Modeling": "Statistical_Modeling-00897B",
  "Explainable AI": "Explainable_AI-FB8C00",
  "Multimodal AI": "Multimodal_AI-3949AB",
  "High Performance ML": "High_Performance_ML-5E35B1",
  "LLM Systems": "LLM_Systems-283593",
  Cybersecurity: "Cybersecurity-424242",
  Healthcare: "Healthcare-E91E63",
  Education: "Education-1E88E5",
  "Public Sector": "Public_Sector-6D4C41",
  Legal: "Legal-3949AB",
  "Human Rights": "Human_Rights-8E24AA",
  Finance: "Finance-43A047",
  Agriculture: "Agriculture-7CB342",
  "Food & Nutrition": "Food_%26_Nutrition-FF7043",
  "Creative AI": "Creative_AI-AB47BC",
  "Internet of Things": "Internet_of_Things-00838F",
  // names the site uses on its articles
  "High Performance Machine Learning": "High_Performance_ML-5E35B1",
  "Responsible AI": "Responsible_AI-00897B",
  "Reinforcement Learning": "Reinforcement_Learning-C0CA33",
  "Web Development": "Web_Development-26A69A",
  "Data Structures & Algorithms": "Data_Structures_%26_Algorithms-689F38",
  Climate: "Climate-2E7D32",
  "Data & Cloud": "Data_%26_Cloud-546E7A",
  Sports: "Sports-EF6C00",
};
/** The tag as a badge, or nothing for a tag that has none. */
export const badge = (name) =>
  BADGE[name] ? `![${name}](https://img.shields.io/badge/${BADGE[name]}?style=flat-square)` : "";

/** Everything the article script writes, between its two markers. */
export const ARTICLES_BLOCK = /<!-- articles:start -->[\s\S]*?<!-- articles:end -->/;
