# ممیزی نهایی امنیت پروژه DevDrill (FINAL SECURITY AUDIT)

**تاریخ ممیزی:** 2026-12-18  
**رویکرد:** ممیزی شواهد‌محور بر اساس OWASP ASVS / OWASP Top 10 روی کل چرخه احراز هویت، نشست، کوکی‌ها، مجوزدهی (IDOR/BOLA)، تمام ۲۷ مسیر API، Rate Limiting، Idempotency، امنیت فایل و امنیت هوش مصنوعی.

---

## ۱. معماری واقعی احراز هویت، توکن‌ها و نشست‌ها

> **تذکر مهم معماری:** DevDrill از الگوی کلاسیک OAuth2 (`Access Token` + `Refresh Token` جداگانه برای اپ) استفاده **نمی‌کند**. احراز هویت اپ مبتنی بر **Auth.js v5 (`next-auth@5.0.0-beta.32`)** با استراتژی **`session.strategy = "jwt"`** است.

| ویژگی | پیاده‌سازی واقعی در کد | فایل مرجع |
|---|---|---|
| استراتژی نشست | JWT رمزنگاری‌شده (JWE) داخل کوکی `HttpOnly` | `src/lib/auth/auth.ts` |
| طول عمر نشست (JWT `maxAge`) | **۷ روز** (`7 * 24 * 60 * 60` ثانیه) | `src/lib/auth/auth.ts` |
| Access Token جداگانه | وجود ندارد — توکن نشست JWE در کوکی HttpOnly نقش گواهی احراز هویت را دارد | `src/lib/auth/auth.ts` |
| Refresh Token | **N/A** (توسط معماری JWT-Session استفاده نمی‌شود؛ توکن‌های OAuth صرفاً سمت سرور توسط PrismaAdapter در جدول `Account` ذخیره می‌شوند و هرگز به کلاینت ارسال نمی‌شوند) | `prisma/schema.prisma` |
| مکانیزم ابطال سمت سرور (Revocation) | فیلد `User.sessionVersion` در هر کالبک `jwt` و در `getCurrentUser()` با دیتابیس مقایسه می‌شود؛ در صورت عدم تطابق نشست باطل می‌شود | `src/lib/auth/auth.ts`، `src/lib/auth/session.ts` |
| هش رمز عبور | `bcryptjs` با هزینه `BCRYPT_ROUNDS = 12` (رمز عبور هرگز به صورت متن ساده ذخیره یا لاگ نمی‌شود) | `src/services/auth/auth.service.ts` |
| سیاست رمز عبور | ۸ تا ۱۲۸ کاراکتر شامل حداقل یک حرف، یک رقم و یک کاراکتر ویژه (`passwordPolicySchema`) | `src/lib/validations/auth.ts` |
| مقایسه زمان‌ثابت در لاگین | افزوده شده در این ممیزی (`DUMMY_BCRYPT_HASH`) برای کاهش نشت وجود ایمیل از طریق زمان پاسخ | `src/lib/auth/auth.ts` |
| نشست مهمان (Guest) | کوکی `devdrill_guest_id` (`HttpOnly`، `SameSite=Lax`، ۷ روز)؛ تنها هش SHA-256 آن (`guestTokenHash`) در دیتابیس ذخیره می‌شود | `src/lib/security/guest-cookie.ts` |

### ۱.۱ ممیزی کوکی‌ها
| نام کوکی | HttpOnly | Secure | SameSite | Path | طول عمر | توضیح |
|---|---|---|---|---|---|---|
| `authjs.session-token` (dev) / `__Secure-authjs.session-token` (prod) | `true` | `true` در Production | `lax` | `/` | ۷ روز | توکن JWE نشست احراز هویت (در این ممیزی به صورت صریح در `cookies.sessionToken` سخت‌سازی شد) |
| `devdrill_guest_id` | `true` | `true` در Production | `lax` | `/` | ۷ روز | شناسه مهمان دمو (غیرقابل خواندن با JS) |
| `devdrill_locale` / `devdrill_theme` | `false` | محیطی | `lax` | `/` | بلندمدت | صرفاً تنظیمات غیرحساس UI (زبان و تم) برای هماهنگی SSR |

