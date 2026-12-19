# گزارش ممیزی امنیتی ثانویه و تایید عمیق احراز هویت DevDrill (SECONDARY SECURITY VERIFICATION)

**تاریخ ممیزی ثانویه:** 2026-12-19  
**هدف:** بررسی سطح سورس‌کد (Source-Code-Level Verification) روی کنترل‌های امنیتی پیاده‌سازی‌شده در ممیزی قبلی، کشف دورزدن‌ها (Bypasses) و شکاف‌های واقعی، اعمال کوچک‌ترین اصلاح ایمن بدون بازطراحی غیرضروری معماری احراز هویت، و تولید شواهد اجرایی قابل تکرار.

---

## خلاصه وضعیت کنترل‌ها

| شماره | کنترل امنیتی | وضعیت | شواهد اجرایی |
|---|---|---|---|
| ۱ | CSRF Deep Verification | **PASS** | `tests/security/secondary-security-verification.test.ts` (۵ تست جامع) + `production-hardening.test.ts` |
| ۲ | SameSite & Cookie Verification | **PASS** | `tests/security/secondary-security-verification.test.ts` + `auth-security-lifecycle.test.ts` (dev & prod) |
| ۳ | XSS Deep Audit & URL Guards | **PASS** | اسکن خودکار کل `src/` (صفر Sink ناامن) + تست React SSR Escaping + تست URL Guards |
| ۴ | Auth.js Session & `sessionVersion` | **PARTIAL** | تست واقعی PostgreSQL (`getCurrentUser` / `requireUser` + fail-closed + reset/change/logout-all) PASS؛ اما مدل **Account Suspension** در اسکیمای `User` وجود ندارد (`NOT VERIFIED`) |
| ۵ | Authorization Header Architecture | **PASS** | بررسی کل `src/` + تست خودکار عدم ذخیره توکن در `localStorage`/`sessionStorage` |
| ۶ | Authorization & IDOR Regression | **PASS** | ۶ تست یکپارچه‌سازی واقعی PostgreSQL روی `InterviewSession`، `Resume`، `parentSessionId`، `EvaluationReport`، Guest و `exportUserData` |
| ۷ | Security Headers & CSP | **PASS** (در سطح کد/تنظیمات) | `tests/security/secondary-security-verification.test.ts` (Prod & Dev)؛ بررسی زنده روی دامنه HTTPS در Production هنوز `NOT VERIFIED` است |

**وضعیت کلی استقرار Production:** همچنان **NO-GO** (بلاکرهای محیط Production، ذخیره‌سازی Supabase، ایمیل، OAuth، فونت‌های آنلاین بیلد، `npm audit` و مانیتورینگ هنوز باز هستند؛ اما لایه امنیتی کدبیس آماده ورود به مرحله **Staging & Environment Verification** است).

---

## ۱. بررسی عمیق CSRF (CSRF Deep Verification)

- **فایل‌های بررسی‌شده:**
  - `src/lib/security/csrf.ts`
  - `src/proxy.ts`
  - `src/app/api/auth/[...nextauth]/route.ts` و تمام ۲۷ مسیر API (هیچ Server Action با `"use server"` در کدبیس وجود ندارد).
- **پیاده‌سازی قبلی:** تنها `extractHost` (بدون پروتکل/اسکیم) را با `Host`، `X-Forwarded-Host` و `NEXT_PUBLIC_APP_URL` مقایسه می‌کرد، تنها `Sec-Fetch-Site: cross-site` را می‌بست و درخواست‌های بدون `Origin` را حتی با وجود کوکی نشست عبور می‌داد.
- **آسیب‌پذیری‌ها و شکاف‌های کشف‌شده در ممیزی ثانویه:**
  1. **تطبیق بدون اسکیم (Protocol Downgrade):** `http://app.devdrill.dev` با `https://app.devdrill.dev` یکسان تلقی می‌شد.
  2. **جعل `X-Forwarded-Host`:** اعتماد به هدر کلاینتی `X-Forwarded-Host` حتی زمانی که `NEXT_PUBLIC_APP_URL` در Production تنظیم شده بود.
  3. **عدم مسدودسازی ساب‌دامین خواهر نامعتبر (`Sec-Fetch-Site: same-site`):** اگر `evil.devdrill.dev` بدون `Origin` درخواست می‌فرستاد، `same-site` مسدود نمی‌شد.
  4. **عبور Mutation دارای کوکی در نبود `Origin` و `Referer`:** درخواست تغییردهنده همراه با کوکی نشست/مهمان بدون `Origin`، `Referer` و `Sec-Fetch-Site: same-origin` مسدود نمی‌شد.
  5. **عدم مرز دقیق مسیر در `isNextAuthManagedPath`:** استفاده از `startsWith` بدون مرز `/` می‌توانست مسیرهایی مانند `/api/auth/signin-spoofed` را معاف کند.
