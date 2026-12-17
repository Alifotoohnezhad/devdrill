import type { DomainId, SeniorityLevel } from "@/types";

export interface InterviewSkillSeed {
  slug: string;
  nameEn: string;
  nameFa: string;
  category: string;
}

export interface InterviewTopicSeed {
  domainId: DomainId;
  specializationSlug?: string;
  slug: string;
  nameEn: string;
  nameFa: string;
  difficultyMin: SeniorityLevel;
  difficultyMax: SeniorityLevel;
  techSlugs: string[];
  skillSlugs: string[];
}

export const INTERVIEW_SKILLS: readonly InterviewSkillSeed[] = [
  { slug: "technical-correctness", nameEn: "Technical Correctness", nameFa: "دقت فنی", category: "core" },
  { slug: "problem-decomposition", nameEn: "Problem Decomposition", nameFa: "تجزیه مسئله", category: "core" },
  { slug: "trade-off-analysis", nameEn: "Trade-off Analysis", nameFa: "تحلیل Trade-off", category: "architecture" },
  { slug: "debugging-root-cause", nameEn: "Root-Cause Debugging", nameFa: "عیب‌یابی ریشه‌ای", category: "execution" },
  { slug: "security-hygiene", nameEn: "Security Hygiene", nameFa: "رعایت اصول امنیت", category: "security" },
  { slug: "performance-optimization", nameEn: "Performance Optimization", nameFa: "بهینه‌سازی کارایی", category: "performance" },
  { slug: "scalability-design", nameEn: "Scalability Design", nameFa: "طراحی مقیاس‌پذیر", category: "architecture" },
  { slug: "testing-discipline", nameEn: "Testing Discipline", nameFa: "نظم در تست‌نویسی", category: "quality" },
  { slug: "clear-communication", nameEn: "Clear Technical Communication", nameFa: "انتقال شفاف مفاهیم فنی", category: "communication" },
  { slug: "operational-readiness", nameEn: "Operational Readiness", nameFa: "آمادگی عملیاتی", category: "reliability" },
] as const;

