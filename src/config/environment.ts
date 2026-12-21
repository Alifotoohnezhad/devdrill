import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1).optional(),
  SUPABASE_CA_CERT: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url()
    .default("http://localhost:3000"),
  AUTH_SECRET: z.string().min(16).optional(),
  AUTH_GITHUB_ID: z.string().optional(),
  AUTH_GITHUB_SECRET: z.string().optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  AI_PRIMARY_PROVIDER: z.enum(["gemini", "groq"]).default("gemini"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().default("openai/gpt-oss-120b"),
  SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_RESUME_BUCKET: z.string().default("resumes"),
  SUPABASE_AVATAR_BUCKET: z.string().default("avatars"),
  UPSTASH_REDIS_REST_URL: z.string().url().optional().or(z.literal("")),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("DevDrill <noreply@devdrill.dev>"),
  REQUIRE_EMAIL_VERIFICATION: z.enum(["true", "false"]).optional(),
  DAILY_FREE_INTERVIEWS: z.coerce.number().int().min(1).max(100).default(5),
  GUEST_DAILY_INTERVIEWS: z.coerce.number().int().min(1).max(20).default(2),
  MAX_RESUME_SIZE_MB: z.coerce.number().min(1).max(20).default(5),
  MAX_RESUME_PAGES: z.coerce.number().int().min(1).max(30).default(15),
  MAX_AVATAR_SIZE_MB: z.coerce.number().min(1).max(10).default(2),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

const PLACEHOLDER_SECRET_RE =
  /replace-with|placeholder|changeme|example|your-secret|dev-secret|test-secret/i;

export function isAuthSecretStrong(secret: string | undefined): boolean {
  if (!secret || secret.trim().length < 32) return false;
  return !PLACEHOLDER_SECRET_RE.test(secret);
}

export function getIntegrationStatus() {
  const env = getServerEnv();
  return {
    database: Boolean(env.DATABASE_URL),
    authSecret: isAuthSecretStrong(env.AUTH_SECRET),
    appUrlValidForProd:
      env.NODE_ENV !== "production" ||
      (!env.NEXT_PUBLIC_APP_URL.includes("localhost") &&
        !env.NEXT_PUBLIC_APP_URL.includes("127.0.0.1") &&
        env.NEXT_PUBLIC_APP_URL.startsWith("https://")),
    githubOAuth: Boolean(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET),
    googleOAuth: Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET),
    geminiAI: Boolean(env.GEMINI_API_KEY),
    groqAI: Boolean(env.GROQ_API_KEY),
    supabaseStorage: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
    upstashRateLimit: Boolean(
      env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN,
    ),
    resendEmail: Boolean(env.RESEND_API_KEY),
  };
}
