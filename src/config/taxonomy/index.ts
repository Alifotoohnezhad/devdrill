import { TAXONOMY_CATEGORIES, type TaxonomyCategorySeed } from "@/config/taxonomy/categories";
import { TAXONOMY_DOMAINS, type TaxonomyDomainSeed } from "@/config/taxonomy/domains";
import { PROGRAMMING_LANGUAGES, type ProgrammingLanguageSeed } from "@/config/taxonomy/languages";
import { TAXONOMY_TECHNOLOGIES } from "@/config/taxonomy/technologies";
import { INTERVIEW_SKILLS, INTERVIEW_TOPICS } from "@/config/taxonomy/topics";
import type { DomainId, Locale, TechnologyCategoryType, TechnologyLifecycle } from "@/types";

export {
  TAXONOMY_CATEGORIES,
  TAXONOMY_DOMAINS,
  PROGRAMMING_LANGUAGES,
  TAXONOMY_TECHNOLOGIES,
  INTERVIEW_SKILLS,
  INTERVIEW_TOPICS,
};

export interface TaxonomySkillItem {
  slug: string;
  name: string;
  category: TechnologyCategoryType;
  groupSlug: string;
  groupNameEn: string;
  groupNameFa: string;
  aliases: string[];
  relatedSlugs: string[];
  lifecycle: TechnologyLifecycle;
  replacementSlug: string | null;
  primaryDomainId: DomainId;
  domainIds: DomainId[];
  specializationByDomain: Partial<Record<DomainId, string>>;
}

export interface TaxonomyDomainView {
  id: DomainId;
  code: string;
  categorySlug: string;
  isFeatured: boolean;
  name: Record<Locale, string>;
  shortName: Record<Locale, string>;
  description: Record<Locale, string>;
  aliases: string[];
  defaultStacks: string[];
  interviewerPersona: Record<Locale, string>;
  evaluationFocus: Record<Locale, string[]>;
  specializations: Array<{
    slug: string;
    name: Record<Locale, string>;
    description: Record<Locale, string>;
  }>;
  languages: string[];
  groups: Array<{
    groupSlug: string;
    name: Record<Locale, string>;
    specializationSlug: string | null;
    items: TaxonomySkillItem[];
  }>;
}

export interface TaxonomyCatalogPayload {
  categories: readonly TaxonomyCategorySeed[];
  domains: TaxonomyDomainView[];
  skillsBySlug: Record<string, TaxonomySkillItem>;
  totalCounts: {
    categories: number;
    domains: number;
    languages: number;
    technologies: number;
  };
}

let cachedCatalog: TaxonomyCatalogPayload | null = null;

function buildCanonicalSkills(): Map<string, TaxonomySkillItem> {
  const map = new Map<string, TaxonomySkillItem>();
  for (const tech of TAXONOMY_TECHNOLOGIES) {
    const primary = tech.domains.find((l) => l.isPrimary) ?? tech.domains[0];
    const specMap: Partial<Record<DomainId, string>> = {};
    for (const dLink of tech.domains) {
      if (dLink.specializationSlug) {
        specMap[dLink.domainId] = dLink.specializationSlug;
      }
    }
    map.set(tech.slug, {
      slug: tech.slug,
      name: tech.name,
      category: tech.category,
      groupSlug: tech.groupSlug,
      groupNameEn: tech.groupNameEn,
      groupNameFa: tech.groupNameFa,
      aliases: tech.aliases,
      relatedSlugs: tech.relatedSlugs ?? [],
      lifecycle: tech.lifecycle ?? "ACTIVE",
      replacementSlug: tech.replacementSlug ?? null,
      primaryDomainId: primary ? primary.domainId : "fullstack",
      domainIds: tech.domains.map((l) => l.domainId),
      specializationByDomain: specMap,
    });
  }
  return map;
}

export function getTaxonomyCatalog(): TaxonomyCatalogPayload {
  if (cachedCatalog) return cachedCatalog;

  const skillMap = buildCanonicalSkills();
  const skillsBySlug: Record<string, TaxonomySkillItem> = {};
  for (const [slug, item] of skillMap.entries()) {
    skillsBySlug[slug] = item;
  }

  const domains: TaxonomyDomainView[] = TAXONOMY_DOMAINS.map((d: TaxonomyDomainSeed) => {
    const groupMap = new Map<
      string,
      {
        groupSlug: string;
        name: Record<Locale, string>;
        specializationSlug: string | null;
        items: TaxonomySkillItem[];
      }
    >();

    for (const tech of TAXONOMY_TECHNOLOGIES) {
      const linkForDomain = tech.domains.find((l) => l.domainId === d.id);
      if (!linkForDomain) continue;
      const skill = skillMap.get(tech.slug);
      if (!skill) continue;

      const existing = groupMap.get(tech.groupSlug);
      if (existing) {
        existing.items.push(skill);
      } else {
        groupMap.set(tech.groupSlug, {
          groupSlug: tech.groupSlug,
          name: { en: tech.groupNameEn, fa: tech.groupNameFa },
          specializationSlug: linkForDomain.specializationSlug ?? null,
          items: [skill],
        });
      }
    }

    const languages = PROGRAMMING_LANGUAGES.filter((l: ProgrammingLanguageSeed) =>
      l.domains.includes(d.id),
    ).map((l) => l.name);

    return {
      id: d.id,
      code: d.code,
      categorySlug: d.categorySlug,
      isFeatured: d.isFeatured,
      name: d.name,
      shortName: d.shortName,
      description: d.description,
      aliases: d.aliases,
      defaultStacks: d.defaultStacks,
      interviewerPersona: d.interviewerPersona,
      evaluationFocus: d.evaluationFocus,
      specializations: d.specializations.map((sp) => ({
        slug: sp.slug,
        name: { en: sp.nameEn, fa: sp.nameFa },
        description: { en: sp.descriptionEn, fa: sp.descriptionFa },
      })),
      languages,
      groups: [...groupMap.values()],
    };
  });

  cachedCatalog = {
    categories: TAXONOMY_CATEGORIES,
    domains,
    skillsBySlug,
    totalCounts: {
      categories: TAXONOMY_CATEGORIES.length,
      domains: TAXONOMY_DOMAINS.length,
      languages: PROGRAMMING_LANGUAGES.length,
      technologies: TAXONOMY_TECHNOLOGIES.length,
    },
  };
  return cachedCatalog;
}

