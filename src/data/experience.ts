import Assets from "./assets";
import { getSkills } from "./skills";
import type { Experience } from "./types";

const experiences: Experience[] = [
  {
    slug: "tesla",
    headline:
      "Multiplayer cloud coding agent, PR review bot, evals for Grok 5",
    mark: "/logos/mono/tesla.svg",
    company: "Tesla",
    description: "",
    highlights: [
      "Created an **eval framework** for long-horizon coding and knowledge work across models and harnesses.",
      "Built a **data flywheel** turning prod traces into evals and memory.",
      "1 of 4 devs on a multiplayer **cloud coding agent platform** with 3,000+ daily users. Notable contributions include browser/computer use, memory systems (both file system and embeddings), sandbox security proxy, and harness optimization.",
      "1 of 2 devs on the Tesla-wide **PR reviewer**, saving $10.5M–$14.5M/yr and increasing recall by 18%. Notable contributions include code review evals, swarming over the AST call graph for large PRs, and memory that learns from past bug fixes and declined comments.",
    ],
    contract: "Internship",
    type: "Software Development",
    location: "San Francisco Bay Area",
    period: { from: new Date(2026, 8, 1), to: new Date(2026, 11, 1) },
    skills: getSkills("evals", "agent-harness", "microvms", "rust", "golang"),
    name: "Software Engineering Intern, Applied AI",
    color: "red",
    links: [],
    logo: Assets.Unknown,
    shortDescription:
      "Agent evals, RL environments, a cloud agent platform, and the Tesla-wide PR reviewer.",
  },
  {
    slug: "shopify",
    headline:
      "Coding agent in Slack, and Apple/Google Pay for subscription checkout",
    mark: "/logos/mono/shopify.png",
    company: "Shopify",
    description: "Monetization Team",
    highlights: [
      "Contributed to a coding agent used in Slack by engineers, PMs, and data scientists for coding, data analytics, QA, and on-call.",
      "Shipped Apple/Google Pay for merchant subscription checkout.",
      "Identified, root-caused, and removed 6 year old security vulnerability in payments infrastructure.",
    ],
    contract: "Internship",
    type: "Software Development",
    location: "Toronto, ON",
    period: { from: new Date(2026, 0, 1), to: new Date(2026, 3, 1) },
    skills: getSkills(
      "agent-harness",
      "rails",
      "graphql",
      "kafka",
      "reactjs",
    ),
    name: "Software Engineering Intern",
    color: "green",
    links: [],
    logo: Assets.Shopify,
    shortDescription:
      "Monetization Team — Built custom agentic harness used by engineers daily.",
  },
  {
    slug: "hamming",
    headline:
      "Voice agent eval and monitoring platform, improving turn detection",
    mark: "/logos/mono/hamming.png",
    company: "Hamming AI (YC S24)",
    description: "YC S24 — Infra, Product, DevEx.",
    highlights: [
      "Worked on at-scale automated testing and production monitoring for voice agents.",
      "Reduced heap and overall memory usage in the Temporal-based LLM execution engine.",
      "Designed automated security auditor that identifies and squashes CVEs in Docker containers enabling SOC2 compliance.",
    ],
    contract: "Internship",
    type: "Software Development",
    location: "Austin, TX",
    period: { from: new Date(2025, 4, 1), to: new Date(2025, 7, 26) },
    skills: getSkills("evals", "voice-agents", "python", "temporal", "aws"),
    name: "Software Engineering Intern",
    color: "black",
    links: [{ to: "https://hamming.ai/", label: "Hamming AI", newTab: true }],
    logo: Assets.Hamming,
    shortDescription:
      "YC S24 — Infra, Product, DevEx. Worked on at-scale automated testing and production monitoring for voice agents.",
  },
  {
    slug: "research",
    headline:
      "Static analysis tool that parses codebases into AST-based graphs, so coding agents retrieve context faster with fewer tokens",
    mark: "/logos/mono/waterloo.png",
    company: "University of Waterloo",
    description: "",
    highlights: [
      "Prototyped CLI tool that creates graph representations of codebases through static analysis to improve LLM context gathering and understanding (supervised by Dr. Jian Zhao).",
    ],
    contract: "Part-time",
    type: "Software Development",
    location: "Waterloo, ON",
    period: { from: new Date(2025, 0, 1), to: new Date(2025, 3, 20) },
    skills: getSkills("static-analysis", "compilers", "python"),
    name: "Undergraduate Researcher",
    color: "yellow",
    links: [],
    logo: Assets.Waterloo,
    shortDescription:
      "Applying graph theory to codebases to improve LLM context gathering (supervised by Dr. Jian Zhao).",
  },
  {
    slug: "aceteam",
    headline:
      "ReAct agents for legal and healthcare document processing, and RAG with knowledge graphs",
    mark: "/logos/mono/aceteam.png",
    company: "AceTeam AI",
    description: "",
    highlights: [
      "Built ReAct agents and document processing workflows for legal, healthcare, and other domains.",
      "Boosted RAG search accuracy ~45% with a hybrid pipeline combining knowledge graphs and embeddings.",
    ],
    contract: "Internship",
    type: "Software Development",
    location: "Toronto, ON",
    period: { from: new Date(2024, 4, 1), to: new Date(2024, 7, 1) },
    skills: getSkills("rag", "knowledge-graphs", "PostgreSQL", "langchain", "ts"),
    name: "Software Engineering Intern",
    color: "red",
    links: [{ to: "https://aceteam.ai/", label: "AceTeam AI", newTab: true }],
    logo: Assets.Adanomad,
    shortDescription:
      "Client ReAct agents and document processing, with knowledge graph and embedding pipelines for RAG.",
  },
];

const ExperienceData = { items: experiences };
export default ExperienceData;
