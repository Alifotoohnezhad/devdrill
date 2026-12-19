# ممیزی نهایی مهندسی پروژه DevDrill (FINAL ENGINEERING AUDIT)

**تاریخ ممیزی:** 2026-12-18  
**محدوده:** ممیزی جامع مهندسی، معماری، دیتابیس، امنیت کاربردی، عملکرد، قابلیت اطمینان، لاگینگ، یکپارچه‌سازی‌های خارجی و کیفیت کدبیس DevDrill.

---

## ۱. خلاصه اجرایی

پروژه DevDrill از نظر ساختار کدبیس (`Next.js 16.5.1`، `React 19.3.1`، `Prisma 7.10.1` + `@prisma/adapter-pg`، `Auth.js v5`، `Zod 4`، سرویس‌های تفکیک‌شده) پایه مهندسی منظم و تمیزی دارد. در طول این ممیزی چندین آسیب‌پذیری و ریسک واقعی در لایه‌های احراز هویت، CSRF، نشت پاسخنامه سوال (`expectedConcepts`)، همزمانی Rate Limit و Idempotency، لاگینگ، هدرهای امنیتی و بازیابی قفل ارزیابی شناسایی، اصلاح و با تست‌های خودکار واحد و یکپارچه‌سازی واقعی PostgreSQL تایید شدند.

با این حال، به دلیل **نقص‌های بحرانی در پیکربندی محیط Production و زیرساخت‌های خارجی** (از جمله `AUTH_SECRET` پیش‌فرض/Placeholder، نبود دیتابیس مدیریت‌شده Production و تست بازیابی بکاپ، عدم پیکربندی Supabase Storage و Resend Email و OAuth، نبود مانیتورینگ خطای Production و اجرا نشدن بیلد Production و تست‌های مرورگری/شبکه‌ای به دلیل قطعی دسترسی شبکه محیط ممیزی)، وضعیت نهایی پروژه در این لحظه **NO-GO** است.

---

## ۲. فهرست جامع یافته‌ها و اقدامات اصلاحی (Findings Register)