- **اصلاح اعمال‌شده:**
  - بازنویسی `src/lib/security/csrf.ts` و به‌روزرسانی `src/proxy.ts`:
    - مقایسه دقیق Origin کامل (`scheme + host + port` با `new URL().origin`) و رد `Origin: null`.
    - در Production با وجود `NEXT_PUBLIC_APP_URL`، تنها Origin دقیق `NEXT_PUBLIC_APP_URL` مجاز است (حذف کامل اعتماد به `X-Forwarded-Host`).
    - مسدودسازی هر دو مقدار `Sec-Fetch-Site: cross-site` و `Sec-Fetch-Site: same-site`؛ و عدم اعتماد صرف به `Sec-Fetch-Site: same-origin` در صورت مغایرت `Origin`.
    - اعتبارسنجی Origin دقیق `Referer` هنگام نبود `Origin`.
    - مسدودسازی (`403`) هر درخواست تغییردهنده دارای کوکی نشست یا مهمان (`authjs.session-token`، `__Secure-authjs.session-token`، `devdrill_guest_id`) در صورت فقدان `Origin`، `Referer` و `Sec-Fetch-Site: same-origin`، در عین حفظ سازگاری با درخواست‌های سرور-به-سرور بدون کوکی (که خود مسیر، احراز هویتشان را کنترل می‌کند).
    - محافظت از تمام متدهای `POST`/`PUT`/`PATCH`/`DELETE` (چه JSON و چه `application/x-www-form-urlencoded`) و تمام مسیرهای اختصاصی `/api/auth/*` (مانند `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/reset-password`)؛ و معافیت دقیق و مرزبندی‌شده صرفاً برای مسیرهای داخلی Auth.js (`/api/auth/callback/*`, `/api/auth/signin/*`, `/api/auth/csrf`, ...).
- **موارد تست و نتیجه اجرا:**
  - `tests/security/secondary-security-verification.test.ts` (۵ تست CSRF) + `tests/security/production-hardening.test.ts`: **PASS**.
- **محدودیت باقی‌مانده:** تست زنده Cross-Origin از مرورگر واقعی علیه دامنه HTTPS در Production پس از استقرار Staging انجام شود.

---

## ۲. بررسی عمیق SameSite و کوکی‌ها (SameSite & Cookie Verification)

- **فایل‌های بررسی‌شده:**
  - `src/lib/auth/cookie-config.ts` (جدید — منبع واحد حقیقت)
  - `src/lib/auth/auth.ts`
  - `src/lib/auth/session.ts`
  - `src/components/providers/app-providers.tsx`
- **پیاده‌سازی و شکاف‌های کشف‌شده:**
  1. `cookies.sessionToken.options` در `src/lib/auth/auth.ts` مقدار `maxAge` را به صورت صریح تعریف نکرده بود (وابسته به ادغام داخلی Auth.js).
  2. کوکی‌های غیرحساس UI (`devdrill_locale`, `devdrill_theme`) در `app-providers.tsx` روی HTTPS پرچم `Secure` نداشتند.
- **اصلاح اعمال‌شده:**
  - ایجاد `src/lib/auth/cookie-config.ts` با `SESSION_MAX_AGE_SECONDS = 604800` (۷ روز) و اعمال صریح `httpOnly: true`، `sameSite: "lax"`، `path: "/"`، `secure: isProd`، `maxAge: 604800` و **بدون `domain`** (کوکی Host-Only برای جلوگیری از اشتراک‌گذاری با ساب‌دامین‌ها)؛ نام کوکی در dev: `authjs.session-token` و در prod: `__Secure-authjs.session-token`.
  - کوکی مهمان (`devdrill_guest_id` در `src/lib/auth/session.ts`): `Path=/; HttpOnly; SameSite=Lax; Max-Age=604800` + `; Secure` در Production و بدون `Domain`.
  - افزودن `; Secure` برای `devdrill_locale` و `devdrill_theme` هنگام اجرای کلاینت روی `https:`.
