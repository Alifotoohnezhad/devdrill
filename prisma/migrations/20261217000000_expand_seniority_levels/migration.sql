-- Non-destructive expansion of SeniorityLevel enum (PART 29: 8 engineering levels)
ALTER TYPE "SeniorityLevel" ADD VALUE IF NOT EXISTS 'INTERN';
ALTER TYPE "SeniorityLevel" ADD VALUE IF NOT EXISTS 'LEAD';
ALTER TYPE "SeniorityLevel" ADD VALUE IF NOT EXISTS 'PRINCIPAL';
ALTER TYPE "SeniorityLevel" ADD VALUE IF NOT EXISTS 'DISTINGUISHED';