---

## ۲. ماتریس ممیزی ۲۷ مسیر API

| مسیر API | متدها | احراز هویت | مجوز / مالکیت | اعتبارسنجی ورودی | Rate Limit | CSRF (`src/proxy.ts`) |
|---|---|---|---|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | Auth.js | Auth.js + OAuth state | Auth.js | محافظت داخلی Auth.js | معاف (مکانیزم CSRF داخلی Auth.js) |
| `/api/auth/register` | POST | عمومی | کنترل یکتایی ایمیل (case-insensitive) | `registerSchema` (Zod) | `auth:register` | معاف در proxy؛ JSON+SameSite |
| `/api/auth/login` | POST | عمومی | بررسی رمز و وضعیت حساب | `loginSchema` (Zod) | `auth:login` (**افزوده شد**) | معاف در proxy |
| `/api/auth/logout` | POST | احراز هویت | ابطال `sessionVersion` + حذف Sessionها (**اصلاح شد**) | — | `auth:logout` (**افزوده شد**) | معاف در proxy |
| `/api/auth/logout-all` | POST | احراز هویت | افزایش `sessionVersion` + `signOut` | — | `auth:logout` | معاف در proxy |
| `/api/auth/forgot-password` | POST | عمومی | پاسخ یکسان (ضد Enumeration) | `forgotPasswordSchema` | IP + Email (**افزوده شد**) | معاف در proxy |
| `/api/auth/reset-password` | POST | عمومی (با توکن) | مصرف اتمیک یک‌بارمصرف + افزایش `sessionVersion` (**اصلاح شد**) | `resetPasswordSchema` | `auth:reset-password` | معاف در proxy |
| `/api/auth/verify-email` | POST | عمومی (با توکن) | مصرف اتمیک یک‌بارمصرف (**اصلاح شد**) | `verifyEmailSchema` | `auth:verify-email` (**افزوده شد**) | معاف در proxy |
| `/api/auth/resend-verification` | POST | عمومی | پاسخ یکسان + ابطال توکن‌های قبلی (**اصلاح شد**) | `resendVerificationSchema` | IP + Email (**افزوده شد**) | معاف در proxy |
| `/api/auth/oauth-status` | GET | عمومی | تنها بولین فعال/غیرفعال بودن OAuth (بدون Secret) | — | — | GET ایمن |
| `/api/interview` | GET, POST | User یا Guest | فیلتر `ownerFilter` در DB + اجبار رزومه در `RESUME_BASED` | `createInterviewSchema` | `interview:create` + سهمیه روزانه | POST محافظت‌شده |
| `/api/interview/[sessionId]` | GET, PATCH, DELETE | User یا Guest | بررسی مالکیت دقیق + حذف `expectedConcepts` و `guestTokenHash` (**اصلاح شد**) + چک انقضا در PATCH (**اصلاح شد**) | `syncInterviewProgressSchema` | DELETE محدود شد (**افزوده شد**) | PATCH/DELETE محافظت‌شده |
| `/api/interview/[sessionId]/answer` | POST | User یا Guest | بررسی مالکیت + قفل استریم + Idempotency + Refund هنگام خطا (**اصلاح شد**) | `submitAnswerSchema` | `interview:answer` | POST محافظت‌شده |
| `/api/interview/[sessionId]/hint` | POST | User یا Guest | بررسی مالکیت + `hintsEnabled` + محدودیت ۳ راهنمایی | `requestHintSchema` | `interview:hint` | POST محافظت‌شده |
| `/api/evaluation/[sessionId]` | GET, POST | User یا Guest | بررسی مالکیت + اعتبارسنجی 400 بدنه (**اصلاح شد**) + بازیابی قفل `EVALUATING` منقضی (**اصلاح شد**) + Idempotency | `evaluateSessionSchema` | GET و POST محدود شدند (**افزوده شد**) | POST محافظت‌شده |
| `/api/evaluation/[sessionId]/pdf` | GET | User یا Guest | بررسی مالکیت + فونت فارسی + هدرهای دانلود امن | Query `lang` | `report:pdf` | GET ایمن |
| `/api/evaluation/[sessionId]/practice` | POST | User یا Guest | بررسی مالکیت + تولید تمرین موضوعات ضعیف | `practiceRequestSchema` | `interview:practice` | POST محافظت‌شده |
| `/api/resume` | GET, POST | فقط User | رد Guest (401) + magic bytes PDF + سقف حجم/صفحه + تحلیل ATS | اعتبارسنجی Multipart + فایل | `resume:upload` | POST محافظت‌شده |
| `/api/resume/[resumeId]` | GET, DELETE | فقط User | بررسی `userId` مالکیت + حذف از Supabase Storage | پارامتر مسیر | DELETE محدود شد (**افزوده شد**) | DELETE محافظت‌شده |
| `/api/user/profile` | GET, PATCH | فقط User | فقط رکورد خود کاربر | `updateProfileSchema` | `user:profile` | PATCH محافظت‌شده |
| `/api/user/password` | POST | فقط User | بررسی رمز فعلی + افزایش `sessionVersion` + `signOut` (**اصلاح شد**) | `changePasswordSchema` | `auth:password-change` (**سخت‌سازی شد**) | POST محافظت‌شده |
| `/api/user/avatar` | POST, DELETE | فقط User | اعتبارسنجی magic bytes تصویر (PNG/JPEG/WebP) + سقف حجم | Multipart | POST و DELETE محدود شدند (**افزوده شد**) | POST/DELETE محافظت‌شده |
| `/api/user/export` | GET | فقط User | فقط داده‌های کاربر جاری (بدون `passwordHash`) | — | `user:export` | GET ایمن |
| `/api/user/account` | DELETE | فقط User | تایید رمز عبور + حذف آبشاری + پاکسازی `AuditLog.actorEmail` (**اصلاح شد**) + حذف رزومه‌ها از Storage | `deleteAccountSchema` | `user:delete` | DELETE محافظت‌شده |
| `/api/dashboard` | GET | User یا Guest | فقط جلسات مالک فعلی | — | `dashboard:read` (**افزوده شد**) | GET ایمن |
| `/api/taxonomy` | GET | عمومی | داده‌های غیرحساس دسته‌بندی مهارت‌ها | — | — | GET ایمن |
| `/api/health` | GET | عمومی | بدون افشای Secret؛ برگرداندن `503` در Prod در صورت ضعف `AUTH_SECRET` یا `NEXT_PUBLIC_APP_URL` (**اصلاح شد**) | — | — | GET ایمن |

