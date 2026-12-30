/**
 * How each article is described for the map on Technical Blogs, by the end of its
 * Substack address: its tech without its subject, and its subject without its
 * tech. Written by Gemini, checked, and kept here so the map looks the same
 * whichever model answers. A new article is described by itself (lib/articleMap.ts).
 */
export type Sides = { tech: string; subject: string };

export const articleSides: Record<string, Sides> = {
  "attack-your-ai-agent-before-someone": {
    tech: "automated red teaming, prompt injection attacks, and safety evaluations",
    subject: "developers auditing customer-facing conversational bots for vulnerabilities",
  },
  "data-science-hiding-behind-my-portfolio": {
    tech: "vector embeddings, semantic search, knowledge graphs, and GitHub Actions",
    subject: "showcasing professional projects and skills to potential employers",
  },
  "do-ai-models-have-feelings": {
    tech: "internal activation probing, representation analysis, and model evaluations",
    subject: "understanding machine sentience and simulated emotional behavior",
  },
  "fine-tuning-vs-transfer-learning": {
    tech: "convolutional neural networks, transfer learning, fine-tuning, and augmentation",
    subject: "radiologists diagnosing kidney abnormalities from computed tomography scans",
  },
  "hiding-the-name-isnt-enough": {
    tech: "data anonymization, census linkage defense, and privacy risk quantification",
    subject: "financial advisors sharing client details safely with third parties",
  },
  "how-ai-agents-know-before-you-ask": {
    tech: "proactive context injection, push notifications, and pull retrieval",
    subject: "learning how assistants fetch needed data automatically",
  },
  "how-ai-agents-look-things-up": {
    tech: "retrieval-augmented generation, document chunking, and semantic vector search",
    subject: "learning how computer programs retrieve facts from documents",
  },
  "how-ai-agents-remember-and-forget": {
    tech: "agent memory architectures, fact updating, and memory pruning",
    subject: "learning how software retains and updates user information",
  },
  "how-ai-agents-think-and-plan": {
    tech: "chain-of-thought prompting, ReAct loops, planning, and self-reflection",
    subject: "helping automated systems solve complex step-by-step problems",
  },
  "how-ai-agents-use-tools": {
    tech: "model function calling, Model Context Protocol, and code generation",
    subject: "connecting text-based language systems to external digital services",
  },
  "how-ai-agents-work-while-you-sleep": {
    tech: "asynchronous task scheduling, background job queues, and retries",
    subject: "running long autonomous software workflows without supervision",
  },
  "how-to-build-an-alarm-that-doesnt": {
    tech: "YOLO object detection, facial embeddings, and sensor fusion",
    subject: "property owners monitoring home security without false alarms",
  },
  "how-to-film-a-scene-again-without": {
    tech: "spatial scene mapping, virtual camera positioning, and video generation",
    subject: "filmmakers re-rendering captured scenes from new angles",
  },
  "how-to-keep-an-ai-from-inventing": {
    tech: "multi-step agent workflows, strict source retrieval, and constraints",
    subject: "legal researchers identifying relevant statutes without false citations",
  },
  "how-to-teach-an-ai-to-answer-email": {
    tech: "browser extensions, local backend processes, and few-shot styling",
    subject: "busy professionals drafting and personalizing email correspondence",
  },
  "image-encryption": {
    tech: "modular arithmetic, confusion, diffusion, entropy, and image transformation",
    subject: "protecting visual image files through mathematical scrambling",
  },
  "is-rag-dead": {
    tech: "GraphRAG, agentic retrieval, reranking, and long-context evaluation",
    subject: "learning modern document search architectures for artificial intelligence",
  },
  "it-works-on-my-laptop-now-what": {
    tech: "Linux server management, Docker containerization, and Kubernetes pods",
    subject: "deploying and running software applications on remote servers",
  },
  "kv-cache-optimization": {
    tech: "KV-cache compression, token selection algorithms, and multi-head attention",
    subject: "engineers serving large language models at lower memory cost",
  },
  "machine-learning-from-scratch": {
    tech: "data preprocessing, model training pipelines, and validation metrics",
    subject: "learning how to construct and evaluate predictive models",
  },
  "prediction-vs-causation": {
    tech: "Cox proportional hazards survival modeling, collider bias, and causal DAGs",
    subject: "cancer researchers estimating real treatment effects from observational trials",
  },
  "system-design-from-a-to-z": {
    tech: "load balancers, database sharding, caching, and message queues",
    subject: "software engineers designing scalable web infrastructure",
  },
  "turn-medical-papers-into-answers": {
    tech: "multimodal document parsing, unified data schemas, and model ensembles",
    subject: "patients organizing scattered personal medical files and histories",
  },
  "what-ai-agents-pay-attention-to": {
    tech: "context window engineering, context compaction, and prompt caching",
    subject: "preventing chat assistants from ignoring earlier instructions",
  },
  "what-an-ai-agent-actually-is": {
    tech: "large language model inference loops and tool harness integration",
    subject: "learning the underlying mechanics of autonomous software agents",
  },
  "what-can-i-cook-with-what-i-have": {
    tech: "structured model outputs, schema validation, and defensive prompting",
    subject: "home cooks planning meals with leftover ingredients",
  },
  "when-ai-agents-work-together": {
    tech: "multi-agent coordination, handoffs, and inter-agent communication patterns",
    subject: "learning how multiple AI agents collaborate on tasks",
  },
  "your-ai-says-it-learned-something": {
    tech: "memory logging, self-correction loops, and safety verification gates",
    subject: "financial planners tracking and serving client portfolios securely",
  },
  "your-app-just-went-viral-now-what": {
    tech: "Kubernetes autoscaling, GPU resource management, Helm, and Terraform",
    subject: "keeping high-traffic cloud applications running reliably",
  },
};
