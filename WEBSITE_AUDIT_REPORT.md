# Comfort Skin website audit

## Project and scope

Comfort Skin runs a React, TypeScript, Vite, and Tailwind storefront and staff dashboard. A Node.js 24 and Express API uses SQLite for catalog, users, orders, stock, and configuration. The deployment bundles the compiled client with the API and retains the SQLite database and uploads across releases.

The starting revisions were client `606693a` and server `6a4e9d3` on `codex/boxer-catalog`. The check covered local source and configuration review, a clean build of each repository, API acceptance and integration tests, npm advisory checks, and Chromium against an isolated local catalog. Findings below relate to these revisions and the fixture. The fixture uses test accounts, temporary SQLite storage, and simulated service responses.

## Findings and fixes

Four distinct findings were actionable in this pass. Three were Medium or Low application findings. The fourth was a High development dependency finding based on the underlying advisory severity.

| Severity | Location | Root cause | Resolution and verification | Status |
|---|---|---|---|---|
| High (development) | Both `package-lock.json` files | Locked linting dependencies pulled in affected versions of `js-yaml`, `minimatch`, and `@isaacs/nonrecursive-glob-match`. The affected packages are development dependencies. | Refreshed the affected lockfile entries within existing dependency ranges, including the compatible `brace-expansion` dependency. npm reported zero advisories after the refresh. | Fixed |
| Medium | Client `src/lib/api.ts` | A successful HTTP response with unexpected HTML was accepted as null. A JSON parse failure exposed an unhelpful parser error. | The shared client returns a recoverable message for unexpected content types or unreadable JSON and retains empty 204 handling. Chromium verified both cases and successful recovery through **Try again**. | Fixed |
| Low | Server `src/catalog/catalog.ts` and storefront listing and search consumers | The new product information blocks were included in list requests even when the interface rendered only a product card. | Added an opt-in summary response for homepage, shop, and header-search requests. Existing default responses and direct product responses retain the blocks. API regression coverage compares the two response shapes. | Fixed |
| Low | Server `src/catalog/storefront.ts` | Indexed metadata still advertised single pairs and described all collections as trunks. Custom product text with headings could be absent from search previews. | Updated storefront and collection metadata, generalized catalog breadcrumbs, and used the first text block as a description fallback. The production routing test covers metadata output and structured data. | Fixed |

### Files modified

- **Client** `package-lock.json`, `src/lib/api.ts`, `src/features/catalog/Catalog.tsx`, `src/features/storefront/HomePage.tsx`, `src/features/storefront/HeaderSearch.tsx`, and this report.
- **Server** `package-lock.json`, `src/catalog/catalog.ts`, `src/catalog/storefront.ts`, and `test/storefront-hosting.test.mjs`.

## Verification

| Area | Status and evidence |
|---|---|
| Build and lint | Both projects passed lint, type checking, and production builds from clean installs on Node.js 24 using the revised lockfiles. npm still reports that ESLint 9 is unsupported. |
| Backend | All 16 test files passed both before and after the lockfile refresh. Acceptance scenarios include guest checkout, authoritative quotes and discounts, duplicate submissions, stock contention, returns and refunds, purchase receipts, wholesale permissions, account sessions, and private order tracking. |
| Responsive layout | 21 storefront routes and 31 dashboard views checked at 320, 375, 390, 425, 768, 1024, 1280, 1440, 1920, and 2560 px in Chromium. The 520 route and width combinations showed no page-level horizontal overflow, clipped shared action labels, uncaught page errors, or local HTTP 5xx results in this sweep. |
| Error recovery | Chromium verified that a successful HTTP status carrying HTML or malformed JSON presents an error and can recover on retry. A separate 320 px flow verified the product-editor tabs, variant pagination, search reset, and a ৳499 checkout quote. |
| Database | The migrated SQLite fixture passed `PRAGMA integrity_check` and had zero rows from `PRAGMA foreign_key_check`. No schema change was required for these fixes. |
| SEO and hosting | Production-mode tests covered metadata, canonical URLs, private-page indexing rules, sitemaps, structured data, static caching, missing pages, and SPA/API routing. The server test suite also checks Unix socket startup. |
| Dependencies | The initial full npm audit flagged 12 package entries per repository, including inherited findings through lint tooling. Both production-only audits returned zero. The full audits also returned zero after the targeted lockfile updates. |
| Accessibility | Partial. Responsive checks covered shared action label clipping, and focused browser flows used accessible labels. Full WCAG 2.2 AA conformance, screen-reader behavior, and a complete keyboard and contrast audit remain unverified. |
| Browser coverage | Chromium with simulated viewport widths. Safari, Firefox, and physical mobile devices remain unverified. |
| Integrations | Provider setup and credential storage have backend test coverage. Live gateway transactions, payment callbacks, courier dispatch, SMTP delivery, and analytics events remain unverified. Some provider entries support credential storage only and require an operational adapter before processing orders or shipments. |

