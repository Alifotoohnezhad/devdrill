# Contributing to DevDrill

Thank you for your interest in improving **DevDrill**!

## Workflow

1. Fork the repository and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Keep pull requests focused on a single feature or bug fix.
3. Follow TypeScript strict mode and ensure zero lint/build errors before opening a PR:
   ```bash
   npm run lint
   npm run build
   ```

## Branch Naming Convention

- `feat/<short-description>` — New product features
- `fix/<short-description>` — Bug fixes
- `refactor/<short-description>` — Code structure improvements
- `docs/<short-description>` — Documentation updates

## Commit Message Style (Conventional Commits)

Use clear, concise commit messages:
- `feat(setup): add dynamic tech stack selector for 9 domains`
- `feat(report): add Junior/Mid/Senior level assessment card`
- `fix(rtl): preserve LTR alignment for code snippets in Persian mode`
- `docs(readme): add PostgreSQL + Prisma setup instructions`
