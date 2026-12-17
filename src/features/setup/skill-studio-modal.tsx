"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Layers,
  Search,
  X,
} from "lucide-react";
import {
  getTaxonomyCatalog,
  searchTaxonomyCatalog,
  type TaxonomyDomainView,
  type TaxonomySkillItem,
} from "@/config/taxonomy";
import { MAX_SELECTED_SKILLS } from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { formatLocalizedNumber } from "@/lib/i18n";
import type { DomainId } from "@/types";
import { cn } from "@/lib/utils";

export type SkillSelectionMap = Record<string, DomainId>;

interface SkillStudioModalProps {
  open: boolean;
  initialFocusDomainId?: DomainId | null;
  selectedSkills: SkillSelectionMap;
  onClose: () => void;
  onConfirm: (nextSelection: SkillSelectionMap) => void;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const regex = new RegExp(`(${escapeRegex(trimmed)})`, "ig");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={`${part}-${idx}`}
            className="rounded bg-brand/25 px-0.5 text-brand-soft-foreground"
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${idx}`}>{part}</span>
        ),
      )}
    </>
  );
}

export function SkillStudioModal(props: SkillStudioModalProps) {
  if (!props.open) return null;
  return <SkillStudioModalBody {...props} />;
}

function SkillStudioModalBody({
  initialFocusDomainId,
  selectedSkills,
  onClose,
  onConfirm,
}: SkillStudioModalProps) {
  const { locale, dir, dict, toast } = useApp();
  const catalog = useMemo(() => getTaxonomyCatalog(), []);
  const sDict = dict.setup.skillStudio;

  const domainById = useMemo(
    () => new Map<DomainId, TaxonomyDomainView>(catalog.domains.map((d) => [d.id, d])),
    [catalog.domains],
  );

  const initialDom =
    (initialFocusDomainId && domainById.get(initialFocusDomainId)) ??
    domainById.get(Object.values(selectedSkills)[0] ?? "frontend") ??
    catalog.domains[0];

  const [draft, setDraft] = useState<SkillSelectionMap>(() => ({
    ...selectedSkills,
  }));
  const [activeDomainId, setActiveDomainId] = useState<DomainId>(
    initialDom?.id ?? "frontend",
  );
  const [activeSpec, setActiveSpec] = useState<string>("all");
  const [openCategories, setOpenCategories] = useState<Set<string>>(
    () =>
      new Set([
        "web_apps",
        "data_ai",
        "arch_qa",
        ...(initialDom ? [initialDom.categorySlug] : []),
      ]),
  );
  const [domainFilter, setDomainFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [lastPickedSlug, setLastPickedSlug] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"domains" | "skills">("skills");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // Lock background scroll and focus search on mount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => searchRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
    };
  }, []);

  // Debounce global search
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 120);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  // Layered Escape key handling: Drawer -> Search -> Close Modal
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (drawerOpen) {
        setDrawerOpen(false);
        setConfirmClearAll(false);
      } else if (searchInput.trim().length > 0) {
        setSearchInput("");
        setDebouncedSearch("");
      } else {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen, searchInput, onClose]);

  const groupedSelection = useMemo(() => {
    const map = new Map<DomainId, string[]>();
    for (const [slug, domId] of Object.entries(draft)) {
      if (!catalog.skillsBySlug[slug]) continue;
      const list = map.get(domId) ?? [];
      list.push(slug);
      map.set(domId, list);
    }
    return map;
  }, [draft, catalog.skillsBySlug]);

  const totalSelectedSkills = Object.keys(draft).length;
  const totalSelectedDomains = groupedSelection.size;

  const globalSearchMatches = useMemo(() => {
    if (!debouncedSearch) return [];
    return searchTaxonomyCatalog(debouncedSearch).slice(0, 60);
  }, [debouncedSearch]);

  const activeDomain =
    domainById.get(activeDomainId) ?? catalog.domains[0];

  const visibleGroups = useMemo(() => {
    if (!activeDomain) return [];
    if (activeSpec === "all") return activeDomain.groups;
    return activeDomain.groups.filter(
      (g) => g.specializationSlug === activeSpec,
    );
  }, [activeDomain, activeSpec]);

  const relatedSuggestions = useMemo(() => {
    if (!lastPickedSlug) return [];
    const lastSkill = catalog.skillsBySlug[lastPickedSlug];
    if (!lastSkill) return [];
    return lastSkill.relatedSlugs
      .map((slug) => catalog.skillsBySlug[slug])
      .filter((s): s is TaxonomySkillItem => Boolean(s && !draft[s.slug]))
      .slice(0, 4);
  }, [lastPickedSlug, catalog.skillsBySlug, draft]);

  const ClosedChevron = dir === "rtl" ? ChevronLeft : ChevronRight;

  function toggleSkill(skillSlug: string, domainContext: DomainId) {
    setValidationError(null);
    setDraft((prev) => {
      if (prev[skillSlug]) {
        const next = { ...prev };
        delete next[skillSlug];
        return next;
      }
      if (Object.keys(prev).length >= MAX_SELECTED_SKILLS) {
        toast({ title: sDict.maxLimitReached, variant: "warning" });
        return prev;
      }
      setLastPickedSlug(skillSlug);
      return { ...prev, [skillSlug]: domainContext };
    });
  }

  function toggleGroupAll(items: TaxonomySkillItem[], domId: DomainId) {
    setValidationError(null);
    const allSelected = items.every((item) => Boolean(draft[item.slug]));
    setDraft((prev) => {
      const next = { ...prev };
      if (allSelected) {
        for (const item of items) {
          delete next[item.slug];
        }
        return next;
      }
      for (const item of items) {
        if (next[item.slug]) continue;
        if (Object.keys(next).length >= MAX_SELECTED_SKILLS) {
          toast({ title: sDict.maxLimitReached, variant: "warning" });
          break;
        }
        next[item.slug] = domId;
      }
      return next;
    });
  }

  function removeDomainFromDraft(domId: DomainId) {
    setDraft((prev) => {
      const next: SkillSelectionMap = {};
      for (const [slug, d] of Object.entries(prev)) {
        if (d !== domId) next[slug] = d;
      }
      return next;
    });
  }

  function handleConfirmClick() {
    if (totalSelectedSkills === 0) {
      setValidationError(sDict.emptyValidation);
      return;
    }
    onConfirm(draft);
  }

  function handleClearAllClick() {
    if (totalSelectedSkills === 0) return;
    if (totalSelectedSkills >= 5 && !confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setDraft({});
    setConfirmClearAll(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-studio-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border-strong bg-surface shadow-2xl sm:h-[85vh] sm:w-[94vw] sm:max-w-[1060px] sm:rounded-2xl">
        {/* 1. CLEAN HEADER + GLOBAL ALIAS SEARCH */}
        <header className="shrink-0 space-y-3 border-b border-border-subtle bg-surface px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand/35 bg-brand-soft text-brand">
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2
                  id="skill-studio-title"
                  className="truncate text-sm font-extrabold text-foreground sm:text-base"
                >
                  {sDict.title}
                </h2>
                <p className="truncate text-[11px] text-muted sm:text-xs">
                  {sDict.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.common.close}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border-subtle bg-surface-alt text-muted transition-colors hover:border-border-strong hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Global Search across all 25 domains & aliases */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (e.target.value.trim().length > 0) {
                  setMobileTab("skills");
                }
              }}
              placeholder={sDict.searchPlaceholder}
              className="w-full rounded-xl border border-border-strong bg-canvas py-2.5 ps-10 pe-16 text-xs text-foreground placeholder:text-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            <div className="absolute top-1/2 end-2.5 flex -translate-y-1/2 items-center gap-1.5">
              {searchInput.trim().length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    searchRef.current?.focus();
                  }}
                  aria-label={sDict.clearSearch}
                  className="cursor-pointer rounded-lg border border-border-subtle bg-surface-alt px-1.5 py-0.5 text-[11px] font-bold text-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <kbd className="hidden rounded-md border border-border-subtle bg-surface-alt px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline-block">
                ESC
              </kbd>
            </div>
          </div>

          {/* Mobile 2-Tab Switcher (Selected lives in clean slide-up bottom drawer) */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border-subtle bg-canvas p-1 md:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("domains")}
              className={cn(
                "cursor-pointer rounded-lg py-2 text-xs font-bold transition-colors",
                mobileTab === "domains"
                  ? "bg-brand text-slate-950"
                  : "text-muted hover:text-foreground",
              )}
            >
              {sDict.tabDomains} (
              {formatLocalizedNumber(catalog.domains.length, locale)})
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("skills")}
              className={cn(
                "cursor-pointer rounded-lg py-2 text-xs font-bold transition-colors",
                mobileTab === "skills"
                  ? "bg-brand text-slate-950"
                  : "text-muted hover:text-foreground",
              )}
            >
              {sDict.tabSkills} · {activeDomain.code}
            </button>
          </div>
        </header>

        {/* 2. CALM 2-PANE BODY */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Pane 1: Collapsible 6-Category -> 25-Domain Navigation */}
          <aside
            className={cn(
              "min-h-0 flex-col overflow-hidden border-e border-border-subtle bg-canvas md:flex md:w-[270px] lg:w-[290px] md:shrink-0",
              mobileTab === "domains" ? "flex w-full" : "hidden",
            )}
          >
            <div className="shrink-0 border-b border-border-subtle p-2.5">
              <input
                type="text"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                placeholder={sDict.filterDomainsPlaceholder}
                className="w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-[11px] text-foreground placeholder:text-muted focus:border-brand focus:outline-none"
              />
            </div>

            <nav
              aria-label={sDict.tabDomains}
              className="flex-1 space-y-2 overflow-y-auto p-2.5"
            >
              {catalog.categories.map((cat) => {
                const fq = domainFilter.trim().toLowerCase();
                const doms = catalog.domains.filter(
                  (d) =>
                    d.categorySlug === cat.slug &&
                    (!fq ||
                      d.name.en.toLowerCase().includes(fq) ||
                      d.name.fa.toLowerCase().includes(fq) ||
                      d.code.toLowerCase().includes(fq) ||
                      d.aliases.some((a) => a.toLowerCase().includes(fq))),
                );
                if (doms.length === 0) return null;

                const catSelectedCount = doms.reduce(
                  (sum, d) => sum + (groupedSelection.get(d.id)?.length ?? 0),
                  0,
                );
                const isOpen = fq ? true : openCategories.has(cat.slug);

                return (
                  <div
                    key={cat.slug}
                    className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenCategories((prev) => {
                          const next = new Set(prev);
                          if (next.has(cat.slug)) next.delete(cat.slug);
                          else next.add(cat.slug);
                          return next;
                        })
                      }
                      className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-[11px] font-extrabold text-secondary hover:text-foreground"
                    >
                      <span className="truncate">
                        {locale === "fa" ? cat.nameFa : cat.nameEn}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {catSelectedCount > 0 ? (
                          <span className="rounded-full bg-brand px-1.5 py-0.2 text-[10px] font-extrabold text-slate-950">
                            {formatLocalizedNumber(catSelectedCount, locale)}
                          </span>
                        ) : null}
                        {isOpen ? (
                          <ChevronDown className="h-3.5 w-3.5 text-muted" />
                        ) : (
                          <ClosedChevron className="h-3.5 w-3.5 text-muted" />
                        )}
                      </span>
                    </button>

                    {isOpen ? (
                      <div className="space-y-1 border-t border-border-subtle p-1.5">
                        {doms.map((d) => {
                          const cnt = groupedSelection.get(d.id)?.length ?? 0;
                          const isActive =
                            !debouncedSearch && activeDomainId === d.id;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                setActiveDomainId(d.id);
                                setActiveSpec("all");
                                setSearchInput("");
                                setDebouncedSearch("");
                                setMobileTab("skills");
                              }}
                              className={cn(
                                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors",
                                isActive
                                  ? "border-brand/50 bg-brand-soft font-bold text-brand-soft-foreground"
                                  : "border-transparent text-muted hover:bg-surface-alt hover:text-foreground",
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  className={cn(
                                    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold",
                                    isActive
                                      ? "bg-brand text-slate-950"
                                      : "bg-surface-alt text-muted",
                                  )}
                                >
                                  {d.code}
                                </span>
                                <span className="truncate">{d.name[locale]}</span>
                              </span>
                              {cnt > 0 ? (
                                <span className="shrink-0 rounded-md bg-brand/15 px-1.5 py-0.5 text-[10px] font-extrabold text-brand">
                                  {formatLocalizedNumber(cnt, locale)}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </nav>
          </aside>

          {/* Pane 2: Spacious Skills Discovery Canvas */}
          <section
            className={cn(
              "min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface md:flex",
              mobileTab === "skills" ? "flex w-full" : "hidden",
            )}
          >
            <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {debouncedSearch ? (
                /* GLOBAL SEARCH RESULTS */
                globalSearchMatches.length === 0 ? (
                  <div className="space-y-3 rounded-2xl border border-dashed border-border-strong bg-canvas p-8 text-center">
                    <p className="text-sm font-bold text-foreground">
                      {sDict.noSearchTitle}
                    </p>
                    <p className="text-xs text-muted">{sDict.noSearchHint}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchInput("");
                        setDebouncedSearch("");
                      }}
                    >
                      {sDict.clearSearch}
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                      <p className="text-xs font-extrabold text-foreground">
                        {sDict.globalResults} (
                        {formatLocalizedNumber(
                          globalSearchMatches.length,
                          locale,
                        )}
                        )
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          setDebouncedSearch("");
                        }}
                        className="cursor-pointer text-xs font-bold text-brand hover:underline"
                      >
                        {sDict.backToBrowse}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {globalSearchMatches.map(({ skill, primaryDomain }) => {
                        const isSelected = Boolean(draft[skill.slug]);
                        return (
                          <button
                            key={skill.slug}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              toggleSkill(skill.slug, primaryDomain.id)
                            }
                            className={cn(
                              "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start transition-all",
                              isSelected
                                ? "border-brand/60 bg-brand-soft text-brand-soft-foreground"
                                : "border-border-subtle bg-canvas text-foreground hover:border-border-strong",
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={cn(
                                  "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
                                  isSelected
                                    ? "border-brand bg-brand text-slate-950"
                                    : "border-border-strong bg-surface",
                                )}
                              >
                                {isSelected ? (
                                  <Check className="h-3 w-3 stroke-[3]" />
                                ) : null}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold">
                                  <HighlightedText
                                    text={skill.name}
                                    query={debouncedSearch}
                                  />
                                </p>
                                <p className="truncate text-[11px] text-muted">
                                  <HighlightedText
                                    text={primaryDomain.name[locale]}
                                    query={debouncedSearch}
                                  />
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-md border border-border-subtle bg-surface px-1.5 py-0.5 text-[10px] font-bold text-muted">
                              {primaryDomain.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )
              ) : (
                /* ACTIVE DOMAIN BROWSING */
                <>
                  <div className="space-y-1.5 border-b border-border-subtle pb-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMobileTab("domains")}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-subtle bg-surface-alt px-2 py-1 text-[11px] font-bold text-brand md:hidden"
                      >
                        <ClosedChevron className="h-3 w-3" />
                        <span>{sDict.backToDomains}</span>
                      </button>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft text-xs font-extrabold text-brand">
                        {activeDomain.code}
                      </span>
                      <h3 className="text-sm font-extrabold text-foreground sm:text-base">
                        {activeDomain.name[locale]}
                      </h3>
                    </div>
                    <p className="text-xs text-muted">
                      {activeDomain.description[locale]}
                    </p>
                  </div>

                  {/* Specialization Filter Chips */}
                  {activeDomain.specializations.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveSpec("all")}
                        className={cn(
                          "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors",
                          activeSpec === "all"
                            ? "border-brand/60 bg-brand-soft text-brand-soft-foreground"
                            : "border-border-subtle bg-canvas text-muted hover:text-foreground",
                        )}
                      >
                        {sDict.allSections}
                      </button>
                      {activeDomain.specializations.map((sp) => (
                        <button
                          key={sp.slug}
                          type="button"
                          onClick={() => setActiveSpec(sp.slug)}
                          className={cn(
                            "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors",
                            activeSpec === sp.slug
                              ? "border-brand/60 bg-brand-soft text-brand-soft-foreground"
                              : "border-border-subtle bg-canvas text-muted hover:text-foreground",
                          )}
                        >
                          {sp.name[locale]}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {/* Subtle 1-Line Related Suggestions */}
                  {relatedSuggestions.length > 0 && lastPickedSlug ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-2">
                      <span className="me-1 text-[11px] font-bold text-brand">
                        {sDict.relatedTo}{" "}
                        {catalog.skillsBySlug[lastPickedSlug]?.name}:
                      </span>
                      {relatedSuggestions.map((rel) => (
                        <button
                          key={rel.slug}
                          type="button"
                          onClick={() =>
                            toggleSkill(rel.slug, rel.primaryDomainId)
                          }
                          className="cursor-pointer rounded-lg border border-brand/30 bg-brand-soft/60 px-2 py-0.5 text-[11px] font-semibold text-brand-soft-foreground transition-colors hover:bg-brand-soft"
                        >
                          + {rel.name}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {/* Categorized Skill Groups */}
                  <div className="space-y-4">
                    {visibleGroups.map((group) => {
                      const allSelected = group.items.every((item) =>
                        Boolean(draft[item.slug]),
                      );
                      const selectedCount = group.items.filter((item) =>
                        Boolean(draft[item.slug]),
                      ).length;

                      return (
                        <div key={group.groupSlug} className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-extrabold text-foreground">
                                {group.name[locale]}
                              </h4>
                              <span className="rounded-full border border-border-subtle bg-surface-alt px-2 py-0.5 text-[10px] font-bold text-muted">
                                {formatLocalizedNumber(selectedCount, locale)}/
                                {formatLocalizedNumber(
                                  group.items.length,
                                  locale,
                                )}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                toggleGroupAll(group.items, activeDomain.id)
                              }
                              className={cn(
                                "cursor-pointer text-[11px] font-bold",
                                allSelected
                                  ? "text-muted hover:text-danger-text"
                                  : "text-brand hover:underline",
                              )}
                            >
                              {allSelected ? sDict.deselectAll : sDict.selectAll}
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {group.items.map((item) => {
                              const isSelected = Boolean(draft[item.slug]);
                              return (
                                <button
                                  key={item.slug}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() =>
                                    toggleSkill(item.slug, activeDomain.id)
                                  }
                                  className={cn(
                                    "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                                    isSelected
                                      ? "border-brand/60 bg-brand-soft font-bold text-brand-soft-foreground"
                                      : "border-border-subtle bg-canvas text-secondary hover:border-border-strong hover:text-foreground",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
                                      isSelected
                                        ? "border-brand bg-brand text-slate-950"
                                        : "border-border-strong bg-surface",
                                    )}
                                  >
                                    {isSelected ? (
                                      <Check className="h-3 w-3 stroke-[3]" />
                                    ) : null}
                                  </span>
                                  <span>{item.name}</span>
                                  {item.lifecycle === "LEGACY" ? (
                                    <span className="rounded bg-warn-bg px-1.5 py-0.2 text-[10px] font-bold text-warn-text">
                                      {sDict.legacyBadge}
                                    </span>
                                  ) : item.lifecycle === "DEPRECATED" ? (
                                    <span className="rounded bg-danger-bg px-1.5 py-0.2 text-[10px] font-bold text-danger-text">
                                      {sDict.deprecatedBadge}
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* ON-DEMAND SLIDE-UP "MY SELECTION" DRAWER */}
          {drawerOpen ? (
            <>
              <div
                onClick={() => {
                  setDrawerOpen(false);
                  setConfirmClearAll(false);
                }}
                className="absolute inset-0 z-20 bg-black/45 backdrop-blur-[1px]"
              />
              <div className="absolute inset-x-0 bottom-0 z-30 flex max-h-[72%] flex-col rounded-t-2xl border-t border-border-strong bg-surface shadow-2xl">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-extrabold text-foreground sm:text-sm">
                      {sDict.drawerTitle}
                    </h3>
                    <span className="rounded-full border border-brand/35 bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-soft-foreground">
                      {formatLocalizedNumber(totalSelectedSkills, locale)}{" "}
                      {dict.setup.skillsUnit} ·{" "}
                      {formatLocalizedNumber(totalSelectedDomains, locale)}{" "}
                      {dict.setup.domainsUnit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {totalSelectedSkills > 0 ? (
                      <button
                        type="button"
                        onClick={handleClearAllClick}
                        className="cursor-pointer rounded-lg border border-border-subtle bg-surface-alt px-2.5 py-1 text-[11px] font-semibold text-muted hover:text-danger-text"
                      >
                        {sDict.clearAll}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setConfirmClearAll(false);
                      }}
                      className="cursor-pointer rounded-lg border border-border-subtle bg-surface-alt p-1 text-muted hover:text-foreground"
                      aria-label={dict.common.close}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {confirmClearAll ? (
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-warn-bg/50 px-4 py-2 text-xs">
                    <span className="font-semibold text-warn-text">
                      {sDict.clearAllConfirm}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="cursor-pointer rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground"
                      >
                        {sDict.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraft({});
                          setConfirmClearAll(false);
                        }}
                        className="cursor-pointer rounded-lg bg-danger-text px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        {sDict.confirmYes}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
                  {totalSelectedSkills === 0 ? (
                    <div className="rounded-xl border border-dashed border-border-subtle p-6 text-center text-xs text-muted sm:col-span-2">
                      {sDict.emptySelected}
                    </div>
                  ) : (
                    Array.from(groupedSelection.entries()).map(
                      ([domId, slugs]) => {
                        const d = domainById.get(domId);
                        if (!d) return null;
                        return (
                          <div
                            key={domId}
                            className="space-y-2 rounded-xl border border-border-subtle bg-canvas p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDomainId(d.id);
                                  setOpenCategories(
                                    (prev) => new Set([...prev, d.categorySlug]),
                                  );
                                  setActiveSpec("all");
                                  setDrawerOpen(false);
                                  setMobileTab("skills");
                                }}
                                className="flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-foreground hover:text-brand"
                              >
                                <span>{d.name[locale]}</span>
                                <span className="rounded-full bg-brand-soft px-1.5 py-0.2 text-[10px] text-brand-soft-foreground">
                                  {formatLocalizedNumber(slugs.length, locale)}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => removeDomainFromDraft(domId)}
                                className="cursor-pointer text-[11px] text-muted hover:text-danger-text"
                              >
                                {dict.setup.removeDomain}
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {slugs.map((slug) => {
                                const sk = catalog.skillsBySlug[slug];
                                if (!sk) return null;
                                return (
                                  <span
                                    key={slug}
                                    className="inline-flex items-center gap-1 rounded-lg border border-brand/35 bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-soft-foreground"
                                  >
                                    <span>{sk.name}</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleSkill(slug, domId)}
                                      aria-label={`${dict.setup.removeDomain} ${sk.name}`}
                                      className="cursor-pointer font-bold hover:text-danger-text"
                                    >
                                      ×
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        );
                      },
                    )
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* 3. STICKY FOOTER ACTION BAR */}
        <footer className="shrink-0 border-t border-border-subtle bg-surface-alt px-4 py-3 sm:px-5">
          {validationError ? (
            <div
              role="alert"
              className="mb-2.5 rounded-xl border border-warn-text/40 bg-warn-bg/50 px-3 py-2 text-xs font-semibold text-warn-text"
            >
              {validationError}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen((prev) => !prev);
                setConfirmClearAll(false);
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-brand/40 bg-brand-soft px-3 py-2 text-xs font-bold text-brand-soft-foreground transition-colors hover:bg-brand-soft/80"
            >
              <span>
                {sDict.selectedTrigger} (
                {formatLocalizedNumber(totalSelectedSkills, locale)}{" "}
                {dict.setup.skillsUnit} ·{" "}
                {formatLocalizedNumber(totalSelectedDomains, locale)}{" "}
                {dict.setup.domainsUnit})
              </span>
              {drawerOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>

            <div className="ms-auto flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>
                {sDict.cancel}
              </Button>
              <Button size="sm" onClick={handleConfirmClick}>
                {sDict.confirmAndContinue}
              </Button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
