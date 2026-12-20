# Deployment plan

## Recommendation: Cloudflare Pages

The current version is static. Store progress in the browser, not in an API. No account, managed database or compute service is required. The free Pages plan currently supports up to 500 builds per month (check the latest limits before launch). Vercel is an equivalent static deployment alternative.

| Setting | Cloudflare Pages | Vercel |
|---|---|---|
| Git repository | akinsteph/faultline | akinsteph/faultline |
| Production branch | main | main |
| Project root | repository root | repository root |
| Framework | Vite (or None) | Vite |
| Build command | npm run build | npm run build |
| Output directory | dist | dist |
| Node.js | 22 LTS | 22.x |
| Variables | NODE_VERSION=22 | None required |

Cloudflare setup:
1. In Workers & Pages, create an application and select Pages > Import an existing Git repository.
2. Authorize only the Faultline repository.
3. Select main, npm run build and dist; set NODE_VERSION=22.
4. Deploy, open the assigned pages.dev URL, and complete the smoke tests below.
5. Add a custom domain if desired. Configure production only after CI succeeds; keep pull request previews for review.

Vercel setup: import the GitHub repo into Vercel, choose Vite, confirm the settings above and deploy. Use the preview URL before adding a domain. vercel.json includes build/output settings and response headers; Cloudflare uses public/_headers.

## Release verification

- npm ci, npm run validate, npm test, npm run build and npm audit --audit-level=high.
- Test the first mission from Learn through Defend, including one failure and one retry.
- Test one book-based architecture lab, 3D/text toggle, chart controls and mobile.
- Validate export/import of v3 progress and local CLI report import.
- Confirm content security policy permits local assets and blob workers but no external connections.
- Confirm the deployed URL returns the current version, with no console errors.
- Roll back to the last verified deployment if a regression appears.

## Later phases

1. Community pilot: triage content corrections/accessibility issues, curate good first issues.
2. Add richer, original fault simulations and independent code review checklists.
3. Only if multi-device sync is requested: design an opt-in account and progress API. Cloudflare Workers + D1 or a managed database are options. Do not send drafts without explicit consent.
4. A hosted multi-language execution service requires separately isolated workers, resource quotas, network isolation, abuse controls and security review. Never run public learner code inside the web server.

Official docs:
- https://developers.cloudflare.com/pages/get-started/git-integration/
- https://developers.cloudflare.com/pages/configuration/build-configuration/
- https://developers.cloudflare.com/pages/platform/limits/
- https://vercel.com/docs/frameworks/frontend/vite

This is a deployment-ready plan, not a claim that a live deployment already exists.