- **نتیجه تست رگرسیون:** `tests/security/secondary-security-verification.test.ts` + `tests/integration/auth-security-lifecycle.test.ts`: **PASS**.
- **محدودیت باقی‌مانده:** جریان کامل کوکی OAuth گوگل و گیت‌هاب در محیط HTTPS واقعی به دلیل تنظیم نبودن کلیدهای OAuth هنوز `NOT VERIFIED` است.

---

## ۳. ممیزی عمیق XSS و URL Rendering (XSS Deep Audit)

- **فایل‌های بررسی‌شده:** کل دایرکتوری `src/` (اسکن خودکار تمام فایل‌های `.ts` و `.tsx`)، `src/components/shared/user-avatar.tsx`، `src/features/auth/forgot-password-form.tsx`، `src/features/auth/register-form.tsx`، `src/lib/security/sanitize.ts`، `src/lib/security/headers.ts`.
- **یافته‌های اسکن سرتاسری `src/`:**
  - `dangerouslySetInnerHTML`: **۰ مورد**
  - `innerHTML` / `outerHTML` / `insertAdjacentHTML`: **۰ مورد**
  - `eval(` / `new Function`: **۰ مورد**
  - رندر Markdown خام (HTML): **وجود ندارد** — تمام فیلدهای پروفایل، محتوای رزومه، پاسخ مصاحبه، سوالات AI، گزارش ارزیابی، مهارت‌ها، ترجمه گزارش و پیام‌های خطا از طریق JSX text node رندر می‌شوند و React به صورت خودکار HTML-escape انجام می‌دهد.
- **شکاف‌های کشف‌شده:**
  1. `UserAvatar` مقدار `image` را بدون اعتبارسنجی پروتکل مستقیم به `<img src={image}>` می‌داد؛ و لینک‌های حالت توسعه (`devResetUrl` / `devVerifyUrl`) نیز بدون بررسی پروتکل در `href` قرار می‌گرفتند.
  2. در CSP، دستور `object-src 'none'` غایب بود و `connect-src 'self' https:` بیش از حد باز بود.
- **اصلاح اعمال‌شده:**
  - افزودن `getSafeAvatarImageUrl()` (مجاز دانستن صرفاً `https:`، مسیر نسبی، `http://localhost` و `data:image/(png|jpeg|webp);base64,...` و رد `javascript:`، `vbscript:`، `data:text/html` و `data:image/svg+xml`) و اعمال آن در `src/components/shared/user-avatar.tsx`.
  - افزودن `getSafeActionHref()` و اعمال آن در `forgot-password-form.tsx` و `register-form.tsx`.
  - افزودن `object-src 'none'`، محدودسازی `connect-src 'self'` و افزودن `upgrade-insecure-requests` در Production.
- **نتیجه تست رگرسیون:**
  - تست اسکن خودکار کل `src/` (صفر Sink خطرناک): **PASS**.
  - تست URL Guards (`javascript:`, `vbscript:`, `data:text/html`, `data:image/svg+xml`): **PASS**.
  - تست رندر واقعی React (`renderToStaticMarkup` روی `UserAvatar` با Payload فارسی+`<script>` و `javascript:alert(1)`): خروجی Escape شده (`&lt;script&gt;`) و فاقد `<script>` یا `<img>`: **PASS**.
- **محدودیت باقی‌مانده:** وجود `'unsafe-inline'` در `script-src` (لازمه اسکریپت‌های hydration در Next.js App Router بدون معماری Per-Request Nonce) و `style-src` (Tailwind/Recharts) به عنوان استثنای مستند باقی است و صرفاً بر CSP تکیه نشده است.

---

## ۴. بررسی عمیق Auth.js Session و `sessionVersion`

- **فایل‌های بررسی‌شده:**
  - `src/lib/auth/auth.ts`
  - `src/lib/auth/session.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/app/api/auth/logout-all/route.ts`
  - `src/app/api/user/password/route.ts`
  - `src/services/auth/auth.service.ts`
  - تمام ۲۷ مسیر API و تمام Server Components تحت `src/app/(app)/**`
