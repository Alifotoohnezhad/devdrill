import {
  TAXONOMY_DOMAINS,
  TAXONOMY_TECHNOLOGIES,
} from "@/config/taxonomy";
import type { DomainId, DomainRubricConfig, EngineeringDomain } from "@/types";

export const ENGINEERING_DOMAINS: EngineeringDomain[] = TAXONOMY_DOMAINS.map(
  (domain) => {
    const linkedTechNames = TAXONOMY_TECHNOLOGIES.filter((t) =>
      t.domains.some((l) => l.domainId === domain.id),
    ).map((t) => t.name);

    const stacks = Array.from(
      new Set([...domain.defaultStacks, ...linkedTechNames]),
    );

    return {
      id: domain.id,
      code: domain.code,
      categorySlug: domain.categorySlug,
      isFeatured: domain.isFeatured,
      name: domain.name,
      shortName: domain.shortName,
      description: domain.description,
      stacks,
      defaultStacks: domain.defaultStacks,
      aliases: domain.aliases,
      interviewerPersona: domain.interviewerPersona,
      evaluationFocus: domain.evaluationFocus,
      rubric: domain.rubric,
    };
  },
);

export const FEATURED_LANDING_DOMAINS: EngineeringDomain[] =
  ENGINEERING_DOMAINS.filter((d) => d.isFeatured);

const DOMAIN_ID_SET = new Set<string>(ENGINEERING_DOMAINS.map((d) => d.id));

export function isDomainId(value: string): value is DomainId {
  return DOMAIN_ID_SET.has(value);
}

export function getDomainById(id: string): EngineeringDomain {
  return (
    ENGINEERING_DOMAINS.find((domain) => domain.id === id) ??
    ENGINEERING_DOMAINS.find((domain) => domain.id === "fullstack") ??
    ENGINEERING_DOMAINS[0]
  );
}

export function getDomainRubric(id: string): DomainRubricConfig {
  return getDomainById(id).rubric;
}
