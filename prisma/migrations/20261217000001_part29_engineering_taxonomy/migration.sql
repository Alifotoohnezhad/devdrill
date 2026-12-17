-- PART 29: Extensible Engineering Domain, Language & Technology Taxonomy (Non-Destructive)

DO $$ BEGIN
  CREATE TYPE "TechnologyCategory" AS ENUM (
    'LANGUAGE',
    'FRAMEWORK',
    'LIBRARY',
    'PLATFORM',
    'DATABASE',
    'TOOL',
    'INFRASTRUCTURE',
    'CONCEPT',
    'STANDARD'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "TechnologyLifecycleStatus" AS ENUM (
    'ACTIVE',
    'EMERGING',
    'LEGACY',
    'DEPRECATED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Extend InterviewSession non-destructively for multi-domain weighted interviews
ALTER TABLE "InterviewSession"
  ADD COLUMN IF NOT EXISTS "secondaryDomains" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "selectedSpecializationSlug" TEXT,
  ADD COLUMN IF NOT EXISTS "selectedLanguages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "selectedSkillsByDomain" JSONB,
  ADD COLUMN IF NOT EXISTS "domainWeights" JSONB;

-- Extend EvaluationReport non-destructively for per-domain scores
ALTER TABLE "EvaluationReport"
  ADD COLUMN IF NOT EXISTS "domainScores" JSONB;

-- Taxonomy Tables
CREATE TABLE IF NOT EXISTS "DomainCategory" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameFa" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL DEFAULT '',
  "descriptionFa" TEXT NOT NULL DEFAULT '',
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DomainCategory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DomainCategory_slug_key" ON "DomainCategory"("slug");
CREATE INDEX IF NOT EXISTS "DomainCategory_orderIndex_idx" ON "DomainCategory"("orderIndex");

CREATE TABLE IF NOT EXISTS "Domain" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameFa" TEXT NOT NULL,
  "shortNameEn" TEXT NOT NULL,
  "shortNameFa" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL,
  "descriptionFa" TEXT NOT NULL,
  "interviewerPersonaEn" TEXT NOT NULL,
  "interviewerPersonaFa" TEXT NOT NULL,
  "evaluationFocusEn" TEXT[] NOT NULL,
  "evaluationFocusFa" TEXT[] NOT NULL,
  "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "rubric" JSONB NOT NULL,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Domain_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Domain_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "DomainCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Domain_slug_key" ON "Domain"("slug");
CREATE INDEX IF NOT EXISTS "Domain_categoryId_orderIndex_idx" ON "Domain"("categoryId", "orderIndex");
CREATE INDEX IF NOT EXISTS "Domain_isFeatured_orderIndex_idx" ON "Domain"("isFeatured", "orderIndex");

CREATE TABLE IF NOT EXISTS "Specialization" (
  "id" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameFa" TEXT NOT NULL,
  "descriptionEn" TEXT NOT NULL DEFAULT '',
  "descriptionFa" TEXT NOT NULL DEFAULT '',
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Specialization_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Specialization_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Specialization_domainId_slug_key" ON "Specialization"("domainId", "slug");
CREATE INDEX IF NOT EXISTS "Specialization_domainId_orderIndex_idx" ON "Specialization"("domainId", "orderIndex");

CREATE TABLE IF NOT EXISTS "ProgrammingLanguage" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "family" TEXT NOT NULL,
  "typingSystem" TEXT NOT NULL,
  "executionModel" TEXT NOT NULL,
  "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "lifecycle" "TechnologyLifecycleStatus" NOT NULL DEFAULT 'ACTIVE',
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProgrammingLanguage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ProgrammingLanguage_slug_key" ON "ProgrammingLanguage"("slug");
CREATE INDEX IF NOT EXISTS "ProgrammingLanguage_family_idx" ON "ProgrammingLanguage"("family");
CREATE INDEX IF NOT EXISTS "ProgrammingLanguage_lifecycle_idx" ON "ProgrammingLanguage"("lifecycle");

CREATE TABLE IF NOT EXISTS "Technology" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" "TechnologyCategory" NOT NULL DEFAULT 'FRAMEWORK',
  "groupSlug" TEXT NOT NULL DEFAULT 'core',
  "groupNameEn" TEXT NOT NULL DEFAULT 'Core Technologies',
  "groupNameFa" TEXT NOT NULL DEFAULT 'فناوری‌های اصلی',
  "aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "relatedSlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "lifecycle" "TechnologyLifecycleStatus" NOT NULL DEFAULT 'ACTIVE',
  "replacementSlug" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Technology_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Technology_slug_key" ON "Technology"("slug");
CREATE INDEX IF NOT EXISTS "Technology_category_idx" ON "Technology"("category");
CREATE INDEX IF NOT EXISTS "Technology_lifecycle_idx" ON "Technology"("lifecycle");
CREATE INDEX IF NOT EXISTS "Technology_groupSlug_idx" ON "Technology"("groupSlug");

CREATE TABLE IF NOT EXISTS "DomainTechnology" (
  "id" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "technologyId" TEXT NOT NULL,
  "specializationSlug" TEXT,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "DomainTechnology_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DomainTechnology_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DomainTechnology_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "Technology"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "DomainTechnology_domainId_technologyId_key" ON "DomainTechnology"("domainId", "technologyId");
CREATE INDEX IF NOT EXISTS "DomainTechnology_domainId_orderIndex_idx" ON "DomainTechnology"("domainId", "orderIndex");
CREATE INDEX IF NOT EXISTS "DomainTechnology_technologyId_idx" ON "DomainTechnology"("technologyId");

CREATE TABLE IF NOT EXISTS "DomainLanguage" (
  "id" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "languageId" TEXT NOT NULL,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "orderIndex" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "DomainLanguage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DomainLanguage_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DomainLanguage_languageId_fkey" FOREIGN KEY ("languageId") REFERENCES "ProgrammingLanguage"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "DomainLanguage_domainId_languageId_key" ON "DomainLanguage"("domainId", "languageId");
CREATE INDEX IF NOT EXISTS "DomainLanguage_domainId_orderIndex_idx" ON "DomainLanguage"("domainId", "orderIndex");
CREATE INDEX IF NOT EXISTS "DomainLanguage_languageId_idx" ON "DomainLanguage"("languageId");

CREATE TABLE IF NOT EXISTS "InterviewTopic" (
  "id" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "specializationId" TEXT,
  "slug" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameFa" TEXT NOT NULL,
  "difficultyMin" "SeniorityLevel" NOT NULL DEFAULT 'INTERN',
  "difficultyMax" "SeniorityLevel" NOT NULL DEFAULT 'DISTINGUISHED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InterviewTopic_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InterviewTopic_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "InterviewTopic_specializationId_fkey" FOREIGN KEY ("specializationId") REFERENCES "Specialization"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "InterviewTopic_domainId_slug_key" ON "InterviewTopic"("domainId", "slug");
CREATE INDEX IF NOT EXISTS "InterviewTopic_domainId_idx" ON "InterviewTopic"("domainId");
CREATE INDEX IF NOT EXISTS "InterviewTopic_specializationId_idx" ON "InterviewTopic"("specializationId");

CREATE TABLE IF NOT EXISTS "InterviewSkill" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "nameEn" TEXT NOT NULL,
  "nameFa" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'engineering',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InterviewSkill_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "InterviewSkill_slug_key" ON "InterviewSkill"("slug");

CREATE TABLE IF NOT EXISTS "TopicTechnology" (
  "id" TEXT NOT NULL,
  "topicId" TEXT NOT NULL,
  "technologyId" TEXT NOT NULL,
  CONSTRAINT "TopicTechnology_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TopicTechnology_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "InterviewTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TopicTechnology_technologyId_fkey" FOREIGN KEY ("technologyId") REFERENCES "Technology"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "TopicTechnology_topicId_technologyId_key" ON "TopicTechnology"("topicId", "technologyId");

CREATE TABLE IF NOT EXISTS "TopicSkill" (
  "id" TEXT NOT NULL,
  "topicId" TEXT NOT NULL,
  "skillId" TEXT NOT NULL,
  CONSTRAINT "TopicSkill_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TopicSkill_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "InterviewTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TopicSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "InterviewSkill"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "TopicSkill_topicId_skillId_key" ON "TopicSkill"("topicId", "skillId");
