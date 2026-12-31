# Comfort Skin storefront and operations workspace

The React storefront and staff workspace share a TypeScript client with Tailwind utilities. The shop uses Bangladeshi taka, Bangladesh address fields, and Asia/Dhaka scheduling. The server supplies catalog, checkout and dashboard data.

## Run locally

Use Node.js 24 or later. Start [comfort-skin-server](https://github.com/Hossain-sakib/comfort-skin-server) with a migrated and seeded local database on port 4000.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The Vite proxy forwards `/api` to `http://127.0.0.1:4000`. Set `COMFORT_SKIN_API_TARGET` in the shell before starting Vite when the API runs elsewhere. Use the corresponding frontend origin in the server's `ALLOWED_ORIGINS`. The default browser API path is `/api`. `VITE_API_BASE` optionally changes that value at build time.

Staff sign in at `/admin` with a demo account created by the server seed. Register a customer account in the storefront to apply for wholesale access. Order staff can approve a wholesale application and assign a price list.

Guest checkout creates or matches a customer account when eligible. Contact verification is controlled by server checkout settings. The checkout summary uses a server quote for current prices, shipping, and applied coupons. Shoppers review the new total if it changes before they place the order. The server supplies the available verification methods. See its setup instructions for SMTP and SMS.

## Store owner settings

- Open **Dashboard → My account** to update your password. Other signed-in sessions are revoked after a successful change.
- Open **Dashboard → Meta marketing** to enter the public Pixel ID from Meta Events Manager. Tracking stays off until enabled and a visitor opts in. Visitors can change their choice using **Cookie preferences** in the footer.

## Folder structure

| Path | Responsibility |
| --- | --- |
| `src/components/` | Shared controls, page layout, feedback and branding |
| `src/features/storefront/` | Public navigation, homepage, campaign artwork, footer and policy pages |
| `src/features/catalog/` | Product listings, detail pages, image selection and responsive image sizes |
| `src/features/cart/`, `checkout/`, `orders/` | Cart state, checkout forms and order tracking |
| `src/features/account/`, `identity/`, `wholesale/` | Customer accounts, contact verification and wholesale |
| `src/features/admin/` | Staff navigation, product editor, reports and settings |
| `src/features/admin/records/` | Shared record lists, filters, pagination and details |
| `src/lib/` | Shared API client and form helpers |
| `src/styles.css` | Tailwind, font tokens and shared action and drawer styles |

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```

`npm run preview` serves the production build locally and uses the same API proxy. The SPA needs a history fallback when served by another web server. Route `/api` to the backend on the same origin so session cookies and image uploads work normally.

## Assets

- `public/brand/` holds storefront identity and retail brand marks.
- `public/catalog/` holds shipped product galleries, thumbnails and supporting artwork referenced by the server catalog manifest and storefront.
- `public/media/` holds the images used by the local demo seed and retained legacy banner paths.
- `src/features/storefront/artwork/` holds campaign artwork imported by Vite.
- Product and campaign images may also come from dashboard uploads. Published image URLs and the server catalog manifest are checked before pruning bundled files.
- Campaign copy, destinations, scheduling and alt text are edited in **Campaign banners**.
- Checkout supports COD and configured manual payments. The gateway setup screens save credentials for future provider connections.

## Catalog media

Open **Dashboard → Variants**, edit a size, and add its **Colour photo** by uploading a file or choosing an existing image. The photo is shared by all sizes of that product colour. For Boxer, the brand is part of the colour key. The product editor also links to variant editing from **Price and stock**.

Brand artwork is sourced from the brands' own storefronts. [Jockey](https://static.jockeycdn.com/managedcontent/global/brand/logo/png/primary-1876-blue-1000.png) · [Tommy Hilfiger](https://usa.tommy.com/on/demandware.static/-/Sites-PVHTHUS-Library/default/dw4bd11dac/logo/Logo.svg) · [Calvin Klein](https://www.calvinklein.us/on/demandware.static/-/Sites-PVHCKUS-Library/default/dwa0e4bc21/logo/CK-logo-Dark.svg)
