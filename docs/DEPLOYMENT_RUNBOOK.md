# راهنمای استقرار، مانیتورینگ و بازگشت به عقب (DEPLOYMENT RUNBOOK)

**هشدار:** بر اساس وضعیت فعلی ممیزی (`NO-GO`)، پیش از اجرای این Runbook در Production باید تمام موارد بخش **A (MUST FIX BEFORE DEPLOY)** در `docs/PRODUCTION_READINESS.md` تکمیل شده باشند.

---

## ۱. پیش‌نیازهای استقرار (Pre-Flight Checklist)

1. تمام متغیرهای الزامی `docs/PRODUCTION_ENVIRONMENT_CHECKLIST.md` در پلتفرم میزبانی تنظیم شده‌اند:
   - `AUTH_SECRET` (تصادفی ۳۲+ بایت، غیر Placeholder)
   - `DATABASE_URL` (Pooled) و `DIRECT_URL` (Direct) روی PostgreSQL مدیریت‌شده با SSL
   - `NEXT_PUBLIC_APP_URL` با پروتکل `https://`
   - `SUPABASE_URL`، `SUPABASE_SERVICE_ROLE_KEY` و باکت‌های خصوصی `resumes` و `avatars`
   - `RESEND_API_KEY`، `EMAIL_FROM` با دامنه تاییدشده و `REQUIRE_EMAIL_VERIFICATION="true"`
   - کلیدهای AI (`GEMINI_API_KEY` و ترجیحاً `GROQ_API_KEY` برای Failover) با سقف بودجه (Spending Cap)
   - در صورت فعال بودن OAuth: کلیدهای Google و GitHub با Callback URL دقیق دامنه Production
2. بکاپ خودکار دیتابیس Production فعال شده و **بازیابی (Restore) آن حداقل یک بار روی محیط Staging تست و تایید شده است**.
3. خط لوله CI (`npm audit`، `typecheck`، `lint`، `npm test`، تست یکپارچه‌سازی DB، `npm run build` و تست‌های E2E روی Staging) همگی سبز هستند.
4. مانیتورینگ خطا (مانند Sentry) و Uptime Monitoring روی `/api/health` متصل شده است.

---

## ۲. مراحل استقرار امن (Deployment Procedure)

### گام ۱: تهیه Snapshot پیش از مایگریشن
پیش از اعمال هرگونه تغییر اسکیما روی دیتابیس Production، یک Snapshot دستی (یا Point-in-Time Recovery checkpoint) در پنل دیتابیس (مانند Supabase / RDS / Neon) ایجاد کنید.

### گام ۲: بررسی و اعمال مایگریشن‌های Prisma
با استفاده از `DIRECT_URL` (و نه هرگز `prisma migrate reset` یا `prisma db push --force-reset`):
```bash
npx prisma migrate status
npx prisma migrate deploy
```
در اولین استقرار روی دیتابیس خالی (در صورت نیاز به داده‌های پایه):
```bash
npm run db:seed
```
> هرگز دستور `prisma migrate dev` یا `prisma db push` را در محیط Production اجرا نکنید.

### گام ۳: بیلد و انتشار اپلیکیشن
```bash
npm ci
npm run db:generate
npm run typecheck
npm run lint
npm test
npm run build
```
پس از بیلد موفق، انتشار (Deploy) را در پلتفرم میزبان (Vercel / Container / Node server) فعال کنید.

---

## ۳. تست‌های دود پس از استقرار (Post-Deploy Smoke Tests)

بلافاصله پس از استقرار (در کمتر از ۵ دقیقه) موارد زیر را روی دامنه Production بررسی کنید:

1. **بررسی سلامت سرویس (`GET /api/health`):**
   - پاسخ باید HTTP `200` با `status: "ready"` و `checks.database.status: "ok"` باشد.
   - هدر `Cache-Control: no-store` وجود داشته باشد.
2. **بررسی هدرهای امنیتی و HTTPS:**
   - بررسی `Strict-Transport-Security`، `Content-Security-Policy` (بدون `unsafe-eval`)، `X-Content-Type-Options: nosniff`، `Referrer-Policy` و ریدایرکت HTTP → HTTPS.