| شناسه | دسته‌بندی | شدت | فایل / مسیر متاثر | شواهد و تاثیر واقعی | اقدام اصلاحی انجام‌شده / پیشنهادی | وضعیت | نتیجه تایید |
|---|---|---|---|---|---|---|---|
| **ENG-01** | Secrets / Config | **CRITICAL** | `.env`، `src/config/environment.ts`، `src/app/api/health/route.ts` | `AUTH_SECRET` در `.env` هنوز مقدار Placeholder دارد و قبلاً `/api/health` ضعف آن را در Production مسدود نمی‌کرد. | افزودن `isAuthSecretStrong()` و بررسی `appUrlValidForProd`؛ برگرداندن `503 not_ready` در Production. مقدار `.env` Production هنوز باید توسط مالک تنظیم شود. | **بخش کد اصلاح شد / محیط باز** | تست واحد PASS (`tests/security/production-hardening.test.ts`) |
| **ENG-02** | Auth / Session | **HIGH** | `src/app/api/auth/logout/route.ts` | خروج کاربر تنها کوکی را حذف می‌کرد و `sessionVersion` را افزایش نمی‌داد؛ توکن JWT کپی‌شده تا ۷ روز معتبر می‌ماند. | افزایش `User.sessionVersion` و حذف رکوردهای `Session` پیش از `signOut({ redirect: false })` + افزودن Rate Limit. | **اصلاح شد** | بررسی کد + typecheck/lint PASS |
| **ENG-03** | Auth / Concurrency | **HIGH** | `src/services/auth/auth.service.ts` | مصرف توکن تایید ایمیل و بازیابی رمز اتمیک نبود (TOCTOU) و صدور توکن جدید، توکن‌های قبلی را باطل نمی‌کرد. | تبدیل به `updateMany({ where: { id, usedAt: null, expires: { gt: now } } })` اتمیک + ابطال توکن‌های قدیمی. | **اصلاح شد** | تست همزمانی واقعی PostgreSQL PASS (فقط ۱ درخواست موفق، بقیه 400) |
| **ENG-04** | Security / CSRF | **HIGH** | `src/proxy.ts`، `src/lib/security/csrf.ts` | درخواست‌های تغییردهنده `/api/*` فاقد اعتبارسنجی صریح `Origin` / `Sec-Fetch-Site` بودند. | افزودن لایه Same-Origin CSRF برای `POST/PUT/PATCH/DELETE` در `src/proxy.ts` با بازگشت `403 FORBIDDEN`. | **اصلاح شد** | تست واحد امنیتی PASS + تست E2E اضافه شد |
| **ENG-05** | Data Exposure | **HIGH** | `src/services/interview/interview.service.ts` | `getInterviewSessionDetails` فیلدهای `expectedConcepts` (کلید پاسخ سوال) و `guestTokenHash` را به کلاینت برمی‌گرداند. | محدودسازی کامل خروجی با `select` صریح در Prisma. | **اصلاح شد** | تست یکپارچه‌سازی PostgreSQL PASS |
| **ENG-06** | Rate Limit / DB | **HIGH** | `src/lib/rate-limit/index.ts` | فال‌بک PostgreSQL با الگوی خواندن-و-نوشتن زیر همزمانی دچار Race و خطای P2002 می‌شد و IP از چپ‌ترین `x-forwarded-for` قابل جعل بود. | کوئری اتمیک `INSERT ... ON CONFLICT DO UPDATE RETURNING` + خواندن امن IP + پوشش تمام مسیرهای حساس بدون Rate Limit. | **اصلاح شد** | تست همزمانی ۶ درخواست همزمان روی PostgreSQL PASS (5 مجاز، 1 مسدود، 0 خطای P2002) |
| **ENG-07** | Infrastructure / Storage | **HIGH** | `src/app/api/user/avatar/route.ts`، `.env` | Supabase Storage پیکربندی نشده (`local-pending://` برای رزومه، base64 در DB برای آواتار). همچنین در صورت فعال شدن، Signed URL ۷ روزه آواتار در `User.image` ذخیره شده و پس از ۷ روز می‌شکند و فایل قدیمی پاک نمی‌شود. | مستندسازی کامل به عنوان بلاکر پیش از دیپلوی؛ نیازمند پیکربندی باکت خصوصی Supabase و اصلاح مدل ذخیره کلید آواتار. | **باز (نیازمند زیرساخت + اصلاح)** | بررسی کد تایید شد |
| **ENG-08** | Infrastructure / Email & OAuth | **HIGH** | `.env`، `src/services/auth/auth.service.ts` | `RESEND_API_KEY` و `AUTH_GOOGLE_*` / `AUTH_GITHUB_*` خالی هستند؛ همچنین `deliverAuthEmail` خطای ارسال Resend را بی‌صدا می‌بلعد و `REQUIRE_EMAIL_VERIFICATION` به صورت پیش‌فرض غیرفعال است. | مستندسازی در چک‌لیست محیط و بلاکرهای پیش از دیپلوی. | **باز** | بررسی کد و `.env` تایید شد |
| **ENG-09** | Security Headers & Serverless | **HIGH** | `next.config.ts` | وجود `'unsafe-eval'` در CSP تولید؛ نبود `outputFileTracingIncludes` برای فونت `vazirmatn` در مسیر PDF. | حذف `'unsafe-eval'` در Production، قفل `microphone=()` و افزودن `outputFileTracingIncludes` برای فونت PDF. | **اصلاح شد** | بررسی کد + typecheck PASS |
| **ENG-10** | Reliability / Build | **HIGH** | `src/app/layout.tsx` | `next build` به دانلود آنلاین فونت‌های `Inter` و `JetBrains_Mono` از `fonts.gstatic.com` وابسته است و در محیط آفلاین با Timeout شکست خورد. | توصیه جدی به میزبانی محلی فونت‌ها با `next/font/local` (مشابه `IranSans`) و تایید `next build` در محیط آنلاین/CI. | **باز (تایید شده در اجرا)** | اجرای `npm run build` شکست خورد (4 خطای Timeout فونت گوگل) |
| **ENG-11** | Interview / Evaluation State | **MEDIUM** | `interview.service.ts`، `evaluation.service.ts`، `api/evaluation/[sessionId]/route.ts` | امکان همگام‌سازی روی جلسه منقضی در PATCH؛ نبود Refund هنگام خطای استریم خالی؛ عدم بازیابی قفل `EVALUATING` گیرکرده؛ نادیده گرفتن بدنه نامعتبر در POST ارزیابی. | افزودن `enforceSessionNotExpired` در PATCH، Refund استریم ناموفق، بازیابی قفل >۳ دقیقه و بازگشت `400` روی بدنه نامعتبر Zod. | **اصلاح شد** | `npm test` (59/59) و `typecheck` PASS |
| **ENG-12** | Logging / Privacy / DB Pool | **MEDIUM** | `src/lib/logging/logger.ts`، `src/lib/db.ts`، `src/services/auth/auth.service.ts` | نبود شنونده خطای `pg.Pool`؛ نبود سانسور مبتنی بر الگو روی پیام خطاها؛ باقی ماندن `AuditLog.actorEmail` پس از حذف حساب. | افزودن `pool.on("error")`، سانسور الگوهای `postgresql://`/`Bearer`/`AIza`/`gsk_`/`re_`/JWT در لاگر، و پاکسازی `actorEmail` در تراکنش حذف حساب. | **اصلاح شد** | تست واحد + تست DB واقعی PASS |
| **ENG-13** | Idempotency Concurrency | **MEDIUM** | `src/lib/security/idempotency.ts` | تلاش همزمان برای ایجاد مجدد رکورد Idempotency منقضی‌شده می‌توانست خطای P2002 (500) تولید کند. | قرار دادن بازسازی رکورد در `try/catch` و بازگشت امن در برخورد P2002. | **اصلاح شد** | `npm test` + `typecheck` PASS |
| **ENG-14** | AI & Timer Limitations | **MEDIUM** | `src/lib/ai/provider.ts`، `interview.service.ts`، `usage.service.ts` | نبود Failover در `createAIStream`؛ اجرای `unpdf` روی Event Loop اصلی؛ نبود سخت‌گیری تایمر ۱۰-۴۵ دقیقه‌ای در سرور (سرور ۲۴ ساعت را اعمال می‌کند)؛ نبود ثبت هزینه ترجمه گزارش در `UsageLedger`؛ رقابت جزئی در سهمیه روزانه تحت Read Committed. | ثبت شده در `docs/KNOWN_ISSUES.md` و لیست اولویت B (بهبود زودهنگام). | **باز (مستندسازی شد)** | بررسی کد تایید شد |
| **ENG-15** | Observability & CI/CD | **MEDIUM** | `.github/workflows/ci.yml` | نبود Sentry/APM و Uptime Monitoring؛ CI فاقد اجرای تست یکپارچه‌سازی Postgres و Playwright E2E است؛ `npm audit` به دلیل آفلاین بودن اجرا نشد. | ثبت شده در بلاکرها و Runbook. | **باز** | بررسی CI و اجرای محلی تایید شد |

