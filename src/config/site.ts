export const siteConfig = {
  name: "DevDrill",
  tagline: "AI Technical Interview & Seniority Assessment Platform",
  description:
    "Practice realistic technical interviews across 9 engineering domains with dynamic tech stacks, PDF resume ATS analysis, seniority level verdicts, and targeted weak-topic drills.",
  defaults: {
    locale: "en" as const,
    theme: "dark" as const,
    questionCount: 5,
    minQuestions: 3,
    maxQuestions: 10,
  },
  limits: {
    maxResumeSizeBytes: 5 * 1024 * 1024, // 5MB
    maxAvatarSizeBytes: 2 * 1024 * 1024, // 2MB
    dailyFreeDrills: 5,
  },
  routes: {
    home: "/",
    login: "/login",
    register: "/register",
    dashboard: "/dashboard",
    setup: "/setup",
    interview: (sessionId: string) => `/interview/${sessionId}`,
    report: (sessionId: string) => `/reports/${sessionId}`,
    settings: "/settings",
  },
} as const;
