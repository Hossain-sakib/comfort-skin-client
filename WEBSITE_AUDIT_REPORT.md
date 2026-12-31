# Comfort Skin website audit

## Scope and baseline

Comfort Skin uses React, TypeScript, Vite, and Tailwind for the storefront and dashboard. The same-origin Node.js 24 and Express backend uses SQLite, authenticated staff and customer routes, and persistent uploads. The audit started from client `0d181d8` and server `694d21e` on `codex/boxer-catalog`. Both builds and lint commands were available. The catalog supports a fixed three-piece Boxer offer at ৳499 and shared colour photos across sizes.

The audit covered the available source and configuration, the existing backend acceptance and integration suites, and browser tests against a local copy with isolated fixture data. The fixture exercised catalog and order behaviour without accessing production customer records, submitting live orders, or invoking provider APIs.

## Findings and fixes

Five actionable issues were identified and fixed in this pass. No critical or high-severity issue was confirmed within the tested scope.

| Severity | Finding and location | Root cause and implemented fix | Verification and status |
|---|---|---|---|
| Medium | Mobile homepage layout instability in client `src/features/storefront/HomePage.tsx` | The short loading state let lower sections render in the viewport and move when the catalog appeared. The catalog now reserves the initial viewport while loading. | Measured using Chromium's layout-shift observer. Results below. |
| Medium | Variant admin list read amplification in server `src/backoffice/backoffice.ts` and `src/catalog/variant-photo.ts` | Serializing each SKU performed a swatch query and reread the full product gallery. The list query now joins swatches and indexes the gallery once per product per request. The single-record response and shared colour-photo update remain supported. | Backend suite and browser upload, shared-size, and gallery checks passed. |
| Medium | Raw unexpected API errors in server `src/app.ts` | Printing full error objects could include request or provider data. The fallback now logs safe request metadata and returns the existing generic error response. Validation and expected HTTP errors retain their existing messages. | Source review and backend suite passed. Production log access was outside scope. |
| Medium | Brand collection lost its selection on the Boxer page in client `src/features/catalog/Catalog.tsx` and `ProductGrid.tsx` | Product links carried the shared slug alone. Links now carry the valid collection brand and show matching artwork when available. The product detail selects only brands present on that product. | Browser test selected Tommy Hilfiger from its collection and quoted ৳499. |
| Low | Hashed assets revalidated on each visit in server `src/catalog/storefront.ts` | Static assets shared the default caching policy. Production Vite-style hashed assets now receive one-year immutable caching. HTML and stable filenames retain their existing revalidation behaviour. | Hosting test checks hashed and stable filenames plus HTML headers. |

No database schema or dependency changes were needed. SQLite fixture integrity check returned `ok` with zero foreign-key violations. Lint, TypeScript checks and both production builds passed.

## Verification matrix

| Area | Status and evidence |
|---|---|
| Storefront and admin responsiveness | Local Chromium sweep of 21 storefront routes and 31 dashboard screens at 320, 375, 390, 425, 768, 1024, 1280, 1440, 1920 and 2560 px. It checks rendered headings, page errors and document overflow. This is a route-level sweep with focused interaction coverage. |
| Checkout, stock, account and administrative flows | 16 of 16 backend tests passed. Acceptance coverage includes guest order placement, server-side pricing, duplicate requests, stock movement, returns, wholesale, discounts and staff permissions. Browser flow confirms the selected SKU price before checkout submission. |
| Product and media editing | Local browser upload on the Boxer editor updated the shared colour photo across sizes and the public gallery. |
| SEO and hosting | Automated hosting tests cover plain and canonical URLs, private pages, robots, sitemaps, product structured data, SPA routing, 404s and cache headers. Search-engine indexing itself was outside scope. |
| Security | Defensive code and configuration review plus existing local authorization and session tests. Both production dependency audits reported zero known advisories at audit time. The code review and test suite do not establish vulnerability-free operation. |
| Accessibility | Partial. Checked accessible names and semantic routes in browser flows plus existing focus and reduced-motion handling. WCAG conformance, assistive-technology sessions and comprehensive contrast testing remain open. |
| Cross-browser and devices | Chromium desktop and emulated widths verified. Firefox, Safari, physical iOS and Android remain untested. |
| Integrations | Provider settings and encrypted credential storage have backend coverage. Live gateway transactions, webhooks, courier bookings, SMTP delivery and analytics events remain unverified. Payment and courier credential storage does not activate an adapter. |

## Performance measurements

Single local Chromium mobile home navigations at 390 × 850 with reduced motion and test fixtures. LCP and accumulated startup layout shift were measured with the browser Performance Observer. These are lab observations. The calculation is the sum of non-input shifts recorded during startup and is not a field percentile.

| Metric | Before | After |
|---|---:|---:|
| LCP | 1,096 ms | 688 ms |
| Accumulated startup layout shift | 0.362 | 0.000096 |

INP and field Core Web Vitals were not measured. Cache behaviour is proven by response-header tests. Database read reduction is inferred from the implemented query structure. No production timing or capacity improvement is claimed.

## Release and remaining checks

The reviewed release is ready for staging verification. Production deployment and production data changes were excluded. For a deployment, retain the SQLite database, media uploads and existing credential encryption key in a secure backup. Validate the app restart, deployed asset, product quote, staff sign-in and a read-only order lookup after staging. Use sandbox credentials for additional provider acceptance before enabling any live integration. Physical Safari checks, assisted-technology checks, production monitoring and a restore drill remain follow-up work.
