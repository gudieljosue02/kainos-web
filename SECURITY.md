# Security Policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through
[GitHub private vulnerability reporting](https://github.com/gudieljosue02/kainos-web/security/advisories/new).
We aim to acknowledge reports within 72 hours.

## Supported versions

Only the current `main` branch, which is what production deploys, receives security fixes.

## Practices in this repository

- Production dependencies are audited on every pull request, on every push to `main`, and weekly
  (`.github/workflows/security.yml`). Dependabot opens update pull requests weekly.
- The site ships strict HTTP security headers, including a Content Security Policy
  (`site/next.config.ts`).
- Secrets never belong in the repository. Local agent and editor settings
  (`.claude/settings.local.json`, `.env*`, `.vercel`) are ignored by git.
