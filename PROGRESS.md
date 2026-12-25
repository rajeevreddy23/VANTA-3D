# VANTA build progress
STATUS: IN PROGRESS
Read docs/BRIEF.md first. Update this file after each finished piece, and commit locally (never push).

## Decisions
- Everything lives in this folder (project root). C: drive is nearly full (5 GB free on 25 Dec 2026, was 209 MB earlier): check `df -h /c` before npm install. Never delete the user's files. npm cache and TEMP are on D:.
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

## Half-done or unverified
- NOTHING has been opened in a browser yet. The unattended session could not get approval to start the dev server. Every page needs a look on desktop and mobile, with the console open.
- `npm run build` has NOT been run since the new pages were added.
- Admin was written last and is the least checked. The new-product path in /api/admin has no test.
- Real Stripe, Resend, Supabase, hosted Postgres and AI services have never been tried: no keys here.

## Known risks to check first
- Photo overlay: marker maths in `src/components/studio/fit.ts` uses distances measured on the scan (eyes 0.567, eye to chin 0.903), and `Placed` in `src/three/Viewer.tsx` puts the eye point at the origin. Confirm that hair lands correctly on a real face photo.
- Studio compare: the "before" snapshot must line up with the live canvas after the pose is restored. On phones the stage is sticky; check it does not cover the controls.
- Home and studio each open WebGL canvases; check memory and speed on a phone.
- Free shipping limit and shipping price are written twice: `src/server/shop.ts` (the real one) and `src/components/BagView.tsx`.
- `src/data/studio.ts` holds placeholder address, phone, email and social links. The owner must replace them before launch.

## Next
1. `npm run build`, fix what it finds.
2. Browser test, desktop and 375 px: intro and skip, home scroll, explorer, studio (model, photo, compare, download, save), face guide, book, change, cancel, signup, account, review, gallery, shop, bag, admin as owner and as barber, 404. Look for console errors and sideways scrolling.
3. Check reduced motion and no-WebGL fallbacks, keyboard use, and contrast.
4. Add tests for creating a product and for the page guards. Then set STATUS: DONE.

## Run and test
- Node 24, `npm install`, `npm run dev` (port 3000). No services needed: the local database is made in `.data/` and filled on first request.
- Admin login: set ADMIN_EMAIL and ADMIN_PASSWORD in `.env.local` before the first start (test values only). See `.env.example` for the rest.
- `npm run typecheck`, `npm test`, `npm run build`. Testing `npm start` over plain http needs INSECURE_COOKIES=1 or logins do not stick.
- `npm run looks` re-renders the images; not needed unless hair changes.
