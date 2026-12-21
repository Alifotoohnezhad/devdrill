# چک‌لیست متغیرهای محیطی و پیکربندی Production (PRODUCTION ENVIRONMENT CHECKLIST)

**هشدار امنیتی:** این سند صرفاً فهرست نام متغیرها، کاربرد، الزامات و وضعیت پیکربندی آن‌ها را ثبت می‌کند و **هیچ مقدار واقعی یا Secret در آن درج نشده است**.

---

## ۱. فهرست کامل متغیرهای محیطی کدبیس (`src/config/environment.ts` و `.env.example`)

| نام متغیر | کاربرد | الزامی / اختیاری | دامنه (Server/Public) | نیاز در Local | نیاز در Staging | نیاز در Production | وضعیت اعتبارسنجی Zod | وضعیت فعلی در محیط ممیزی |
|---|---|---|---|---|---|---|---|---|
| `NODE_ENV` | حالت اجرای اپلیکیشن (`development` / `test` / `production`) | الزامی | Server | `development` | `production` | `production` | `z.enum` | تنظیم شده |
| `DATABASE_URL` | رشته اتصال PostgreSQL (ترجیحاً Pooled / pgBouncer پورت 6543) | **الزامی** | Server-only | محلی | Staging DB | Managed Prod DB | `z.string().min(1)` | فقط روی `localhost:5432` (آماده Prod نیست) |
| `DIRECT_URL` | اتصال مستقیم / Session Pooler دیتابیس PostgreSQL (پورت 5432) برای `prisma migrate deploy` و `db:seed` | الزامی در کلود | Server-only | محلی | Staging Direct | Managed Prod Direct | `z.string().min(1)` | باید روی Supabase (پورت 5432) تنظیم شود |
| `SUPABASE_CA_CERT` | گواهی رسمی Root CA سوپابیس (`prod-ca-2021.crt`) برای تایید دقیق زنجیره TLS با `rejectUnauthorized: true` (فرمت PEM چندخطی، تک‌خطی با `\n` یا Base64) | **الزامی برای Supabase** | Server-only (Build + Runtime) | خالی (localhost) | Staging Supabase CA | Production Supabase CA | اعتبارسنجی رمزنگاری `crypto.X509Certificate` در `src/lib/db-config.ts` | باید در Vercel (Build & Runtime) تنظیم شود |
| `NEXT_PUBLIC_APP_URL` | نشانی اصلی اپ (مبنای لینک ایمیل‌ها و بررسی Same-Origin CSRF) | **الزامی** | Public (`NEXT_PUBLIC_`) | `http://localhost:3000` | `https://staging...` | `https://...` (الزاماً HTTPS) | `z.string().url()` + چک Prod در `health` | `http://localhost:3000` (باید به دامنه HTTPS تغییر کند) |
| `AUTH_SECRET` | کلید رمزنگاری و امضای نشست‌های Auth.js (حداقل ۳۲ بایت تصادفی) | **الزامی (بحرانی)** | Server-only | تصادفی محلی | کلید اختصاصی Staging | کلید اختصاصی Prod (`openssl rand -base64 32`) | `isAuthSecretStrong()` (رد Placeholder و <32 کاراکتر) | **نامعتبر / Placeholder (بلاکر بحرانی)** |
| `AUTH_TRUST_HOST` | اعتماد Auth.js به هدرهای پروکسی معکوس (Vercel/Nginx) | الزامی پشت Proxy | Server-only | `true` | `true` | `true` (تنظیم امن روی Reverse Proxy) | خوانده‌شده توسط Auth.js | تنظیم شده |
| `AUTH_GOOGLE_ID` | شناسه کلاینت Google OAuth | اختیاری (الزامی برای ورود گوگل) | Server-only | اختیاری | کلاینت Staging | کلاینت Production با Callback دقیق | `z.string().optional()` | **تنظیم نشده (خالی)** |
| `AUTH_GOOGLE_SECRET` | کلید محرمانه Google OAuth | اختیاری (الزامی برای ورود گوگل) | Server-only | اختیاری | Secret Staging | Secret Production | `z.string().optional()` | **تنظیم نشده (خالی)** |
| `AUTH_GITHUB_ID` | شناسه کلاینت GitHub OAuth | اختیاری (الزامی برای ورود گیت‌هاب) | Server-only | اختیاری | اپ Staging | اپ Production با Callback دقیق | `z.string().optional()` | **تنظیم نشده (خالی)** |
| `AUTH_GITHUB_SECRET` | کلید محرمانه GitHub OAuth | اختیاری (الزامی برای ورود گیت‌هاب) | Server-only | اختیاری | Secret Staging | Secret Production | `z.string().optional()` | **تنظیم نشده (خالی)** |
| `AI_PRIMARY_PROVIDER` | ارائه‌دهنده اصلی هوش مصنوعی (`gemini` یا `groq`) | الزامی (پیش‌فرض `gemini`) | Server-only | `gemini` / `groq` | `gemini` / `groq` | `gemini` / `groq` | `z.enum(["gemini", "groq"])` | تنظیم شده |
| `GEMINI_API_KEY` | کلید API سرویس Google Gemini | الزامی (اگر Gemini فعال است) | Server-only | تنظیم | کلید جداگانه | کلید Production با سقف هزینه | `z.string().optional()` | **خطای بهداشت پیکربندی: کلید تکراری در `.env` (یکی خالی، یکی پر)** |
| `GEMINI_MODEL` | نام مدل Gemini | اختیاری | Server-only | پیش‌فرض | پیش‌فرض | مدل تاییدشده | `z.string().default(...)` | تنظیم شده |
| `GROQ_API_KEY` | کلید API سرویس Groq (اصلی یا پشتیبان Failover) | توصیه‌شده به شدت | Server-only | اختیاری | توصیه‌شده | توصیه‌شده برای Failover | `z.string().optional()` | موجود (تست شبکه انجام نشد) |
| `GROQ_MODEL` | نام مدل Groq | اختیاری | Server-only | پیش‌فرض | پیش‌فرض | مدل تاییدشده | `z.string().default(...)` | تنظیم شده |
| `SUPABASE_URL` | نشانی پروژه Supabase برای Storage | **الزامی در Prod** | Server-only | اختیاری (فال‌بک محلی) | Staging Bucket | Production Bucket خصوصی | `z.string().url().optional()` | **تنظیم نشده (بلاکر رزومه/آواتار در Prod)** |
| `SUPABASE_SERVICE_ROLE_KEY` | کلید سرویس Supabase Storage (فقط سمت سرور) | **الزامی در Prod** | Server-only | اختیاری | کلید Staging | کلید Production (هرگز در کلاینت نباشد) | `z.string().optional()` | **تنظیم نشده (بلاکر)** |
| `SUPABASE_RESUME_BUCKET` | نام باکت خصوصی رزومه‌ها | اختیاری (پیش‌فرض `resumes`) | Server-only | `resumes` | `resumes` | باکت Private با RLS بسته | `z.string().default("resumes")` | پیش‌فرض |
| `SUPABASE_AVATAR_BUCKET` | نام باکت خصوصی آواتارها | اختیاری (پیش‌فرض `avatars`) | Server-only | `avatars` | `avatars` | باکت Private | `z.string().default("avatars")` | پیش‌فرض |
| `UPSTASH_REDIS_REST_URL` | نشانی REST سرویس Upstash Redis برای Rate Limit توزیع‌شده | توصیه‌شده در مقیاس بالا | Server-only | اختیاری (فال‌بک PG) | اختیاری / توصیه‌شده | توصیه‌شده (در نبود آن فال‌بک اتمیک PG فعال است) | `z.string().url().optional()` | تنظیم نشده (فال‌بک اتمیک PostgreSQL فعال است) |
| `UPSTASH_REDIS_REST_TOKEN` | توکن Upstash Redis | توصیه‌شده در مقیاس بالا | Server-only | اختیاری | اختیاری / توصیه‌شده | توصیه‌شده | `z.string().optional()` | تنظیم نشده |
| `RESEND_API_KEY` | کلید سرویس ایمیل Resend برای تایید ایمیل و بازیابی رمز | **الزامی در Prod** | Server-only | اختیاری (لاگ محلی) | Staging / Sandbox | کلید Production با دامنه Verify شده | `z.string().optional()` | **تنظیم نشده (بلاکر ایمیل‌های احراز هویت)** |
| `EMAIL_FROM` | آدرس فرستنده ایمیل | الزامی همراه Resend | Server-only | پیش‌فرض | دامنه تاییدشده | دامنه تاییدشده SPF/DKIM/DMARC | `z.string().default(...)` | پیش‌فرض (تایید نشده) |
| `REQUIRE_EMAIL_VERIFICATION` | اجبار تایید ایمیل پیش از لاگین (`true`/`false`) | **الزامی `true` در Prod** | Server-only | `false` | `true` | `true` | `z.enum(["true", "false"]).optional()` | `false` / پیش‌فرض غیرفعال در نبود Resend |
| `DAILY_FREE_INTERVIEWS` | سقف روزانه مصاحبه کاربر ثبت‌نام‌شده | اختیاری (پیش‌فرض `5`) | Server-only | `5` | `5` | بر اساس سیاست هزینه | `z.coerce.number().int().min(1).max(100)` | پیش‌فرض |
| `GUEST_DAILY_INTERVIEWS` | سقف روزانه مصاحبه مهمان | اختیاری (پیش‌فرض `2`) | Server-only | `2` | `2` | بر اساس سیاست هزینه | `z.coerce.number().int().min(1).max(20)` | پیش‌فرض |
| `MAX_RESUME_SIZE_MB` | حداکثر حجم فایل رزومه PDF (مگابایت) | اختیاری (پیش‌فرض `5`) | Server-only | `5` | `5` | `5` | `z.coerce.number().min(1).max(20)` | پیش‌فرض |
| `MAX_RESUME_PAGES` | حداکثر تعداد صفحات رزومه PDF | اختیاری (پیش‌فرض `15`) | Server-only | `15` | `15` | `15` | `z.coerce.number().int().min(1).max(30)` | پیش‌فرض |
| `MAX_AVATAR_SIZE_MB` | حداکثر حجم تصویر آواتار (مگابایت) | اختیاری (پیش‌فرض `2`) | Server-only | `2` | `2` | `2` | `z.coerce.number().min(1).max(10)` | پیش‌فرض |

