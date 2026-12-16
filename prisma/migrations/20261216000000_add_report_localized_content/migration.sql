-- Add optional JSONB cache for bilingual localized evaluation reports (EN & FA)
ALTER TABLE "EvaluationReport" ADD COLUMN "localizedContent" JSONB;