---

## ۳. وضعیت کارایی، مقیاس‌پذیری و وابستگی‌ها

- **کوئری‌های دیتابیس:** از `select` صریح و ایندکس‌های مناسب در اسکیما استفاده شده است. `pg.Pool` با سقف ۱۰ اتصال و مدیریت خطای اتصال پیکربندی شده است. برای Production روی Serverless (مثل Vercel) استفاده از Connection Pooler خارجی (مانند Supabase Transaction Pooler روی پورت 6543) الزامی است.
- **سنجش کارایی واقعی (Core Web Vitals / Lighthouse):** به دلیل شکست `next build` ناشی از عدم دسترسی شبکه به `fonts.gstatic.com`، اجرای بیلد Production و اندازه‌گیری واقعی LCP/INP/CLS با Lighthouse انجام **نشد** و به عنوان مورد تاییدنشده (Unverified) گزارش می‌شود.
- **وابستگی‌ها:**
  - `npm audit`: به دلیل نبود دسترسی به `registry.npmjs.org` در محیط ممیزی اجرا نشد و **باید پیش از دیپلوی اجرا شود**.
  - پکیج بلااستفاده: `arabic-persian-reshaper@^1.0.1` در `package.json` وجود دارد اما در کد استفاده نشده است.
  - پکیج بتا: `next-auth@5.0.0-beta.32` (پیشنهاد رصد نسخه پایدار).
