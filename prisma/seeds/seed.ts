import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { TAXONOMY_CATEGORIES } from "../../src/config/taxonomy/categories";
import { TAXONOMY_DOMAINS } from "../../src/config/taxonomy/domains";
import { PROGRAMMING_LANGUAGES } from "../../src/config/taxonomy/languages";
import { TAXONOMY_TECHNOLOGIES } from "../../src/config/taxonomy/technologies";
import {
  INTERVIEW_SKILLS,
  INTERVIEW_TOPICS,
} from "../../src/config/taxonomy/topics";

async function seedTaxonomy() {
  const connectionString =
    process.env.DIRECT_URL || process.env.DATABASE_URL || "";
  if (!connectionString) {
    throw new Error("DATABASE_URL or DIRECT_URL must be configured to run seed.");
  }

  const isLocalDb =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1") ||
    connectionString.includes("::1");

  let poolConnectionString = connectionString;
  if (!isLocalDb) {
    try {
      const parsed = new URL(connectionString);
      parsed.searchParams.delete("sslmode");
      parsed.searchParams.delete("uselibpqcompat");
      poolConnectionString = parsed.toString();
    } catch {
      poolConnectionString = connectionString;
    }
  }

  const pool = new Pool({
    connectionString: poolConnectionString,
    connectionTimeoutMillis: 15_000,
    ...(isLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  // Fail fast with a readable error before Prisma error formatting (avoids jiti path.sep crash)
  try {
    const check = await pool.query(
      `SELECT to_regclass('public."DomainCategory"') AS tbl`,
    );
    if (!check.rows[0]?.tbl) {
      throw new Error(
        'Table "DomainCategory" does not exist yet. Run `npx prisma migrate deploy` first with the same DIRECT_URL.',
      );
    }
  } catch (err) {
    await pool.end().catch(() => undefined);
    throw err;
  }

  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    // 1. Seed Domain Categories (idempotent upsert)
    const categoryIdBySlug = new Map<string, string>();
    for (const cat of TAXONOMY_CATEGORIES) {
      const row = await prisma.domainCategory.upsert({
        where: { slug: cat.slug },
        create: {
          slug: cat.slug,
          nameEn: cat.nameEn,
          nameFa: cat.nameFa,
          descriptionEn: cat.descriptionEn,
          descriptionFa: cat.descriptionFa,
          orderIndex: cat.orderIndex,
        },
        update: {
          nameEn: cat.nameEn,
          nameFa: cat.nameFa,
          descriptionEn: cat.descriptionEn,
          descriptionFa: cat.descriptionFa,
          orderIndex: cat.orderIndex,
        },
      });
      categoryIdBySlug.set(cat.slug, row.id);
    }

    // 2. Seed all 25 Engineering Domains + Specializations
    const domainIdBySlug = new Map<string, string>();
    const specIdByKey = new Map<string, string>();

    for (const dom of TAXONOMY_DOMAINS) {
      const categoryId = categoryIdBySlug.get(dom.categorySlug);
      if (!categoryId) {
        throw new Error(`Missing category ${dom.categorySlug} for domain ${dom.id}`);
      }
      const row = await prisma.domain.upsert({
        where: { slug: dom.id },
        create: {
          slug: dom.id,
          code: dom.code,
          categoryId,
          nameEn: dom.name.en,
          nameFa: dom.name.fa,
          shortNameEn: dom.shortName.en,
          shortNameFa: dom.shortName.fa,
          descriptionEn: dom.description.en,
          descriptionFa: dom.description.fa,
          interviewerPersonaEn: dom.interviewerPersona.en,
          interviewerPersonaFa: dom.interviewerPersona.fa,
          evaluationFocusEn: dom.evaluationFocus.en,
          evaluationFocusFa: dom.evaluationFocus.fa,
          aliases: dom.aliases,
          rubric: dom.rubric as unknown as object,
          isFeatured: dom.isFeatured,
          orderIndex: dom.orderIndex,
        },
        update: {
          code: dom.code,
          categoryId,
          nameEn: dom.name.en,
          nameFa: dom.name.fa,
          shortNameEn: dom.shortName.en,
          shortNameFa: dom.shortName.fa,
          descriptionEn: dom.description.en,
          descriptionFa: dom.description.fa,
          interviewerPersonaEn: dom.interviewerPersona.en,
          interviewerPersonaFa: dom.interviewerPersona.fa,
          evaluationFocusEn: dom.evaluationFocus.en,
          evaluationFocusFa: dom.evaluationFocus.fa,
          aliases: dom.aliases,
          rubric: dom.rubric as unknown as object,
          isFeatured: dom.isFeatured,
          orderIndex: dom.orderIndex,
        },
      });
      domainIdBySlug.set(dom.id, row.id);

      for (let i = 0; i < dom.specializations.length; i++) {
        const sp = dom.specializations[i];
        const spRow = await prisma.specialization.upsert({
          where: { domainId_slug: { domainId: row.id, slug: sp.slug } },
          create: {
            domainId: row.id,
            slug: sp.slug,
            nameEn: sp.nameEn,
            nameFa: sp.nameFa,
            descriptionEn: sp.descriptionEn,
            descriptionFa: sp.descriptionFa,
            orderIndex: i + 1,
          },
          update: {
            nameEn: sp.nameEn,
            nameFa: sp.nameFa,
            descriptionEn: sp.descriptionEn,
            descriptionFa: sp.descriptionFa,
            orderIndex: i + 1,
          },
        });
        specIdByKey.set(`${dom.id}:${sp.slug}`, spRow.id);
      }
    }

    // 3. Seed 72 Programming Languages + DomainLanguage links
    for (let idx = 0; idx < PROGRAMMING_LANGUAGES.length; idx++) {
      const lang = PROGRAMMING_LANGUAGES[idx];
      const row = await prisma.programmingLanguage.upsert({
        where: { slug: lang.slug },
        create: {
          slug: lang.slug,
          name: lang.name,
          family: lang.family,
          typingSystem: lang.typingSystem,
          executionModel: lang.executionModel,
          aliases: lang.aliases,
          lifecycle: lang.lifecycle,
          orderIndex: idx + 1,
        },
        update: {
          name: lang.name,
          family: lang.family,
          typingSystem: lang.typingSystem,
          executionModel: lang.executionModel,
          aliases: lang.aliases,
          lifecycle: lang.lifecycle,
          orderIndex: idx + 1,
        },
      });

      for (let dIdx = 0; dIdx < lang.domains.length; dIdx++) {
        const domId = domainIdBySlug.get(lang.domains[dIdx]);
        if (!domId) continue;
        await prisma.domainLanguage.upsert({
          where: { domainId_languageId: { domainId: domId, languageId: row.id } },
          create: {
            domainId: domId,
            languageId: row.id,
            isPrimary: dIdx === 0,
            orderIndex: idx + 1,
          },
          update: {
            isPrimary: dIdx === 0,
            orderIndex: idx + 1,
          },
        });
      }
    }

    // 4. Seed Canonical Technologies + DomainTechnology links
    const techIdBySlug = new Map<string, string>();
    for (let idx = 0; idx < TAXONOMY_TECHNOLOGIES.length; idx++) {
      const tech = TAXONOMY_TECHNOLOGIES[idx];
      const row = await prisma.technology.upsert({
        where: { slug: tech.slug },
        create: {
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
        },
        update: {
          name: tech.name,
          category: tech.category,
          groupSlug: tech.groupSlug,
          groupNameEn: tech.groupNameEn,
          groupNameFa: tech.groupNameFa,
          aliases: tech.aliases,
          relatedSlugs: tech.relatedSlugs ?? [],
          lifecycle: tech.lifecycle ?? "ACTIVE",
          replacementSlug: tech.replacementSlug ?? null,
        },
      });
      techIdBySlug.set(tech.slug, row.id);

      for (const link of tech.domains) {
        const domId = domainIdBySlug.get(link.domainId);
        if (!domId) continue;
        await prisma.domainTechnology.upsert({
          where: {
            domainId_technologyId: { domainId: domId, technologyId: row.id },
          },
          create: {
            domainId: domId,
            technologyId: row.id,
            specializationSlug: link.specializationSlug ?? null,
            isPrimary: Boolean(link.isPrimary),
            isDefault: Boolean(link.isDefault),
            orderIndex: idx + 1,
          },
          update: {
            specializationSlug: link.specializationSlug ?? null,
            isPrimary: Boolean(link.isPrimary),
            isDefault: Boolean(link.isDefault),
            orderIndex: idx + 1,
          },
        });
      }
    }

    // 5. Seed Interview Skills + Interview Topics
    const skillIdBySlug = new Map<string, string>();
    for (const sk of INTERVIEW_SKILLS) {
      const row = await prisma.interviewSkill.upsert({
        where: { slug: sk.slug },
        create: {
          slug: sk.slug,
          nameEn: sk.nameEn,
          nameFa: sk.nameFa,
          category: sk.category,
        },
        update: {
          nameEn: sk.nameEn,
          nameFa: sk.nameFa,
          category: sk.category,
        },
      });
      skillIdBySlug.set(sk.slug, row.id);
    }

    for (const topic of INTERVIEW_TOPICS) {
      const domId = domainIdBySlug.get(topic.domainId);
      if (!domId) continue;
      const specId = topic.specializationSlug
        ? (specIdByKey.get(`${topic.domainId}:${topic.specializationSlug}`) ?? null)
        : null;

      const row = await prisma.interviewTopic.upsert({
        where: { domainId_slug: { domainId: domId, slug: topic.slug } },
        create: {
          domainId: domId,
          specializationId: specId,
          slug: topic.slug,
          nameEn: topic.nameEn,
          nameFa: topic.nameFa,
          difficultyMin: topic.difficultyMin,
          difficultyMax: topic.difficultyMax,
        },
        update: {
          specializationId: specId,
          nameEn: topic.nameEn,
          nameFa: topic.nameFa,
          difficultyMin: topic.difficultyMin,
          difficultyMax: topic.difficultyMax,
        },
      });

      for (const tSlug of topic.techSlugs) {
        const techId = techIdBySlug.get(tSlug);
        if (!techId) continue;
        await prisma.topicTechnology.upsert({
          where: { topicId_technologyId: { topicId: row.id, technologyId: techId } },
          create: { topicId: row.id, technologyId: techId },
          update: {},
        });
      }

      for (const sSlug of topic.skillSlugs) {
        const skillId = skillIdBySlug.get(sSlug);
        if (!skillId) continue;
        await prisma.topicSkill.upsert({
          where: { topicId_skillId: { topicId: row.id, skillId } },
          create: { topicId: row.id, skillId },
          update: {},
        });
      }
    }

    const counts = {
      categories: await prisma.domainCategory.count(),
      domains: await prisma.domain.count(),
      specializations: await prisma.specialization.count(),
      programmingLanguages: await prisma.programmingLanguage.count(),
      technologies: await prisma.technology.count(),
      domainTechnologies: await prisma.domainTechnology.count(),
      domainLanguages: await prisma.domainLanguage.count(),
      interviewTopics: await prisma.interviewTopic.count(),
      interviewSkills: await prisma.interviewSkill.count(),
    };

    console.log("DevDrill Taxonomy Seed Complete:", JSON.stringify(counts, null, 2));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

seedTaxonomy().catch((err) => {
  console.error("Taxonomy seed failed:", err);
  process.exit(1);
});
