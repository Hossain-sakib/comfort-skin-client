# Comfort Skin storefront and operations workspace

The React storefront and staff workspace share a TypeScript client with Tailwind utilities. The shop uses Bangladeshi taka, Bangladesh address fields, and Asia/Dhaka scheduling. Both bundled sample styles and the generated apparel imagery are demo content awaiting merchandise approval.

## Run locally

Use Node.js 24 or later. Start [comfort-skin-server](https://github.com/Hossain-sakib/comfort-skin-server) with a migrated and seeded local database on port 4000.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The Vite proxy forwards `/api` to `http://127.0.0.1:4000`. Set `COMFORT_SKIN_API_TARGET` in the shell before starting Vite when the API runs elsewhere. Use the corresponding frontend origin in the server's `ALLOWED_ORIGINS`. The default browser API path is `/api`. `VITE_API_BASE` optionally changes that value at build time.

Staff sign in at `/admin` with a demo account created by the server seed. Register a customer account in the storefront to apply for wholesale access. Order staff can approve a wholesale application and assign a price list.

Production checkout verifies one email address or mobile number and signs the shopper into the account created or matched by the order. The checkout summary uses a server quote for current prices, shipping, and applied coupons. Shoppers review the new total if it changes before they place the order. The server supplies the available verification methods. See its setup instructions for SMTP and SMS.

## Store owner settings

- Open **Dashboard → My account** to update your password. Other signed-in sessions are revoked after a successful change.
- Open **Dashboard → Meta marketing** to enter the public Pixel ID from Meta Events Manager. Tracking stays off until enabled and a visitor opts in. Visitors can change their choice using **Cookie preferences** in the footer.

## Folder structure

- `src/components/` holds shared page layout, error feedback, and branding.
- `src/features/` holds storefront, catalog, cart, checkout, orders, accounts, identity, wholesale, and admin screens.
- `src/lib/` holds the shared API client and form utilities.
- `src/styles.css` loads Tailwind and declares the font tokens. Components use utility classes.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```

`npm run preview` serves the production build locally and uses the same API proxy. The SPA needs a history fallback when served by another web server. Route `/api` to the backend on the same origin so session cookies and image uploads work normally.

## Assets

- `public/brand/` contains the original stitched ribbon logo and its site icon. The storefront and staff workspace use Montserrat.
- The split-screen hero uses published campaign artwork or responsive ribbon artwork. The home, shop, product, wholesale and help pages use shared banner controls. Scrolling and banner motion respect the visitor’s reduced motion setting.
- Catalog previews use pack prices from the API and display a contact action until their variants are activated. Uploaded item photos populate the galleries.
- `public/media/` contains legacy demo artwork for local development. The generated models are fictional adults. Use real merchandise photos for customer listings and configure campaign photography explicitly in the CMS.
- The generated campaign assets contain no marketing copy. Edit the headline, call to action, destination, schedule, and alt text in **Campaign banners**.
- Each included image has a 480 px WebP counterpart. Product and campaign artwork use descriptive paths and image alt text.
- Live payment providers are disabled in the API. The storefront supports cash on delivery and manual payment recorded by finance staff.

## Catalog media

The three grouped trunk listings use studio edits from the store's originals, colour-range photographs, and separate front views of the original boxes. The deployment manifest assigns the galleries. Staff can change the image, description, photo type, and optional colour match in Products.

Brand artwork is sourced from the brands' own storefronts. [Jockey](https://static.jockeycdn.com/managedcontent/global/brand/logo/png/primary-1876-blue-1000.png) · [Tommy Hilfiger](https://usa.tommy.com/on/demandware.static/-/Sites-PVHTHUS-Library/default/dw4bd11dac/logo/Logo.svg) · [Calvin Klein](https://www.calvinklein.us/on/demandware.static/-/Sites-PVHCKUS-Library/default/dwa0e4bc21/logo/CK-logo-Dark.svg)
