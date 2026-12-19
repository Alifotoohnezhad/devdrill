# ممیزی نهایی معماری پروژه DevDrill (FINAL ARCHITECTURE AUDIT)

**تاریخ ممیزی:** 2026-12-18  
**محدوده:** بررسی کامل ساختار واقعی مخزن `devdrill` شامل Next.js App Router، لایه سرویس، دیتابیس، احراز هویت، هوش مصنوعی، ذخیره‌سازی، i18n، امنیت و CI/CD.

---

## ۱. نقشه معماری فعلی سیستم

### ۱.۱ پشته فناوری (بر اساس `package.json`)
| لایه | فناوری و نسخه واقعی | نقش در سیستم |
|---|---|---|
| Framework | `next@16.5.1` (App Router + Turbopack) | SSR، Server Components، Route Handlers، `src/proxy.ts` |
| UI Runtime | `react@19.3.1` / `react-dom@19.3.1` | رندرینگ تعاملی کلاینت و سرور |
| Language | `typescript@^5` (`strict: true`) | کنترل نوع سرتاسری |
| Styling | `tailwindcss@4.3.3` + `@tailwindcss/turbopack@4.3.3` | سیستم طراحی RTL/LTR و انیمیشن‌های CSS (از جمله چرخش سه‌بعدی Auth) |
| Database / ORM | PostgreSQL + `prisma@7.10.1` + `@prisma/adapter-pg@7.10.1` + `pg@8.23.1` | ذخیره‌سازی رابطه‌ای، تراکنش‌ها، Rate Limit و Idempotency |
| Authentication | `next-auth@5.0.0-beta.32` + `@auth/prisma-adapter@2.11.3` + `bcryptjs@3.0.3` | احراز هویت ایمیل/رمز + OAuth (Google/GitHub) با استراتژی JWT |
| AI SDK & Providers | `ai@7.1.5`، `@ai-sdk/google@4.0.139`، `@ai-sdk/groq@4.0.95` | تولید سوال، فالوآپ جریانی (Streaming)، تحلیل رزومه ATS، ارزیابی و ترجمه گزارش |
| PDF Processing | `unpdf@3.1.0` (استخراج متن)، `pdf-lib@1.17.1` + `@pdf-lib/fontkit@1.1.1` + `vazirmatn@33.0.3` | تحلیل رزومه PDF و تولید گزارش PDF دو زبانه |
| Object Storage | `@supabase/supabase-js@2.120.0` | باکت‌های خصوصی `resumes` و `avatars` با Signed URL کوتاه‌مدت |
| Validation | `zod@4.6.7` | اعتبارسنجی ورودی APIها، متغیرهای محیطی و خروجی ساختاریافته AI |
| Testing | `vitest@5.1.2`، `@playwright/test@1.66.0` | تست واحد، امنیت، یکپارچه‌سازی PostgreSQL و E2E |