export const INTERVIEW_TOPICS: readonly InterviewTopicSeed[] = [
  { domainId: "frontend", specializationSlug: "frameworks-ui", slug: "react-rendering-state", nameEn: "React Rendering, Hooks & State Architecture", nameFa: "چرخه رندر React، هوک‌ها و معماری State", difficultyMin: "JUNIOR", difficultyMax: "STAFF", techSlugs: ["react", "nextjs", "zustand"], skillSlugs: ["technical-correctness", "performance-optimization"] },
  { domainId: "frontend", specializationSlug: "state-perf-sec", slug: "core-web-vitals-rsc", nameEn: "SSR/RSC Hydration & Core Web Vitals", nameFa: "هیدریشن SSR/RSC و Core Web Vitals", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["nextjs", "ssr-ssg-isr", "web-performance"], skillSlugs: ["trade-off-analysis", "performance-optimization"] },
  { domainId: "backend", specializationSlug: "be-concepts", slug: "idempotent-apis-concurrency", nameEn: "Idempotent APIs, Locking & Rate Limiting", nameFa: "طراحی APIهای Idempotent، همروندی و Rate Limiting", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["rest-api", "rate-limiting", "redis"], skillSlugs: ["scalability-design", "security-hygiene"] },
  { domainId: "backend", specializationSlug: "be-concepts", slug: "auth-session-revocation", nameEn: "OAuth 2.0, OIDC & Session Revocation", nameFa: "OAuth 2.0، OIDC و باطل‌سازی امن Session", difficultyMin: "MID_LEVEL", difficultyMax: "STAFF", techSlugs: ["oauth-jwt", "nodejs"], skillSlugs: ["security-hygiene", "technical-correctness"] },
  { domainId: "fullstack", specializationSlug: "fs-capabilities", slug: "end-to-end-saas-auth-data", nameEn: "End-to-End Multi-Tenant SaaS Boundaries", nameFa: "مرزبندی کلاینت، سرور و داده در SaaS چندمستأجری", difficultyMin: "MID_LEVEL", difficultyMax: "STAFF", techSlugs: ["nextjs", "prisma", "postgresql", "bff-saas"], skillSlugs: ["trade-off-analysis", "security-hygiene"] },
  { domainId: "mobile", specializationSlug: "mb-cross", slug: "offline-first-sync", nameEn: "Offline-First Sync & App Lifecycle", nameFa: "همگام‌سازی آفلاین و چرخه حیات اپ", difficultyMin: "MID_LEVEL", difficultyMax: "STAFF", techSlugs: ["react-native", "flutter", "offline-first"], skillSlugs: ["problem-decomposition", "operational-readiness"] },
  { domainId: "desktop", slug: "secure-ipc-packaging", nameEn: "Process Isolation, Secure IPC & Auto-Updates", nameFa: "ایزوله‌سازی پردازش‌ها، IPC ایمن و آپدیت خودکار", difficultyMin: "MID_LEVEL", difficultyMax: "SENIOR", techSlugs: ["electron", "tauri", "ipc-native"], skillSlugs: ["security-hygiene", "performance-optimization"] },
  { domainId: "database", specializationSlug: "db-internals", slug: "indexing-explain-plans", nameEn: "Composite Indexing & EXPLAIN ANALYZE Tuning", nameFa: "ایندکس‌های ترکیبی و بهینه‌سازی با EXPLAIN ANALYZE", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["postgresql", "indexing", "query-optimization"], skillSlugs: ["performance-optimization", "technical-correctness"] },
  { domainId: "database", specializationSlug: "db-internals", slug: "mvcc-deadlocks-sharding", nameEn: "MVCC Isolation Levels, Deadlocks & Sharding", nameFa: "سطوح ایزولاسیون MVCC، جلوگیری از Deadlock و شاردینگ", difficultyMin: "SENIOR", difficultyMax: "DISTINGUISHED", techSlugs: ["postgresql", "transactions-mvcc", "sharding-replication"], skillSlugs: ["scalability-design", "trade-off-analysis"] },
  { domainId: "data_engineering", slug: "idempotent-lakehouse-pipelines", nameEn: "Idempotent Streaming & Lakehouse Pipelines", nameFa: "پایپلاین‌های جریانی Idempotent و معماری Lakehouse", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["airflow", "spark", "kafka", "delta-iceberg"], skillSlugs: ["scalability-design", "operational-readiness"] },
  { domainId: "data_science", slug: "ab-testing-statistical-rigor", nameEn: "A/B Experimentation, Power & Bias Control", nameFa: "طراحی آزمایش A/B، توان آماری و کنترل سوگیری", difficultyMin: "MID_LEVEL", difficultyMax: "SENIOR", techSlugs: ["ab-testing", "statistical-analysis", "pandas-polars"], skillSlugs: ["problem-decomposition", "clear-communication"] },
  { domainId: "aiml", specializationSlug: "genai-llm", slug: "rag-evals-guardrails", nameEn: "Production RAG, Structured Outputs & Guardrails", nameFa: "معماری RAG در پروداکشن، خروجی ساختاریافته و گاردریل‌ها", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["llms-prompting", "rag-vector-search", "llm-eval", "pgvector"], skillSlugs: ["trade-off-analysis", "security-hygiene"] },
  { domainId: "devops", specializationSlug: "do-infra", slug: "k8s-zero-downtime-iac", nameEn: "Kubernetes Zero-Downtime Rollouts & IaC Drift", nameFa: "استقرار بدون قطعی در Kubernetes و کنترل انحراف IaC", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["docker", "kubernetes", "terraform", "aws"], skillSlugs: ["operational-readiness", "scalability-design"] },
  { domainId: "security", slug: "owasp-defense-threat-modeling", nameEn: "Defensive OWASP Top 10 & STRIDE Threat Modeling", nameFa: "دفاع در برابر OWASP Top 10 و مدل‌سازی تهدید STRIDE", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["owasp-top10", "threat-modeling", "zero-trust"], skillSlugs: ["security-hygiene", "trade-off-analysis"] },
  { domainId: "networking", slug: "http3-tls-load-balancing", nameEn: "TCP/QUIC Latency, TLS & L4/L7 Load Balancing", nameFa: "تأخیر TCP/QUIC، هندشیک TLS و لود بالانسینگ لایه ۴ و ۷", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["tcp-ip", "http-quic", "dns-tls", "load-balancing"], skillSlugs: ["debugging-root-cause", "performance-optimization"] },
  { domainId: "qa", specializationSlug: "qa-automation", slug: "deterministic-e2e-pyramid", nameEn: "Deterministic E2E Suites & Contract Testing", nameFa: "تست‌های پایدار E2E و تست قرارداد سرویس‌ها", difficultyMin: "JUNIOR", difficultyMax: "STAFF", techSlugs: ["playwright", "vitest", "api-testing", "qa-strategy"], skillSlugs: ["testing-discipline", "debugging-root-cause"] },
  { domainId: "algorithms", specializationSlug: "cs-algo", slug: "graphs-dp-complexity", nameEn: "Graph Algorithms, Dynamic Programming & Big-O", nameFa: "الگوریتم‌های گراف، برنامه‌نویسی پویا و تحلیل Big-O", difficultyMin: "INTERN", difficultyMax: "SENIOR", techSlugs: ["trees-graphs", "dynamic-programming", "big-o"], skillSlugs: ["problem-decomposition", "technical-correctness"] },
  { domainId: "architecture", slug: "distributed-hld-outbox", nameEn: "High-Scale System Design, DDD & Outbox Pattern", nameFa: "طراحی سیستم مقیاس‌پذیر، DDD و الگوی Outbox", difficultyMin: "SENIOR", difficultyMax: "DISTINGUISHED", techSlugs: ["system-design", "clean-architecture", "ddd", "event-driven"], skillSlugs: ["scalability-design", "trade-off-analysis"] },
  { domainId: "performance", slug: "slo-p99-profiling", nameEn: "SLO Error Budgets, p99 Profiling & Chaos Drills", nameFa: "بودجه خطا، پروفایلینگ تأخیر p99 و تست آشوب", difficultyMin: "SENIOR", difficultyMax: "PRINCIPAL", techSlugs: ["sli-slo", "cpu-memory-profiling", "chaos-engineering"], skillSlugs: ["performance-optimization", "operational-readiness"] },
  { domainId: "ux_accessibility", slug: "wcag-rtl-design-tokens", nameEn: "WCAG 2.2 Keyboard Patterns & RTL Design Tokens", nameFa: "استاندارد WCAG، ناوبری کیبورد و سیستم طراحی RTL", difficultyMin: "MID_LEVEL", difficultyMax: "STAFF", techSlugs: ["accessibility", "wcag-screen-readers", "design-tokens", "i18n-rtl"], skillSlugs: ["technical-correctness", "clear-communication"] },
  { domainId: "embedded", slug: "rtos-isr-hardware-buses", nameEn: "Deterministic ISR Safety, FreeRTOS & Hardware Buses", nameFa: "ایمنی وقفه‌های ISR، زمان‌بندی FreeRTOS و گذرگاه‌های سخت‌افزاری", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["c-cpp-embedded", "freertos", "uart-spi-i2c", "mqtt-ble"], skillSlugs: ["technical-correctness", "debugging-root-cause"] },
  { domainId: "gamedev", slug: "frame-budget-shaders-netcode", nameEn: "60fps Frame Budgets, Shaders & Multiplayer Netcode", nameFa: "بودجه فریم ۶۰fps، شیدرها و شبکه چندنفره", difficultyMin: "MID_LEVEL", difficultyMax: "SENIOR", techSlugs: ["unity-cs", "unreal-cpp", "shaders", "game-memory-netcode"], skillSlugs: ["performance-optimization", "problem-decomposition"] },
  { domainId: "web3", slug: "evm-security-invariants", nameEn: "EVM Storage Safety, Reentrancy & Fuzz Invariants", nameFa: "ایمنی حافظه EVM، دفاع Reentrancy و تست Invariant", difficultyMin: "MID_LEVEL", difficultyMax: "SENIOR", techSlugs: ["solidity", "foundry-hardhat", "smart-contract-security"], skillSlugs: ["security-hygiene", "testing-discipline"] },
  { domainId: "compiler", slug: "ast-type-checking-ssa", nameEn: "Parsing, Type Soundness & SSA/LLVM Optimization", nameFa: "پارسر، سیستم نوع و بهینه‌سازی SSA/LLVM", difficultyMin: "MID_LEVEL", difficultyMax: "DISTINGUISHED", techSlugs: ["ast-parsing", "type-systems", "llvm-ir", "gc-jit"], skillSlugs: ["technical-correctness", "problem-decomposition"] },
  { domainId: "enterprise", slug: "strangler-migration-sso", nameEn: "Strangler Fig Legacy Migration & SAML/SCIM SSO", nameFa: "مهاجرت تدریجی Strangler Fig و احراز هویت SAML/SCIM", difficultyMin: "SENIOR", difficultyMax: "PRINCIPAL", techSlugs: ["enterprise-sso", "legacy-modernization"], skillSlugs: ["trade-off-analysis", "clear-communication"] },
  { domainId: "automation", slug: "durable-workflows-compensation", nameEn: "Durable Workflows, Retries & Saga Compensation", nameFa: "گردش‌کار پایدار، تلاش مجدد و الگوی جبران Saga", difficultyMin: "MID_LEVEL", difficultyMax: "SENIOR", techSlugs: ["workflow-orchestration", "scripting-automation"], skillSlugs: ["operational-readiness", "debugging-root-cause"] },
  { domainId: "leadership", slug: "rfcs-cross-team-strategy", nameEn: "RFC Writing, Tech Debt Strategy & Cross-Team Alignment", nameFa: "نگارش RFC، استراتژی بدهی فنی و هم‌سویی بین‌تیمی", difficultyMin: "LEAD", difficultyMax: "DISTINGUISHED", techSlugs: ["staff-strategy", "rfcs-adrs", "mentoring-reviews"], skillSlugs: ["clear-communication", "trade-off-analysis"] },
  { domainId: "developer_tools", slug: "sdk-ergonomics-monorepo", nameEn: "Public SDK Ergonomics, SemVer & Incremental Builds", nameFa: "طراحی خوانای SDK عمومی، SemVer و Build افزایشی", difficultyMin: "MID_LEVEL", difficultyMax: "PRINCIPAL", techSlugs: ["cli-devex", "public-sdk", "monorepo-builds"], skillSlugs: ["trade-off-analysis", "clear-communication"] },
] as const;
