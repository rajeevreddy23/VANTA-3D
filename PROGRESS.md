# VANTA build progress
STATUS: DONE
Read docs/BRIEF.md first. Update this file after each finished piece, and commit and push to your working branch.

## Decisions
- Moved to GitHub on 25 Dec 2026. The cloud session now owns the build; the old local copy is frozen on its `master` branch.
- Next.js 16 App Router, TS, Tailwind, three 0.188, @react-three/fiber 9, drei 10, gsap, framer-motion, lenis, zustand.
- DB: plain Postgres SQL. No Docker here, so use @electric-sql/pglite (file in .data/) locally and `pg` with DATABASE_URL (Supabase) when set. Same migrations. Unique constraint + transaction prevents double booking.
- Auth: signed httpOnly session cookie; credential provider = local scrypt, or Supabase Auth REST when SUPABASE_URL is set. Roles customer/barber/admin.
- Stripe Checkout only when an sk_test_ key is set; otherwise say payment is not configured, never fake success. Email likewise.
- Head: three.js repo examples/models/gltf/LeePerrySmith (GLB + colour/normal/specular maps), CC BY 3.0, credit "Infinite, 3D Head Scan by Lee Perry-Smith" on site and in CREDITS.md.
- Hair: procedural strands grown from scalp in JS, same root count per style so any two of the 26 cuts morph by lerping. Colour and length are uniforms/params. Render all style previews from this engine to static images (original, never broken).
- Blender is not running/installed; model chair, scissors, clippers, pole in code. Openverse API returned 403; Wikimedia Commons untested.
- Demo reviews/customers are seeded only locally and marked as demo. No invented reviews in production seed.
- Design: true black, silver, champagne; sentence-case copy; one or two characterful typefaces; avoid templated eyebrows, middots, card kits.

- Studio photo tool: 3D hair is laid over the photo in the browser from three markers the person drags (eyes, chin). It is labelled as 3D, not AI. The AI panel only works when AI_PREVIEW_URL and AI_PREVIEW_KEY are set, and says so otherwise.
- Uploaded product pictures live in `products.image`; when it is empty the pack shot `/products/<id>.webp` is used.

## Done (written, type check passes)
- Server: schema, seed, auth, booking with double-booking protection, shop and Stripe test checkout, AI provider layer, mail, admin API. 9 server tests.
- 3D: hair engine, 26 cuts, intro, room tour, viewer, photo overlay. All still images rendered.
- Pages: home, hairstyles and detail, face guide, services, barbers and detail, book, booking/[ref] (move, cancel), login/signup, account, gallery with fullscreen viewer, shop, product, bag and checkout, order/[ref], studio, admin (11 tabs; barbers only see appointments and availability), privacy, credits, 404, error, loading, sitemap, robots, icon.

## Verified (25 Dec 2026, headless Chromium with software 3D)
- Type check, 10 server tests and the production build pass.
- `npm run e2e` passes at 1440 px and at 375 px: guards, intro and skip, 3D hero, explorer, studio (compare, download, save), photo tool, face guide, booking with move and cancel, account and reviews, shop and bag, gallery, admin as owner and as barber, room tour, menu, reduced motion and no WebGL. No console errors or sideways scrolling.
- Photo tool: hair lands correctly on a front-facing render of the licensed head once the markers are on the eyes and chin. No real person's photo was used.
- Contrast, names, headings and keyboard focus checked on 18 public pages at 375 px. Account and admin were not part of that check.
- Phone loading on a slowed connection and processor, 3D off: main content in 0.8 to 2.0 s, no layout jumps.

## Not tested
- Real Stripe, Resend, Supabase, hosted Postgres and AI services: no keys here.
- 3D frame rate on a real phone, and browsers other than Chromium.

## Left for the owner
- `src/data/studio.ts` holds placeholder address, phone, email and social links. See README.md.

## Run and test
- Node 22.18 or newer, `npm install`, `npm run dev` (port 3000). No services needed: the local database is made in `.data/` and filled on first request.
- Admin login: set ADMIN_EMAIL and ADMIN_PASSWORD in `.env.local` before the first start (test values only). See `.env.example` for the rest.
- `npm run typecheck`, `npm test`, `npm run build`. Testing `npm start` over plain http needs INSECURE_COOKIES=1 or logins do not stick.
- `npm run looks` re-renders the images; not needed unless hair changes.