3. **چک احراز هویت و کوکی:**
   - ثبت‌نام با یک حساب تست موقت، دریافت ایمیل تایید، تایید ایمیل و ورود.
   - تایید وجود کوکی `__Secure-authjs.session-token` با پرچم‌های `HttpOnly`، `Secure` و `SameSite=Lax`.
   - اجرای خروج (Logout) و تایید اینکه درخواست مستقیم با کوکی قبلی به `/api/dashboard` یا `/api/user/profile` رد می‌شود.
4. **چک جریان‌های اصلی DevDrill:**
   - اجرای یک Standard Interview بدون رزومه تا تولید گزارش و دانلود PDF (فارسی و انگلیسی).
   - بررسی مسدود شدن Resume-Based Interview بدون رزومه و سپس آپلود یک PDF تست امن.
   - حذف حساب تست پس از پایان بررسی.
5. **چک لاگ‌ها و مانیتورینگ:**
   - اطمینان از عدم وجود خطاهای 5xx، خطای کنسول مرورگر یا نشت مقادیر حساس در لاگ‌های سرور.

---

## ۴. رویه بازگشت به عقب (Rollback Procedure)

### الف) بازگشت کد اپلیکیشن (بدون تغییر مخرب اسکیما)
1. در پلتفرم استقرار (مثلاً Vercel Deployments یا Container Registry)، آخرین نسخه پایدار قبلی را فوراً Promote / Redeploy کنید.
2. سلامت سرویس را با `GET /api/health` تایید کنید.

### ب) بازگشت در صورت خطا در مایگریشن دیتابیس
> Prisma به صورت خودکار Down-Migration ندارد.

1. ترافیک نوشتنی را در حالت Maintenance قرار دهید یا نسخه قبلی اپ را که با اسکیمای پیشین سازگار است آماده کنید.
2. در صورت نیاز به بازگشت اسکیما:
   - اگر مایگریشن صرفاً افزایشی (Additive) بوده، نسخه قبلی کد معمولاً بدون دستکاری دیتابیس کار می‌کند.
   - اگر مایگریشن مخرب بوده یا داده ناسازگار شده، دیتابیس را از Snapshot مرحله ۱ (یا Point-in-Time Recovery) بازیابی کنید.
3. ریشه‌یابی خطا را با بررسی لاگ‌های ساختاریافته (`requestId`) و جدول `AuditLog` انجام دهید.

---

## ۵. چک‌لیست واکنش به رخداد امنیتی یا عملیاتی (Basic Incident Response)

| سناریو | اقدام فوری (۰ تا ۱۵ دقیقه) | اقدام اصلاحی |
|---|---|---|
| **افشای `AUTH_SECRET`** | تغییر فوری `AUTH_SECRET` و Redeploy (تمام نشست‌های فعلی بلافاصله نامعتبر می‌شوند). | بررسی `AuditLog` برای فعالیت‌های مشکوک و اطلاع‌رسانی در صورت لزوم. |
| **افشای کلید AI (`GEMINI`/`GROQ`)** | ابطال فوری کلید در پنل ارائه‌دهنده، تولید کلید جدید و تغییر `AI_PRIMARY_PROVIDER` به ارائه‌دهنده سالم در صورت نیاز. | بررسی `UsageLedger` برای مصرف غیرعادی و تنظیم/کاهش سقف هزینه. |
| **افشای `SUPABASE_SERVICE_ROLE_KEY`** | چرخش (Rotate) کلید در پنل Supabase و به‌روزرسانی متغیر محیطی. | ممیزی لاگ‌های دسترسی Storage در Supabase. |
| **قطعی دیتابیس یا AI** | تایید وضعیت از طریق `GET /api/health` و صفحه وضعیت ارائه‌دهنده؛ بررسی پیام‌های خطای بومی‌شده برای کاربر. | تغییر به ارائه‌دهنده AI پشتیبان یا بررسی Connection Pool دیتابیس. |
| **سوءاستفاده / حمله Brute-Force** | بررسی لاگ‌های `rate_limit` و `AuditLog`؛ فعال‌سازی WAF / Cloudflare Rate Limit در لبه شبکه. | کاهش آستانه Rate Limit و اتصال Upstash Redis در صورت فشار روی Postgres. |
