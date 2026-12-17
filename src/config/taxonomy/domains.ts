import type { DomainId, DomainRubricConfig } from "@/types";

export interface SpecializationSeed {
  slug: string;
  nameEn: string;
  nameFa: string;
  descriptionEn: string;
  descriptionFa: string;
}

export interface TaxonomyDomainSeed {
  id: DomainId;
  code: string;
  categorySlug: string;
  isFeatured: boolean;
  orderIndex: number;
  name: { en: string; fa: string };
  shortName: { en: string; fa: string };
  description: { en: string; fa: string };
  aliases: string[];
  defaultStacks: string[];
  interviewerPersona: { en: string; fa: string };
  evaluationFocus: { en: string[]; fa: string[] };
  rubric: DomainRubricConfig;
  specializations: SpecializationSeed[];
}

export const TAXONOMY_DOMAINS: readonly TaxonomyDomainSeed[] = [
  // =========================================================================
  // 1. WEB, MOBILE & DESKTOP
  // =========================================================================
  {
    id: "frontend",
    code: "FE",
    categorySlug: "web_apps",
    isFeatured: true,
    orderIndex: 1,
    name: { en: "Frontend Engineering", fa: "مهندسی فرانت‌اند" },
    shortName: { en: "Frontend", fa: "فرانت‌اند" },
    description: {
      en: "User interfaces, browser internals, state management, web performance, and accessibility.",
      fa: "طراحی رابط کاربری، مدیریت وضعیت برنامه، سرعت رندر مرورگر و دسترس‌پذیری.",
    },
    aliases: ["web frontend", "ui engineering", "client-side", "فرانت‌اند", "رابط کاربری"],
    defaultStacks: ["HTML5", "CSS3", "JavaScript (ES6+)", "TypeScript", "React", "Next.js"],
    interviewerPersona: {
      en: "Staff Frontend Interviewer focusing on component architecture, rendering performance, state consistency, and accessibility.",
      fa: "مصاحبه‌گر ارشد فرانت‌اند با تمرکز بر معماری کامپوننت‌ها، سرعت رندر، مدیریت وضعیت و دسترس‌پذیری.",
    },
    evaluationFocus: {
      en: [
        "Component architecture & unidirectional state flow",
        "Async data fetching, caching & race conditions",
        "Accessibility (a11y), semantics & RTL/LTR UX",
        "Rendering performance, bundle size & Core Web Vitals",
      ],
      fa: [
        "معماری کامپوننت‌ها و جریان مدیریت وضعیت",
        "مدیریت درخواست‌های غیرهمزمان، کش و Race Condition",
        "دسترس‌پذیری (a11y)، HTML معنایی و رابط RTL/LTR",
        "بهینه‌سازی رندر، حجم باندل و Core Web Vitals",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.25, codeQuality: 0.25, communication: 0.15 },
      coreDimensions: ["Browser & DOM internals", "State & data flow", "Rendering performance", "Accessibility & security"],
      seniorSignals: ["SSR/RSC hydration trade-offs", "Design system contracts", "Profiling layout thrash & memory leaks"],
      staffSignals: ["Cross-app micro-frontend governance", "Org-wide web performance budgets", "Accessibility engineering standards"],
    },
    specializations: [
      { slug: "core-web", nameEn: "Core Web & Browser", nameFa: "وب پایه و مرورگر", descriptionEn: "HTML, CSS, DOM, Event Loop, and Web APIs.", descriptionFa: "HTML، CSS، DOM، Event Loop و Web APIها." },
      { slug: "frameworks-ui", nameEn: "Frameworks & UI Systems", nameFa: "فریمورک‌ها و سیستم طراحی", descriptionEn: "React, Next.js, Vue, Angular, Tailwind, and component systems.", descriptionFa: "React، Next.js، Vue، Angular، Tailwind و سیستم‌های طراحی." },
      { slug: "state-perf-sec", nameEn: "State, Perf & Security", nameFa: "وضعیت، کارایی و امنیت", descriptionEn: "State management, testing, Core Web Vitals, and frontend security.", descriptionFa: "مدیریت وضعیت، تست، Core Web Vitals و امنیت فرانت‌اند." },
    ],
  },
  {
    id: "backend",
    code: "BE",
    categorySlug: "web_apps",
    isFeatured: true,
    orderIndex: 2,
    name: { en: "Backend Engineering", fa: "مهندسی بک‌اند" },
    shortName: { en: "Backend", fa: "بک‌اند" },
    description: {
      en: "APIs, server runtimes, authentication, caching, background queues, and service reliability.",
      fa: "طراحی API، سرویس‌های سرور، احراز هویت، کشینگ، صف‌ها و مقیاس‌پذیری.",
    },
    aliases: ["server-side", "api engineering", "بک‌اند", "سمت سرور"],
    defaultStacks: ["Node.js", "TypeScript", "PostgreSQL", "Redis", "REST API Design"],
    interviewerPersona: {
      en: "Staff Backend Interviewer focusing on reliable APIs, concurrency safety, data consistency, and fault tolerance.",
      fa: "مصاحبه‌گر ارشد بک‌اند با تمرکز بر طراحی API پایدار، همروندی ایمن، یکپارچگی داده و تحمل خطا.",
    },
    evaluationFocus: {
      en: [
        "API contracts, versioning, validation & idempotency",
        "Concurrency, database transactions & race protection",
        "Caching, background jobs & queue semantics",
        "Authentication, authorization & rate limiting",
      ],
      fa: [
        "طراحی API، اعتبارسنجی، نسخه‌بندی و Idempotency",
        "مدیریت همروندی، تراکنش‌های دیتابیس و جلوگیری از تداخل",
        "کش، صف‌های پس‌زمینه و مقیاس‌پذیری سرویس",
        "احراز هویت، کنترل دسترسی و محدودیت نرخ درخواست",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.3, codeQuality: 0.2, communication: 0.15 },
      coreDimensions: ["API & protocol design", "Concurrency & transactions", "Caching & async jobs", "Security & resilience"],
      seniorSignals: ["Idempotency keys & distributed locks", "Backpressure & retry storms", "Zero-downtime schema evolution"],
      staffSignals: ["Multi-region consistency trade-offs", "Platform-wide service governance", "Failure-domain isolation"],
    },
    specializations: [
      { slug: "be-runtimes", nameEn: "Languages & Frameworks", nameFa: "زبان‌ها و فریمورک‌ها", descriptionEn: "Node.js, Python, Go, Java, .NET, Rust, PHP, and Ruby servers.", descriptionFa: "اکوسیستم‌های سرور Node.js، Python، Go، Java، .NET، Rust و PHP." },
      { slug: "be-concepts", nameEn: "APIs, Auth & Distributed Jobs", nameFa: "API، امنیت و صف‌ها", descriptionEn: "REST, GraphQL, gRPC, OAuth2, queues, and idempotency.", descriptionFa: "REST، GraphQL، gRPC، OAuth2، صف‌های پیام و Idempotency." },
    ],
  },
  {
    id: "fullstack",
    code: "FS",
    categorySlug: "web_apps",
    isFeatured: true,
    orderIndex: 3,
    name: { en: "Full-Stack Engineering", fa: "مهندسی فول‌استک" },
    shortName: { en: "Full-Stack", fa: "فول‌استک" },
    description: {
      en: "End-to-end product engineering connecting UI, APIs, databases, auth, and production delivery.",
      fa: "توسعه یکپارچه محصول از رابط کاربری تا API سرور، پایگاه داده، امنیت و استقرار.",
    },
    aliases: ["full stack", "web product engineering", "فول‌استک"],
    defaultStacks: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Prisma"],
    interviewerPersona: {
      en: "Full-Stack Tech Lead evaluating end-to-end feature architecture, data integrity, security, and pragmatic trade-offs.",
      fa: "تک‌لید فول‌استک با تمرکز بر پیوند درست رابط کاربری، منطق سرور، داده و امنیت.",
    },
    evaluationFocus: {
      en: [
        "End-to-end feature architecture & boundary design",
        "Data integrity, ORMs & query optimization",
        "Authentication, RBAC & secure file handling",
        "Pragmatic trade-offs across client & server",
      ],
      fa: [
        "معماری یکپارچه قابلیت‌ها از کلاینت تا دیتابیس",
        "یکپارچگی داده، کار با ORM و بهینه‌سازی کوئری",
        "احراز هویت، کنترل دسترسی و امنیت فایل‌ها",
        "استدلال عملی در انتخاب مرز کلاینت و سرور",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.32, problemSolving: 0.3, codeQuality: 0.23, communication: 0.15 },
      coreDimensions: ["Client-server contracts", "Data modeling & persistence", "End-to-end security", "Deployment & UX"],
      seniorSignals: ["BFF vs direct API trade-offs", "Multi-tenant SaaS isolation", "End-to-end observability"],
      staffSignals: ["Modular monolith vs microservice boundaries", "Product-wide platform architecture", "Cross-layer performance budgets"],
    },
    specializations: [
      { slug: "fs-frameworks", nameEn: "Full-Stack Frameworks", nameFa: "فریمورک‌های فول‌استک", descriptionEn: "Next.js, Nuxt, SvelteKit, Remix, and server actions.", descriptionFa: "Next.js، Nuxt، SvelteKit، Remix و یکپارچه‌سازی سرور." },
      { slug: "fs-capabilities", nameEn: "SaaS & Product Capabilities", nameFa: "قابلیت‌های محصول SaaS", descriptionEn: "Auth, RBAC, uploads, search, and multi-tenancy.", descriptionFa: "احراز هویت، دسترسی‌ها، آپلود امن، جستجو و چندمستأجری." },
    ],
  },
  {
    id: "mobile",
    code: "MB",
    categorySlug: "web_apps",
    isFeatured: true,
    orderIndex: 4,
    name: { en: "Mobile Engineering", fa: "مهندسی موبایل" },
    shortName: { en: "Mobile", fa: "موبایل" },
    description: {
      en: "Native Android/iOS and cross-platform apps, offline-first sync, lifecycle, and mobile performance.",
      fa: "توسعه اپلیکیشن بومی Android/iOS و کراس‌پلتفرم، کارکرد آفلاین و روانی اجرا.",
    },
    aliases: ["ios", "android", "react native", "flutter", "موبایل"],
    defaultStacks: ["React Native", "Flutter", "SwiftUI", "Jetpack Compose"],
    interviewerPersona: {
      en: "Senior Mobile Interviewer focusing on frame smoothness, offline synchronization, device lifecycle, and secure local storage.",
      fa: "مصاحبه‌گر ارشد موبایل با تمرکز بر روانی رابط کاربری، حالت آفلاین، چرخه حیات اپ و امنیت دستگاه.",
    },
    evaluationFocus: {
      en: [
        "Offline-first persistence & conflict resolution",
        "UI frame smoothness, memory & battery efficiency",
        "App lifecycle, navigation & deep linking",
        "Device security, keychain & release pipelines",
      ],
      fa: [
        "ذخیره‌سازی آفلاین و همگام‌سازی داده",
        "روانی فریم‌ها، مصرف حافظه و بهینه‌سازی باتری",
        "چرخه حیات اپلیکیشن، ناوبری و Deep Linking",
        "امنیت ذخیره‌سازی محلی و انتشار در استورها",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.25, codeQuality: 0.25, communication: 0.15 },
      coreDimensions: ["Platform lifecycle", "Offline & state sync", "UI rendering & memory", "Mobile security & release"],
      seniorSignals: ["Native bridge profiling", "Conflict-free offline sync", "Cold-start & binary size optimization"],
      staffSignals: ["Cross-platform mobile architecture", "Staged rollouts & crash observability", "SDK/module governance"],
    },
    specializations: [
      { slug: "mb-native", nameEn: "Native Android & iOS", nameFa: "بومی Android و iOS", descriptionEn: "Kotlin, Jetpack Compose, Swift, SwiftUI, and UIKit.", descriptionFa: "Kotlin، Jetpack Compose، Swift، SwiftUI و UIKit." },
      { slug: "mb-cross", nameEn: "Cross-Platform & Architecture", nameFa: "کراس‌پلتفرم و معماری", descriptionEn: "React Native, Expo, Flutter, KMP, and offline-first sync.", descriptionFa: "React Native، Expo، Flutter، KMP و معماری آفلاین." },
    ],
  },
  {
    id: "desktop",
    code: "DK",
    categorySlug: "web_apps",
    isFeatured: false,
    orderIndex: 5,
    name: { en: "Desktop Application Development", fa: "توسعه اپلیکیشن دسکتاپ" },
    shortName: { en: "Desktop", fa: "دسکتاپ" },
    description: {
      en: "Cross-platform and native desktop apps, IPC, OS integration, packaging, and auto-updates.",
      fa: "توسعه نرم‌افزارهای دسکتاپ بومی و کراس‌پلتفرم، IPC، یکپارچه‌سازی سیستم‌عامل و بسته‌بندی.",
    },
    aliases: ["electron", "tauri", "qt", "wpf", "winui", "دسکتاپ"],
    defaultStacks: ["Electron", "Tauri", "Qt", "IPC & Native OS APIs"],
    interviewerPersona: {
      en: "Principal Desktop Engineer focusing on process isolation, native IPC, memory efficiency, code signing, and OS compatibility.",
      fa: "مهندس ارشد دسکتاپ با تمرکز بر ایزوله‌سازی پردازش‌ها، IPC، مصرف حافظه و امنیت سیستم‌عامل.",
    },
    evaluationFocus: {
      en: [
        "Process architecture & secure IPC channels",
        "Native file system & OS API integration",
        "Memory footprint & startup performance",
        "Code signing, packaging & secure auto-updates",
      ],
      fa: [
        "معماری پردازش‌ها و ارتباط ایمن IPC",
        "یکپارچه‌سازی با سیستم فایل و APIهای سیستم‌عامل",
        "مصرف حافظه و سرعت راه‌اندازی برنامه",
        "امضای دیجیتال، بسته‌بندی و به‌روزرسانی خودکار امن",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.3, codeQuality: 0.2, communication: 0.15 },
      coreDimensions: ["Process & IPC security", "OS integration", "Memory & startup", "Packaging & auto-update"],
      seniorSignals: ["Sandbox hardening in Electron/Tauri", "Cross-OS filesystem edge cases", "Crash dump diagnostics"],
      staffSignals: ["Native plugin architectures", "Enterprise desktop deployment", "Multi-OS release engineering"],
    },
    specializations: [],
  },

  // =========================================================================
  // 2. DATABASES, DATA & AI
  // =========================================================================
  {
    id: "database",
    code: "DB",
    categorySlug: "data_ai",
    isFeatured: false,
    orderIndex: 6,
    name: { en: "Database Engineering", fa: "مهندسی پایگاه داده" },
    shortName: { en: "Database", fa: "پایگاه داده" },
    description: {
      en: "Relational, NoSQL, analytical, vector databases, indexing, query plans, MVCC, and replication.",
      fa: "پایگاه‌های داده رابطه‌ای، NoSQL و برداری، ایندکسینگ، بهینه‌سازی کوئری، تراکنش و شاردینگ.",
    },
    aliases: ["db", "sql", "dba", "postgres", "databases", "دیتابیس", "پایگاه داده"],
    defaultStacks: ["PostgreSQL", "Advanced SQL", "Indexing", "Query Optimization", "Transactions & MVCC"],
    interviewerPersona: {
      en: "Principal Database Architect focusing on schema design, B-Tree/GIN indexing, execution plans, MVCC isolation, and high availability.",
      fa: "معمار ارشد پایگاه داده با تمرکز بر مدل‌سازی، ایندکسینگ، Execution Plan، سطوح ایزولاسیون و دسترس‌پذیری بالا.",
    },
    evaluationFocus: {
      en: [
        "Normalization, schema modeling & constraint integrity",
        "Index selection, composite keys & EXPLAIN ANALYZE",
        "ACID transactions, MVCC, locks & deadlock prevention",
        "Replication, partitioning, sharding & disaster recovery",
      ],
      fa: [
        "نرمال‌سازی، مدل‌سازی اسکیما و یکپارچگی محدودیت‌ها",
        "انتخاب ایندکس و تحلیل Execution Plan",
        "تراکنش‌های ACID، MVCC و جلوگیری از Deadlock",
        "تکرارپذیری (Replication)، پارتیشن‌بندی، شاردینگ و بکاپ",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.3, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["Schema & data modeling", "Indexing & query plans", "Transactions & MVCC", "HA, replication & recovery"],
      seniorSignals: ["Zero-downtime migrations & lock queues", "Bloat/VACUUM tuning", "Choosing relational vs columnar vs vector engines"],
      staffSignals: ["Distributed consensus & multi-region replication", "Sharding key design", "RPO/RTO disaster recovery architecture"],
    },
    specializations: [
      { slug: "db-engines", nameEn: "Database Engines", nameFa: "موتورهای پایگاه داده", descriptionEn: "PostgreSQL, MySQL, Redis, MongoDB, ClickHouse, Neo4j, and Vector DBs.", descriptionFa: "PostgreSQL، MySQL، Redis، MongoDB، ClickHouse، Neo4j و دیتابیس‌های برداری." },
      { slug: "db-internals", nameEn: "Internals, Indexing & HA", nameFa: "ایندکس، کوئری و دسترس‌پذیری", descriptionEn: "SQL, indexing, EXPLAIN plans, MVCC, sharding, and backups.", descriptionFa: "SQL پیشرفته، ایندکسینگ، EXPLAIN، MVCC، شاردینگ و بازیابی." },
    ],
  },
  {
    id: "data_engineering",
    code: "DE",
    categorySlug: "data_ai",
    isFeatured: false,
    orderIndex: 7,
    name: { en: "Data Engineering", fa: "مهندسی داده" },
    shortName: { en: "Data Eng", fa: "مهندسی داده" },
    description: {
      en: "Batch & stream pipelines, Apache Spark, Kafka, Airflow, dbt, data warehouses, and lakehouses.",
      fa: "خطوط لوله داده، پردازش جریانی، Spark، Kafka، Airflow، انبار داده و معماری Lakehouse.",
    },
    aliases: ["etl", "elt", "pipelines", "big data", "lakehouse", "مهندسی داده"],
    defaultStacks: ["Apache Airflow", "dbt", "Apache Spark", "Apache Kafka", "Dimensional Modeling"],
    interviewerPersona: {
      en: "Staff Data Engineer focusing on idempotent pipelines, stream/batch semantics, data modeling, quality checks, and cost-efficient storage.",
      fa: "مهندس ارشد داده با تمرکز بر پایپلاین‌های Idempotent، پردازش جریانی، مدل‌سازی داده و کیفیت داده.",
    },
    evaluationFocus: {
      en: [
        "Idempotent ETL/ELT orchestration & backfill strategies",
        "Distributed batch & streaming (Spark, Kafka, Flink)",
        "Star schema, dimensional modeling & Lakehouse tables",
        "Data quality, lineage, governance & cost control",
      ],
      fa: [
        "طراحی پایپلاین‌های Idempotent و مدیریت Backfill",
        "پردازش توزیع‌شده دسته‌ای و جریانی (Spark و Kafka)",
        "مدل‌سازی ابعادی و معماری Lakehouse",
        "کیفیت داده، Data Lineage، حاکمیت داده و بهینه‌سازی هزینه",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.35, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["Pipeline reliability", "Distributed compute & streaming", "Analytical modeling", "Governance & quality"],
      seniorSignals: ["Exactly-once vs at-least-once semantics", "Late-arriving data & watermarking", "Partition pruning & compaction"],
      staffSignals: ["Data mesh & platform contracts", "Cross-org governance & PII compliance", "Petabyte-scale cost/latency trade-offs"],
    },
    specializations: [],
  },
  {
    id: "data_science",
    code: "DS",
    categorySlug: "data_ai",
    isFeatured: false,
    orderIndex: 8,
    name: { en: "Data Science & Analytics", fa: "علم داده و تحلیل" },
    shortName: { en: "Data Science", fa: "علم داده" },
    description: {
      en: "Statistical inference, A/B experimentation, Pandas/Polars analysis, causal reasoning, and BI.",
      fa: "آمار استنباطی، آزمون A/B، تحلیل اکتشافی داده، مدل‌سازی آماری و هوش تجاری.",
    },
    aliases: ["analytics", "statistics", "bi", "علم داده", "تحلیل داده"],
    defaultStacks: ["Python", "Pandas / Polars", "SQL", "A/B Testing", "Statistical Analysis"],
    interviewerPersona: {
      en: "Principal Data Scientist evaluating statistical rigor, experiment design, bias detection, and clear business communication.",
      fa: "دانشمند ارشد داده با تمرکز بر دقت آماری، طراحی آزمایش A/B، تشخیص سوگیری و تحلیل تصمیم‌ساز.",
    },
    evaluationFocus: {
      en: [
        "Hypothesis testing, power analysis & A/B pitfalls",
        "Data cleaning, leakage prevention & EDA rigor",
        "Regression, probability & Bayesian reasoning",
        "KPI definition & translating metrics into decisions",
      ],
      fa: [
        "آزمون فرض، تحلیل توان آماری و خطاهای A/B Testing",
        "پاک‌سازی داده، جلوگیری از Data Leakage و تحلیل اکتشافی",
        "رگرسیون، احتمالات و استدلال بیزی",
        "تعریف KPI و تبدیل نتایج تحلیلی به تصمیم محصولی",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.3, codeQuality: 0.15, communication: 0.2 },
      coreDimensions: ["Statistical validity", "Experiment design", "Analytical coding", "Metric storytelling"],
      seniorSignals: ["Network effects & novelty bias in experiments", "Causal inference vs correlation", "Guardrail metrics"],
      staffSignals: ["Company-wide experimentation platforms", "North-star metric architecture", "Executive decision framing"],
    },
    specializations: [],
  },
  {
    id: "aiml",
    code: "AI",
    categorySlug: "data_ai",
    isFeatured: true,
    orderIndex: 9,
    name: { en: "AI, Machine Learning & GenAI", fa: "هوش مصنوعی و یادگیری ماشین" },
    shortName: { en: "AI / ML", fa: "هوش مصنوعی" },
    description: {
      en: "Machine learning, deep learning, PyTorch, LLMs, RAG, AI agents, evaluation, and MLOps.",
      fa: "یادگیری ماشین، یادگیری عمیق، مدل‌های زبانی بزرگ (LLM)، RAG، ایجنت‌ها و MLOps.",
    },
    aliases: ["ai", "ml", "llm", "genai", "deep learning", "هوش مصنوعی", "یادگیری ماشین"],
    defaultStacks: ["Python", "PyTorch", "LLMs & Prompt Engineering", "RAG & Vector Search", "MLOps"],
    interviewerPersona: {
      en: "Principal AI/ML Engineer focusing on model evaluation, RAG architecture, overfitting/bias diagnosis, latency/cost trade-offs, and AI safety.",
      fa: "مهندس ارشد هوش مصنوعی با تمرکز بر ارزیابی مدل، معماری RAG، تشخیص Overfitting، کارایی و ایمنی سیستم‌های AI.",
    },
    evaluationFocus: {
      en: [
        "Training, regularization, validation & leakage control",
        "RAG retrieval quality, chunking & structured outputs",
        "Offline/online evaluation harnesses & hallucination defense",
        "Inference optimization, guardrails & MLOps deployment",
      ],
      fa: [
        "آموزش مدل، ارزیابی درست و جلوگیری از Overfitting",
        "کیفیت بازیابی در RAG، قطعه‌بندی و خروجی ساختاریافته",
        "سنجش دقت سیستم‌های LLM و کنترل توهم مدل",
        "بهینه‌سازی استنتاج، گاردریل امنیتی و استقرار MLOps",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.35, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["ML/DL foundations", "GenAI & RAG architecture", "Evaluation & metrics", "Production serving & safety"],
      seniorSignals: ["Retrieval vs generation failure attribution", "Prompt-injection defense & tool sandboxing", "Latency/cost quantization trade-offs"],
      staffSignals: ["End-to-end AI platform architecture", "Continuous evaluation flywheels", "Governance & compliance for AI systems"],
    },
    specializations: [
      { slug: "ml-dl", nameEn: "ML, Deep Learning & MLOps", nameFa: "یادگیری ماشین و MLOps", descriptionEn: "PyTorch, Scikit-learn, Transformers, CV, NLP, and MLOps.", descriptionFa: "PyTorch، Scikit-learn، Transformers، بینایی ماشین و MLOps." },
      { slug: "genai-llm", nameEn: "GenAI, LLMs & Agents", nameFa: "هوش مولد، LLM و ایجنت‌ها", descriptionEn: "LLMs, RAG, embeddings, structured outputs, evals, and agents.", descriptionFa: "مدل‌های زبانی، RAG، خروجی ساختاریافته، ایجنت‌ها و ارزیابی." },
    ],
  },

  // =========================================================================
  // 3. DEVOPS, CLOUD, NETWORK & SECURITY
  // =========================================================================
  {
    id: "devops",
    code: "DO",
    categorySlug: "infra_sec",
    isFeatured: true,
    orderIndex: 10,
    name: { en: "DevOps, SRE & Platform Engineering", fa: "دواپس، SRE و مهندسی پلتفرم" },
    shortName: { en: "DevOps", fa: "دواپس و ابر" },
    description: {
      en: "Linux, containers, Kubernetes, Terraform IaC, CI/CD, cloud platforms, and observability.",
      fa: "لینوکس، کانتینرها، کوبرنتیز، Terraform، CI/CD، سرویس‌های ابری و پایش سیستم.",
    },
    aliases: ["cloud", "platform engineering", "k8s", "infra", "دواپس", "کلود"],
    defaultStacks: ["Linux", "Docker", "Kubernetes", "Terraform", "AWS", "GitHub Actions"],
    interviewerPersona: {
      en: "Principal DevOps & Platform Engineer focusing on reliable deployments, IaC reproducibility, Kubernetes operations, and observability.",
      fa: "مهندس ارشد دواپس و پلتفرم با تمرکز بر استقرار امن، زیرساخت به‌صورت کد، کوبرنتیز و پایش‌پذیری.",
    },
    evaluationFocus: {
      en: [
        "Container security, image optimization & Kubernetes scheduling",
        "Infrastructure as Code state management & drift control",
        "Zero-downtime CI/CD, rollback & GitOps workflows",
        "Cloud IAM, networking & OpenTelemetry observability",
      ],
      fa: [
        "امنیت کانتینر و مدیریت منابع در کوبرنتیز",
        "مدیریت State در Terraform و کنترل انحراف زیرساخت",
        "استقرار بدون قطعی، CI/CD، بازگشت سریع و GitOps",
        "مدیریت دسترسی ابری (IAM)، شبکه و پایش سیستم",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.35, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["Containers & orchestration", "IaC & cloud architecture", "CI/CD & GitOps", "Observability & security"],
      seniorSignals: ["Multi-AZ failover & blast-radius limits", "Least-privilege IAM & secrets rotation", "Alert fatigue reduction"],
      staffSignals: ["Internal Developer Platforms & golden paths", "FinOps cloud cost governance", "Multi-region disaster recovery"],
    },
    specializations: [
      { slug: "do-infra", nameEn: "Containers, K8s & Cloud", nameFa: "کانتینر، کوبرنتیز و ابر", descriptionEn: "Linux, Docker, Kubernetes, Terraform, AWS, Azure, and GCP.", descriptionFa: "لینوکس، داکر، کوبرنتیز، Terraform و ابرهای اصلی." },
      { slug: "do-cicd-obs", nameEn: "CI/CD, GitOps & Observability", nameFa: "CI/CD و پایش‌پذیری", descriptionEn: "GitHub Actions, Argo CD, Prometheus, Grafana, and OpenTelemetry.", descriptionFa: "GitHub Actions، Argo CD، Prometheus، Grafana و OpenTelemetry." },
    ],
  },
  {
    id: "security",
    code: "SC",
    categorySlug: "infra_sec",
    isFeatured: true,
    orderIndex: 11,
    name: { en: "Cybersecurity & Application Security", fa: "امنیت سایبری و AppSec" },
    shortName: { en: "Security", fa: "امنیت سایبری" },
    description: {
      en: "Defensive AppSec, OWASP Top 10, authentication/session hardening, threat modeling, and cloud security.",
      fa: "امنیت اپلیکیشن وب، OWASP Top 10، سخت‌سازی احراز هویت، مدل‌سازی تهدید و امنیت ابر.",
    },
    aliases: ["appsec", "infosec", "cybersecurity", "owasp", "امنیت", "امنیت سایبری"],
    defaultStacks: ["OWASP Top 10", "Auth & Session Security", "Threat Modeling (STRIDE)", "Zero Trust"],
    interviewerPersona: {
      en: "Principal Application Security Engineer focusing strictly on defensive architecture, vulnerability mitigation, threat modeling, and least-privilege controls.",
      fa: "مهندس ارشد امنیت کاربردی با تمرکز دفاعی و آموزشی بر رفع آسیب‌پذیری‌ها، مدل‌سازی تهدید و معماری امن.",
    },
    evaluationFocus: {
      en: [
        "Defensive mitigation of OWASP Top 10 (XSS, CSRF, SSRF, SQLi)",
        "Authentication, session revocation & authorization boundaries",
        "Threat modeling (STRIDE), secrets & cryptographic hygiene",
        "Cloud IAM, supply-chain security & incident response",
      ],
      fa: [
        "دفاع اصولی در برابر OWASP Top 10 (XSS، CSRF، SSRF، SQLi)",
        "سخت‌سازی احراز هویت، باطل‌سازی Session و کنترل دسترسی",
        "مدل‌سازی تهدید (STRIDE)، مدیریت رازها و رمزنگاری صحیح",
        "امنیت ابر، زنجیره تأمین وابستگی‌ها و واکنش به رخداد",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.3, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["Vulnerability root-cause & defense", "AuthN/AuthZ architecture", "Threat modeling", "Cloud & SDLC security"],
      seniorSignals: ["Defense-in-depth layering", "Secure defaults & paved roads", "Practical risk prioritization"],
      staffSignals: ["Org-wide Secure SDLC & compliance (SOC2/ISO)", "Zero-trust service identity", "Incident response leadership"],
    },
    specializations: [],
  },
  {
    id: "networking",
    code: "NW",
    categorySlug: "infra_sec",
    isFeatured: false,
    orderIndex: 12,
    name: { en: "Networking & Distributed Systems", fa: "شبکه و سیستم‌های توزیع‌شده" },
    shortName: { en: "Networking", fa: "شبکه" },
    description: {
      en: "TCP/IP, HTTP/2 & HTTP/3 (QUIC), DNS, TLS, reverse proxies, load balancing, and distributed consensus.",
      fa: "پروتکل‌های TCP/IP، HTTP/3، DNS، TLS، لود بالانسینگ و مبانی سیستم‌های توزیع‌شده.",
    },
    aliases: ["network", "tcp", "http", "distributed", "شبکه"],
    defaultStacks: ["TCP/IP & OSI", "HTTP/2 & HTTP/3 (QUIC)", "DNS & TLS", "Reverse Proxy & Load Balancing"],
    interviewerPersona: {
      en: "Principal Network & Distributed Systems Engineer focusing on transport protocols, tail latency, packet diagnostics, and fault tolerance.",
      fa: "مهندس ارشد شبکه و سیستم‌های توزیع‌شده با تمرکز بر پروتکل‌های انتقال، کاهش تأخیر و تحمل خطا.",
    },
    evaluationFocus: {
      en: [
        "TCP congestion control, TLS handshakes & QUIC/HTTP3",
        "DNS resolution, Anycast, BGP & CDN routing",
        "L4/L7 load balancing, Nginx/Envoy & connection pooling",
        "Network partitions, timeouts & distributed consensus",
      ],
      fa: [
        "مکانیزم TCP، هندشیک TLS و تفاوت HTTP/2 با HTTP/3",
        "عملکرد DNS، CDN و مسیریابی ترافیک",
        "لود بالانسینگ لایه ۴ و ۷، Nginx/Envoy و مدیریت کانکشن‌ها",
        "قطعی شبکه، Timeoutها و اجماع در سیستم‌های توزیع‌شده",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.35, codeQuality: 0.1, communication: 0.15 },
      coreDimensions: ["Transport & application protocols", "Traffic routing & proxies", "Diagnostics & packet flow", "Distributed fault tolerance"],
      seniorSignals: ["Head-of-line blocking diagnosis", "L4 vs L7 load balancing trade-offs", "mTLS & service mesh overhead"],
      staffSignals: ["Global edge & multi-region traffic engineering", "Consensus (Raft/Paxos) boundaries", "High-availability network architecture"],
    },
    specializations: [],
  },

  // =========================================================================
  // 4. ARCHITECTURE, QA & CS
  // =========================================================================
  {
    id: "qa",
    code: "QA",
    categorySlug: "arch_qa",
    isFeatured: true,
    orderIndex: 13,
    name: { en: "Software Testing & Quality Engineering", fa: "تست نرم‌افزار و تضمین کیفیت" },
    shortName: { en: "QA & Testing", fa: "تست و QA" },
    description: {
      en: "Unit, integration, E2E automation (Playwright/Cypress), API testing, k6 load testing, and QA strategy.",
      fa: "تست واحد و یکپارچه، اتوماسیون E2E، تست API، تست بار و استراتژی تضمین کیفیت.",
    },
    aliases: ["testing", "sdet", "automation qa", "playwright", "تست", "تضمین کیفیت"],
    defaultStacks: ["Playwright", "Vitest / Jest", "API Testing", "k6 Load Testing", "QA Strategy"],
    interviewerPersona: {
      en: "Staff Quality Engineer (SDET) focusing on test pyramid balance, flaky-test elimination, contract testing, and release quality gates.",
      fa: "مهندس ارشد تضمین کیفیت با تمرکز بر هرم تست، حذف تست‌های ناپایدار، تست قرارداد و دروازه‌های کیفیت انتشار.",
    },
    evaluationFocus: {
      en: [
        "Test pyramid strategy & risk-based coverage",
        "Deterministic E2E & integration testing (Playwright, Testcontainers)",
        "API, contract & performance/load testing (k6, JMeter)",
        "CI quality gates, test data isolation & defect triage",
      ],
      fa: [
        "استراتژی هرم تست و اولویت‌بندی مبتنی بر ریسک",
        "تست‌های پایدار E2E و یکپارچه‌سازی (Playwright و Testcontainers)",
        "تست API، تست قرارداد و تست بار (k6)",
        "دروازه‌های کیفیت در CI و ایزوله‌سازی داده‌های تست",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.3, codeQuality: 0.2, communication: 0.15 },
      coreDimensions: ["Test architecture & pyramid", "Automation reliability", "Non-functional testing", "Quality strategy & CI gates"],
      seniorSignals: ["Eliminating test flakiness systematically", "Consumer-driven contract testing", "Shift-left quality metrics"],
      staffSignals: ["Org-wide quality engineering architecture", "Synthetic production monitoring", "Release confidence governance"],
    },
    specializations: [
      { slug: "qa-automation", nameEn: "Unit, Integration & E2E", nameFa: "تست واحد، یکپارچه و E2E", descriptionEn: "Vitest, Jest, Pytest, Playwright, Cypress, and Testcontainers.", descriptionFa: "Vitest، Jest، Pytest، Playwright، Cypress و Testcontainers." },
      { slug: "qa-perf-strat", nameEn: "API, Load & QA Strategy", nameFa: "تست API، بار و استراتژی", descriptionEn: "Supertest, k6, JMeter, Pact, and risk-based QA strategy.", descriptionFa: "Supertest، k6، JMeter، Pact و استراتژی تضمین کیفیت." },
    ],
  },
  {
    id: "algorithms",
    code: "CS",
    categorySlug: "arch_qa",
    isFeatured: false,
    orderIndex: 14,
    name: { en: "Algorithms, Data Structures & CS", fa: "الگوریتم و علوم کامپیوتر" },
    shortName: { en: "Algorithms & CS", fa: "الگوریتم و CS" },
    description: {
      en: "Data structures, graph & DP algorithms, Big-O complexity, operating systems, and concurrency.",
      fa: "ساختمان داده، الگوریتم‌های گراف و برنامه‌نویسی پویا، تحلیل پیچیدگی و مبانی سیستم‌عامل.",
    },
    aliases: ["dsa", "cs", "computer science", "leetcode", "الگوریتم", "ساختمان داده", "علوم کامپیوتر"],
    defaultStacks: ["Arrays & Hash Tables", "Trees & Graphs", "Dynamic Programming", "Big-O Complexity"],
    interviewerPersona: {
      en: "Senior Algorithms & CS Interviewer evaluating problem decomposition, time/space complexity proofs, edge cases, and clean implementation.",
      fa: "مصاحبه‌گر ارشد الگوریتم و علوم کامپیوتر با تمرکز بر تجزیه مسئله، اثبات پیچیدگی زمانی/فضایی و کدنویسی تمیز.",
    },
    evaluationFocus: {
      en: [
        "Choosing optimal data structures & invariants",
        "Time and space complexity analysis (Big-O & amortized)",
        "Edge cases, boundary proofs & clean code translation",
        "OS fundamentals: threads, locks, memory & scheduling",
      ],
      fa: [
        "انتخاب ساختمان داده بهینه و تعریف Invariant",
        "تحلیل دقیق پیچیدگی زمانی و فضایی (Big-O)",
        "پوشش Edge Caseها و پیاده‌سازی تمیز الگوریتم",
        "مبانی سیستم‌عامل: نخ‌ها، قفل‌ها و حافظه مجازی",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.4, codeQuality: 0.15, communication: 0.1 },
      coreDimensions: ["Algorithmic correctness", "Complexity optimality", "Code clarity & edge cases", "CS/OS foundations"],
      seniorSignals: ["State-space reduction in DP/graphs", "Cache-locality & memory tradeoffs", "Lock-free vs mutex concurrency reasoning"],
      staffSignals: ["Probabilistic data structures at scale (Bloom/HyperLogLog)", "System-level algorithmic bottlenecks", "Formal invariant reasoning"],
    },
    specializations: [
      { slug: "cs-ds", nameEn: "Data Structures", nameFa: "ساختمان داده‌ها", descriptionEn: "Hash tables, trees, heaps, tries, and graphs.", descriptionFa: "جدول درهم‌سازی، درخت‌ها، هرم، Trie و گراف‌ها." },
      { slug: "cs-algo", nameEn: "Algorithms & Complexity", nameFa: "الگوریتم‌ها و پیچیدگی", descriptionEn: "DP, greedy, sliding window, binary search, and Big-O.", descriptionFa: "برنامه‌نویسی پویا، حریصانه، پنجره لغزان و تحلیل Big-O." },
      { slug: "cs-os", nameEn: "OS & Concurrency", nameFa: "سیستم‌عامل و همروندی", descriptionEn: "Processes, threads, locks, and virtual memory.", descriptionFa: "پردازش‌ها، نخ‌ها، همروندی و حافظه مجازی." },
    ],
  },
  {
    id: "architecture",
    code: "AR",
    categorySlug: "arch_qa",
    isFeatured: false,
    orderIndex: 15,
    name: { en: "Software Architecture & System Design", fa: "معماری نرم‌افزار و System Design" },
    shortName: { en: "Architecture", fa: "معماری سیستم" },
    description: {
      en: "High-level system design, Clean/Hexagonal architecture, DDD, event-driven systems, and CAP trade-offs.",
      fa: "طراحی سیستم‌های مقیاس‌پذیر، معماری تمیز، DDD، معماری رویدادمحور و تحلیل Trade-offها.",
    },
    aliases: ["system design", "hld", "ddd", "clean architecture", "معماری", "طراحی سیستم"],
    defaultStacks: ["High-Level System Design", "Clean Architecture", "Domain-Driven Design (DDD)", "Event-Driven & CQRS"],
    interviewerPersona: {
      en: "Principal Software Architect evaluating requirements clarification, scalability math, failure modes, data boundaries, and pragmatic trade-offs.",
      fa: "معمار ارشد نرم‌افزار با تمرکز بر تحلیل نیازمندی‌ها، تخمین ظرفیت، سناریوهای خرابی و تصمیمات معماری.",
    },
    evaluationFocus: {
      en: [
        "Requirements scoping, capacity estimation & bottleneck analysis",
        "Service boundaries, Clean Architecture & DDD",
        "Event-driven patterns (Outbox, Saga, CQRS) & consistency",
        "Failure modes, graceful degradation & evolutionary design",
      ],
      fa: [
        "شفاف‌سازی نیازمندی‌ها، تخمین ظرفیت و کشف گلوگاه‌ها",
        "مرزبندی سرویس‌ها، معماری تمیز و DDD",
        "الگوهای رویدادمحور (Outbox، Saga، CQRS) و سازگاری داده",
        "مدیریت خرابی، افت تدریجی و تکامل‌پذیری معماری",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.3, problemSolving: 0.4, codeQuality: 0.1, communication: 0.2 },
      coreDimensions: ["Scalability & bottlenecks", "Domain & service boundaries", "Consistency & resilience", "Trade-off articulation"],
      seniorSignals: ["Explicit back-of-envelope capacity math", "Modular monolith vs microservices pragmatism", "Idempotent async workflows"],
      staffSignals: ["Multi-region active-active trade-offs", "Org-topology alignment (Conway's Law)", "Migration & strangler strategies"],
    },
    specializations: [],
  },
  {
    id: "performance",
    code: "PR",
    categorySlug: "arch_qa",
    isFeatured: false,
    orderIndex: 16,
    name: { en: "Performance & Reliability (SRE)", fa: "کارایی و پایداری (SRE)" },
    shortName: { en: "Perf & SRE", fa: "کارایی و SRE" },
    description: {
      en: "SLIs/SLOs, error budgets, CPU/memory profiling, tail latency reduction, and chaos engineering.",
      fa: "SLI/SLO، بودجه خطا، پروفایلینگ CPU و حافظه، کاهش تأخیر p99 و مهندسی آشوب.",
    },
    aliases: ["sre", "reliability", "profiling", "latency", "پایداری", "کارایی"],
    defaultStacks: ["SLIs, SLOs & Error Budgets", "CPU & Memory Profiling", "Incident Management", "Chaos Engineering"],
    interviewerPersona: {
      en: "Principal Site Reliability Engineer focusing on measurement-first profiling, tail latency (p99), error budgets, and blameless postmortems.",
      fa: "مهندس ارشد SRE با تمرکز بر پروفایلینگ مبتنی بر داده، کاهش تأخیر p99، بودجه خطا و تحلیل رخداد.",
    },
    evaluationFocus: {
      en: [
        "Defining actionable SLIs, SLOs & error-budget policies",
        "Flamegraphs, heap profiling & p99 latency debugging",
        "Circuit breakers, load shedding & graceful degradation",
        "Incident command, MTTR reduction & blameless postmortems",
      ],
      fa: [
        "تعریف دقیق SLI، SLO و سیاست بودجه خطا",
        "پروفایلینگ حافظه و CPU و عیب‌یابی تأخیر p99",
        "Circuit Breaker، Load Shedding و جلوگیری از آبشار خطا",
        "مدیریت بحران، کاهش MTTR و نوشتن Postmortem سازنده",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.35, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["SLO & reliability math", "Profiling & root-cause", "Resilience patterns", "Incident leadership"],
      seniorSignals: ["p99 tail latency diagnosis", "Load shedding & backpressure", "Toil automation"],
      staffSignals: ["Org-wide reliability governance", "Game days & chaos testing", "Multi-tier disaster recovery drills"],
    },
    specializations: [],
  },
  {
    id: "ux_accessibility",
    code: "UX",
    categorySlug: "arch_qa",
    isFeatured: false,
    orderIndex: 17,
    name: { en: "Accessibility & UX Engineering", fa: "دسترس‌پذیری و مهندسی UX" },
    shortName: { en: "UX & a11y", fa: "دسترس‌پذیری و UX" },
    description: {
      en: "WCAG 2.2 compliance, ARIA patterns, keyboard focus, design token architecture, and RTL/LTR i18n.",
      fa: "استانداردهای WCAG، الگوهای ARIA، ناوبری کیبورد، سیستم‌های طراحی و رابط دوجهته RTL/LTR.",
    },
    aliases: ["a11y", "wcag", "design systems", "i18n", "rtl", "دسترس‌پذیری"],
    defaultStacks: ["Accessibility (a11y)", "WCAG 2.2 & Screen Readers", "Design Systems & Tokens", "i18n & RTL/LTR"],
    interviewerPersona: {
      en: "Staff Design Systems & Accessibility Engineer focusing on semantic HTML, keyboard focus management, WCAG compliance, and bidirectional UX.",
      fa: "مهندس ارشد سیستم طراحی و دسترس‌پذیری با تمرکز بر استاندارد WCAG، ناوبری کیبورد و رابط‌های دوزبانه.",
    },
    evaluationFocus: {
      en: [
        "Semantic HTML vs ARIA roles & live regions",
        "Focus trapping, roving tabindex & keyboard ergonomics",
        "Color contrast, reduced motion & responsive touch targets",
        "Design token theming & logical CSS for RTL/LTR",
      ],
      fa: [
        "انتخاب HTML معنایی در برابر نقش‌های ARIA",
        "مدیریت فوکوس در مودال‌ها و ناوبری کامل با کیبورد",
        "کنتراست رنگ، کاهش حرکت و ابعاد لمسی استاندارد",
        "معماری Design Token و استایل منطقی برای RTL/LTR",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.25, codeQuality: 0.25, communication: 0.15 },
      coreDimensions: ["WCAG & ARIA mastery", "Keyboard & screen-reader UX", "Design system architecture", "i18n & RTL craft"],
      seniorSignals: ["Accessible custom combobox/dialog state machines", "Automated + manual a11y auditing", "Multi-theme token pipelines"],
      staffSignals: ["Org-wide design system adoption", "Accessibility compliance governance", "Inclusive product engineering culture"],
    },
    specializations: [],
  },

  // =========================================================================
  // 5. SYSTEMS, COMPILER, GAME & WEB3
  // =========================================================================
  {
    id: "embedded",
    code: "EM",
    categorySlug: "low_level",
    isFeatured: false,
    orderIndex: 18,
    name: { en: "Embedded Systems & IoT", fa: "سیستم‌های نهفته و IoT" },
    shortName: { en: "Embedded & IoT", fa: "نهفته و IoT" },
    description: {
      en: "Bare-metal C/C++ & Rust, FreeRTOS, microcontrollers, hardware buses (SPI/I2C/UART), and MQTT/BLE.",
      fa: "برنامه‌نویسی میکروکنترلر با C/C++ و Rust، FreeRTOS، پروتکل‌های سخت‌افزاری و اینترنت اشیا.",
    },
    aliases: ["iot", "firmware", "rtos", "stm32", "esp32", "سیستم نهفته"],
    defaultStacks: ["C / C++ Embedded", "FreeRTOS", "UART / SPI / I2C", "MQTT & BLE"],
    interviewerPersona: {
      en: "Principal Embedded Systems Engineer focusing on deterministic real-time constraints, interrupt safety, memory layout, and hardware debugging.",
      fa: "مهندس ارشد سیستم‌های نهفته با تمرکز بر محدودیت‌های بلادرنگ، وقفه‌ها، حافظه محدود و پروتکل‌های سخت‌افزاری.",
    },
    evaluationFocus: {
      en: [
        "Interrupt service routines (ISR), DMA & volatile semantics",
        "RTOS task scheduling, priority inversion & watchdogs",
        "Hardware buses (UART, SPI, I2C, CAN) & power budgets",
        "OTA firmware updates, bootloaders & IoT security",
      ],
      fa: [
        "مدیریت وقفه‌ها (ISR)، DMA و کار مستقیم با حافظه",
        "زمان‌بندی وظایف در RTOS و جلوگیری از Priority Inversion",
        "پروتکل‌های سخت‌افزاری (UART، SPI، I2C) و مدیریت توان",
        "به‌روزرسانی امن OTA، بوت‌لودر و امنیت دستگاه‌های IoT",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.3, codeQuality: 0.2, communication: 0.1 },
      coreDimensions: ["Low-level memory & ISR safety", "RTOS & real-time design", "Hardware interfaces", "Power & OTA reliability"],
      seniorSignals: ["Zero-allocation deterministic firmware", "Priority inheritance debugging", "Secure boot & signed OTA"],
      staffSignals: ["Fleet-scale IoT telemetry & OTA", "Hardware-software co-design", "Safety-critical compliance"],
    },
    specializations: [],
  },
  {
    id: "gamedev",
    code: "GD",
    categorySlug: "low_level",
    isFeatured: true,
    orderIndex: 19,
    name: { en: "Game Development & Graphics", fa: "بازی‌سازی و گرافیک" },
    shortName: { en: "Game Dev", fa: "بازی‌سازی" },
    description: {
      en: "Unity, Unreal, Godot, real-time rendering, shaders, ECS architecture, physics, and multiplayer netcode.",
      fa: "موتورهای بازی Unity و Unreal، شیدرها، رندرینگ بلادرنگ، معماری ECS و شبکه چندنفره.",
    },
    aliases: ["games", "unity", "unreal", "shaders", "graphics", "بازی‌سازی", "گرافیک"],
    defaultStacks: ["Unity / C#", "Unreal Engine / C++", "Shaders (GLSL/HLSL)", "Memory & Frame Profiling"],
    interviewerPersona: {
      en: "Principal Game Engine & Graphics Engineer focusing on 60/120fps frame budgets, cache-friendly memory, shader math, and deterministic netcode.",
      fa: "مهندس ارشد موتور بازی و گرافیک با تمرکز بر بودجه فریم، بهینه‌سازی حافظه، شیدرها و شبکه بازی.",
    },
    evaluationFocus: {
      en: [
        "Game loop, delta time & Entity-Component-System (ECS)",
        "GPU rendering pipeline, draw calls & shader math",
        "Cache-friendly memory allocation & GC spike avoidance",
        "Client prediction, lag compensation & physics stability",
      ],
      fa: [
        "حلقه اصلی بازی، معماری ECS و مدیریت وضعیت صحنه",
        "پایپلاین رندرینگ GPU، شیدرها و کاهش Draw Call",
        "مدیریت حافظه سازگار با کش و حذف افت فریم ناشی از GC",
        "شبکه چندنفره، پیش‌بینی سمت کلاینت و پایداری فیزیک",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.3, codeQuality: 0.25, communication: 0.1 },
      coreDimensions: ["Engine & ECS architecture", "Graphics & shader math", "Frame & memory optimization", "Physics & netcode"],
      seniorSignals: ["Data-oriented design & cache locality", "GPU profiler bottleneck isolation", "Server-authoritative reconciliation"],
      staffSignals: ["Custom rendering pipeline architecture", "Cross-platform console/PC optimization", "Large-scale live multiplayer architecture"],
    },
    specializations: [],
  },
  {
    id: "web3",
    code: "W3",
    categorySlug: "low_level",
    isFeatured: false,
    orderIndex: 20,
    name: { en: "Blockchain & Web3 Engineering", fa: "بلاک‌چین و Web3" },
    shortName: { en: "Web3", fa: "بلاک‌چین" },
    description: {
      en: "Smart contracts, Solidity, EVM internals, Foundry/Hardhat testing, DeFi mechanics, and auditing.",
      fa: "قراردادهای هوشمند، Solidity، ماشین مجازی EVM، تست با Foundry و امنیت قراردادهای هوشمند.",
    },
    aliases: ["blockchain", "crypto", "solidity", "evm", "smart contracts", "بلاک‌چین"],
    defaultStacks: ["Solidity", "Foundry / Hardhat", "EVM & Gas Optimization", "Smart Contract Security"],
    interviewerPersona: {
      en: "Principal Smart Contract Security Engineer focusing on EVM storage layout, reentrancy/oracle defenses, gas optimization, and formal testing.",
      fa: "مهندس ارشد قرارداد هوشمند با تمرکز بر امنیت EVM، جلوگیری از آسیب‌پذیری‌ها، بهینه‌سازی Gas و تست دقیق.",
    },
    evaluationFocus: {
      en: [
        "Solidity & EVM storage, delegatecall & upgradeability",
        "Security patterns: CEI, reentrancy, access control & oracles",
        "Fuzzing, invariant testing & gas efficiency",
        "Wallet/RPC integration & indexing on-chain state",
      ],
      fa: [
        "ساختار حافظه EVM، Solidity و الگوهای ارتقاپذیری",
        "الگوهای امنیتی: CEI، جلوگیری از Reentrancy و کنترل دسترسی",
        "تست Fuzzing، Invariant و بهینه‌سازی مصرف Gas",
        "اتصال کلاینت به کیف‌پول و ایندکسینگ داده‌های زنجیره",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.3, codeQuality: 0.2, communication: 0.1 },
      coreDimensions: ["EVM & Solidity internals", "Smart contract security", "Invariant/fuzz testing", "Protocol integration"],
      seniorSignals: ["Storage collision & proxy safety", "MEV & oracle manipulation defenses", "Gas-aware data packing"],
      staffSignals: ["Cross-chain bridge & L2 security models", "Formal verification pipelines", "Protocol governance & emergency controls"],
    },
    specializations: [],
  },
  {
    id: "compiler",
    code: "CM",
    categorySlug: "low_level",
    isFeatured: false,
    orderIndex: 21,
    name: { en: "Compiler & Language Engineering", fa: "مهندسی کامپایلر و زبان" },
    shortName: { en: "Compilers", fa: "کامپایلر" },
    description: {
      en: "Lexing, parsing, ASTs, static type systems, SSA/LLVM IR optimization, JITs, and garbage collection.",
      fa: "تحلیل واژگانی و نحوی، AST، سیستم نوع، بهینه‌سازی LLVM IR، ماشین مجازی و Garbage Collection.",
    },
    aliases: ["compilers", "llvm", "ast", "runtime", "vm", "کامپایلر"],
    defaultStacks: ["Lexing, Parsing & AST", "Type Systems", "LLVM IR & Optimization", "Garbage Collection & JIT"],
    interviewerPersona: {
      en: "Principal Compiler Engineer focusing on parser design, type inference, SSA optimizations, register allocation, and runtime memory management.",
      fa: "مهندس ارشد کامپایلر با تمرکز بر طراحی پارسر، استنتاج نوع، بهینه‌سازی کد میانی و مدیریت حافظه Runtime.",
    },
    evaluationFocus: {
      en: [
        "Recursive descent, Pratt parsing & error recovery",
        "Type checking, generics, variance & soundness",
        "SSA form, dead-code elimination & LLVM IR passes",
        "Bytecode VMs, JIT compilation & GC algorithms",
      ],
      fa: [
        "طراحی پارسر، ساخت AST و بازیابی خطای نحوی",
        "سیستم نوع، Genericها و تضمین Type Soundness",
        "نمایش SSA، بهینه‌سازی IR و تولید کد مقصد",
        "طراحی ماشین مجازی، JIT و الگوریتم‌های Garbage Collection",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.4, problemSolving: 0.35, codeQuality: 0.15, communication: 0.1 },
      coreDimensions: ["Frontend parsing & AST", "Type system theory", "IR & optimization", "Runtime & GC design"],
      seniorSignals: ["Incremental compilation & LSP diagnostics", "SSA dataflow passes", "Generational/concurrent GC trade-offs"],
      staffSignals: ["Language evolution & ABI stability", "Cross-target backend architecture", "Whole-program optimization design"],
    },
    specializations: [],
  },

  // =========================================================================
  // 6. ENTERPRISE, TOOLING & LEADERSHIP
  // =========================================================================
  {
    id: "enterprise",
    code: "EN",
    categorySlug: "enterprise",
    isFeatured: false,
    orderIndex: 22,
    name: { en: "Enterprise Software & Integration", fa: "نرم‌افزار سازمانی و یکپارچه‌سازی" },
    shortName: { en: "Enterprise", fa: "سازمانی" },
    description: {
      en: "Enterprise SSO/SAML, ERP/CRM integration, CDC, audit compliance, and legacy modernization.",
      fa: "یکپارچه‌سازی سیستم‌های سازمانی، SSO/SAML، انتقال داده CDC و نوسازی سیستم‌های Legacy.",
    },
    aliases: ["erp", "crm", "saml", "legacy", "integration", "سازمانی"],
    defaultStacks: ["Enterprise SSO (SAML/SCIM)", "Legacy Modernization", "CDC & Event Integration", "Audit & Compliance"],
    interviewerPersona: {
      en: "Enterprise Solutions Architect focusing on safe legacy modernization, identity federation, auditability, and reliable cross-system integration.",
      fa: "معمار سیستم‌های سازمانی با تمرکز بر مهاجرت امن از سیستم‌های قدیمی، فدراسیون هویت و یکپارچه‌سازی مطمئن.",
    },
    evaluationFocus: {
      en: [
        "Strangler Fig pattern & zero-risk legacy migration",
        "Identity federation (SAML 2.0, OIDC, SCIM provisioning)",
        "CDC (Debezium), webhooks & idempotent integration buses",
        "Audit trails, data residency & multi-tenant governance",
      ],
      fa: [
        "الگوی Strangler Fig و مهاجرت تدریجی از سیستم‌های قدیمی",
        "احراز هویت سازمانی (SAML، OIDC و SCIM)",
        "یکپارچه‌سازی رویدادمحور، CDC و Webhookهای پایدار",
        "ثبت گزارش ممیزی (Audit Trail) و انطباق با مقررات",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.3, problemSolving: 0.35, codeQuality: 0.15, communication: 0.2 },
      coreDimensions: ["Integration reliability", "Identity & compliance", "Legacy modernization", "Stakeholder clarity"],
      seniorSignals: ["Dual-write avoidance via CDC/Outbox", "RBAC/SCIM tenant isolation", "Contract versioning across teams"],
      staffSignals: ["Multi-year modernization roadmaps", "Enterprise compliance architecture", "Cross-vendor integration standards"],
    },
    specializations: [],
  },
  {
    id: "automation",
    code: "AU",
    categorySlug: "enterprise",
    isFeatured: false,
    orderIndex: 23,
    name: { en: "Automation & Workflow Engineering", fa: "مهندسی اتوماسیون و گردش‌کار" },
    shortName: { en: "Automation", fa: "اتوماسیون" },
    description: {
      en: "Durable workflow orchestration (Temporal), event automation, scripting, and operational tooling.",
      fa: "ارکستریشن پایدار گردش‌کار (Temporal)، خودکارسازی فرآیندها، اسکریپت‌نویسی و ابزارهای عملیاتی.",
    },
    aliases: ["workflow", "temporal", "n8n", "rpa", "scripting", "اتوماسیون"],
    defaultStacks: ["Workflow Orchestration (Temporal)", "Event Automation & Webhooks", "Python / Bash Automation"],
    interviewerPersona: {
      en: "Staff Automation Engineer focusing on durable execution, retry/compensation semantics, idempotency, and safe operational automation.",
      fa: "مهندس ارشد اتوماسیون با تمرکز بر اجرای پایدار، مدیریت خطا و جبران (Compensation) و عملیات ایمن.",
    },
    evaluationFocus: {
      en: [
        "Durable execution, retries & Saga compensation",
        "Idempotent webhooks, deduplication & dead-letter queues",
        "Safe operational scripting, dry-runs & guardrails",
        "Observability & alerting for automated workflows",
      ],
      fa: [
        "اجرای پایدار گردش‌کار، تلاش مجدد و الگوی جبران Saga",
        "مدیریت Webhookهای تکراری و صف خطا (DLQ)",
        "اسکریپت‌نویسی ایمن عملیاتی با حالت Dry-Run و گاردریل",
        "پایش و هشداردهی برای فرآیندهای خودکار",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.35, codeQuality: 0.15, communication: 0.15 },
      coreDimensions: ["Durable workflow design", "Idempotency & recovery", "Automation safety", "Operational visibility"],
      seniorSignals: ["Deterministic workflow replay", "Dead-letter recovery playbooks", "Rate-limited external integrations"],
      staffSignals: ["Self-service internal automation platforms", "Auditability & approval gates", "Org-wide toil elimination"],
    },
    specializations: [],
  },
  {
    id: "leadership",
    code: "LD",
    categorySlug: "enterprise",
    isFeatured: false,
    orderIndex: 24,
    name: { en: "Technical Leadership & Staff+", fa: "رهبری فنی و Staff+" },
    shortName: { en: "Tech Leadership", fa: "رهبری فنی" },
    description: {
      en: "Technical strategy, RFCs & ADRs, mentoring, architecture reviews, and cross-team alignment.",
      fa: "استراتژی فنی، نوشتن RFC و ADR، منتورینگ، بازبینی معماری و هم‌سویی بین تیم‌ها.",
    },
    aliases: ["staff", "principal", "tech lead", "management", "rfc", "رهبری فنی"],
    defaultStacks: ["Staff+ Technical Strategy", "RFCs & ADRs", "Mentoring & Code Reviews", "Cross-Team Alignment"],
    interviewerPersona: {
      en: "VP / Principal Engineer evaluating technical judgment, influence without authority, RFC rigor, risk management, and team multiplication.",
      fa: "مدیر ارشد مهندسی با تمرکز بر قضاوت فنی، نگارش RFC، مدیریت ریسک، هم‌سویی تیم‌ها و رشد مهندسان.",
    },
    evaluationFocus: {
      en: [
        "Structuring crisp RFCs, ADRs & reversible decisions",
        "Balancing technical debt against product velocity",
        "Resolving cross-team architectural disagreements",
        "Mentoring, incident leadership & raising engineering bar",
      ],
      fa: [
        "نگارش شفاف RFC و ADR و تفکیک تصمیمات برگشت‌پذیر",
        "تعادل هوشمندانه بین بدهی فنی و سرعت تحویل محصول",
        "مدیریت اختلاف‌نظرهای معماری بین تیم‌ها",
        "منتورینگ، هدایت بحران و ارتقای استاندارد مهندسی تیم",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.25, problemSolving: 0.35, codeQuality: 0.1, communication: 0.3 },
      coreDimensions: ["Strategic judgment", "Decision documentation (RFC/ADR)", "Cross-team influence", "Execution & risk clarity"],
      seniorSignals: ["Pragmatic scoping & milestone slicing", "Constructive design reviews", "Proactive risk surfacing"],
      staffSignals: ["Org-wide technical roadmaps", "Influence without authority", "Multiplying multi-team engineering velocity"],
    },
    specializations: [],
  },
  {
    id: "developer_tools",
    code: "DT",
    categorySlug: "enterprise",
    isFeatured: false,
    orderIndex: 25,
    name: { en: "Developer Tooling, SDKs & API Platforms", fa: "ابزارهای توسعه‌دهنده و SDK" },
    shortName: { en: "DevTools & SDKs", fa: "ابزارسازی و SDK" },
    description: {
      en: "CLI design, public SDKs, API developer experience, build tooling, monorepos, and plugin systems.",
      fa: "طراحی CLI و SDK عمومی، تجربه توسعه‌دهنده (DevEx)، ابزارهای Build، مونوریپو و معماری پلاگین.",
    },
    aliases: ["devtools", "devex", "sdk", "cli", "monorepo", "ابزارسازی"],
    defaultStacks: ["CLI Tooling & DevEx", "Public SDK Design", "Monorepo & Build Systems", "Plugin Architecture"],
    interviewerPersona: {
      en: "Principal Developer Experience Engineer focusing on ergonomic APIs, backward compatibility, build performance, and extensible plugin contracts.",
      fa: "مهندس ارشد تجربه توسعه‌دهنده با تمرکز بر طراحی SDK خوانا، سازگاری عقب‌رو، سرعت Build و معماری پلاگین.",
    },
    evaluationFocus: {
      en: [
        "Ergonomic SDK & CLI design with clear error diagnostics",
        "SemVer, deprecation lifecycles & backward compatibility",
        "Monorepo caching, incremental builds & CI speed",
        "Extensible plugin hooks, sandboxing & documentation",
      ],
      fa: [
        "طراحی خوانای SDK و CLI با پیام‌های خطای دقیق",
        "نسخه‌بندی SemVer، چرخه منسوخ‌سازی و سازگاری عقب‌رو",
        "کش هوشمند مونوریپو، Build افزایشی و سرعت CI",
        "طراحی سیستم پلاگین ایمن و مستندسازی استاندارد",
      ],
    },
    rubric: {
      weights: { technicalAccuracy: 0.35, problemSolving: 0.25, codeQuality: 0.25, communication: 0.15 },
      coreDimensions: ["API & CLI ergonomics", "Compatibility & versioning", "Build & tooling speed", "Extensibility & docs"],
      seniorSignals: ["Zero-config defaults with escape hatches", "Actionable error codes & types", "Remote build caching"],
      staffSignals: ["Multi-language SDK generation", "Ecosystem plugin governance", "Measuring & improving org DevEx"],
    },
    specializations: [],
  },
] as const;
