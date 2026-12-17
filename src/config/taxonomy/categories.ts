export interface TaxonomyCategorySeed {
  slug: string;
  nameEn: string;
  nameFa: string;
  descriptionEn: string;
  descriptionFa: string;
  orderIndex: number;
}

export const TAXONOMY_CATEGORIES: readonly TaxonomyCategorySeed[] = [
  {
    slug: "web_apps",
    nameEn: "Web, Mobile & Desktop",
    nameFa: "وب، موبایل و دسکتاپ",
    descriptionEn: "Frontend, Backend, Full-Stack, Mobile, and Desktop engineering tracks.",
    descriptionFa: "حوزه‌های توسعه فرانت‌اند، بک‌اند، فول‌استک، موبایل و دسکتاپ.",
    orderIndex: 1,
  },
  {
    slug: "data_ai",
    nameEn: "Databases, Data & AI",
    nameFa: "داده، پایگاه داده و هوش مصنوعی",
    descriptionEn: "Database internals, data pipelines, analytics, ML, and generative AI.",
    descriptionFa: "مهندسی پایگاه داده، مهندسی داده، علم داده و هوش مصنوعی.",
    orderIndex: 2,
  },
  {
    slug: "infra_sec",
    nameEn: "DevOps, Cloud, Network & Security",
    nameFa: "دواپس، ابر، شبکه و امنیت",
    descriptionEn: "Cloud infrastructure, containers, SRE, networking, and application security.",
    descriptionFa: "زیرساخت ابری، کانتینر، شبکه، پایداری و امنیت سایبری.",
    orderIndex: 3,
  },
  {
    slug: "arch_qa",
    nameEn: "Architecture, QA & CS",
    nameFa: "معماری، تست و علوم کامپیوتر",
    descriptionEn: "Algorithms, system design, testing, performance, and UX engineering.",
    descriptionFa: "الگوریتم و علوم کامپیوتر، معماری سیستم، تست، کارایی و UX.",
    orderIndex: 4,
  },
  {
    slug: "low_level",
    nameEn: "Systems, Compiler, Game & Web3",
    nameFa: "سیستم، کامپایلر، بازی و وب۳",
    descriptionEn: "Embedded IoT, compilers, game graphics, and blockchain engineering.",
    descriptionFa: "سیستم‌های نهفته، مهندسی کامپایلر، بازی‌سازی و بلاک‌چین.",
    orderIndex: 5,
  },
  {
    slug: "enterprise",
    nameEn: "Enterprise, Tooling & Leadership",
    nameFa: "سازمانی، ابزارسازی و رهبری فنی",
    descriptionEn: "Enterprise systems, automation, developer tooling, and Staff+ leadership.",
    descriptionFa: "نرم‌افزار سازمانی، اتوماسیون، ابزارهای توسعه‌دهنده و رهبری فنی.",
    orderIndex: 6,
  },
] as const;