### ۱.۲ ساختار دایرکتوری‌ها و جداسازی لایه‌ها
```text
src/
├── app/
│   ├── (auth)/          # layout مشترک چرخش سه‌بعدی 90 درجه + login, register, forgot/reset/verify
│   ├── (app)/           # صفحات محافظت‌شده یا مهمان: dashboard, setup, interview/[sessionId], reports/[sessionId], settings
│   ├── api/             # 27 مسیر API (auth, interview, evaluation, resume, user, dashboard, taxonomy, health)
│   ├── layout.tsx       # Root Layout (RTL/LTR، تم، فونت‌های IranSans و Google Fonts)
│   └── globals.css      # توکن‌های طراحی، حالت تیره/روشن، کلاس‌های 3D Auth Cube
├── components/          # کامپوننت‌های مشترک UI و Layout (app-shell, tooltips, dialogs, toasts)
├── config/              # environment.ts (اعتبارسنجی Zod) و pricing/limits
├── features/            # ماژول‌های کلاینت هر بخش (auth, dashboard, setup, interview, reports, settings, landing)
├── i18n/                # دیکشنری‌های en/fa، context، ترجمه کدهای خطا و فرمت‌دهی اعداد/تاریخ
├── lib/
│   ├── ai/              # provider factory، failover ساختاریافته، streaming، pricing
│   ├── auth/            # Auth.js config، session/guest resolution، sessionVersion revocation
│   ├── db.ts            # PrismaClient + pg.Pool + مدیریت خطای pool
│   ├── logging/         # لاگر ساختاریافته JSON با سانسور کلید و مقدار (Redaction)
│   ├── pdf/             # استخراج متن PDF با اعتبارسنجی magic-bytes و سقف صفحات
│   ├── rate-limit/      # Upstash Redis + فال‌بک اتمیک PostgreSQL (INSERT ON CONFLICT)
│   ├── security/        # csrf.ts، idempotency.ts، sanitize.ts، guest-cookie.ts
│   ├── storage/         # wrapper باکت خصوصی Supabase Storage
│   ├── taxonomy/        # درخت حوزه‌های مهندسی، مهارت‌ها و مهارت‌های چندحوزه‌ای
│   └── validations/     # اسکیمای Zod برای Auth، Interview، Resume، User و Evaluation
├── proxy.ts             # Next.js 16 proxy: Request-ID، محافظت CSRF برای /api/*، هدایت مسیرهای محافظت‌شده
└── services/            # منطق تجاری سمت سرور (auth, interview, evaluation, resume, user, usage, audit, pdf-report)
```

---

## ۲. بررسی اجزای کلیدی معماری

### ۲.۱ مرزبندی Server / Client و محافظت از ماژول‌های سروری
- ماژول‌های حساس (`src/config/environment.ts`، `src/lib/db.ts`، `src/lib/auth/auth.ts`، سرویس‌های دیتابیس و AI) دارای `import "server-only"` هستند یا صرفاً در Server Components و Route Handlers استفاده می‌شوند.
- هیچ کلید سروری (مانند `SUPABASE_SERVICE_ROLE_KEY`، `GEMINI_API_KEY`، `GROQ_API_KEY`، `AUTH_SECRET`، `RESEND_API_KEY`) با پیشوند `NEXT_PUBLIC_` تعریف نشده است. تنها متغیر عمومی `NEXT_PUBLIC_APP_URL` است.
- پروژه از **Server Actions** استفاده نمی‌کند و تمام عملیات تغییر وضعیت از طریق **27 مسیر API** در `src/app/api/*` انجام می‌شود که اکنون توسط لایه CSRF در `src/proxy.ts` محافظت می‌شوند.

### ۲.۲ لایه داده و Prisma 7
- اتصال دیتابیس از `@prisma/adapter-pg` و `pg.Pool` استفاده می‌کند (`max: 10`، `idleTimeoutMillis: 30000`، `connectionTimeoutMillis: 10000`). در این ممیزی شنونده `pool.on("error", ...)` به `src/lib/db.ts` اضافه شد تا خطای کلاینت‌های بیکار باعث سقوط فرآیند Node نشود.
- ۵ مایگریشن در `prisma/migrations/` موجود است و وضعیت `npx prisma migrate status` روی دیتابیس محلی هماهنگ و بدون انحراف است.
- مدل‌های اصلی: `User`، `Account`، `Session`، `VerificationToken`، `Resume`، `InterviewSession`، `InterviewQuestion`، `InterviewMessage`، `EvaluationReport`، `PracticeSession`، `UsageLedger`، `IdempotencyRecord`، `RateLimitBucket`، `AuditLog`.