- **شکاف‌های کشف‌شده:**
  1. **Fail-Open در `src/lib/auth/session.ts:82-87` (HIGH):** شرط قبلی `typeof session.user.sessionVersion === "number" && ...` در صورت نبود (`undefined`) فیلد `sessionVersion` در نشست، دسترسی را **مجاز** می‌کرد!
  2. **Fallback نامطمئن در `src/lib/auth/auth.ts:220-222` (MEDIUM):** اگر هنگام صدور اولیه JWT خواندن `sessionVersion` از DB خطا می‌داد، به جای رد کردن (fail-closed)، مقدار `1` قرار می‌گرفت.
  3. **عدم وجود قابلیت تعلیق حساب (Account Suspension) در اسکیمای `User` (GAP):** مدل `User` در `prisma/schema.prisma` فیلد `suspendedAt`/`status` ندارد؛ بنابراین سناریوی «تعلیق حساب ← استفاده مجدد از کوکی قبلی» قابل پیاده‌سازی بدون تغییر اسکیما نبوده و صراحتاً `NOT VERIFIED` ثبت می‌شود. (حذف حساب و تغییر `sessionVersion` فوراً نشست را باطل می‌کنند.)
- **اصلاح اعمال‌شده:**
  - تبدیل `src/lib/auth/session.ts` به **Fail-Closed**: `if (typeof session.user.sessionVersion !== "number" || session.user.sessionVersion !== user.sessionVersion) return null;`.
  - تبدیل `jwt` callback در `src/lib/auth/auth.ts` به **Fail-Closed** (`return null`) در صورت خطا یا نبود کاربر در دیتابیس.
  - تایید شد هیچ مسیر API یا Server Component خصوصی وجود ندارد که `getCurrentUser` / `requireUser` / `resolveActor` را دور بزند.
  - **رفتار Logout:** مستندسازی و حفظ رفتار **Global Logout** (افزایش `User.sessionVersion` در `POST /api/auth/logout` و `POST /api/auth/logout-all` که تمام نشست‌ها و دستگاه‌های آن کاربر را فوراً باطل می‌کند تا کوکی JWT کپی‌شده قابل استفاده مجدد نباشد).
- **نتیجه تست رگرسیون واقعی PostgreSQL (`tests/integration/auth-security-lifecycle.test.ts`):**
  - رد نشست فاقد `sessionVersion` (`undefined`): **PASS**.
  - ابطال نشست قبلی (`v1`) پس از Password Reset (`v2`): **PASS**.
  - ابطال نشست قبلی (`v2`) پس از Password Change (`v3`): **PASS**.
  - ابطال نشست قبلی (`v3`) پس از `logoutAllDevices` (`v4`) و پذیرش نشست جدید (`v4`): **PASS**.
  - وضعیت کلی این بخش به دلیل نبود مدل Account Suspension: **PARTIAL**.

---

## ۵. بررسی معماری Authorization Header

- **نتیجه ممیزی کدبیس:**
  - هیچ کلاینت API خارجی (موبایل/CLI/سرویس ثالث) وجود ندارد که نیازمند احراز هویت `Authorization: Bearer` به DevDrill باشد.
  - تمام درخواست‌های مرورگر از کوکی `HttpOnly` مدیریت‌شده توسط Auth.js استفاده می‌کنند (مناسب‌ترین الگو برای اپ Next.js تمام‌مرورگری؛ افزودن Access+Refresh Token جداگانه سطح حمله XSS را افزایش می‌داد و ضرورت فنی ندارد).
  - هدر `Authorization: Bearer` صرفاً **سمت سرور** برای اتصال به سرویس‌های ثالث (`UPSTASH_REDIS_REST_TOKEN` در `src/lib/rate-limit/index.ts` و `RESEND_API_KEY` در `src/services/auth/auth.service.ts`) استفاده می‌شود.
  - اسکن خودکار تایید کرد هیچ توکن احراز هویتی در `localStorage` یا `sessionStorage` ذخیره نمی‌شود (`localStorage` فقط پیش‌نویس پاسخ و تایمر مصاحبه را نگه می‌دارد و `sessionStorage` فقط فیلتر جدول داشبورد را نگه می‌دارد).
  - هیچ توکن نشستی در پارامترهای URL وجود ندارد (توکن لینک ایمیل تایید/بازیابی صرفاً یک‌بارمصرف و به صورت هش SHA-256 در DB ذخیره می‌شود).
- **وضعیت:** **PASS**.

---

## ۶. تست رگرسیون مجوزدهی و IDOR/BOLA