export function searchTaxonomyCatalog(rawQuery: string): Array<{
  skill: TaxonomySkillItem;
  primaryDomain: TaxonomyDomainView;
}> {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const catalog = getTaxonomyCatalog();
  const domainById = new Map(catalog.domains.map((d) => [d.id, d]));
  const results: Array<{
    skill: TaxonomySkillItem;
    primaryDomain: TaxonomyDomainView;
    rank: number;
  }> = [];

  for (const skill of Object.values(catalog.skillsBySlug)) {
    const dom = domainById.get(skill.primaryDomainId);
    if (!dom) continue;

    const nameLower = skill.name.toLowerCase();
    const aliasExact = skill.aliases.some((a) => a.toLowerCase() === q);
    const aliasMatch = skill.aliases.some((a) => a.toLowerCase().includes(q));
    const domainMatch =
      dom.name.en.toLowerCase().includes(q) ||
      dom.name.fa.toLowerCase().includes(q) ||
      dom.aliases.some((a) => a.toLowerCase().includes(q));
    const groupMatch =
      skill.groupNameEn.toLowerCase().includes(q) ||
      skill.groupNameFa.toLowerCase().includes(q);

    let rank = 0;
    if (nameLower === q || aliasExact) rank = 100;
    else if (nameLower.startsWith(q)) rank = 80;
    else if (nameLower.includes(q)) rank = 65;
    else if (aliasMatch) rank = 55;
    else if (domainMatch || groupMatch) rank = 30;

    if (rank > 0) {
      // Slightly demote deprecated/legacy unless explicitly matched by name/alias
      if (skill.lifecycle === "DEPRECATED" && rank < 80) rank -= 20;
      if (skill.lifecycle === "LEGACY" && rank < 80) rank -= 10;
      results.push({ skill, primaryDomain: dom, rank });
    }
  }

  return results
    .sort((a, b) => b.rank - a.rank || a.skill.name.localeCompare(b.skill.name))
    .map(({ skill, primaryDomain }) => ({ skill, primaryDomain }));
}

export function computeMultiDomainWeights(
  selectedSkillsByDomain: Record<string, string[]>,
  questionCount: number,
): Array<{
  domainId: DomainId;
  skills: string[];
  weightPercent: number;
  allocatedQuestions: number;
}> {
  const entries = Object.entries(selectedSkillsByDomain).filter(
    ([, skills]) => Array.isArray(skills) && skills.length > 0,
  );
  const totalSkills = entries.reduce((sum, [, s]) => sum + s.length, 0);
  if (totalSkills === 0) return [];

  const raw = entries.map(([domainId, skills]) => {
    const exactShare = (skills.length / totalSkills) * questionCount;
    return {
      domainId: domainId as DomainId,
      skills,
      weightPercent: Math.round((skills.length / totalSkills) * 100),
      floor: Math.floor(exactShare),
      remainder: exactShare - Math.floor(exactShare),
    };
  });

  // Ensure every domain gets at least 1 question if questionCount >= domainCount
  const allocated = raw.map((r) => ({
    ...r,
    count: questionCount >= raw.length ? Math.max(1, r.floor) : r.floor,
  }));

  let diff = questionCount - allocated.reduce((s, r) => s + r.count, 0);
  if (diff > 0) {
    const sorted = [...allocated].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < diff; i++) {
      sorted[i % sorted.length].count += 1;
    }
  } else if (diff < 0) {
    const sorted = [...allocated].sort((a, b) => a.remainder - b.remainder);
    let safety = 0;
    while (diff < 0 && safety < 50) {
      const target = sorted[safety % sorted.length];
      if (target.count > 1) {
        target.count -= 1;
        diff += 1;
      }
      safety++;
    }
  }

  return allocated.map((r) => ({
    domainId: r.domainId,
    skills: r.skills,
    weightPercent: r.weightPercent,
    allocatedQuestions: r.count,
  }));
}
