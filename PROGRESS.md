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

## Done
- Brief saved, git repo created.

## Next
1. Scaffold project, fetch head asset. 2. Hair engine. 3. DB/auth/APIs. 4. Intro, home, scroll scenes. 5. Hairstyles, studio, face guide. 6. Booking, barbers, shop, account, admin. 7. Test desktop+mobile, production build.