---

## ۲. بررسی‌های الزامی پیش از استقرار (Config Hygiene & Callbacks)

1. **عدم وجود Secret در `NEXT_PUBLIC_*`:** تایید شد — هیچ کلید محرمانه‌ای پیشوند `NEXT_PUBLIC_` ندارد.
2. **حذف کلیدهای تکراری در `.env`:** خط تکراری `GEMINI_API_KEY` در فایل `.env` محلی باید حذف شود و در پلتفرم Production (Vercel / Docker / Render) هر متغیر دقیقاً یک بار تعریف گردد.
3. **تولید `AUTH_SECRET` واقعی:** اجرای `openssl rand -base64 32` و ثبت مقدار جدید در Staging و Production (هر محیط کلید مجزا).
4. **نشانی‌های Callback سرویس‌های OAuth در Production:**
   - Google OAuth Authorized Redirect URI: `https://<PROD_DOMAIN>/api/auth/callback/google`
   - GitHub OAuth Authorization Callback URL: `https://<PROD_DOMAIN>/api/auth/callback/github`
   - هرگز از کلاینت OAuth لوکال (`http://localhost:3000/...`) در Production استفاده نشود.
5. **اعتبارسنجی هنگام اجرا و Healthcheck:** مسیر `GET /api/health` در Production اگر `AUTH_SECRET` ضعیف/Placeholder باشد، یا `NEXT_PUBLIC_APP_URL` روی `localhost` یا غیر-HTTPS باشد، یا اتصال دیتابیس قطع باشد، کد **503** (`not_ready`) برمی‌گرداند.
6. **توصیه برای مانیتورینگ Production:** متغیرهای Sentry (`SENTRY_DSN`، `SENTRY_AUTH_TOKEN`) هنوز در پروژه پیاده‌سازی نشده‌اند و برای رصد خطای Production به شدت توصیه می‌شوند.
