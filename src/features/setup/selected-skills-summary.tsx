"use client";

import { Plus, X } from "lucide-react";
import { getTaxonomyCatalog } from "@/config/taxonomy";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLocalizedNumber } from "@/lib/i18n";
import type { SkillSelectionMap } from "@/features/setup/skill-studio-modal";
import type { DomainId } from "@/types";

interface SelectedSkillsSummaryProps {
  selectedSkills: SkillSelectionMap;
  onOpenStudio: (focusDomainId?: DomainId) => void;
  onRemoveDomain: (domainId: DomainId) => void;
}

export function SelectedSkillsSummary({
  selectedSkills,
  onOpenStudio,
  onRemoveDomain,
}: SelectedSkillsSummaryProps) {
  const { locale, dict } = useApp();
  const catalog = getTaxonomyCatalog();

  const grouped = new Map<DomainId, string[]>();
  for (const [slug, domId] of Object.entries(selectedSkills)) {
    if (!catalog.skillsBySlug[slug]) continue;
    const list = grouped.get(domId) ?? [];
    list.push(slug);
    grouped.set(domId, list);
  }

  const totalSkills = Array.from(grouped.values()).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const totalDomains = grouped.size;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{dict.setup.step1}</CardTitle>
            {totalSkills > 0 ? (
              <Badge variant="emerald">
                {formatLocalizedNumber(totalSkills, locale)}{" "}
                {dict.setup.skillsUnit} ·{" "}
                {formatLocalizedNumber(totalDomains, locale)}{" "}
                {dict.setup.domainsUnit}
              </Badge>
            ) : (
              <Badge variant="warn">{dict.common.required}</Badge>
            )}
          </div>
          <CardDescription>{dict.setup.skillStudio.subtitle}</CardDescription>
        </div>
        <Button
          size="sm"
          onClick={() => onOpenStudio()}
          className="shrink-0"
          data-testid="open-skill-studio-btn"
        >
          <Plus className="h-4 w-4" />
          <span>
            {totalSkills > 0 ? dict.setup.editSkills : dict.setup.selectSkills}
          </span>
        </Button>
      </CardHeader>

      <CardContent>
        {totalSkills === 0 ? (
          <div className="space-y-3 rounded-2xl border border-dashed border-border-strong bg-canvas p-6 text-center">
            <p className="text-xs text-muted">{dict.setup.noSkillsSelected}</p>
            <Button size="sm" onClick={() => onOpenStudio()}>
              {dict.setup.selectSkills}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from(grouped.entries()).map(([domId, slugs]) => {
              const domain = catalog.domains.find((d) => d.id === domId);
              if (!domain) return null;
              const visible = slugs.slice(0, 4);
              const extraCount = slugs.length - visible.length;

              return (
                <div
                  key={domId}
                  className="space-y-2.5 rounded-xl border border-border-subtle bg-canvas p-3.5 transition-colors hover:border-border-strong"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-[10px] font-extrabold text-brand">
                        {domain.code}
                      </span>
                      <span className="truncate text-xs font-extrabold text-foreground">
                        {domain.name[locale]}
                      </span>
                      <span className="rounded-full border border-border-subtle bg-surface-alt px-1.5 py-0.2 text-[10px] font-bold text-muted">
                        {formatLocalizedNumber(slugs.length, locale)}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => onOpenStudio(domId)}
                        className="cursor-pointer font-bold text-brand hover:underline"
                      >
                        {dict.common.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveDomain(domId)}
                        aria-label={`${dict.setup.removeDomain} ${domain.name[locale]}`}
                        className="cursor-pointer rounded p-0.5 text-muted hover:text-danger-text"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {visible.map((slug) => {
                      const skill = catalog.skillsBySlug[slug];
                      if (!skill) return null;
                      return (
                        <span
                          key={slug}
                          className="rounded-lg border border-brand/30 bg-brand-soft/80 px-2 py-0.5 text-[11px] font-semibold text-brand-soft-foreground"
                        >
                          {skill.name}
                        </span>
                      );
                    })}
                    {extraCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => onOpenStudio(domId)}
                        className="cursor-pointer rounded-lg border border-border-subtle bg-surface-alt px-2 py-0.5 text-[11px] font-bold text-muted hover:text-brand"
                      >
                        +{formatLocalizedNumber(extraCount, locale)}{" "}
                        {dict.setup.moreSkills}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
