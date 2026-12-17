import type {
  DomainId,
  TechnologyCategoryType,
  TechnologyLifecycle,
} from "@/types";

export interface DomainTechLinkSeed {
  domainId: DomainId;
  specializationSlug?: string;
  isPrimary?: boolean;
  isDefault?: boolean;
}

export interface TechnologySeed {
  slug: string;
  name: string;
  category: TechnologyCategoryType;
  groupSlug: string;
  groupNameEn: string;
  groupNameFa: string;
  aliases: string[];
  relatedSlugs?: string[];
  lifecycle?: TechnologyLifecycle;
  replacementSlug?: string;
  domains: DomainTechLinkSeed[];
}

function link(
  domainId: DomainId,
  specializationSlug?: string,
  isPrimary = false,
  isDefault = false,
): DomainTechLinkSeed {
  return { domainId, specializationSlug, isPrimary, isDefault };
}

/**
 * Canonical, Deduplicated Technology & Skill Catalog (PART 29 + C+ Studio)
 * Every technology exists ONCE with a canonical slug and may link to multiple domains.
 */
export const TAXONOMY_TECHNOLOGIES: readonly TechnologySeed[] = [
  // =========================================================================
  // 1. FRONTEND ENGINEERING (Core Web, JS/TS, Frameworks, UI, State, Perf, Sec)
  // =========================================================================
  {
    slug: "html5", name: "HTML5", category: "LANGUAGE",
    groupSlug: "core-web", groupNameEn: "Core Web & Languages", groupNameFa: "زبان‌ها و وب پایه",
    aliases: ["html", "semantic html"], relatedSlugs: ["css3", "accessibility"],
    domains: [link("frontend", "core-web", true, true), link("ux_accessibility", undefined, false, false)],
  },
  {
    slug: "css3", name: "CSS3", category: "LANGUAGE",
    groupSlug: "core-web", groupNameEn: "Core Web & Languages", groupNameFa: "زبان‌ها و وب پایه",
    aliases: ["css", "flexbox", "css grid", "responsive design"], relatedSlugs: ["html5", "tailwind-css", "sass"],
    domains: [link("frontend", "core-web", true, true), link("ux_accessibility", undefined, false, false)],
  },
  {
    slug: "javascript", name: "JavaScript (ES6+)", category: "LANGUAGE",
    groupSlug: "core-web", groupNameEn: "Core Web & Languages", groupNameFa: "زبان‌ها و وب پایه",
    aliases: ["js", "ecmascript", "event loop", "closures", "promises"], relatedSlugs: ["typescript", "react", "nodejs"],
    domains: [
      link("frontend", "core-web", true, true),
      link("backend", "be-runtimes", false, false),
      link("fullstack", "fs-frameworks", false, true),
    ],
  },
  {
    slug: "typescript", name: "TypeScript", category: "LANGUAGE",
    groupSlug: "core-web", groupNameEn: "Core Web & Languages", groupNameFa: "زبان‌ها و وب پایه",
    aliases: ["ts", "typed js"], relatedSlugs: ["javascript", "react", "nextjs", "nodejs"],
    domains: [
      link("frontend", "core-web", true, true),
      link("backend", "be-runtimes", false, true),
      link("fullstack", "fs-frameworks", false, true),
      link("developer_tools", undefined, false, false),
    ],
  },
  {
    slug: "dom-web-apis", name: "DOM & Web APIs", category: "CONCEPT",
    groupSlug: "core-web", groupNameEn: "Core Web & Languages", groupNameFa: "زبان‌ها و وب پایه",
    aliases: ["browser rendering", "dom", "web workers", "service workers"], relatedSlugs: ["javascript", "web-performance"],
    domains: [link("frontend", "core-web", true, false)],
  },
  {
    slug: "react", name: "React", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["reactjs", "react 19", "hooks"], relatedSlugs: ["nextjs", "typescript", "zustand", "tanstack-query", "vitest"],
    domains: [link("frontend", "frameworks-ui", true, true), link("fullstack", "fs-frameworks", false, true)],
  },
  {
    slug: "nextjs", name: "Next.js", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["next", "app router", "rsc"], relatedSlugs: ["react", "typescript", "ssr-ssg-isr", "prisma"],
    domains: [link("frontend", "frameworks-ui", true, true), link("fullstack", "fs-frameworks", false, true)],
  },
  {
    slug: "vuejs", name: "Vue.js", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["vue", "vue3", "composition api"], relatedSlugs: ["nuxt", "pinia", "typescript"],
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "nuxt", name: "Nuxt", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["nuxtjs", "nuxt3"], relatedSlugs: ["vuejs", "ssr-ssg-isr"],
    domains: [link("frontend", "frameworks-ui", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "angular", name: "Angular", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["ng", "rxjs", "ngrx"], relatedSlugs: ["typescript"],
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "sveltekit", name: "Svelte / SvelteKit", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["svelte"], relatedSlugs: ["typescript", "vite"],
    domains: [link("frontend", "frameworks-ui", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "solidjs", name: "SolidJS", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["solid", "signals"], relatedSlugs: ["typescript"], lifecycle: "EMERGING",
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "astro", name: "Astro", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["islands architecture"], relatedSlugs: ["ssr-ssg-isr", "tailwind-css"],
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "remix", name: "Remix / React Router", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["react router"], relatedSlugs: ["react", "typescript"],
    domains: [link("frontend", "frameworks-ui", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "jquery", name: "jQuery", category: "LIBRARY",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["jq"], lifecycle: "LEGACY", replacementSlug: "react",
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "angularjs", name: "AngularJS (1.x)", category: "FRAMEWORK",
    groupSlug: "frameworks", groupNameEn: "Frameworks", groupNameFa: "فریمورک‌ها",
    aliases: ["ng1"], lifecycle: "DEPRECATED", replacementSlug: "angular",
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "tailwind-css", name: "Tailwind CSS", category: "LIBRARY",
    groupSlug: "styling", groupNameEn: "Styling & UI Systems", groupNameFa: "استایل‌دهی و سیستم طراحی",
    aliases: ["tailwind", "tw", "tailwindcss"], relatedSlugs: ["css3", "shadcn-ui", "radix-ui"],
    domains: [link("frontend", "frameworks-ui", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "shadcn-ui", name: "shadcn/ui", category: "LIBRARY",
    groupSlug: "styling", groupNameEn: "Styling & UI Systems", groupNameFa: "استایل‌دهی و سیستم طراحی",
    aliases: ["shadcn"], relatedSlugs: ["radix-ui", "tailwind-css", "react"],
    domains: [link("frontend", "frameworks-ui", true, false), link("ux_accessibility", undefined, false, false)],
  },
  {
    slug: "radix-ui", name: "Radix UI & Headless UI", category: "LIBRARY",
    groupSlug: "styling", groupNameEn: "Styling & UI Systems", groupNameFa: "استایل‌دهی و سیستم طراحی",
    aliases: ["radix", "headlessui"], relatedSlugs: ["accessibility", "shadcn-ui"],
    domains: [link("frontend", "frameworks-ui", true, false), link("ux_accessibility", undefined, false, false)],
  },
  {
    slug: "mui", name: "Material UI (MUI)", category: "LIBRARY",
    groupSlug: "styling", groupNameEn: "Styling & UI Systems", groupNameFa: "استایل‌دهی و سیستم طراحی",
    aliases: ["material ui", "antd", "chakra", "mantine"], relatedSlugs: ["react"],
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "sass", name: "Sass / SCSS & CSS Modules", category: "TOOL",
    groupSlug: "styling", groupNameEn: "Styling & UI Systems", groupNameFa: "استایل‌دهی و سیستم طراحی",
    aliases: ["scss", "css modules", "bootstrap"], relatedSlugs: ["css3"],
    domains: [link("frontend", "frameworks-ui", true, false)],
  },
  {
    slug: "redux-toolkit", name: "Redux Toolkit", category: "LIBRARY",
    groupSlug: "state", groupNameEn: "State Management", groupNameFa: "مدیریت وضعیت",
    aliases: ["redux", "rtk"], relatedSlugs: ["react", "zustand", "tanstack-query"],
    domains: [link("frontend", "state-perf-sec", true, false)],
  },
  {
    slug: "zustand", name: "Zustand", category: "LIBRARY",
    groupSlug: "state", groupNameEn: "State Management", groupNameFa: "مدیریت وضعیت",
    aliases: ["jotai", "mobx"], relatedSlugs: ["react", "tanstack-query"],
    domains: [link("frontend", "state-perf-sec", true, false)],
  },
  {
    slug: "tanstack-query", name: "TanStack Query / SWR", category: "LIBRARY",
    groupSlug: "state", groupNameEn: "State Management", groupNameFa: "مدیریت وضعیت",
    aliases: ["react query", "swr", "apollo client"], relatedSlugs: ["react", "rest-api", "graphql"],
    domains: [link("frontend", "state-perf-sec", true, false)],
  },
  {
    slug: "pinia", name: "Pinia", category: "LIBRARY",
    groupSlug: "state", groupNameEn: "State Management", groupNameFa: "مدیریت وضعیت",
    aliases: ["vuex"], relatedSlugs: ["vuejs", "nuxt"],
    domains: [link("frontend", "state-perf-sec", true, false)],
  },
  {
    slug: "ssr-ssg-isr", name: "SSR / SSG / ISR & Hydration", category: "CONCEPT",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["server components", "rsc", "hydration", "csr"], relatedSlugs: ["nextjs", "web-performance"],
    domains: [link("frontend", "state-perf-sec", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "web-performance", name: "Web Performance & Core Web Vitals", category: "CONCEPT",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["cwv", "lcp", "inp", "cls", "code splitting", "tree shaking"], relatedSlugs: ["dom-web-apis", "ssr-ssg-isr"],
    domains: [link("frontend", "state-perf-sec", true, false), link("performance", undefined, false, false)],
  },
  {
    slug: "accessibility", name: "Accessibility (a11y)", category: "STANDARD",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["a11y", "aria", "wcag", "screen reader"], relatedSlugs: ["html5", "radix-ui", "i18n-rtl"],
    domains: [link("frontend", "state-perf-sec", true, false), link("ux_accessibility", undefined, false, true)],
  },
  {
    slug: "frontend-security", name: "Frontend Security (XSS / CSRF / CSP)", category: "CONCEPT",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["xss", "csp", "cors", "clickjacking"], relatedSlugs: ["owasp-top10", "oauth-jwt"],
    domains: [link("frontend", "state-perf-sec", true, false), link("security", undefined, false, false)],
  },
  {
    slug: "threejs-webgl", name: "Three.js / WebGL / Canvas / D3", category: "LIBRARY",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["threejs", "webgl", "webgpu", "d3", "framer motion", "gsap"], relatedSlugs: ["shaders"],
    domains: [link("frontend", "frameworks-ui", true, false), link("gamedev", undefined, false, false)],
  },
  {
    slug: "vite", name: "Vite / Webpack / Turbopack", category: "TOOL",
    groupSlug: "fe-advanced", groupNameEn: "Architecture & Performance", groupNameFa: "معماری، کارایی و امنیت",
    aliases: ["webpack", "turbopack", "bundler", "esbuild"], relatedSlugs: ["web-performance", "monorepo-builds"],
    domains: [link("frontend", "state-perf-sec", true, false), link("developer_tools", undefined, false, false)],
  },

  // =========================================================================
  // 2. BACKEND ENGINEERING
  // =========================================================================
  {
    slug: "nodejs", name: "Node.js", category: "PLATFORM",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["node", "bun", "deno"], relatedSlugs: ["typescript", "nestjs", "expressjs", "postgresql"],
    domains: [link("backend", "be-runtimes", true, true), link("fullstack", "fs-frameworks", false, true)],
  },
  {
    slug: "expressjs", name: "Express.js / Fastify / Hono", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["express", "fastify", "hono", "koa"], relatedSlugs: ["nodejs", "rest-api"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "nestjs", name: "NestJS", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["nest"], relatedSlugs: ["nodejs", "typescript", "postgresql"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "python", name: "Python", category: "LANGUAGE",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["py", "python3"], relatedSlugs: ["fastapi", "django", "pytorch", "pandas-polars"],
    domains: [
      link("backend", "be-runtimes", true, false),
      link("aiml", "ml-dl", false, true),
      link("data_science", undefined, false, true),
      link("data_engineering", undefined, false, false),
      link("automation", undefined, false, false),
    ],
  },
  {
    slug: "fastapi", name: "FastAPI", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["starlette", "pydantic", "flask"], relatedSlugs: ["python", "rest-api", "postgresql"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "django", name: "Django & DRF", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["drf", "django rest framework"], relatedSlugs: ["python", "postgresql"],
    domains: [link("backend", "be-runtimes", true, false), link("fullstack", "fs-frameworks", false, false)],
  },
  {
    slug: "java-spring", name: "Java / Spring Boot", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["java", "spring", "spring security", "hibernate", "quarkus"], relatedSlugs: ["postgresql", "kafka"],
    domains: [link("backend", "be-runtimes", true, false), link("enterprise", undefined, false, false)],
  },
  {
    slug: "csharp-dotnet", name: "C# / ASP.NET Core", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["c#", ".net", "dotnet", "ef core", "entity framework"], relatedSlugs: ["sql-server", "rest-api"],
    domains: [link("backend", "be-runtimes", true, false), link("enterprise", undefined, false, false)],
  },
  {
    slug: "go-backend", name: "Go (Gin / Echo / Fiber)", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["go", "golang", "gin", "echo", "fiber", "chi"], relatedSlugs: ["grpc", "kubernetes", "postgresql"],
    domains: [link("backend", "be-runtimes", true, false), link("networking", undefined, false, false)],
  },
  {
    slug: "rust-backend", name: "Rust (Axum / Actix / Tokio)", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["rust", "axum", "actix", "tokio"], relatedSlugs: ["grpc", "tauri"],
    domains: [link("backend", "be-runtimes", true, false), link("performance", undefined, false, false)],
  },
  {
    slug: "php-laravel", name: "PHP / Laravel / Symfony", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["php", "laravel", "symfony"], relatedSlugs: ["mysql", "redis"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "ruby-rails", name: "Ruby on Rails", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["ruby", "rails", "ror"], relatedSlugs: ["postgresql", "redis"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "elixir-phoenix", name: "Elixir / Phoenix / OTP", category: "FRAMEWORK",
    groupSlug: "be-runtimes", groupNameEn: "Server Runtimes & Frameworks", groupNameFa: "زبان‌ها و فریمورک‌های سرور",
    aliases: ["elixir", "phoenix", "erlang", "beam"], relatedSlugs: ["websockets"],
    domains: [link("backend", "be-runtimes", true, false)],
  },
  {
    slug: "rest-api", name: "REST API Design", category: "CONCEPT",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["rest", "openapi", "swagger", "http api"], relatedSlugs: ["oauth-jwt", "rate-limiting", "graphql"],
    domains: [link("backend", "be-concepts", true, true), link("fullstack", "fs-capabilities", false, false)],
  },
  {
    slug: "graphql", name: "GraphQL", category: "CONCEPT",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["gql", "apollo", "federation"], relatedSlugs: ["rest-api", "tanstack-query"],
    domains: [link("backend", "be-concepts", true, false), link("frontend", "state-perf-sec", false, false)],
  },
  {
    slug: "grpc", name: "gRPC & Protocol Buffers", category: "CONCEPT",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["protobuf", "rpc"], relatedSlugs: ["go-backend", "http-quic", "microservices"],
    domains: [link("backend", "be-concepts", true, false), link("networking", undefined, false, false)],
  },
  {
    slug: "websockets", name: "WebSockets & Server-Sent Events", category: "CONCEPT",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["ws", "sse", "realtime", "socket.io"], relatedSlugs: ["redis", "nodejs"],
    domains: [link("backend", "be-concepts", true, false), link("fullstack", "fs-capabilities", false, false)],
  },
  {
    slug: "oauth-jwt", name: "OAuth 2.0 / OIDC / JWT & Sessions", category: "STANDARD",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["jwt", "oauth", "oidc", "auth", "session", "rbac", "abac"], relatedSlugs: ["owasp-top10", "rest-api"],
    domains: [
      link("backend", "be-concepts", true, false),
      link("security", undefined, false, true),
      link("fullstack", "fs-capabilities", false, false),
    ],
  },
  {
    slug: "rate-limiting", name: "Rate Limiting & Idempotency", category: "CONCEPT",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["idempotency", "throttle", "distributed locks"], relatedSlugs: ["redis", "rest-api"],
    domains: [link("backend", "be-concepts", true, false), link("architecture", undefined, false, false)],
  },
  {
    slug: "message-queues", name: "Background Jobs & Queues (RabbitMQ / BullMQ)", category: "INFRASTRUCTURE",
    groupSlug: "be-concepts", groupNameEn: "APIs, Auth & Server Architecture", groupNameFa: "API، امنیت و مفاهیم سرور",
    aliases: ["rabbitmq", "bullmq", "celery", "sqs", "workers"], relatedSlugs: ["redis", "kafka", "event-driven"],
    domains: [link("backend", "be-concepts", true, false)],
  },

  // =========================================================================
  // 3. FULL-STACK CAPABILITIES
  // =========================================================================
  {
    slug: "prisma", name: "Prisma", category: "TOOL",
    groupSlug: "fs-core", groupNameEn: "ORMs & Full-Stack Capabilities", groupNameFa: "ORM و قابلیت‌های فول‌استک",
    aliases: ["prisma orm"], relatedSlugs: ["postgresql", "typescript", "nextjs"],
    domains: [link("fullstack", "fs-capabilities", true, true), link("database", "db-internals", false, false)],
  },
  {
    slug: "drizzle", name: "Drizzle ORM / TypeORM", category: "TOOL",
    groupSlug: "fs-core", groupNameEn: "ORMs & Full-Stack Capabilities", groupNameFa: "ORM و قابلیت‌های فول‌استک",
    aliases: ["drizzle orm", "typeorm", "sequelize", "sqlalchemy"], relatedSlugs: ["postgresql", "typescript"],
    domains: [link("fullstack", "fs-capabilities", true, false), link("database", "db-internals", false, false)],
  },
  {
    slug: "bff-saas", name: "Multi-Tenant SaaS & BFF Architecture", category: "CONCEPT",
    groupSlug: "fs-core", groupNameEn: "ORMs & Full-Stack Capabilities", groupNameFa: "ORM و قابلیت‌های فول‌استک",
    aliases: ["saas", "bff", "file uploads", "webhooks"], relatedSlugs: ["nextjs", "oauth-jwt", "prisma"],
    domains: [link("fullstack", "fs-capabilities", true, false)],
  },

  // =========================================================================
  // 4. MOBILE & DESKTOP
  // =========================================================================
  {
    slug: "react-native", name: "React Native", category: "FRAMEWORK",
    groupSlug: "mobile-cross", groupNameEn: "Cross-Platform Mobile", groupNameFa: "توسعه موبایل کراس‌پلتفرم",
    aliases: ["rn", "expo"], relatedSlugs: ["react", "typescript", "offline-first"],
    domains: [link("mobile", "mb-cross", true, true)],
  },
  {
    slug: "flutter", name: "Flutter", category: "FRAMEWORK",
    groupSlug: "mobile-cross", groupNameEn: "Cross-Platform Mobile", groupNameFa: "توسعه موبایل کراس‌پلتفرم",
    aliases: ["dart", "flutter desktop"], relatedSlugs: ["offline-first"],
    domains: [link("mobile", "mb-cross", true, true), link("desktop", undefined, false, false)],
  },
  {
    slug: "kotlin-compose", name: "Jetpack Compose & Android SDK", category: "FRAMEWORK",
    groupSlug: "mobile-native", groupNameEn: "Native Android & iOS", groupNameFa: "توسعه بومی Android و iOS",
    aliases: ["kotlin", "android", "coroutines", "room", "workmanager", "kmp"], relatedSlugs: ["offline-first"],
    domains: [link("mobile", "mb-native", true, true)],
  },
  {
    slug: "swiftui", name: "SwiftUI & UIKit", category: "FRAMEWORK",
    groupSlug: "mobile-native", groupNameEn: "Native Android & iOS", groupNameFa: "توسعه بومی Android و iOS",
    aliases: ["swift", "ios", "uikit", "xcode", "core data", "combine"], relatedSlugs: ["offline-first"],
    domains: [link("mobile", "mb-native", true, true)],
  },
  {
    slug: "offline-first", name: "Offline-First Sync & Push Notifications", category: "CONCEPT",
    groupSlug: "mobile-arch", groupNameEn: "Mobile Architecture & Delivery", groupNameFa: "معماری موبایل و انتشار",
    aliases: ["sqlite", "deep linking", "mvvm", "mvi", "mobile ci/cd"], relatedSlugs: ["react-native", "flutter"],
    domains: [link("mobile", "mb-cross", true, false)],
  },
  {
    slug: "electron", name: "Electron", category: "FRAMEWORK",
    groupSlug: "desktop-core", groupNameEn: "Desktop Frameworks", groupNameFa: "فریمورک‌های دسکتاپ",
    aliases: ["electronjs"], relatedSlugs: ["typescript", "ipc-native"],
    domains: [link("desktop", undefined, true, true)],
  },
  {
    slug: "tauri", name: "Tauri", category: "FRAMEWORK",
    groupSlug: "desktop-core", groupNameEn: "Desktop Frameworks", groupNameFa: "فریمورک‌های دسکتاپ",
    aliases: ["rust desktop"], relatedSlugs: ["rust-backend", "ipc-native"], lifecycle: "EMERGING",
    domains: [link("desktop", undefined, true, true)],
  },
  {
    slug: "qt-cpp", name: "Qt", category: "FRAMEWORK",
    groupSlug: "desktop-core", groupNameEn: "Desktop Frameworks", groupNameFa: "فریمورک‌های دسکتاپ",
    aliases: ["qt6", "qml", "gtk"], relatedSlugs: ["ipc-native"],
    domains: [link("desktop", undefined, true, true)],
  },
  {
    slug: "wpf-winui", name: "WPF / WinUI / Avalonia / .NET MAUI", category: "FRAMEWORK",
    groupSlug: "desktop-core", groupNameEn: "Desktop Frameworks", groupNameFa: "فریمورک‌های دسکتاپ",
    aliases: ["wpf", "winui", "avalonia", "maui", "javafx"], relatedSlugs: ["csharp-dotnet"],
    domains: [link("desktop", undefined, true, false)],
  },
  {
    slug: "ipc-native", name: "IPC & Native OS APIs", category: "CONCEPT",
    groupSlug: "desktop-core", groupNameEn: "Desktop Engineering", groupNameFa: "مهندسی دسکتاپ",
    aliases: ["auto updates", "code signing", "packaging"], relatedSlugs: ["electron", "tauri"],
    domains: [link("desktop", undefined, true, true)],
  },

  // =========================================================================
  // 5. DATABASE ENGINEERING
  // =========================================================================
  {
    slug: "postgresql", name: "PostgreSQL", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["pg", "postgres", "cockroachdb", "yugabytedb"], relatedSlugs: ["advanced-sql", "indexing", "query-optimization", "transactions-mvcc", "pgvector"],
    domains: [
      link("database", "db-engines", true, true),
      link("backend", "be-concepts", false, true),
      link("fullstack", "fs-capabilities", false, true),
    ],
  },
  {
    slug: "mysql", name: "MySQL / MariaDB", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["mariadb", "innodb", "tidb"], relatedSlugs: ["advanced-sql", "indexing"],
    domains: [link("database", "db-engines", true, false)],
  },
  {
    slug: "sql-server", name: "SQL Server / Oracle / SQLite", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["mssql", "oracle", "sqlite"], relatedSlugs: ["advanced-sql"],
    domains: [link("database", "db-engines", true, false)],
  },
  {
    slug: "mongodb", name: "MongoDB", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["mongo", "nosql", "dynamodb", "firestore", "cosmosdb"], relatedSlugs: ["indexing"],
    domains: [link("database", "db-engines", true, false)],
  },
  {
    slug: "redis", name: "Redis / Valkey", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["valkey", "key-value", "cache", "memcached"], relatedSlugs: ["rate-limiting", "message-queues"],
    domains: [link("database", "db-engines", true, false), link("backend", "be-concepts", false, true)],
  },
  {
    slug: "cassandra-clickhouse", name: "Cassandra / ScyllaDB / ClickHouse", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["cassandra", "scylladb", "clickhouse", "wide-column", "bigtable"], relatedSlugs: ["sharding-replication"],
    domains: [link("database", "db-engines", true, false), link("data_engineering", undefined, false, false)],
  },
  {
    slug: "neo4j", name: "Neo4j (Graph DB) & TimescaleDB", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["graph db", "timescaledb", "influxdb", "time-series"], relatedSlugs: ["graphs"],
    domains: [link("database", "db-engines", true, false)],
  },
  {
    slug: "elasticsearch", name: "Elasticsearch / OpenSearch / Meilisearch", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["es", "opensearch", "meilisearch", "typesense", "full-text search"], relatedSlugs: ["indexing"],
    domains: [link("database", "db-engines", true, false)],
  },
  {
    slug: "pgvector", name: "pgvector / Pinecone / Qdrant", category: "DATABASE",
    groupSlug: "db-engines", groupNameEn: "Relational & NoSQL Engines", groupNameFa: "موتورهای پایگاه داده",
    aliases: ["vector db", "pinecone", "qdrant", "weaviate", "milvus", "chroma"], relatedSlugs: ["postgresql", "rag-vector-search"],
    domains: [link("database", "db-engines", true, false), link("aiml", "genai-llm", false, false)],
  },
  {
    slug: "advanced-sql", name: "Advanced SQL", category: "CONCEPT",
    groupSlug: "db-internals", groupNameEn: "Core DB Engineering", groupNameFa: "مفاهیم عمیق دیتابیس",
    aliases: ["sql", "window functions", "cte", "normalization"], relatedSlugs: ["postgresql", "indexing", "query-optimization"],
    domains: [link("database", "db-internals", true, true), link("data_science", undefined, false, true)],
  },
  {
    slug: "indexing", name: "Indexing", category: "CONCEPT",
    groupSlug: "db-internals", groupNameEn: "Core DB Engineering", groupNameFa: "مفاهیم عمیق دیتابیس",
    aliases: ["btree", "b-tree", "gin", "gist", "composite index"], relatedSlugs: ["postgresql", "query-optimization"],
    domains: [link("database", "db-internals", true, true)],
  },
  {
    slug: "query-optimization", name: "Query Optimization", category: "CONCEPT",
    groupSlug: "db-internals", groupNameEn: "Core DB Engineering", groupNameFa: "مفاهیم عمیق دیتابیس",
    aliases: ["explain", "explain analyze", "execution plan"], relatedSlugs: ["indexing", "advanced-sql"],
    domains: [link("database", "db-internals", true, true)],
  },
  {
    slug: "transactions-mvcc", name: "Transactions & MVCC", category: "CONCEPT",
    groupSlug: "db-internals", groupNameEn: "Core DB Engineering", groupNameFa: "مفاهیم عمیق دیتابیس",
    aliases: ["acid", "isolation levels", "locks", "deadlocks", "mvcc"], relatedSlugs: ["postgresql", "sharding-replication"],
    domains: [link("database", "db-internals", true, true)],
  },
  {
    slug: "sharding-replication", name: "Replication, Partitioning & Sharding", category: "CONCEPT",
    groupSlug: "db-internals", groupNameEn: "Core DB Engineering", groupNameFa: "مفاهیم عمیق دیتابیس",
    aliases: ["sharding", "replication", "partitioning", "backup", "connection pooling", "pgbouncer"], relatedSlugs: ["transactions-mvcc", "system-design"],
    domains: [link("database", "db-internals", true, false), link("architecture", undefined, false, false)],
  },

  // =========================================================================
  // 6. DATA ENGINEERING, DATA SCIENCE & AI/ML
  // =========================================================================
  {
    slug: "airflow", name: "Apache Airflow", category: "TOOL",
    groupSlug: "de-pipelines", groupNameEn: "Data Pipelines & Streaming", groupNameFa: "پایپلاین و پردازش داده",
    aliases: ["dagster", "prefect", "etl", "elt"], relatedSlugs: ["dbt", "spark"],
    domains: [link("data_engineering", undefined, true, true)],
  },
  {
    slug: "dbt", name: "dbt", category: "TOOL",
    groupSlug: "de-pipelines", groupNameEn: "Data Pipelines & Streaming", groupNameFa: "پایپلاین و پردازش داده",
    aliases: ["data build tool", "elt"], relatedSlugs: ["airflow", "snowflake-bigquery", "dimensional-modeling"],
    domains: [link("data_engineering", undefined, true, true)],
  },
  {
    slug: "spark", name: "Apache Spark", category: "PLATFORM",
    groupSlug: "de-pipelines", groupNameEn: "Data Pipelines & Streaming", groupNameFa: "پایپلاین و پردازش داده",
    aliases: ["pyspark", "flink", "trino", "hadoop"], relatedSlugs: ["kafka", "delta-iceberg"],
    domains: [link("data_engineering", undefined, true, true)],
  },
  {
    slug: "kafka", name: "Apache Kafka", category: "INFRASTRUCTURE",
    groupSlug: "de-pipelines", groupNameEn: "Data Pipelines & Streaming", groupNameFa: "پایپلاین و پردازش داده",
    aliases: ["pulsar", "stream processing", "event streaming"], relatedSlugs: ["spark", "event-driven"],
    domains: [link("data_engineering", undefined, true, true), link("backend", "be-concepts", false, false)],
  },
  {
    slug: "snowflake-bigquery", name: "Snowflake / BigQuery / Redshift", category: "PLATFORM",
    groupSlug: "de-warehouse", groupNameEn: "Warehouses & Lakehouse", groupNameFa: "انبار داده و Lakehouse",
    aliases: ["snowflake", "bigquery", "redshift", "databricks"], relatedSlugs: ["dbt", "delta-iceberg"],
    domains: [link("data_engineering", undefined, true, false)],
  },
  {
    slug: "delta-iceberg", name: "Delta Lake / Apache Iceberg", category: "PLATFORM",
    groupSlug: "de-warehouse", groupNameEn: "Warehouses & Lakehouse", groupNameFa: "انبار داده و Lakehouse",
    aliases: ["iceberg", "hudi", "lakehouse"], relatedSlugs: ["spark", "dimensional-modeling"],
    domains: [link("data_engineering", undefined, true, false)],
  },
  {
    slug: "dimensional-modeling", name: "Dimensional Modeling & Data Governance", category: "CONCEPT",
    groupSlug: "de-warehouse", groupNameEn: "Warehouses & Lakehouse", groupNameFa: "انبار داده و Lakehouse",
    aliases: ["star schema", "scd", "data vault", "data quality", "lineage"], relatedSlugs: ["dbt"],
    domains: [link("data_engineering", undefined, true, true)],
  },
  {
    slug: "pandas-polars", name: "Pandas / Polars", category: "LIBRARY",
    groupSlug: "ds-core", groupNameEn: "Analysis & Statistics", groupNameFa: "تحلیل و آمار",
    aliases: ["numpy", "scipy", "jupyter", "eda"], relatedSlugs: ["python", "statistical-analysis"],
    domains: [link("data_science", undefined, true, true)],
  },
  {
    slug: "statistical-analysis", name: "Statistical Analysis", category: "CONCEPT",
    groupSlug: "ds-core", groupNameEn: "Analysis & Statistics", groupNameFa: "تحلیل و آمار",
    aliases: ["probability", "regression", "bayesian", "hypothesis testing"], relatedSlugs: ["ab-testing"],
    domains: [link("data_science", undefined, true, true)],
  },
  {
    slug: "ab-testing", name: "A/B Testing", category: "CONCEPT",
    groupSlug: "ds-core", groupNameEn: "Analysis & Statistics", groupNameFa: "تحلیل و آمار",
    aliases: ["experimentation", "causal inference", "kpi", "tableau", "power bi"], relatedSlugs: ["statistical-analysis"],
    domains: [link("data_science", undefined, true, true)],
  },
  {
    slug: "pytorch", name: "PyTorch", category: "FRAMEWORK",
    groupSlug: "ml-dl", groupNameEn: "ML & Deep Learning", groupNameFa: "یادگیری ماشین و عمیق",
    aliases: ["torch", "tensorflow", "jax", "deep learning"], relatedSlugs: ["python", "transformers", "mlops"],
    domains: [link("aiml", "ml-dl", true, true)],
  },
  {
    slug: "scikit-learn", name: "Scikit-learn & XGBoost", category: "LIBRARY",
    groupSlug: "ml-dl", groupNameEn: "ML & Deep Learning", groupNameFa: "یادگیری ماشین و عمیق",
    aliases: ["sklearn", "xgboost", "lightgbm", "feature engineering"], relatedSlugs: ["python", "pytorch"],
    domains: [link("aiml", "ml-dl", true, false)],
  },
  {
    slug: "transformers", name: "Transformers, NLP & Computer Vision", category: "CONCEPT",
    groupSlug: "ml-dl", groupNameEn: "ML & Deep Learning", groupNameFa: "یادگیری ماشین و عمیق",
    aliases: ["huggingface", "attention", "nlp", "cv", "fine-tuning", "lora"], relatedSlugs: ["pytorch", "llms-prompting"],
    domains: [link("aiml", "ml-dl", true, false)],
  },
  {
    slug: "mlops", name: "MLOps", category: "CONCEPT",
    groupSlug: "ml-dl", groupNameEn: "ML & Deep Learning", groupNameFa: "یادگیری ماشین و عمیق",
    aliases: ["mlflow", "vllm", "model serving", "drift"], relatedSlugs: ["pytorch", "docker", "kubernetes"],
    domains: [link("aiml", "ml-dl", true, true)],
  },
  {
    slug: "llms-prompting", name: "LLMs & Prompt Engineering", category: "CONCEPT",
    groupSlug: "genai", groupNameEn: "GenAI & LLM Systems", groupNameFa: "هوش مولد و مدل‌های زبانی",
    aliases: ["llm", "structured outputs", "ai sdk", "function calling"], relatedSlugs: ["rag-vector-search", "ai-agents", "llm-eval"],
    domains: [link("aiml", "genai-llm", true, true)],
  },
  {
    slug: "rag-vector-search", name: "RAG & Vector Search", category: "CONCEPT",
    groupSlug: "genai", groupNameEn: "GenAI & LLM Systems", groupNameFa: "هوش مولد و مدل‌های زبانی",
    aliases: ["rag", "embeddings", "hybrid search", "reranking"], relatedSlugs: ["pgvector", "llms-prompting"],
    domains: [link("aiml", "genai-llm", true, true)],
  },
  {
    slug: "ai-agents", name: "AI Agents & Tool Calling", category: "CONCEPT",
    groupSlug: "genai", groupNameEn: "GenAI & LLM Systems", groupNameFa: "هوش مولد و مدل‌های زبانی",
    aliases: ["agents", "mcp", "langgraph", "tool use"], relatedSlugs: ["llms-prompting", "llm-eval"], lifecycle: "EMERGING",
    domains: [link("aiml", "genai-llm", true, false)],
  },
  {
    slug: "llm-eval", name: "LLM Evaluation & Prompt Injection Defense", category: "CONCEPT",
    groupSlug: "genai", groupNameEn: "GenAI & LLM Systems", groupNameFa: "هوش مولد و مدل‌های زبانی",
    aliases: ["evals", "guardrails", "hallucination", "prompt injection"], relatedSlugs: ["llms-prompting", "owasp-top10"],
    domains: [link("aiml", "genai-llm", true, false), link("security", undefined, false, false)],
  },

  // =========================================================================
  // 7. DEVOPS, CLOUD, SECURITY & NETWORKING
  // =========================================================================
  {
    slug: "linux", name: "Linux", category: "PLATFORM",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["bash", "shell", "unix", "systemd"], relatedSlugs: ["docker", "kubernetes"],
    domains: [link("devops", "do-infra", true, true), link("security", undefined, false, false)],
  },
  {
    slug: "docker", name: "Docker", category: "INFRASTRUCTURE",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["containers", "podman", "docker compose", "oci"], relatedSlugs: ["kubernetes", "linux", "github-actions"],
    domains: [link("devops", "do-infra", true, true), link("fullstack", "fs-capabilities", false, false)],
  },
  {
    slug: "kubernetes", name: "Kubernetes", category: "INFRASTRUCTURE",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["k8s", "helm", "kustomize", "openshift"], relatedSlugs: ["docker", "terraform", "argocd", "prometheus-otel"],
    domains: [link("devops", "do-infra", true, true)],
  },
  {
    slug: "terraform", name: "Terraform", category: "INFRASTRUCTURE",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["opentofu", "pulumi", "ansible", "iac", "cloudformation"], relatedSlugs: ["aws", "kubernetes"],
    domains: [link("devops", "do-infra", true, true)],
  },
  {
    slug: "aws", name: "AWS", category: "PLATFORM",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["amazon web services", "ec2", "s3", "lambda", "iam", "eks"], relatedSlugs: ["terraform", "kubernetes"],
    domains: [link("devops", "do-infra", true, true)],
  },
  {
    slug: "gcp-azure", name: "GCP / Microsoft Azure / Cloudflare", category: "PLATFORM",
    groupSlug: "do-infra", groupNameEn: "OS, Containers & Cloud", groupNameFa: "سیستم‌عامل، کانتینر و ابر",
    aliases: ["gcp", "azure", "cloudflare", "vercel"], relatedSlugs: ["terraform", "aws"],
    domains: [link("devops", "do-infra", true, false)],
  },
  {
    slug: "github-actions", name: "GitHub Actions", category: "TOOL",
    groupSlug: "do-cicd", groupNameEn: "CI/CD, GitOps & Observability", groupNameFa: "CI/CD و پایش‌پذیری",
    aliases: ["gitlab ci", "jenkins", "cicd", "git"], relatedSlugs: ["docker", "argocd"],
    domains: [link("devops", "do-cicd-obs", true, true)],
  },
  {
    slug: "argocd", name: "Argo CD & GitOps", category: "TOOL",
    groupSlug: "do-cicd", groupNameEn: "CI/CD, GitOps & Observability", groupNameFa: "CI/CD و پایش‌پذیری",
    aliases: ["flux", "gitops", "backstage"], relatedSlugs: ["kubernetes", "github-actions"],
    domains: [link("devops", "do-cicd-obs", true, false)],
  },
  {
    slug: "prometheus-otel", name: "Prometheus, Grafana & OpenTelemetry", category: "TOOL",
    groupSlug: "do-cicd", groupNameEn: "CI/CD, GitOps & Observability", groupNameFa: "CI/CD و پایش‌پذیری",
    aliases: ["prometheus", "grafana", "otel", "datadog", "sentry", "elk"], relatedSlugs: ["sli-slo", "kubernetes"],
    domains: [link("devops", "do-cicd-obs", true, false), link("performance", undefined, false, false)],
  },
  {
    slug: "owasp-top10", name: "OWASP Top 10", category: "STANDARD",
    groupSlug: "sec-appsec", groupNameEn: "Application & Cloud Security", groupNameFa: "امنیت اپلیکیشن و ابر",
    aliases: ["owasp", "sqli", "ssrf", "xss", "csrf", "secure coding"], relatedSlugs: ["oauth-jwt", "threat-modeling"],
    domains: [link("security", undefined, true, true)],
  },
  {
    slug: "threat-modeling", name: "Threat Modeling (STRIDE)", category: "CONCEPT",
    groupSlug: "sec-appsec", groupNameEn: "Application & Cloud Security", groupNameFa: "امنیت اپلیکیشن و ابر",
    aliases: ["stride", "risk assessment", "secure sdlc"], relatedSlugs: ["owasp-top10", "zero-trust"],
    domains: [link("security", undefined, true, true)],
  },
  {
    slug: "zero-trust", name: "Zero Trust & Cloud IAM Security", category: "CONCEPT",
    groupSlug: "sec-appsec", groupNameEn: "Application & Cloud Security", groupNameFa: "امنیت اپلیکیشن و ابر",
    aliases: ["iam", "secrets management", "sast", "dast", "soc2", "iso 27001"], relatedSlugs: ["aws", "threat-modeling"],
    domains: [link("security", undefined, true, true)],
  },
  {
    slug: "cryptography-tls", name: "Cryptography Fundamentals & PKI / TLS", category: "CONCEPT",
    groupSlug: "sec-appsec", groupNameEn: "Application & Cloud Security", groupNameFa: "امنیت اپلیکیشن و ابر",
    aliases: ["crypto", "hashing", "argon2", "bcrypt", "tls", "mtls"], relatedSlugs: ["oauth-jwt", "dns-tls"],
    domains: [link("security", undefined, true, false)],
  },
  {
    slug: "tcp-ip", name: "TCP/IP & OSI", category: "CONCEPT",
    groupSlug: "net-core", groupNameEn: "Protocols & Traffic Engineering", groupNameFa: "پروتکل‌ها و زیرساخت شبکه",
    aliases: ["tcp", "udp", "osi", "routing", "bgp"], relatedSlugs: ["http-quic", "load-balancing"],
    domains: [link("networking", undefined, true, true)],
  },
  {
    slug: "http-quic", name: "HTTP/2 & HTTP/3 (QUIC)", category: "CONCEPT",
    groupSlug: "net-core", groupNameEn: "Protocols & Traffic Engineering", groupNameFa: "پروتکل‌ها و زیرساخت شبکه",
    aliases: ["http", "http2", "http3", "quic"], relatedSlugs: ["tcp-ip", "dns-tls"],
    domains: [link("networking", undefined, true, true)],
  },
  {
    slug: "dns-tls", name: "DNS & TLS", category: "CONCEPT",
    groupSlug: "net-core", groupNameEn: "Protocols & Traffic Engineering", groupNameFa: "پروتکل‌ها و زیرساخت شبکه",
    aliases: ["dns", "tls", "ssl", "cdn"], relatedSlugs: ["http-quic", "cryptography-tls"],
    domains: [link("networking", undefined, true, true)],
  },
  {
    slug: "load-balancing", name: "Reverse Proxy & Load Balancing", category: "INFRASTRUCTURE",
    groupSlug: "net-core", groupNameEn: "Protocols & Traffic Engineering", groupNameFa: "پروتکل‌ها و زیرساخت شبکه",
    aliases: ["nginx", "envoy", "haproxy", "wireshark"], relatedSlugs: ["tcp-ip", "system-design"],
    domains: [link("networking", undefined, true, true)],
  },

  // =========================================================================
  // 8. QA, ALGORITHMS, ARCHITECTURE, SRE & UX
  // =========================================================================
  {
    slug: "playwright", name: "Playwright", category: "TOOL",
    groupSlug: "qa-auto", groupNameEn: "Automated & E2E Testing", groupNameFa: "تست خودکار و E2E",
    aliases: ["e2e", "cypress", "selenium"], relatedSlugs: ["vitest", "qa-strategy"],
    domains: [link("qa", "qa-automation", true, true), link("frontend", "state-perf-sec", false, false)],
  },
  {
    slug: "vitest", name: "Vitest / Jest", category: "TOOL",
    groupSlug: "qa-auto", groupNameEn: "Automated & E2E Testing", groupNameFa: "تست خودکار و E2E",
    aliases: ["jest", "unit testing", "pytest", "junit", "rtl"], relatedSlugs: ["playwright", "typescript"],
    domains: [link("qa", "qa-automation", true, true), link("frontend", "state-perf-sec", false, false)],
  },
  {
    slug: "api-testing", name: "API Testing", category: "CONCEPT",
    groupSlug: "qa-perf", groupNameEn: "API, Contract & Load Testing", groupNameFa: "تست API، بار و استراتژی",
    aliases: ["postman", "supertest", "rest assured", "contract testing", "pact", "testcontainers"], relatedSlugs: ["rest-api", "k6-load"],
    domains: [link("qa", "qa-perf-strat", true, true)],
  },
  {
    slug: "k6-load", name: "k6 Load Testing", category: "TOOL",
    groupSlug: "qa-perf", groupNameEn: "API, Contract & Load Testing", groupNameFa: "تست API، بار و استراتژی",
    aliases: ["k6", "jmeter", "locust", "gatling", "performance testing"], relatedSlugs: ["sli-slo", "api-testing"],
    domains: [link("qa", "qa-perf-strat", true, true), link("performance", undefined, false, false)],
  },
  {
    slug: "qa-strategy", name: "QA Strategy", category: "CONCEPT",
    groupSlug: "qa-perf", groupNameEn: "API, Contract & Load Testing", groupNameFa: "تست API، بار و استراتژی",
    aliases: ["test plan", "risk-based testing", "exploratory", "mutation testing"], relatedSlugs: ["playwright", "vitest"],
    domains: [link("qa", "qa-perf-strat", true, true)],
  },
  {
    slug: "arrays-hash", name: "Arrays & Hash Tables", category: "CONCEPT",
    groupSlug: "cs-ds", groupNameEn: "Data Structures", groupNameFa: "ساختمان داده‌ها",
    aliases: ["hashmap", "two pointers", "sliding window", "linked list", "stack"], relatedSlugs: ["trees-graphs", "big-o"],
    domains: [link("algorithms", "cs-ds", true, true)],
  },
  {
    slug: "trees-graphs", name: "Trees & Graphs", category: "CONCEPT",
    groupSlug: "cs-ds", groupNameEn: "Data Structures", groupNameFa: "ساختمان داده‌ها",
    aliases: ["graphs", "trees", "bst", "trie", "heap", "dijkstra", "bfs", "dfs"], relatedSlugs: ["dynamic-programming", "big-o"],
    domains: [link("algorithms", "cs-ds", true, true)],
  },
  {
    slug: "dynamic-programming", name: "Dynamic Programming", category: "CONCEPT",
    groupSlug: "cs-algo", groupNameEn: "Algorithms & Complexity", groupNameFa: "الگوریتم‌ها و پیچیدگی",
    aliases: ["dp", "memoization", "greedy", "backtracking", "binary search"], relatedSlugs: ["trees-graphs", "big-o"],
    domains: [link("algorithms", "cs-algo", true, true)],
  },
  {
    slug: "big-o", name: "Big-O Complexity", category: "CONCEPT",
    groupSlug: "cs-algo", groupNameEn: "Algorithms & Complexity", groupNameFa: "الگوریتم‌ها و پیچیدگی",
    aliases: ["time complexity", "space complexity", "amortized"], relatedSlugs: ["arrays-hash", "dynamic-programming"],
    domains: [link("algorithms", "cs-algo", true, true)],
  },
  {
    slug: "os-concurrency", name: "Operating Systems & Concurrency", category: "CONCEPT",
    groupSlug: "cs-os", groupNameEn: "OS & Concurrency", groupNameFa: "سیستم‌عامل و همروندی",
    aliases: ["threads", "processes", "mutex", "deadlock", "virtual memory"], relatedSlugs: ["transactions-mvcc"],
    domains: [link("algorithms", "cs-os", true, false)],
  },
  {
    slug: "system-design", name: "High-Level System Design", category: "CONCEPT",
    groupSlug: "arch-core", groupNameEn: "System Design & Patterns", groupNameFa: "طراحی سیستم و الگوهای معماری",
    aliases: ["hld", "scalability", "cap theorem", "distributed systems"], relatedSlugs: ["event-driven", "sharding-replication", "load-balancing"],
    domains: [link("architecture", undefined, true, true)],
  },
  {
    slug: "clean-architecture", name: "Clean Architecture", category: "CONCEPT",
    groupSlug: "arch-core", groupNameEn: "System Design & Patterns", groupNameFa: "طراحی سیستم و الگوهای معماری",
    aliases: ["hexagonal", "solid", "modular monolith", "microservices"], relatedSlugs: ["ddd", "system-design"],
    domains: [link("architecture", undefined, true, true)],
  },
  {
    slug: "ddd", name: "Domain-Driven Design (DDD)", category: "CONCEPT",
    groupSlug: "arch-core", groupNameEn: "System Design & Patterns", groupNameFa: "طراحی سیستم و الگوهای معماری",
    aliases: ["bounded context", "aggregates"], relatedSlugs: ["clean-architecture", "event-driven"],
    domains: [link("architecture", undefined, true, true)],
  },
  {
    slug: "event-driven", name: "Event-Driven & CQRS", category: "CONCEPT",
    groupSlug: "arch-core", groupNameEn: "System Design & Patterns", groupNameFa: "طراحی سیستم و الگوهای معماری",
    aliases: ["cqrs", "event sourcing", "saga", "outbox"], relatedSlugs: ["kafka", "system-design"],
    domains: [link("architecture", undefined, true, true)],
  },
  {
    slug: "sli-slo", name: "SLIs, SLOs & Error Budgets", category: "CONCEPT",
    groupSlug: "sre-core", groupNameEn: "SRE & Performance", groupNameFa: "پایداری و بهینه‌سازی",
    aliases: ["sre", "sla", "error budget", "capacity planning"], relatedSlugs: ["prometheus-otel", "chaos-engineering"],
    domains: [link("performance", undefined, true, true), link("devops", "do-cicd-obs", false, false)],
  },
  {
    slug: "cpu-memory-profiling", name: "CPU & Memory Profiling", category: "CONCEPT",
    groupSlug: "sre-core", groupNameEn: "SRE & Performance", groupNameFa: "پایداری و بهینه‌سازی",
    aliases: ["flamegraph", "p99", "latency", "memory leak"], relatedSlugs: ["sli-slo", "web-performance"],
    domains: [link("performance", undefined, true, true)],
  },
  {
    slug: "chaos-engineering", name: "Chaos Engineering & Incident Management", category: "CONCEPT",
    groupSlug: "sre-core", groupNameEn: "SRE & Performance", groupNameFa: "پایداری و بهینه‌سازی",
    aliases: ["incident management", "postmortems", "disaster recovery", "failover"], relatedSlugs: ["sli-slo"],
    domains: [link("performance", undefined, true, true)],
  },
  {
    slug: "wcag-screen-readers", name: "WCAG 2.2 & Screen Readers", category: "STANDARD",
    groupSlug: "ux-core", groupNameEn: "UX & Design Systems", groupNameFa: "مهندسی UX و دسترس‌پذیری",
    aliases: ["wcag", "nvda", "voiceover", "keyboard focus"], relatedSlugs: ["accessibility", "design-tokens"],
    domains: [link("ux_accessibility", undefined, true, true)],
  },
  {
    slug: "design-tokens", name: "Design Systems & Tokens", category: "CONCEPT",
    groupSlug: "ux-core", groupNameEn: "UX & Design Systems", groupNameFa: "مهندسی UX و دسترس‌پذیری",
    aliases: ["design system", "storybook", "figma tokens"], relatedSlugs: ["shadcn-ui", "tailwind-css"],
    domains: [link("ux_accessibility", undefined, true, true)],
  },
  {
    slug: "i18n-rtl", name: "i18n & RTL/LTR", category: "CONCEPT",
    groupSlug: "ux-core", groupNameEn: "UX & Design Systems", groupNameFa: "مهندسی UX و دسترس‌پذیری",
    aliases: ["rtl", "ltr", "localization", "bidi"], relatedSlugs: ["accessibility", "css3"],
    domains: [link("ux_accessibility", undefined, true, true)],
  },

  // =========================================================================
  // 9. EMBEDDED, GAMEDEV, WEB3, COMPILER, ENTERPRISE, AUTOMATION, LEADERSHIP, DEVTOOLS
  // =========================================================================
  {
    slug: "c-cpp-embedded", name: "C / C++ Embedded", category: "LANGUAGE",
    groupSlug: "emb-core", groupNameEn: "Firmware & Hardware", groupNameFa: "فریمور و سخت‌افزار",
    aliases: ["rust embedded", "bare-metal", "stm32", "esp32"], relatedSlugs: ["freertos", "uart-spi-i2c"],
    domains: [link("embedded", undefined, true, true)],
  },
  {
    slug: "freertos", name: "FreeRTOS", category: "PLATFORM",
    groupSlug: "emb-core", groupNameEn: "Firmware & Hardware", groupNameFa: "فریمور و سخت‌افزار",
    aliases: ["rtos", "zephyr", "isr", "dma"], relatedSlugs: ["c-cpp-embedded", "uart-spi-i2c"],
    domains: [link("embedded", undefined, true, true)],
  },
  {
    slug: "uart-spi-i2c", name: "UART / SPI / I2C", category: "STANDARD",
    groupSlug: "emb-core", groupNameEn: "Firmware & Hardware", groupNameFa: "فریمور و سخت‌افزار",
    aliases: ["can bus", "gpio", "pwm"], relatedSlugs: ["freertos", "mqtt-ble"],
    domains: [link("embedded", undefined, true, true)],
  },
  {
    slug: "mqtt-ble", name: "MQTT & BLE", category: "STANDARD",
    groupSlug: "emb-core", groupNameEn: "Firmware & Hardware", groupNameFa: "فریمور و سخت‌افزار",
    aliases: ["iot", "ota", "ble", "lorawan"], relatedSlugs: ["uart-spi-i2c"],
    domains: [link("embedded", undefined, true, true)],
  },
  {
    slug: "unity-cs", name: "Unity / C#", category: "FRAMEWORK",
    groupSlug: "gd-core", groupNameEn: "Game Engines & Graphics", groupNameFa: "موتورهای بازی و گرافیک",
    aliases: ["unity", "godot"], relatedSlugs: ["shaders", "game-memory-netcode"],
    domains: [link("gamedev", undefined, true, true)],
  },
  {
    slug: "unreal-cpp", name: "Unreal Engine / C++", category: "FRAMEWORK",
    groupSlug: "gd-core", groupNameEn: "Game Engines & Graphics", groupNameFa: "موتورهای بازی و گرافیک",
    aliases: ["ue5", "unreal"], relatedSlugs: ["shaders", "game-memory-netcode"],
    domains: [link("gamedev", undefined, true, true)],
  },
  {
    slug: "shaders", name: "Shaders (GLSL/HLSL)", category: "CONCEPT",
    groupSlug: "gd-core", groupNameEn: "Game Engines & Graphics", groupNameFa: "موتورهای بازی و گرافیک",
    aliases: ["glsl", "hlsl", "vulkan", "opengl", "directx", "wgsl"], relatedSlugs: ["unity-cs", "unreal-cpp"],
    domains: [link("gamedev", undefined, true, true)],
  },
  {
    slug: "game-memory-netcode", name: "Memory & Frame Profiling / Netcode", category: "CONCEPT",
    groupSlug: "gd-core", groupNameEn: "Game Engines & Graphics", groupNameFa: "موتورهای بازی و گرافیک",
    aliases: ["ecs", "netcode", "multiplayer", "physics"], relatedSlugs: ["unity-cs", "unreal-cpp"],
    domains: [link("gamedev", undefined, true, true)],
  },
  {
    slug: "solidity", name: "Solidity", category: "LANGUAGE",
    groupSlug: "w3-core", groupNameEn: "Smart Contracts & Protocols", groupNameFa: "قرارداد هوشمند و پروتکل‌ها",
    aliases: ["evm", "ethereum", "solana"], relatedSlugs: ["foundry-hardhat", "smart-contract-security"],
    domains: [link("web3", undefined, true, true)],
  },
  {
    slug: "foundry-hardhat", name: "Foundry / Hardhat", category: "TOOL",
    groupSlug: "w3-core", groupNameEn: "Smart Contracts & Protocols", groupNameFa: "قرارداد هوشمند و پروتکل‌ها",
    aliases: ["foundry", "hardhat", "viem", "ethers"], relatedSlugs: ["solidity", "smart-contract-security"],
    domains: [link("web3", undefined, true, true)],
  },
  {
    slug: "smart-contract-security", name: "Smart Contract Security & Gas", category: "CONCEPT",
    groupSlug: "w3-core", groupNameEn: "Smart Contracts & Protocols", groupNameFa: "قرارداد هوشمند و پروتکل‌ها",
    aliases: ["reentrancy", "auditing", "gas optimization"], relatedSlugs: ["solidity", "foundry-hardhat"],
    domains: [link("web3", undefined, true, true)],
  },
  {
    slug: "ast-parsing", name: "Lexing, Parsing & AST", category: "CONCEPT",
    groupSlug: "cm-core", groupNameEn: "Compiler & Runtime Internals", groupNameFa: "ساختار کامپایلر و Runtime",
    aliases: ["parser", "lexer", "pratt", "lsp"], relatedSlugs: ["type-systems", "llvm-ir"],
    domains: [link("compiler", undefined, true, true)],
  },
  {
    slug: "type-systems", name: "Type Systems", category: "CONCEPT",
    groupSlug: "cm-core", groupNameEn: "Compiler & Runtime Internals", groupNameFa: "ساختار کامپایلر و Runtime",
    aliases: ["type inference", "generics", "soundness"], relatedSlugs: ["ast-parsing", "llvm-ir"],
    domains: [link("compiler", undefined, true, true)],
  },
  {
    slug: "llvm-ir", name: "LLVM IR & Optimization", category: "TOOL",
    groupSlug: "cm-core", groupNameEn: "Compiler & Runtime Internals", groupNameFa: "ساختار کامپایلر و Runtime",
    aliases: ["llvm", "ssa", "codegen", "wasm"], relatedSlugs: ["ast-parsing", "gc-jit"],
    domains: [link("compiler", undefined, true, true)],
  },
  {
    slug: "gc-jit", name: "Garbage Collection & JIT", category: "CONCEPT",
    groupSlug: "cm-core", groupNameEn: "Compiler & Runtime Internals", groupNameFa: "ساختار کامپایلر و Runtime",
    aliases: ["gc", "jit", "bytecode vm"], relatedSlugs: ["llvm-ir"],
    domains: [link("compiler", undefined, true, true)],
  },
  {
    slug: "enterprise-sso", name: "Enterprise SSO (SAML/SCIM)", category: "STANDARD",
    groupSlug: "ent-core", groupNameEn: "Enterprise Systems", groupNameFa: "یکپارچه‌سازی سازمانی",
    aliases: ["saml", "scim", "ldap", "active directory"], relatedSlugs: ["oauth-jwt", "legacy-modernization"],
    domains: [link("enterprise", undefined, true, true)],
  },
  {
    slug: "legacy-modernization", name: "Legacy Modernization", category: "CONCEPT",
    groupSlug: "ent-core", groupNameEn: "Enterprise Systems", groupNameFa: "یکپارچه‌سازی سازمانی",
    aliases: ["strangler fig", "cdc", "debezium", "erp", "crm"], relatedSlugs: ["enterprise-sso", "event-driven"],
    domains: [link("enterprise", undefined, true, true)],
  },
  {
    slug: "workflow-orchestration", name: "Workflow Orchestration (Temporal)", category: "PLATFORM",
    groupSlug: "auto-core", groupNameEn: "Automation & Workflows", groupNameFa: "اتوماسیون و گردش‌کار",
    aliases: ["temporal", "n8n", "durable execution", "webhooks"], relatedSlugs: ["event-driven", "message-queues"],
    domains: [link("automation", undefined, true, true)],
  },
  {
    slug: "scripting-automation", name: "Python / Bash Automation", category: "CONCEPT",
    groupSlug: "auto-core", groupNameEn: "Automation & Workflows", groupNameFa: "اتوماسیون و گردش‌کار",
    aliases: ["scripts", "cron", "rpa", "dry-run"], relatedSlugs: ["workflow-orchestration", "linux"],
    domains: [link("automation", undefined, true, true)],
  },
  {
    slug: "staff-strategy", name: "Staff+ Technical Strategy", category: "CONCEPT",
    groupSlug: "lead-core", groupNameEn: "Technical Leadership", groupNameFa: "رهبری فنی و Staff+",
    aliases: ["roadmap", "tech debt", "org alignment"], relatedSlugs: ["rfcs-adrs", "mentoring-reviews"],
    domains: [link("leadership", undefined, true, true)],
  },
  {
    slug: "rfcs-adrs", name: "RFCs & ADRs", category: "CONCEPT",
    groupSlug: "lead-core", groupNameEn: "Technical Leadership", groupNameFa: "رهبری فنی و Staff+",
    aliases: ["rfc", "adr", "design doc"], relatedSlugs: ["staff-strategy", "system-design"],
    domains: [link("leadership", undefined, true, true)],
  },
  {
    slug: "mentoring-reviews", name: "Mentoring & Code Reviews", category: "CONCEPT",
    groupSlug: "lead-core", groupNameEn: "Technical Leadership", groupNameFa: "رهبری فنی و Staff+",
    aliases: ["mentoring", "cross-team alignment", "code review"], relatedSlugs: ["staff-strategy", "rfcs-adrs"],
    domains: [link("leadership", undefined, true, true)],
  },
  {
    slug: "cli-devex", name: "CLI Tooling & DevEx", category: "CONCEPT",
    groupSlug: "dt-core", groupNameEn: "Developer Platforms & SDKs", groupNameFa: "ابزارسازی و SDK",
    aliases: ["cli", "devex", "dx"], relatedSlugs: ["public-sdk", "monorepo-builds"],
    domains: [link("developer_tools", undefined, true, true)],
  },
  {
    slug: "public-sdk", name: "Public SDK Design", category: "CONCEPT",
    groupSlug: "dt-core", groupNameEn: "Developer Platforms & SDKs", groupNameFa: "ابزارسازی و SDK",
    aliases: ["sdk", "semver", "api ergonomics"], relatedSlugs: ["cli-devex", "rest-api"],
    domains: [link("developer_tools", undefined, true, true)],
  },
  {
    slug: "monorepo-builds", name: "Monorepo & Build Systems", category: "TOOL",
    groupSlug: "dt-core", groupNameEn: "Developer Platforms & SDKs", groupNameFa: "ابزارسازی و SDK",
    aliases: ["turborepo", "nx", "bazel", "plugin architecture"], relatedSlugs: ["vite", "cli-devex"],
    domains: [link("developer_tools", undefined, true, true)],
  },
] as const;