---

## ۳. یافته‌های امنیتی شناسایی‌شده و وضعیت اصلاح

| شناسه | شدت | دسته‌بندی | فایل / مسیر | شرح یافته و تاثیر واقعی | وضعیت اصلاح و تایید |
|---|---|---|---|---|---|
| **SEC-01** | **CRITICAL** | Secrets / Config | `.env` | مقدار `AUTH_SECRET` در محیط فعلی هنوز Placeholder است. بدون تغییر آن، امضا/رمزنگاری نشست‌های Production ناامن خواهد بود. | **باز (نیازمند اقدام عملیاتی)** — کد `GET /api/health` و `isAuthSecretStrong()` سخت‌سازی شد تا در Production خطای 503 بدهد (تست واحد PASS). |
| **SEC-02** | **HIGH** | Session Revocation | `src/app/api/auth/logout/route.ts` | پیش از ممیزی، Logout فقط کوکی را پاک می‌کرد و `sessionVersion` را افزایش نمی‌داد؛ بنابراین کوکی JWT کپی‌شده تا ۷ روز قابل استفاده مجدد بود. | **اصلاح و تایید شد** — افزایش `sessionVersion` و حذف DB Sessionها پیش از `signOut` اضافه شد. |
| **SEC-03** | **HIGH** | Auth / Token Replay | `src/services/auth/auth.service.ts` | در `verifyEmailWithToken` و `resetPasswordWithToken` بررسی `usedAt === null` و بروزرسانی آن اتمیک نبود (آسیب‌پذیری TOCTOU در درخواست‌های همزمان) و توکن‌های قدیمی هنگام ارسال مجدد باطل نمی‌شدند. | **اصلاح و تایید شد** — تبدیل به `updateMany` اتمیک + تست همزمانی واقعی روی PostgreSQL (6/6 PASS). |
| **SEC-04** | **HIGH** | CSRF Protection | `src/proxy.ts`، `src/lib/security/csrf.ts` | تکیه صرف بر `SameSite=Lax` بدون بررسی `Origin` / `Sec-Fetch-Site` برای درخواست‌های تغییردهنده `/api/*`. | **اصلاح و تایید شد** — لایه بررسی Same-Origin CSRF اضافه شد + تست واحد و E2E. |
| **SEC-05** | **HIGH** | Data Leakage / Integrity | `src/services/interview/interview.service.ts` | `getInterviewSessionDetails` با `include` کل فیلدها از جمله `expectedConcepts` (پاسخنامه سوال) و `guestTokenHash` را به کلاینت برمی‌گرداند. | **اصلاح و تایید شد** — جایگزینی با `select` صریح + تایید در تست یکپارچه‌سازی PostgreSQL. |
| **SEC-06** | **HIGH** | CSP & Security Headers | `next.config.ts` | وجود `'unsafe-eval'` در CSP حتی در Production و عدم قفل `microphone=()` در `Permissions-Policy`. | **اصلاح و تایید شد** — حذف `'unsafe-eval'` در `isProd` و قفل `microphone=()`. |
| **SEC-07** | **HIGH** | Rate Limit Concurrency & IP Spoofing | `src/lib/rate-limit/index.ts` | الگوی read-then-write در فال‌بک PostgreSQL زیر همزمانی دچار Race/P2002 می‌شد و خواندن چپ‌ترین IP از `x-forwarded-for` قابل جعل (Spoofing) بود. | **اصلاح و تایید شد** — کوئری اتمیک `INSERT ... ON CONFLICT DO UPDATE` + خواندن امن IP + تست همزمانی واقعی روی PostgreSQL (5 مجاز، 1 مسدود 429، صفر خطای P2002). |
| **SEC-08** | **MEDIUM** | Session Invalidation on Password Change | `src/app/api/user/password/route.ts` | پس از تغییر رمز، `sessionVersion` بالا می‌رفت ولی کوکی فعلی با `signOut` پاک نمی‌شد و Rate Limit عمومی داشت. | **اصلاح و تایید شد** — محدودیت اختصاصی `10/15m` و اجرای `signOut` + هدایت تمیز کلاینت به `/login`. |
| **SEC-09** | **MEDIUM** | Logging / PII Redaction | `src/lib/logging/logger.ts`، `src/services/auth/auth.service.ts` | سانسور لاگ تنها مبتنی بر نام کلید بود (مقادیر حساس داخل `Error.message` مثل رشته اتصال DB یا کلید API می‌توانست نشت کند) و هنگام حذف حساب `AuditLog.actorEmail` پاک نمی‌شد. | **اصلاح و تایید شد** — افزودن سانسور مبتنی بر الگو روی مقادیر و پیام خطاها + پاکسازی `actorEmail` هنگام حذف حساب (تایید در تست واحد و DB). |
| **SEC-10** | **MEDIUM** | Prompt Injection & Open Redirect | `src/lib/security/sanitize.ts`، `src/services/evaluation/report-translation.service.ts` | محافظت تگ بسته در `sanitize.ts` حساس به حروف بزرگ/کوچک بود، الگوهای تزریق فارسی پوشش نداشت، `report-translation` محافظت Untrusted Data نداشت، و `getSafeRedirectPath` کاراکترهای کنترلی را رد نمی‌کرد. | **اصلاح و تایید شد** — سخت‌سازی کامل + تست‌های امنیتی واحد (PASS). |
| **SEC-11** | **MEDIUM** | File Storage / Avatar Lifecycle | `src/app/api/user/avatar/route.ts`، `src/services/auth/auth.service.ts` | عدم پیکربندی Supabase Storage در محیط فعلی؛ در صورت فعال‌سازی، Signed URL ۷ روزه آواتار در `User.image` ذخیره شده و پس از ۷ روز منقضی می‌شود و فایل آواتار قبلی در Storage پاک نمی‌شود. همچنین اسکن بدافزار (Malware Scanning) وجود ندارد. | **باز (مستندسازی شد)** — در `KNOWN_ISSUES.md` و لیست اقدامات پیش از دیپلوی ثبت شد. |
| **SEC-12** | **MEDIUM** | Timing Enumeration & Missing Route Limits | `src/lib/auth/auth.ts`، مسیرهای auth/delete/eval | عدم وجود مقایسه زمان‌ثابت bcrypt برای ایمیل ناموجود و نبود Rate Limit روی چند مسیر (`verify-email`, `logout`, `DELETE interview/resume/avatar`, `GET evaluation/dashboard`). | **اصلاح و تایید شد** — تمام مسیرها محدود و زمان‌ثابت شدند. |
| **SEC-13** | **MEDIUM** | Dependency Audit Unverified | `package-lock.json` | به دلیل قطع دسترسی شبکه محیط تست به `registry.npmjs.org`، اجرای محلی `npm audit` تکمیل نشد. | **باز (تایید نشده)** — باید پیش از دیپلوی در CI یا محیط آنلاین اجرا شود. |

