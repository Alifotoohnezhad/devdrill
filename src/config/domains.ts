import type { DomainId, EngineeringDomain } from "@/types";

export const ENGINEERING_DOMAINS: EngineeringDomain[] = [
  {
    id: "frontend",
    name: { en: "Frontend Engineering", fa: "فرانت‌اند" },
    description: {
      en: "UI architecture, state management, rendering performance, and accessibility.",
      fa: "معماری رابط کاربری، مدیریت State، بهینه‌سازی رندر و دسترس‌پذیری.",
    },
    stacks: [
      "React",
      "Next.js",
      "TypeScript",
      "Vue",
      "Angular",
      "Tailwind CSS",
      "State Management",
      "Web Performance",
      "Accessibility",
    ],
    defaultStacks: ["React", "Next.js", "TypeScript", "Tailwind CSS"],
  },
  {
    id: "backend",
    name: { en: "Backend Engineering", fa: "بک‌اند" },
    description: {
      en: "APIs, database modeling, indexing, caching, queues, and concurrency.",
      fa: "طراحی API، مدل‌سازی دیتابیس، ایندکسینگ، کشینگ و همزمانی.",
    },
    stacks: [
      "Node.js",
      "NestJS",
      "Python / FastAPI",
      "Go",
      "Java / Spring",
      "PostgreSQL",
      "MongoDB",
      "Redis",
      "GraphQL",
    ],
    defaultStacks: ["Node.js", "PostgreSQL", "Redis", "TypeScript"],
  },
  {
    id: "fullstack",
    name: { en: "Full-Stack Engineering", fa: "فول‌استک" },
    description: {
      en: "End-to-end web architecture across SSR, APIs, databases, auth, and caching.",
      fa: "معماری کامل وب از فرانت‌اند و SSR تا API، دیتابیس، احراز هویت و کشینگ.",
    },
    stacks: [
      "Next.js",
      "React",
      "Node.js",
      "TypeScript",
      "PostgreSQL",
      "Prisma",
      "MongoDB",
      "REST / tRPC",
      "Auth & Caching",
    ],
    defaultStacks: ["Next.js", "React", "TypeScript", "PostgreSQL"],
  },
  {
    id: "mobile",
    name: { en: "Mobile Development", fa: "موبایل" },
    description: {
      en: "Cross-platform & native architecture, offline sync, and frame performance.",
      fa: "توسعه موبایل، همگام‌سازی آفلاین، انیمیشن و بهینه‌سازی مصرف باتری.",
    },
    stacks: [
      "React Native",
      "Flutter",
      "Swift / SwiftUI",
      "Kotlin / Compose",
      "Offline Sync",
      "Native Bridges",
      "App Performance",
    ],
    defaultStacks: ["React Native", "Flutter", "Offline Sync"],
  },
  {
    id: "devops",
    name: { en: "DevOps & Cloud", fa: "دواپس و ابر" },
    description: {
      en: "Containers, orchestration, IaC, CI/CD pipelines, Linux, and observability.",
      fa: "کانتینرها، کوبرنتیز، زیرساخت ابری، CI/CD، لینوکس و مانیتورینگ.",
    },
    stacks: [
      "Docker",
      "Kubernetes",
      "AWS / GCP",
      "Terraform",
      "CI/CD",
      "Linux",
      "Observability",
      "Nginx",
    ],
    defaultStacks: ["Docker", "Kubernetes", "AWS / GCP", "CI/CD"],
  },
  {
    id: "aiml",
    name: { en: "AI / ML & Data Science", fa: "هوش مصنوعی و داده" },
    description: {
      en: "LLMs, RAG pipelines, deep learning, feature engineering, and MLOps.",
      fa: "مدل‌های زبانی، RAG، یادگیری عمیق، مهندسی داده و MLOps.",
    },
    stacks: [
      "Python",
      "PyTorch",
      "LLMs & RAG",
      "LangChain",
      "Vector DBs",
      "Prompt Evals",
      "SQL / Pandas",
      "MLOps",
    ],
    defaultStacks: ["Python", "LLMs & RAG", "Vector DBs", "Prompt Evals"],
  },
  {
    id: "security",
    name: { en: "Cybersecurity / DevSecOps", fa: "امنیت سایبری" },
    description: {
      en: "AppSec, OWASP vulnerabilities, auth protocols, IAM, and threat modeling.",
      fa: "امنیت اپلیکیشن، آسیب‌پذیری‌های OWASP، احراز هویت و مدل‌سازی تهدید.",
    },
    stacks: [
      "OWASP Top 10",
      "AppSec",
      "OAuth2 / JWT",
      "IAM & KMS",
      "PenTesting",
      "Prompt Injection",
      "Threat Modeling",
    ],
    defaultStacks: ["OWASP Top 10", "OAuth2 / JWT", "AppSec"],
  },
  {
    id: "qa",
    name: { en: "QA & Test Automation", fa: "تست و تضمین کیفیت" },
    description: {
      en: "E2E automation, contract & API testing, load testing, and CI quality gates.",
      fa: "تست خودکار E2E، تست API، تست بار و تضمین کیفیت در پایپ‌لاین CI.",
    },
    stacks: [
      "Playwright",
      "Cypress",
      "Jest / Vitest",
      "API Testing",
      "k6 Load Test",
      "Contract Testing",
      "CI Quality Gates",
    ],
    defaultStacks: ["Playwright", "Jest / Vitest", "API Testing"],
  },
  {
    id: "gamedev",
    name: { en: "Game Dev & Systems", fa: "بازی‌سازی و سیستم" },
    description: {
      en: "Low-level memory layout, concurrency, engines, ECS, and graphics pipelines.",
      fa: "مدیریت حافظه، همزمانی، موتورهای بازی‌سازی، معماری ECS و شیدرها.",
    },
    stacks: [
      "C++",
      "Rust",
      "C# / Unity",
      "Unreal Engine",
      "Concurrency",
      "Memory Management",
      "Shaders / GPU",
    ],
    defaultStacks: ["C++", "Rust", "Concurrency", "Memory Management"],
  },
];

export function getDomainById(id: DomainId): EngineeringDomain {
  return (
    ENGINEERING_DOMAINS.find((domain) => domain.id === id) ??
    ENGINEERING_DOMAINS[2]
  );
}