- **فایل‌های بررسی‌شده:** تمام مسیرهای `[sessionId]`، `[resumeId]`، `/api/interview`، `/api/resume`، `/api/user/*`، `/api/dashboard` و سرویس‌های `interview.service.ts`، `evaluation.service.ts`، `resume.service.ts`، `auth.service.ts`.
- **شکاف کشف‌شده در ممیزی ثانویه:**
  - در `exportUserData` (`src/services/auth/auth.service.ts:587-599`) استفاده از `include: { questions: true }` باعث می‌شد فیلدهای داخلی مانند `expectedConcepts` (پاسخنامه سوالات حتی در مصاحبه در حال اجرا)، `guestTokenHash` و `activeStreamLockUntil` در فایل Export قرار گیرند.
- **اصلاح اعمال‌شده:**
  - جایگزینی `include` در `exportUserData` با `select` صریح برای حذف `expectedConcepts`، `guestTokenHash` و `activeStreamLockUntil`.
- **نتیجه تست رگرسیون واقعی PostgreSQL (`tests/integration/auth-security-lifecycle.test.ts`):**
  - دسترسی کاربر B به `InterviewSession` کاربر A ← `403 FORBIDDEN` (**PASS**)
  - دسترسی کاربر B به `Resume` کاربر A (`assertResumeOwnership`) ← `403 FORBIDDEN` (**PASS**)
  - ارسال `resumeId` کاربر A در بدنه `POST /api/interview` توسط کاربر B ← `403 FORBIDDEN` (**PASS**)
  - ارسال `parentSessionId` کاربر A در بدنه `POST /api/interview` توسط کاربر B ← `403 FORBIDDEN` (**PASS**)
  - دسترسی کاربر B به `EvaluationReport` کاربر A ← `403 FORBIDDEN` (**PASS**)
  - دسترسی Guest به جلسه کاربر ثبت‌نام‌شده A ← `403 FORBIDDEN` (**PASS**)
  - بررسی خروجی `getInterviewSessionDetails` و `exportUserData` (عدم نشت `expectedConcepts`، `guestTokenHash`، `passwordHash` و داده‌های کاربر B): **PASS**.

---

## ۷. ممیزی هدرهای امنیتی (Security Headers)

- **فایل‌های بررسی‌شده:** `src/lib/security/headers.ts` (جدید)، `next.config.ts`.
- **شکاف‌های کشف‌شده و اصلاح‌شده:**
  1. افزودن `object-src 'none'` به CSP.
  2. تغییر `form-action 'self'` به `form-action 'self' https://accounts.google.com https://github.com` تا ریدایرکت فرم OAuth در کروم و سافاری مسدود نشود.
  3. تنگ‌تر کردن `connect-src 'self' https:` به `connect-src 'self'` (پس از تایید اینکه ۱۰۰٪ درخواست‌های `fetch` و `XMLHttpRequest` مرورگر هم‌دامنه هستند، از جمله استریم AI).
  4. افزودن `upgrade-insecure-requests` در Production.
  5. تایید وجود `Strict-Transport-Security` (در Prod)، `X-Content-Type-Options: nosniff`، `X-Frame-Options: DENY`، `Referrer-Policy: strict-origin-when-cross-origin`، `Permissions-Policy: camera=(), geolocation=(), microphone=(), payment=()`.
- **نتیجه تست رگرسیون:** `tests/security/secondary-security-verification.test.ts`: **PASS**.
- **محدودیت باقی‌مانده:** بررسی هدرهای پاسخ HTTP واقعی روی دامنه HTTPS محیط Staging/Production پس از استقرار ضروری است (`NOT VERIFIED` در محیط زنده).

---

## ۸. خلاصه اجرای کامل تست‌های خودکار در این ممیزی

| مجموعه تست | دستور اجرا | نتیجه واقعی |
|---|---|---|
| Unit & Security Tests (شامل ۱۱ تست جدید ممیزی ثانویه) | `npm test` | **PASS — 12 files, 70/70 tests passed** (1 DB-integration skipped by default) |
| Real PostgreSQL Auth / `sessionVersion` / IDOR / RateLimit Suite | `$env:RUN_DB_INTEGRATION="1"; npx vitest run tests/integration/auth-security-lifecycle.test.ts --pool=forks --maxWorkers=1` | **PASS — 6/6 tests passed** روی دیتابیس واقعی PostgreSQL محلی با پاکسازی کامل در `afterAll` |
| TypeScript Strict Check | `npm run typecheck` | **PASS (exit 0)** |
| ESLint Check | `npm run lint` | **PASS (exit 0)** |
| Production Build / `npm audit` / Live Browser E2E | — | در این محیط آفلاین تغییر نکرده (`NOT VERIFIED` / نیازمند محیط آنلاین و محلی‌سازی فونت Google) |