---

## ۴. ارزیابی کنترل‌های خاص

- **XSS:** هیچ استفاده خطرناکی از `dangerouslySetInnerHTML` روی محتوای کاربر (پاسخ مصاحبه یا رزومه) وجود ندارد. تمام ورودی‌ها از طریق React escaping رندر می‌شوند و CSP تولید فاقد `unsafe-eval` است. (`style-src 'unsafe-inline'` به دلیل Tailwind و استایل‌های پویا حفظ شده است.)
- **SQL Injection:** تمام کوئری‌های Prisma پارامتری هستند. تنها کوئری خام اضافه‌شده در `src/lib/rate-limit/index.ts` از tagged template `$queryRaw` (پارامتری کامل) استفاده می‌کند.
- **IDOR / BOLA:** تمام مسیرهای جلسه مصاحبه، ارزیابی، PDF، تمرین و رزومه روی سرور با `ownerFilter` یا `userId` بررسی می‌شوند. در تست یکپارچه‌سازی واقعی PostgreSQL ثابت شد کاربر B با دانستن `sessionId` کاربر A خطای `403 FORBIDDEN` می‌گیرد.
- **AI Prompt Injection:** محتوای رزومه، پاسخ کاربر و ترجمه گزارش با تگ‌های تفکیک‌شده (`wrapUntrustedInput`) و دستورالعمل سیستم برای نادیده گرفتن دستورات نهفته داخل داده محافظت می‌شوند و خروجی AI با اسکیمای سخت‌گیرانه Zod اعتبارسنجی می‌شود.
- **محدودیت‌های باقی‌مانده امنیت فایل:** هیچ موتور آنتی‌ویروس / اسکن بدافزار (مانند ClamAV) روی فایل‌های PDF یا تصاویر وجود ندارد و این محدودیت به صراحت مستند شده است.
