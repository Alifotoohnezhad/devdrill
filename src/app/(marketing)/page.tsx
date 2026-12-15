import Link from "next/link";
import { ENGINEERING_DOMAINS } from "@/config/domains";
import { siteConfig } from "@/config/site";

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-canvas text-foreground">
      <header className="border-b border-border-subtle bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand font-mono text-sm font-bold text-brand-foreground">
              &gt;_
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              {siteConfig.name}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={siteConfig.routes.login}
              className="rounded-xl border border-border-subtle bg-surface-alt px-4 py-2 text-sm font-semibold hover:border-brand"
            >
              Sign In
            </Link>
            <Link
              href={siteConfig.routes.setup}
              className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-brand-foreground hover:bg-brand-hover"
            >
              Start Free Practice
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand-soft-foreground">
            9 Engineering Domains · Dynamic Tech Stacks · Seniority Assessment
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Master Every Technical Round{" "}
            <span className="text-brand">Before Interview Day</span>
          </h1>
          <p className="text-base leading-relaxed text-muted">
            {siteConfig.description}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={siteConfig.routes.setup}
              className="rounded-xl bg-brand px-6 py-3 text-sm font-bold text-brand-foreground hover:bg-brand-hover"
            >
              Configure a Technical Drill
            </Link>
            <Link
              href={siteConfig.routes.dashboard}
              className="rounded-xl border border-border-subtle bg-surface px-6 py-3 text-sm font-semibold hover:border-brand"
            >
              Open Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ENGINEERING_DOMAINS.map((domain) => (
            <div
              key={domain.id}
              className="rounded-2xl border border-border-subtle bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold">{domain.name.en}</h2>
                <span className="text-xs font-medium text-brand-soft-foreground">
                  {domain.stacks.length} stacks
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {domain.description.en}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