### ۲.۳ لایه هوش مصنوعی (AI) و پردازش PDF
- دو ارائه‌دهنده **Gemini** و **Groq** از طریق `ai` SDK پشتیبانی می‌شوند.
- درخواست‌های ساختاریافته (`generateStructuredAI`) از Failover خودکار بین ارائه‌دهنده اصلی و پشتیبان و اعتبارسنجی سخت‌گیرانه خروجی با Zod بهره می‌برند.
- **نقطه ضعف معماری باقی‌مانده:** جریان متنی (`createAIStream` برای فالوآپ مصاحبه) تنها از ارائه‌دهنده اصلی استفاده می‌کند و در صورت اختلال آن روی ارائه‌دهنده پشتیبان سوییچ نمی‌کند.
- `unpdf` برای استخراج متن PDF استفاده می‌شود. در `next.config.ts` اکنون `outputFileTracingIncludes` برای فونت `vazirmatn` اضافه شده تا در محیط‌های Serverless هنگام ساخت PDF خطای `ENOENT` رخ ندهد.

### ۲.۴ کشینگ، فونت‌ها و پایداری بیلد
- مسیرهای حساس مانند `/api/health` و پاسخ‌های خصوصی با `Cache-Control: no-store` یا رندرینگ پویا مدیریت می‌شوند و داده خصوصی کاربران کش عمومی نمی‌شود.
- **نقطه ضعف معماری شناسایی‌شده:** در `src/app/layout.tsx` فونت‌های `Inter` و `JetBrains_Mono` از `next/font/google` بارگذاری می‌شوند. در محیط‌های آفلاین یا دارای محدودیت دسترسی به `fonts.googleapis.com`، اجرای `next build` شکست می‌خورد. تبدیل این دو فونت به `next/font/local` (مشابه `IranSans`) وابستگی شبکه در زمان بیلد را حذف می‌کند.

### ۲.۵ کدهای مرده و وابستگی‌های بلااستفاده
- بخش ورودی صوتی (Voice/STT) پیش از این به صورت کامل پاکسازی شده است.
- پکیج `arabic-persian-reshaper@^1.0.1` همچنان در `package.json` باقی مانده در حالی که در سورس‌کد ایمپورت نمی‌شود (کاندیدای حذف در پاکسازی بعدی).
- کتابخانه `next-auth@5.0.0-beta.32` یک نسخه بتا است؛ ارتقا به نسخه پایدار هنگام انتشار رسمی ضروری خواهد بود.

---

## ۳. خلاصه ریسک‌های معماری و توصیه‌ها

| اولویت | یافته معماری | فایل / مسیر | توصیه اجرایی |
|---|---|---|---|
| **HIGH** | عدم پیکربندی Supabase Storage در محیط فعلی + ذخیره Signed URL با انقضای ۷ روزه برای آواتار در `User.image` | `src/app/api/user/avatar/route.ts` | ذخیره کلید شیء (Storage Key) در دیتابیس و تولید Signed URL پویا هنگام نمایش یا استفاده از پروکسی احراز هویت‌شده، همراه با پاکسازی آواتار قدیمی هنگام جایگزینی/حذف حساب. |
| **MEDIUM** | وابستگی بیلد به `fonts.googleapis.com` | `src/app/layout.tsx` | میزبانی محلی فونت‌های `Inter` و `JetBrains_Mono` با `next/font/local`. |
| **MEDIUM** | عدم وجود Failover برای `createAIStream` | `src/lib/ai/provider.ts` | افزودن fallback خودکار به ارائه‌دهنده دوم هنگام خطای شروع استریم. |
| **MEDIUM** | اجرای `unpdf` روی Event Loop اصلی | `src/lib/pdf/extractor.ts` | انتقال پردازش PDF به Worker Thread تا تایم‌اوت ۱۲ ثانیه‌ای واقعاً پردازش CPU-bound را متوقف کند. |
| **LOW** | وابستگی بلااستفاده `arabic-persian-reshaper` | `package.json` | حذف پس از تایید نهایی عدم نیاز در ماژول PDF. |
| **LOW** | نبود اجرای تست E2E و مایگریشن Postgres در CI | `.github/workflows/ci.yml` | افزودن سرویس PostgreSQL و گام‌های `prisma migrate deploy` + تست Integration + Playwright در GitHub Actions. |