## Performance

For the local Boxer fixture with text, image, and video blocks, the catalog response fell from **41,229 to 39,704 uncompressed JSON bytes** when the storefront requested the summary view. That is **1,525 bytes smaller (3.7%)**. The savings depend on how much product detail content is present.

Three local 390 × 850 Chromium homepage runs recorded LCP of **928, 1,684, and 1,840 ms**, with a median of **1,684 ms**. The accumulated startup layout shift was approximately **0.00010** in each run. A matching pre-change browser timing run was unavailable, so these samples describe the tested build. INP and production field Core Web Vitals were not measured.

## Release readiness and remaining checks

The verified builds are suitable for staging. The local tests used fixture records. No production deployment, data changes, live payment attempt, or courier booking was performed.

Before production rollout, validate the deployed origin, HTTPS, monitoring, service credentials, and backup restore procedure in the intended hosting environment. Use sandbox accounts to verify any gateway or courier adapter that will be enabled. Physical-device browser coverage and assisted-technology testing are still necessary for broader compatibility and accessibility claims.

## Follow-up whole-site QA

This pass started from client `0216fc6` and server `112b804`. It used isolated data and the current storefront and dashboard code.

| Severity | Finding | Fix and evidence |
|---|---|---|
| Medium | Removed variants disappeared from Inventory but still appeared in the Inventory report and counted toward regular Overview stock totals. | The Inventory screen, report, and CSV now use the same current-stock query. The Overview shows physically retained stock and reservations for removed variants in separate counts when present. The acceptance test verifies reconciliation and verifies that stock movement history stays intact. |
| Low | Category-filtered shop pages and category URLs could show the generic Shop fashion title. | The catalog displays the current category name. Chromium verified the title and product results on both URL formats at 320 and 1440 px. |
| Low | An empty filtered variant status could say No records yet even though variants existed under another status. | The empty state now names the selected status, such as No inactive variants. |

The route sweep checked 21 storefront routes and 31 dashboard views at 320, 375, 390, 425, 768, 1024, 1280, 1440, 1920, and 2560 px in Chromium. It checked rendered headings, horizontal overflow, clipped shared actions, uncaught page errors, and local HTTP 5xx responses. Both lint checks and production builds passed. All 16 server test files passed, including guest checkout, stock reservations, order and payment lifecycle, returns, wholesale access, reports, permissions, and hosted routing.

Public and staff browser flows were checked on the isolated fixture. The purchase flow verified discount cancellation, checkout rejection with form values preserved, and successful retry. Staff browser checks covered direct category editing, banner actions, inline inventory adjustments, stale stock update rejection, variant removal, and access to the Media Library. The product editor test verified optional content, the saved storefront order, and embedded video playback. npm reported zero known advisories for both repositories.

The scope was local Chromium and API verification. Live payment and courier processing, hosting-specific configuration, physical devices, Safari and Firefox, and full assistive-technology conformance remain unverified. Production data and deployment were outside the scope of this pass.

## Matched upload and checkout release

The connected walkthrough uses staff-created brands, multiple photos per variation, different size and stock combinations per colour, a published product, guest checkout, and dashboard order cancellation. It checks the actual order subtotal and verifies that cancelling releases reserved stock without changing the on-hand count.

The API acceptance test retries a product upload with the same key and verifies one product, one set of SKUs, and one opening balance. Reusing its key with changed details yields a conflict. A delivery method can now be scoped to Dhaka district, outside Dhaka district, or all districts. The same district check applies when quoting and placing an order. Existing methods default to all districts.

The hosting updater was rehearsed against a local installation with the older development lockfile. The prepared server and client release copied successfully, the previous release backup was readable, and the database applied both new migrations with no foreign-key violations. Production catalog publishing was disabled.

The live health endpoint responded successfully while its public catalog returned an empty list. Its category remained available. The live database was outside the workspace. The separate Boxer recovery command was tested on a local removed-variant fixture. It previews the existing in-stock M–XXL records, backs up SQLite before applying, preserves quantities and reservations, and leaves size S untouched.
